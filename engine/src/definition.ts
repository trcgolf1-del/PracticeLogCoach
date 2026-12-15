import type { Card, CardDraft, PlayerTargets, ScoredRow, Section, SessionOptions, TestKey } from './types.ts';

export interface DealContext {
  options: SessionOptions;
  targets: PlayerTargets;
  random: () => number;
}

export interface SummaryParts {
  score: number;
  scoreMax: number | null;
  metrics: Record<string, number | null>;
}

/** Everything the engine needs to run one test. One per test doc. */
export interface TestDefinition {
  key: TestKey;
  section: Section;
  version: number;
  name: string;
  /** Scored shots per session (always reached: voids are re-dealt). */
  scoredShots: number;
  hasVoid: boolean;
  /** false only for the speed test, which keeps hit order. */
  shuffled: boolean;
  /** Modes offered on the start screen; empty if the test has one mode. */
  modes: readonly string[];
  /** Clubs offered on the start screen; empty if clubs vary per card. */
  clubs: readonly string[];
  /** Driving Test 2: wind speed and direction must be set before Start. */
  requiresWind: boolean;
  /** Speed test: the shot is a number from a wheel, not a button. */
  valueEntry: { min: number; max: number } | null;
  /** Deal the deck, already in play order. */
  deal(ctx: DealContext): CardDraft[];
  /** The result buttons for this card. Never includes Void. */
  results(card: Card, options: SessionOptions): readonly string[];
  /** Results that count as a strike fail (for the History strike fail %). */
  strikeResults: readonly string[];
  summarize(rows: ScoredRow[], options: SessionOptions): SummaryParts;
  /** Metric keys shown as trendlines on the summary. */
  trendMetrics: readonly string[];
}

export const STRIKE = 'fail_strike';

export function draft(partial: Partial<CardDraft> & { shotType: string }): CardDraft {
  return {
    club: null,
    targetBallSpeed: null,
    targetCarry: null,
    targetWindow: null,
    puttDistanceFt: null,
    ...partial,
  };
}

export function count(rows: ScoredRow[], ...results: string[]): number {
  return rows.filter((r) => r.result !== null && results.includes(r.result)).length;
}

/** Percentage 0–100, rounded to 0.1. null when there is nothing to divide by. */
export function pct(n: number, d: number): number | null {
  return d === 0 ? null : Math.round((n / d) * 1000) / 10;
}

export function round(x: number, places = 2): number {
  const f = 10 ** places;
  return Math.round(x * f) / f;
}
