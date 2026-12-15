// Driving: Test 1 (launch monitor), Test 2 (visual range), Speed test.
// Docs: driving/scoring.md, test-1-launch-monitor.md, test-2-visual.md, speed-test.md

import { count, draft, pct, round, type TestDefinition } from '../definition.ts';
import type { ScoredRow } from '../types.ts';

export const DRIVING_RESULTS = ['fairway', 'miss_l', 'miss_r', 'foul_l', 'foul_r'] as const;
const POINTS: Record<string, number> = { fairway: 1, miss_l: 0, miss_r: 0, foul_l: -2, foul_r: -2 };
const SET_SIZE = 7;

/** The button a carry offline (yd, right positive) maps to. Reference only: the player taps. */
export function drivingButtonFromOffline(offline: number): (typeof DRIVING_RESULTS)[number] {
  const a = Math.abs(offline);
  if (a <= 15) return 'fairway';
  if (a <= 30) return offline < 0 ? 'miss_l' : 'miss_r';
  return offline < 0 ? 'foul_l' : 'foul_r';
}

function summarizeDispersion(rows: ScoredRow[]) {
  const n = rows.length;
  const fairways = count(rows, 'fairway');
  const misses = count(rows, 'miss_l', 'miss_r');
  const fouls = count(rows, 'foul_l', 'foul_r');
  const points = rows.reduce((t, r) => t + (POINTS[r.result ?? ''] ?? 0), 0);
  return {
    score: fairways,
    scoreMax: n,
    metrics: {
      fairways,
      misses,
      fouls,
      fairwayPct: pct(fairways, n),
      missPct: pct(misses, n),
      foulPct: pct(fouls, n),
      left: count(rows, 'miss_l', 'foul_l'),
      right: count(rows, 'miss_r', 'foul_r'),
      foulsLeft: count(rows, 'foul_l'),
      foulsRight: count(rows, 'foul_r'),
      /** Analysis only; not shown in the app (scoring.md §1). */
      ppd: n === 0 ? null : round(points / n),
    },
  };
}

const dispersionBase = {
  section: 'driving',
  version: 1,
  scoredShots: SET_SIZE,
  hasVoid: true,
  shuffled: true,
  modes: [],
  clubs: ['driver', '3-wood'],
  valueEntry: null,
  deal: () => Array.from({ length: SET_SIZE }, () => draft({ shotType: 'stock' })),
  results: () => DRIVING_RESULTS,
  strikeResults: [],
  summarize: summarizeDispersion,
  trendMetrics: ['fairwayPct', 'foulPct'],
} as const;

export const drivingT1: TestDefinition = {
  ...dispersionBase,
  key: 'driving_t1',
  name: 'Foresight test',
  requiresWind: false,
};

export const drivingT2: TestDefinition = {
  ...dispersionBase,
  key: 'driving_t2',
  name: 'Visual test',
  requiresWind: true,
};

const SPEED_BALLS = 10;

const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;

export const drivingSpeed: TestDefinition = {
  key: 'driving_speed',
  section: 'driving',
  version: 1,
  name: 'Speed test',
  scoredShots: SPEED_BALLS,
  hasVoid: true,
  shuffled: false,
  modes: [],
  clubs: [],
  requiresWind: false,
  valueEntry: { min: 170, max: 200 },
  deal: () => Array.from({ length: SPEED_BALLS }, () => draft({ shotType: 'speed', club: 'driver' })),
  results: () => [],
  strikeResults: [],
  summarize(rows) {
    // Rows arrive in hit order (re-dealt voids go to the back and are hit last).
    const speeds = rows.map((r) => r.value ?? 0);
    const top3 = [...speeds].sort((a, b) => b - a).slice(0, 3);
    const ceiling = round(mean(top3), 1);
    return {
      score: ceiling,
      scoreMax: null,
      metrics: {
        ceiling,
        peak: Math.max(...speeds),
        average: round(mean(speeds), 1),
        fade: round(mean(speeds.slice(5)) - mean(speeds.slice(0, 5)), 1),
      },
    };
  },
  trendMetrics: ['ceiling'],
};
