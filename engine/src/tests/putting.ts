// Putting: Short (3–10 ft), Medium (11–25 ft), Lag (31–70 ft).
// Docs: putting/short-putting-test.md, medium-putting-test.md, lag-putting-test.md
// No Void on any putting test.

import { count, draft, pct, round, type TestDefinition } from '../definition.ts';
import { randInt, shuffle } from '../rng.ts';

/** PGA Tour make % by foot. 3–10 ft from the tour table; 11–25 ft from the fitted curve. */
export const TOUR_MAKE_PCT: Record<number, number> = {
  3: 99.4, 4: 91.4, 5: 80.7, 6: 70.2, 7: 60.6, 8: 52.9, 9: 46.4, 10: 41.3,
  11: 37.0, 12: 32.9, 13: 29.3, 14: 26.3, 15: 23.6, 16: 21.3, 17: 19.3, 18: 17.5,
  19: 16.0, 20: 14.6, 21: 13.4, 22: 12.3, 23: 11.4, 24: 10.5, 25: 9.7,
};

/** Tour expected makes for a set of putt distances. */
export function tourExpectedMakes(distancesFt: number[]): number {
  return distancesFt.reduce((t, d) => t + (TOUR_MAKE_PCT[d] ?? 0) / 100, 0);
}

const base = {
  section: 'putting',
  version: 1,
  hasVoid: false,
  shuffled: true,
  modes: [],
  clubs: [],
  requiresWind: false,
  valueEntry: null,
  strikeResults: [],
} as const;

function strokesGained(rows: { card: { puttDistanceFt: number | null }; result: string | null }[]) {
  const makes = rows.filter((r) => r.result === 'make').length;
  const expected = tourExpectedMakes(rows.map((r) => r.card.puttDistanceFt ?? 0));
  return {
    score: round(makes - expected),
    scoreMax: null,
    metrics: { makes, putts: rows.length, makePct: pct(makes, rows.length), tourExpected: round(expected), strokesGained: round(makes - expected) },
  };
}

export const SHORT_DISTANCES = [3, 4, 5, 6, 7, 8, 9, 10];

export const puttingShort: TestDefinition = {
  ...base,
  key: 'putting_short',
  name: 'Short putting',
  scoredShots: 16,
  deal: ({ random }) =>
    shuffle(random, SHORT_DISTANCES.flatMap((d) => [d, d])).map((d) => draft({ shotType: 'putt', puttDistanceFt: d })),
  results: () => ['make', 'miss'],
  summarize: (rows) => strokesGained(rows),
  trendMetrics: ['strokesGained'],
};

export const MEDIUM_BANDS: [number, number][] = [[11, 13], [14, 16], [17, 19], [20, 22], [23, 25]];

export const puttingMedium: TestDefinition = {
  ...base,
  key: 'putting_medium',
  name: 'Medium putting',
  scoredShots: 10,
  deal: ({ random }) =>
    shuffle(random, MEDIUM_BANDS.flatMap(([lo, hi]) => [randInt(random, lo, hi), randInt(random, lo, hi)])).map((d) =>
      draft({ shotType: 'putt', puttDistanceFt: d }),
    ),
  results: () => ['make', 'miss'],
  // Expected makes come from this session's own draw (medium-putting-test.md §4).
  summarize: (rows) => strokesGained(rows),
  trendMetrics: ['strokesGained'],
};

export const LAG_BUCKETS: [number, number][] = [[31, 35], [36, 40], [41, 45], [46, 50], [51, 55], [56, 60], [61, 65], [66, 70]];
export const LAG_POINTS: Record<string, number> = { inside_3: 1, '3_to_6': 0, outside_6: -2 };

export const puttingLag: TestDefinition = {
  ...base,
  key: 'putting_lag',
  name: 'Lag putting',
  scoredShots: 8,
  deal: ({ random }) =>
    shuffle(random, LAG_BUCKETS.map(([lo, hi]) => randInt(random, lo, hi))).map((d) => draft({ shotType: 'putt', puttDistanceFt: d })),
  results: () => ['inside_3', '3_to_6', 'outside_6'],
  summarize(rows) {
    const lagScore = rows.reduce((t, r) => t + (LAG_POINTS[r.result ?? ''] ?? 0), 0);
    return {
      score: lagScore,
      scoreMax: null,
      metrics: {
        lagScore,
        inside3: count(rows, 'inside_3'),
        between3And6: count(rows, '3_to_6'),
        outside6: count(rows, 'outside_6'),
      },
    };
  },
  trendMetrics: ['lagScore'],
};
