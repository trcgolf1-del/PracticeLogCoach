// The shared rules in app/app-behavior.md.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_TARGETS,
  EngineError,
  back,
  buttonsLockedUntil,
  canGoBack,
  currentCard,
  finalize,
  isComplete,
  pause,
  progress,
  quit,
  resume,
  reviewEdit,
  scoredRows,
  startSession,
  summarize,
  tap,
  voidShot,
} from '../src/index.ts';
import { playAll, testEnv } from './helpers.ts';

const driver = { club: 'driver', timerSeconds: null };

test('a session deals the full deck and ends at "Final?"', () => {
  const env = testEnv();
  let s = startSession('driving_t1', driver, DEFAULT_TARGETS, env);
  assert.equal(s.cards.length, 7);
  s = playAll(s, env, () => ({ result: 'fairway' }));
  assert.equal(currentCard(s), null);
  assert.ok(isComplete(s));
  assert.deepEqual(progress(s), { done: 7, total: 7 });
});

test('start screen options are required', () => {
  const env = testEnv();
  assert.throws(() => startSession('driving_t1', { timerSeconds: null }, DEFAULT_TARGETS, env), EngineError);
  assert.throws(() => startSession('driving_t1', { club: 'driver', timerSeconds: 20 }, DEFAULT_TARGETS, env), /timer/);
  assert.throws(() => startSession('driving_t2', driver, DEFAULT_TARGETS, env), /wind speed/);
  assert.throws(() => startSession('driving_t2', { ...driver, windSpeed: '5-10' }, DEFAULT_TARGETS, env), /wind direction/);
  assert.doesNotThrow(() => startSession('driving_t2', { ...driver, windSpeed: '5-10', windDir: 'ILR' }, DEFAULT_TARGETS, env));
  assert.throws(() => startSession('approach_lr', { timerSeconds: null }, DEFAULT_TARGETS, env), /mode/);
});

test('only the buttons on that shot are accepted', () => {
  const env = testEnv();
  const s = startSession('driving_t1', driver, DEFAULT_TARGETS, env);
  assert.throws(() => tap(s, { result: 'pass' }, env), /not a button/);
  assert.throws(() => tap(s, { value: 180 }, env), /result buttons/);
});

test('Back undoes the last shot only', () => {
  const env = testEnv();
  let s = startSession('driving_t1', driver, DEFAULT_TARGETS, env);
  s = tap(s, { result: 'fairway' }, env);
  s = tap(s, { result: 'foul_l' }, env);
  s = back(s, env);
  assert.equal(scoredRows(s).length, 1);
  assert.equal(scoredRows(s)[0]!.result, 'fairway');
  assert.equal(canGoBack(s), false);
  assert.throws(() => back(s, env), /last shot/);
  // The undone shot is still in the log, marked undone.
  assert.equal(s.events.length, 3);
  s = tap(s, { result: 'miss_r' }, env);
  assert.ok(canGoBack(s));
});

test('Void re-deals the same card to the back of the deck', () => {
  const env = testEnv();
  let s = startSession('wedge_core', { timerSeconds: null }, DEFAULT_TARGETS, env);
  const first = currentCard(s)!;
  s = voidShot(s, env);
  assert.notEqual(currentCard(s)!.id, first.id);
  const redeal = s.cards.at(-1)!;
  assert.equal(redeal.replacesCardId, first.id);
  assert.equal(redeal.club, first.club);
  assert.equal(redeal.targetBallSpeed, first.targetBallSpeed);
  s = playAll(s, env, () => ({ result: 'pass' }));
  assert.equal(scoredRows(s).length, 8);
  assert.equal(scoredRows(s).at(-1)!.card.id, redeal.id);
  assert.equal(summarize(s).metrics.voids, 1);
});

