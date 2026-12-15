// The session state machine shared by every test (app/app-behavior.md).
// Every function is pure: it takes a session and returns a new one.
// Nothing is ever deleted — an undo or edit is a new event that supersedes an old one.

import type { TestDefinition } from './definition.ts';
import { getTest } from './registry.ts';
import {
  EngineError,
  type Card,
  type Env,
  type PlayerTargets,
  type ScoredRow,
  type Session,
  type SessionOptions,
  type ShotEvent,
  type Summary,
  type TestKey,
} from './types.ts';

export const ENGINE_VERSION = '0.1.0';

const WIND_SPEEDS = ['0-5', '5-10', '10-15', '15+'];
const WIND_DIRS = ['DW', 'DLR', 'DRL', 'LR', 'RL', 'ILR', 'IRL', 'I'];
const TIMERS = [null, 30, 45, 60];

export const defaultEnv: Env = {
  now: () => new Date().toISOString(),
  newId: () => crypto.randomUUID(),
  random: Math.random,
};

// ---------------------------------------------------------------- start

export function startSession(
  testKey: TestKey,
  options: SessionOptions,
  targets: PlayerTargets,
  env: Env = defaultEnv,
): Session {
  const def = getTest(testKey);
  validateOptions(def, options);
  const id = env.newId();
  const drafts = def.deal({ options, targets, random: env.random });
  if (drafts.length !== def.scoredShots) {
    throw new EngineError(`${def.name} dealt ${drafts.length} cards, expected ${def.scoredShots}`);
  }
  const cards: Card[] = drafts.map((d, i) => ({
    ...d,
    id: env.newId(),
    sessionId: id,
    dealIndex: i,
    replacesCardId: null,
    createdByEventId: null,
  }));
  return {
    id,
    testKey,
    testVersion: def.version,
    options: { ...options },
    status: 'in_progress',
    cards,
    events: [],
    startedAt: env.now(),
    pausedAt: null,
    finalizedAt: null,
  };
}

function validateOptions(def: TestDefinition, o: SessionOptions): void {
  if (!TIMERS.includes(o.timerSeconds)) throw new EngineError('Choose a timer: No limit, 30 sec, 45 sec or 1 min');
  if (def.modes.length > 0 && !def.modes.includes(o.mode ?? '')) {
    throw new EngineError(`Choose a mode: ${def.modes.join(' or ')}`);
  }
  if (def.clubs.length > 0 && !def.clubs.includes(o.club ?? '')) {
    throw new EngineError(`Choose a club: ${def.clubs.join(' or ')}`);
  }
  if (def.requiresWind) {
    if (!WIND_SPEEDS.includes(o.windSpeed ?? '')) throw new EngineError('Set the wind speed before Start');
    if (!WIND_DIRS.includes(o.windDir ?? '')) throw new EngineError('Set the wind direction before Start');
  }
}

// ---------------------------------------------------------------- reading state

/** Ids of every event replaced by an undo or a review edit. */
function supersededIds(s: Session): Set<string> {
  const ids = new Set<string>();
  for (const e of s.events) if (e.supersedesEventId) ids.add(e.supersedesEventId);
  return ids;
}

function activeEvents(s: Session): ShotEvent[] {
  const gone = supersededIds(s);
  return s.events.filter((e) => e.type !== 'undo' && !gone.has(e.id));
}

/** Cards in play: dealt at Start, or re-dealt by a void that has not been undone. */
export function activeCards(s: Session): Card[] {
  const gone = supersededIds(s);
  return s.cards
    .filter((c) => c.createdByEventId === null || !gone.has(c.createdByEventId))
    .sort((a, b) => a.dealIndex - b.dealIndex);
}

interface CardState {
  card: Card;
  voided: boolean;
  resultEvent: ShotEvent | null;
}

function cardStates(s: Session): CardState[] {
  const events = activeEvents(s);
  return activeCards(s).map((card) => {
    const mine = events.filter((e) => e.cardId === card.id);
    return {
      card,
      voided: mine.some((e) => e.type === 'void'),
      resultEvent: mine.find((e) => e.type === 'result' || e.type === 'review_edit') ?? null,
    };
  });
}

