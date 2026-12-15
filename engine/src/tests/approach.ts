// Approach: Distance control, L/R dispersion, Shot shape.
// Docs: approach/distance-control-test.md, lr-dispersion-test.md, shot-shape-test.md

import { count, draft, pct, round, STRIKE, type TestDefinition } from '../definition.ts';
import { EngineError, type IronClub, type ScoredRow } from '../types.ts';
import { randInt, shuffle } from '../rng.ts';

export const IRONS: IronClub[] = ['9i', '8i', '7i', '6i', '5i', '4i'];

/** 3×3 grid used by L/R dispersion (distance mode) and Wedge Random 75–150. */
export const GRID = ['long_l', 'long', 'long_r', 'left', 'success', 'right', 'short_l', 'short', 'short_r'] as const;
const IN_WINDOW_ROW = ['left', 'success', 'right'];
const CENTRE_COLUMN = ['long', 'success', 'short'];

/** Grid breakdown shared with Wedge Random 75–150. */
export function gridMetrics(rows: ScoredRow[]) {
  const judged = rows.filter((r) => r.result !== STRIKE);
  return {
    distancePassPct: pct(count(judged, ...IN_WINDOW_ROW), judged.length),
    linePassPct: pct(count(judged, ...CENTRE_COLUMN), judged.length),
    long: count(judged, 'long_l', 'long', 'long_r'),
    short: count(judged, 'short_l', 'short', 'short_r'),
    left: count(judged, 'long_l', 'left', 'short_l'),
    right: count(judged, 'long_r', 'right', 'short_r'),
  };
}

// ---------------------------------------------------------------- distance control

export const approachDistance: TestDefinition = {
  key: 'approach_distance',
  section: 'approach',
  version: 1,
  name: 'Distance control',
  scoredShots: 12,
  hasVoid: true,
  shuffled: true,
  modes: [],
  clubs: [],
  requiresWind: false,
  valueEntry: null,
  deal({ targets, random }) {
    const cards = IRONS.flatMap((club) =>
      (['s1', 's2'] as const).map((slot) => {
        const speed = targets.distanceControl[club][slot];
        if (speed === null) throw new EngineError(`Set ${club} ${slot.toUpperCase()} in Settings first`);
        return draft({ shotType: slot, club, targetBallSpeed: speed, targetWindow: { lo: speed - 2, hi: speed + 2 } });
      }),
    );
    return shuffle(random, cards);
  },
  results: () => ['pass', 'fail', STRIKE],
  strikeResults: [STRIKE],
  summarize(rows) {
    const passes = count(rows, 'pass');
    const byClub = Object.fromEntries(
      IRONS.map((c) => {
        const mine = rows.filter((r) => r.card.club === c);
        return [`passPct_${c}`, pct(count(mine, 'pass'), mine.length)];
      }),
    );
    const s1 = rows.filter((r) => r.card.shotType === 's1');
    const s2 = rows.filter((r) => r.card.shotType === 's2');
    return {
      score: passes,
      scoreMax: rows.length,
      metrics: {
        passes,
        passPct: pct(passes, rows.length),
        passPct_s1: pct(count(s1, 'pass'), s1.length),
        passPct_s2: pct(count(s2, 'pass'), s2.length),
        ...byClub,
      },
    };
  },
  trendMetrics: ['score'],
};

// ---------------------------------------------------------------- L/R dispersion

export const approachLr: TestDefinition = {
  key: 'approach_lr',
  section: 'approach',
  version: 1,
  name: 'L/R dispersion',
  scoredShots: 12,
  hasVoid: true,
  shuffled: true,
  modes: ['distance', 'direction'],
  clubs: [],
  requiresWind: false,
  valueEntry: null,
  deal({ options, random }) {
    return Array.from({ length: 12 }, () => {
      const target = randInt(random, 150, 250);
      const carryHalf = target < 200 ? 5 : 7.5;
      const lineHalf = round(target * 0.05, 2);
      const window =
        options.mode === 'distance'
          ? { lo: target - carryHalf, hi: target + carryHalf, lineHalf }
          : { lo: target, hi: target, lineHalf };
      return draft({ shotType: 'random', targetCarry: target, targetWindow: window });
    });
  },
  results: (_card, options) => (options.mode === 'distance' ? [...GRID, STRIKE] : ['left', 'success', 'right', STRIKE]),
  strikeResults: [STRIKE],
  summarize(rows, options) {
    const successes = count(rows, 'success');
    const grid = gridMetrics(rows);
    return {
      score: successes,
      scoreMax: rows.length,
      metrics: {
        successes,
        successPct: pct(successes, rows.length),
        linePassPct: grid.linePassPct,
        left: grid.left,
        right: grid.right,
        ...(options.mode === 'distance'
          ? { carryPassPct: grid.distancePassPct, long: grid.long, short: grid.short }
          : {}),
      },
    };
  },
  trendMetrics: ['score'],
};

// ---------------------------------------------------------------- shot shape

export const approachShape: TestDefinition = {
  key: 'approach_shape',
  section: 'approach',
  version: 1,
  name: 'Shot shape',
  scoredShots: 10,
  hasVoid: true,
  shuffled: true,
  modes: ['monitor', 'visual'],
  clubs: [],
  requiresWind: false,
  valueEntry: null,
  deal({ random }) {
    // No club more than twice: draw 10 from a pool holding each club twice.
    const clubs = shuffle(random, IRONS.flatMap((c) => [c, c])).slice(0, 10);
    const curves = shuffle(random, ['draw', 'draw', 'draw', 'draw', 'draw', 'fade', 'fade', 'fade', 'fade', 'fade']);
    return clubs.map((club, i) => draft({ shotType: curves[i] as string, club }));
  },
  results: (_card, options) =>
    options.mode === 'monitor' ? ['pass', 'fail', STRIKE] : ['pass', 'fail_short_side', 'fail_curve', STRIKE],
  strikeResults: [STRIKE],
  summarize(rows, options) {
    const passes = count(rows, 'pass');
    const draws = rows.filter((r) => r.card.shotType === 'draw');
    const fades = rows.filter((r) => r.card.shotType === 'fade');
    return {
      score: passes,
      scoreMax: rows.length,
      metrics: {
        passes,
        passPct: pct(passes, rows.length),
        passPct_draw: pct(count(draws, 'pass'), draws.length),
        passPct_fade: pct(count(fades, 'pass'), fades.length),
        ...(options.mode === 'visual'
          ? { failShortSide: count(rows, 'fail_short_side'), failCurve: count(rows, 'fail_curve') }
          : {}),
      },
    };
  },
  trendMetrics: ['score'],
};
