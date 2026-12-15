// Trendlines and rolling averages (app/app-behavior.md §2, §10, §11).

import type { Session, Summary } from './types.ts';

export const TREND_SESSIONS = 5;

/** Sessions on the same trendline: same test, mode and club. */
export function trendKey(s: Pick<Session, 'testKey' | 'options'>): string {
  return [s.testKey, s.options.mode ?? '', s.options.club ?? ''].join('|');
}

function metricValue(summary: Summary, metric: string): number | null {
  return metric === 'score' ? summary.score : (summary.metrics[metric] ?? null);
}

/**
 * The summary-page trendline: the last 5 values, oldest first.
 * null until 5 sessions exist. `summaries` must be one trendKey, oldest first.
 */
export function trendline(summaries: Summary[], metric: string): number[] | null {
  const values = summaries.map((s) => metricValue(s, metric)).filter((v): v is number => v !== null);
  return values.length < TREND_SESSIONS ? null : values.slice(-TREND_SESSIONS);
}

/** Start-screen rolling average of the last 5 (or fewer, if fewer exist). */
export function rollingAverage(summaries: Summary[], metric: string): number | null {
  const values = summaries.map((s) => metricValue(s, metric)).filter((v): v is number => v !== null).slice(-TREND_SESSIONS);
  if (values.length === 0) return null;
  return Math.round((values.reduce((a, b) => a + b, 0) / values.length) * 100) / 100;
}

/** History: strike fail % across all ball-striking tests in the selection. */
export function strikeFailPct(summaries: Summary[]): number | null {
  let fails = 0;
  let shots = 0;
  for (const s of summaries) {
    const f = s.metrics.strikeFails;
    if (f === null || f === undefined) continue;
    fails += f;
    shots += s.metrics.shots ?? 0;
  }
  return shots === 0 ? null : Math.round((fails / shots) * 1000) / 10;
}

export interface Stats {
  /** Finalized sessions counted. */
  n: number;
  last: number | null;
  /** Average of the last 5 (or fewer). */
  avg5: number | null;
  best: number | null;
  /** avg5 minus the average of the 5 sessions before those; null with no earlier session. */
  delta: number | null;
}

const r2 = (x: number) => Math.round(x * 100) / 100;
const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;

/**
 * The numbers on the coach's Numbers tab and the player's start and summary screens.
 * `summaries` must be one trendKey, oldest first. `higherIsBetter` false for
 * metrics like foul % where a lower number is the better one.
 */
export function stats(summaries: Summary[], metric = 'score', higherIsBetter = true): Stats {
  const values = summaries.map((s) => metricValue(s, metric)).filter((v): v is number => v !== null);
  if (values.length === 0) return { n: 0, last: null, avg5: null, best: null, delta: null };
  const recent = values.slice(-TREND_SESSIONS);
  const earlier = values.slice(-2 * TREND_SESSIONS, -TREND_SESSIONS);
  return {
    n: values.length,
    last: values[values.length - 1] ?? null,
    avg5: r2(mean(recent)),
    best: higherIsBetter ? Math.max(...values) : Math.min(...values),
    delta: earlier.length === 0 ? null : r2(mean(recent) - mean(earlier)),
  };
}
