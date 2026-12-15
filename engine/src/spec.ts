// Coach-built tests: a plain-data spec (stored as JSON in test_definitions)
// turned into the same TestDefinition the built-in tests use.
// Docs: 3.0 roadmap §3 (test_definitions) and §4 (scoring types, deck rules).

import { count, draft, pct, round, type TestDefinition } from './definition.ts';
import { shuffle } from './rng.ts';
import { EngineError, type Section } from './types.ts';

export type ScoringType = 'cnt' | 'pts' | 'avg';

export interface ButtonSpec {
  /** Stored value, e.g. "pass". Letters, digits and underscores. */
  key: string;
  /** What the player sees on the button. */
  label: string;
  /** Points, used by `pts` scoring. */
  points: number;
  /** success counts for `cnt`; strike also feeds the History strike fail %. */
  kind: 'success' | 'miss' | 'strike';
}

export type DeckRule =
  /** The same shot repeated `scoredShots` times (e.g. "7-iron to 150"). */
  | { type: 'repeat'; label: string; club?: string }
  /** A fixed list of cards, dealt in order or shuffled. Length must equal scoredShots. */
  | { type: 'list'; cards: { label: string; club?: string }[]; shuffle: boolean };

export interface TestSpec {
  /** Must start with coach_. */
  key: `coach_${string}`;
  /** Bumped by the app on every edit. */
  version: number;
  name: string;
  section: Section;
  scoredShots: number;
  hasVoid: boolean;
  scoring: ScoringType;
  deck: DeckRule;
  /** Tap tests: the result buttons (never Void). Number tests: empty. */
  buttons: ButtonSpec[];
  /** Number tests (`avg` scoring): the whole-number range on the wheel. */
  numRange?: { min: number; max: number };
}

const KEY = /^[a-z0-9_]+$/;

/** Throws an EngineError in plain words if the spec cannot be played. */
export function validateSpec(spec: TestSpec): void {
  const bad = (m: string): never => {
    throw new EngineError(`${spec.name || spec.key}: ${m}`);
  };
  if (!spec.key.startsWith('coach_') || !KEY.test(spec.key)) bad('key must be coach_ followed by letters, digits or underscores');
  if (!spec.name.trim()) bad('give the test a name');
  if (!Number.isInteger(spec.version) || spec.version < 1) bad('version must be 1 or more');
  if (!Number.isInteger(spec.scoredShots) || spec.scoredShots < 1 || spec.scoredShots > 100) bad('shots must be 1 to 100');
  if (spec.deck.type === 'list' && spec.deck.cards.length !== spec.scoredShots) bad('the card list must have one card per shot');
  if (spec.scoring === 'avg') {
    const r = spec.numRange;
    if (!r || !Number.isInteger(r.min) || !Number.isInteger(r.max) || r.min >= r.max) bad('a number test needs a range, low to high');
    if (spec.buttons.length > 0) bad('a number test has no result buttons');
  } else {
    if (spec.numRange) bad('only number tests have a range');
    if (spec.buttons.length < 2) bad('add at least 2 result buttons');
    const keys = new Set<string>();
    for (const b of spec.buttons) {
      if (!KEY.test(b.key)) bad(`button key "${b.key}" can only use lowercase letters, digits and underscores`);
      if (keys.has(b.key)) bad(`two buttons share the key "${b.key}"`);
      keys.add(b.key);
      if (!b.label.trim()) bad('every button needs a label');
      if (!Number.isFinite(b.points)) bad(`button "${b.label}" needs a points value`);
    }
    if (spec.scoring === 'cnt' && !spec.buttons.some((b) => b.kind === 'success')) bad('count scoring needs one success button');
  }
}

function summarize(spec: TestSpec, rows: Parameters<TestDefinition['summarize']>[0]) {
  const n = rows.length;
  if (spec.scoring === 'avg') {
    const xs = rows.map((r) => r.value ?? 0);
    const avg = n === 0 ? 0 : xs.reduce((a, b) => a + b, 0) / n;
    return { score: round(avg, 1), scoreMax: null, metrics: { average: round(avg, 1), best: Math.max(...xs), low: Math.min(...xs), shots: n } };
  }
  const metrics: Record<string, number | null> = {};
  for (const b of spec.buttons) metrics[`count_${b.key}`] = count(rows, b.key);
  const successKeys = spec.buttons.filter((b) => b.kind === 'success').map((b) => b.key);
  const successes = count(rows, ...successKeys);
  const points = spec.buttons.reduce((t, b) => t + b.points * count(rows, b.key), 0);
  metrics.successes = successes;
  metrics.successPct = pct(successes, n);
  metrics.points = round(points);
  metrics.shots = n;
  return spec.scoring === 'cnt'
    ? { score: successes, scoreMax: n, metrics }
    : { score: round(points), scoreMax: null, metrics };
}

/** Build a playable definition from a coach's spec. */
export function defineTest(spec: TestSpec): TestDefinition {
  validateSpec(spec);
  const keys = spec.buttons.map((b) => b.key);
  const strike = spec.buttons.filter((b) => b.kind === 'strike').map((b) => b.key);
  const deck = spec.deck;
  return {
    key: spec.key,
    section: spec.section,
    version: spec.version,
    name: spec.name,
    scoredShots: spec.scoredShots,
    hasVoid: spec.hasVoid,
    shuffled: deck.type === 'list' ? deck.shuffle : false,
    modes: [],
    clubs: [],
    requiresWind: false,
    valueEntry: spec.scoring === 'avg' ? (spec.numRange ?? null) : null,
    deal({ random }) {
      const cards =
        deck.type === 'repeat'
          ? Array.from({ length: spec.scoredShots }, () => draft({ shotType: deck.label, club: deck.club ?? null }))
          : deck.cards.map((c) => draft({ shotType: c.label, club: c.club ?? null }));
      return deck.type === 'list' && deck.shuffle ? shuffle(random, cards) : cards;
    },
    results: () => keys,
    strikeResults: strike,
    summarize: (rows) => summarize(spec, rows),
    trendMetrics: ['score'],
  };
}