/** The card on the shot screen, or null when every shot is in (time for "Final?"). */
export function currentCard(s: Session): Card | null {
  return cardStates(s).find((c) => !c.voided && c.resultEvent === null)?.card ?? null;
}

/** Shots with a result so far, out of the session total. */
export function progress(s: Session): { done: number; total: number } {
  const def = getTest(s.testKey);
  const done = cardStates(s).filter((c) => !c.voided && c.resultEvent !== null).length;
  return { done, total: def.scoredShots };
}

export function isComplete(s: Session): boolean {
  return s.status !== 'discarded' && currentCard(s) === null;
}

/** The rows on the "Final?" page and in the summary: scored cards in play order. */
export function scoredRows(s: Session): ScoredRow[] {
  return cardStates(s)
    .filter((c) => !c.voided && c.resultEvent !== null)
    .map((c) => ({ card: c.card, result: c.resultEvent!.result, value: c.resultEvent!.value }));
}

/** The result buttons for a card (Void is separate; see canVoid). */
export function resultsFor(s: Session, card: Card): readonly string[] {
  return getTest(s.testKey).results(card, s.options);
}

export function canVoid(s: Session): boolean {
  return getTest(s.testKey).hasVoid && s.status === 'in_progress' && currentCard(s) !== null;
}

/** Back reaches the last shot only: allowed when the latest event is a tap or a void. */
export function canGoBack(s: Session): boolean {
  if (s.status !== 'in_progress') return false;
  const last = s.events.at(-1);
  return last !== undefined && (last.type === 'result' || last.type === 'void');
}

/**
 * When the result buttons unlock (ms since epoch), or null if they are open.
 * After a tap, buttons stay locked until the session's timer has run out.
 */
export function buttonsLockedUntil(s: Session): number | null {
  if (s.options.timerSeconds === null) return null;
  const last = activeEvents(s).filter((e) => e.type === 'result' || e.type === 'void').at(-1);
  if (!last) return null;
  return Date.parse(last.createdAt) + s.options.timerSeconds * 1000;
}

// ---------------------------------------------------------------- actions

function requireInProgress(s: Session): void {
  if (s.status === 'finalized') throw new EngineError('This session is finalized and locked');
  if (s.status === 'discarded') throw new EngineError('This session was discarded');
  if (s.status === 'paused') throw new EngineError('Resume the session first');
}

function append(s: Session, e: Omit<ShotEvent, 'id' | 'sessionId' | 'seq' | 'createdAt'>, env: Env): { session: Session; event: ShotEvent } {
  const event: ShotEvent = { ...e, id: env.newId(), sessionId: s.id, seq: s.events.length + 1, createdAt: env.now() };
  return { session: { ...s, events: [...s.events, event] }, event };
}

/** A result button, or (speed test) the wheel value with Next. */
export function tap(s: Session, input: { result: string } | { value: number }, env: Env = defaultEnv): Session {
  requireInProgress(s);
  const def = getTest(s.testKey);
  const card = currentCard(s);
  if (!card) throw new EngineError('Every shot is in — review and finalize');
  if ('value' in input) {
    checkValue(def, input.value);
    return append(s, { cardId: card.id, type: 'result', result: null, value: input.value, source: 'button', supersedesEventId: null }, env).session;
  }
  checkResult(def, card, s.options, input.result);
  return append(s, { cardId: card.id, type: 'result', result: input.result, value: null, source: 'button', supersedesEventId: null }, env).session;
}

function checkValue(def: TestDefinition, value: number): void {
  if (!def.valueEntry) throw new EngineError(`${def.name} uses result buttons, not a number`);
  if (!Number.isInteger(value) || value < def.valueEntry.min || value > def.valueEntry.max) {
    throw new EngineError(`Pick a whole number from ${def.valueEntry.min} to ${def.valueEntry.max}`);
  }
}

function checkResult(def: TestDefinition, card: Card, options: SessionOptions, result: string): void {
  if (def.valueEntry) throw new EngineError(`${def.name} takes a number from the wheel`);
  if (!def.results(card, options).includes(result)) {
    throw new EngineError(`"${result}" is not a button on this shot`);
  }
}