test('Back after a Void pulls the card back and restores the deck', () => {
  const env = testEnv();
  let s = startSession('wedge_core', { timerSeconds: null }, DEFAULT_TARGETS, env);
  const first = currentCard(s)!;
  s = voidShot(s, env);
  s = back(s, env);
  assert.equal(currentCard(s)!.id, first.id);
  s = playAll(s, env, () => ({ result: 'pass' }));
  assert.equal(scoredRows(s).length, 8);
  assert.ok(scoredRows(s).every((r) => r.card.replacesCardId === null));
  assert.equal(summarize(s).metrics.voids, 0);
  assert.equal(summarize(s).metrics.backs, 1);
});

test('putting tests have no Void', () => {
  const env = testEnv();
  const s = startSession('putting_short', { timerSeconds: null }, DEFAULT_TARGETS, env);
  assert.throws(() => voidShot(s, env), /no Void/);
});

test('"Final?" edits: any result except Void, original kept, then locked', () => {
  const env = testEnv();
  let s = startSession('driving_t1', driver, DEFAULT_TARGETS, env);
  assert.throws(() => reviewEdit(s, s.cards[0]!.id, { result: 'fairway' }, env), /Final/);
  s = playAll(s, env, () => ({ result: 'miss_l' }));
  assert.throws(() => voidShot(s, env), /review page/);
  const target = scoredRows(s)[2]!.card.id;
  s = reviewEdit(s, target, { result: 'fairway' }, env);
  s = reviewEdit(s, target, { result: 'foul_r' }, env);
  assert.equal(scoredRows(s)[2]!.result, 'foul_r');
  assert.equal(scoredRows(s).length, 7);
  assert.equal(s.events.filter((e) => e.cardId === target).length, 3);
  const { session, summary } = finalize(s, env);
  assert.equal(session.status, 'finalized');
  assert.equal(summary.metrics.reviewEdits, 2);
  assert.throws(() => reviewEdit(session, target, { result: 'fairway' }, env), /locked/);
  assert.throws(() => tap(session, { result: 'fairway' }, env), /locked/);
});

test('finalize needs every shot', () => {
  const env = testEnv();
  const s = tap(startSession('driving_t1', driver, DEFAULT_TARGETS, env), { result: 'fairway' }, env);
  assert.throws(() => finalize(s, env), /every shot/);
});

test('pause, resume and quit', () => {
  const env = testEnv();
  let s = startSession('putting_lag', { timerSeconds: null }, DEFAULT_TARGETS, env);
  s = pause(s, env);
  assert.throws(() => tap(s, { result: 'inside_3' }, env), /Resume/);
  s = resume(s);
  s = tap(s, { result: 'inside_3' }, env);
  s = quit(s);
  assert.equal(s.status, 'discarded');
  assert.throws(() => finalize(s, env), /discarded/);
});

test('timer locks the buttons after a tap until time is up', () => {
  const env = testEnv();
  let s = startSession('putting_short', { timerSeconds: 30 }, DEFAULT_TARGETS, env);
  assert.equal(buttonsLockedUntil(s), null);
  s = tap(s, { result: 'make' }, env);
  const tapped = Date.parse(s.events.at(-1)!.createdAt);
  assert.equal(buttonsLockedUntil(s), tapped + 30_000);
  const free = startSession('putting_short', { timerSeconds: null }, DEFAULT_TARGETS, env);
  assert.equal(buttonsLockedUntil(tap(free, { result: 'make' }, env)), null);
});

test('every test except speed is shuffled; same seed gives the same deck', () => {
  const a = startSession('putting_short', { timerSeconds: null }, DEFAULT_TARGETS, testEnv(7));
  const b = startSession('putting_short', { timerSeconds: null }, DEFAULT_TARGETS, testEnv(7));
  const c = startSession('putting_short', { timerSeconds: null }, DEFAULT_TARGETS, testEnv(8));
  const order = (s: typeof a) => s.cards.map((x) => x.puttDistanceFt).join(',');
  assert.equal(order(a), order(b));
  assert.notEqual(order(a), order(c));
  assert.notEqual(order(a), '3,3,4,4,5,5,6,6,7,7,8,8,9,9,10,10');
});