/** Void: the shot does not count. The same card is re-dealt at the back of the deck. */
export function voidShot(s: Session, env: Env = defaultEnv): Session {
  requireInProgress(s);
  const def = getTest(s.testKey);
  if (!def.hasVoid) throw new EngineError(`${def.name} has no Void button`);
  const card = currentCard(s);
  if (!card) throw new EngineError('Void is not offered on the review page');
  const { session, event } = append(s, { cardId: card.id, type: 'void', result: null, value: null, source: 'button', supersedesEventId: null }, env);
  const nextIndex = Math.max(...s.cards.map((c) => c.dealIndex)) + 1;
  const redeal: Card = { ...card, id: env.newId(), dealIndex: nextIndex, replacesCardId: card.id, createdByEventId: event.id };
  return { ...session, cards: [...session.cards, redeal] };
}

/** Back: undoes the most recent tap or void. One step only. */
export function back(s: Session, env: Env = defaultEnv): Session {
  requireInProgress(s);
  if (!canGoBack(s)) throw new EngineError('Back only reaches the last shot');
  const last = s.events.at(-1)!;
  return append(s, { cardId: last.cardId, type: 'undo', result: null, value: null, source: 'button', supersedesEventId: last.id }, env).session;
}

/** Edit a shot on the "Final?" page. Any result button except Void. */
export function reviewEdit(s: Session, cardId: string, input: { result: string } | { value: number }, env: Env = defaultEnv): Session {
  requireInProgress(s);
  if (!isComplete(s)) throw new EngineError('Edits happen on the "Final?" page, after the last shot');
  const def = getTest(s.testKey);
  const state = cardStates(s).find((c) => c.card.id === cardId && !c.voided && c.resultEvent);
  if (!state) throw new EngineError('That shot is not in this session');
  if ('value' in input) checkValue(def, input.value);
  else checkResult(def, state.card, s.options, input.result);
  return append(
    s,
    {
      cardId,
      type: 'review_edit',
      result: 'result' in input ? input.result : null,
      value: 'value' in input ? input.value : null,
      source: 'review',
      supersedesEventId: state.resultEvent!.id,
    },
    env,
  ).session;
}

export function pause(s: Session, env: Env = defaultEnv): Session {
  requireInProgress(s);
  return { ...s, status: 'paused', pausedAt: env.now() };
}

export function resume(s: Session): Session {
  if (s.status !== 'paused') throw new EngineError('Only a paused session can resume');
  return { ...s, status: 'in_progress', pausedAt: null };
}

/** Quit: the session is kept but marked discarded and never scored. */
export function quit(s: Session): Session {
  if (s.status === 'finalized') throw new EngineError('This session is finalized and locked');
  return { ...s, status: 'discarded' };
}

/** Finalize: locks the session and returns its summary. */
export function finalize(s: Session, env: Env = defaultEnv): { session: Session; summary: Summary } {
  requireInProgress(s);
  if (!isComplete(s)) throw new EngineError('Finish every shot before finalizing');
  const session: Session = { ...s, status: 'finalized', finalizedAt: env.now() };
  return { session, summary: summarize(session) };
}

/** The summary for a completed session. Always rebuildable from the events. */
export function summarize(s: Session): Summary {
  const def = getTest(s.testKey);
  const rows = scoredRows(s);
  const parts = def.summarize(rows, s.options);
  const active = activeEvents(s);
  const strikeEligible = def.strikeResults.length > 0;
  return {
    sessionId: s.id,
    testKey: s.testKey,
    engineVersion: ENGINE_VERSION,
    score: parts.score,
    scoreMax: parts.scoreMax,
    metrics: {
      ...parts.metrics,
      shots: rows.length,
      strikeFails: strikeEligible ? rows.filter((r) => r.result !== null && def.strikeResults.includes(r.result)).length : null,
      voids: active.filter((e) => e.type === 'void').length,
      backs: s.events.filter((e) => e.type === 'undo').length,
      reviewEdits: s.events.filter((e) => e.type === 'review_edit').length,
    },
  };
}
