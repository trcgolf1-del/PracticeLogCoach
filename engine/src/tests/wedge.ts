// Wedges: Core numbers, Core + randoms, Overlaps, Random 75–150.
// Docs: wedge/core-numbers-test.md, core-plus-randoms-test.md, overlaps-test.md, random-75-150-test.md

import { count, draft, pct, round, STRIKE, type TestDefinition } from '../definition.ts';
import type { Card, CardDraft, OverlapClub, PlayerTargets, ScoredRow, Wedge } from '../types.ts';
import { randInt, shuffle } from '../rng.ts';
import { GRID, gridMetrics } from './approach.ts';

export const WEDGES: Wedge[] = ['LW', 'SW', 'GW', 'PW'];
export const OVERLAP_CLUBS: OverlapClub[] = ['9i', 'PW', 'GW', 'SW'];

const SPEED_RESULTS = ['pass', 'fail_low', 'fail_high', STRIKE];
const CARRY_RESULTS = ['pass', 'fail_short', 'fail_long', STRIKE];

function coreCard(targets: PlayerTargets, w: Wedge): CardDraft {
  const speed = targets.wedgeCoreSpeed[w];
  return draft({ shotType: 'core', club: w, targetBallSpeed: speed, targetWindow: { lo: speed - 1, hi: speed + 1 } });
}

function randomCarryCard(club: string, min: number, max: number, half: number, random: () => number): CardDraft {
  const carry = randInt(random, min, max);
  return draft({ shotType: 'random', club, targetCarry: carry, targetWindow: { lo: carry - half, hi: carry + half } });
}

/** Pass rate for one shot type. */
function typePct(rows: ScoredRow[], type: string): number | null {
  const mine = rows.filter((r) => r.card.shotType === type);
  return pct(count(mine, 'pass'), mine.length);
}

function byClub(rows: ScoredRow[], clubs: string[], type?: string): Record<string, number | null> {
  return Object.fromEntries(
    clubs.map((c) => {
      const mine = rows.filter((r) => r.card.club === c && (type === undefined || r.card.shotType === type));
      return [`passPct_${type ? `${type}_` : ''}${c}`, pct(count(mine, 'pass'), mine.length)];
    }),
  );
}

const base = {
  section: 'wedge',
  version: 1,
  hasVoid: true,
  shuffled: true,
  modes: [],
  clubs: [],
  requiresWind: false,
  valueEntry: null,
  strikeResults: [STRIKE],
  trendMetrics: ['score'],
} as const;

// ---------------------------------------------------------------- Test 1

export const wedgeCore: TestDefinition = {
  ...base,
  key: 'wedge_core',
  name: 'Core numbers',
  scoredShots: 8,
  deal: ({ targets, random }) => shuffle(random, WEDGES.flatMap((w) => [coreCard(targets, w), coreCard(targets, w)])),
  results: () => SPEED_RESULTS,
  summarize(rows) {
    const passes = count(rows, 'pass');
    return {
      score: passes,
      scoreMax: rows.length,
      metrics: {
        passes,
        passPct: pct(passes, rows.length),
        failLow: count(rows, 'fail_low'),
        failHigh: count(rows, 'fail_high'),
        ...byClub(rows, WEDGES),
      },
    };
  },
};

// ---------------------------------------------------------------- Test 2

export const wedgeCoreRandom: TestDefinition = {
  ...base,
  key: 'wedge_core_random',
  name: 'Core numbers + randoms',
  scoredShots: 16,
  deal({ targets, random }) {
    const cards = WEDGES.flatMap((w) => {
      const r = targets.wedgeRandomRange[w];
      return [
        coreCard(targets, w),
        coreCard(targets, w),
        randomCarryCard(w, r.min, r.max, 4, random),
        randomCarryCard(w, r.min, r.max, 4, random),
      ];
    });
    return shuffle(random, cards);
  },
  results: (card) => (card.shotType === 'core' ? SPEED_RESULTS : CARRY_RESULTS),
  summarize(rows) {
    const core = rows.filter((r) => r.card.shotType === 'core');
    const rand = rows.filter((r) => r.card.shotType === 'random');
    const corePct = typePct(rows, 'core');
    const randomPct = typePct(rows, 'random');
    return {
      score: count(rows, 'pass'),
      scoreMax: rows.length,
      metrics: {
        corePasses: count(core, 'pass'),
        randomPasses: count(rand, 'pass'),
        corePassPct: corePct,
        randomPassPct: randomPct,
        coreMinusRandomPct: corePct === null || randomPct === null ? null : round(corePct - randomPct, 1),
        failLow: count(core, 'fail_low'),
        failHigh: count(core, 'fail_high'),
        failShort: count(rand, 'fail_short'),
        failLong: count(rand, 'fail_long'),
        ...byClub(rows, WEDGES, 'core'),
        ...byClub(rows, WEDGES, 'random'),
      },
    };
  },
};

// ---------------------------------------------------------------- Test 3

/** Random overlap range: from the next club's overlap carry up to 1 yd under this club's. SW starts at 75. */
export function overlapRandomRange(targets: PlayerTargets, club: OverlapClub): { min: number; max: number } {
  const i = OVERLAP_CLUBS.indexOf(club);
  const next = OVERLAP_CLUBS[i + 1];
  return { min: next ? targets.overlapCarry[next] : 75, max: targets.overlapCarry[club] - 1 };
}

function standardOverlapCard(targets: PlayerTargets, club: OverlapClub): CardDraft {
  const speed = targets.overlapSpeed[club];
  if (speed !== null) {
    return draft({ shotType: 'standard_overlap', club, targetBallSpeed: speed, targetWindow: { lo: speed - 1, hi: speed + 1 } });
  }
  const carry = targets.overlapCarry[club];
  return draft({ shotType: 'standard_overlap', club, targetCarry: carry, targetWindow: { lo: carry - 2, hi: carry + 2 } });
}

/** Standard overlap shots are scored on ball speed once that club has one set, otherwise on carry. */
function overlapPhase(card: Card): 'speed' | 'carry' {
  return card.targetBallSpeed !== null ? 'speed' : 'carry';
}

export const wedgeOverlaps: TestDefinition = {
  ...base,
  key: 'wedge_overlaps',
  name: 'Overlaps',
  scoredShots: 8,
  deal({ targets, random }) {
    const cards = OVERLAP_CLUBS.flatMap((club) => {
      const r = overlapRandomRange(targets, club);
      return [standardOverlapCard(targets, club), randomCarryCard(club, r.min, r.max, 5, random)];
    });
    return shuffle(random, cards);
  },
  results: (card) => (card.shotType === 'standard_overlap' && overlapPhase(card) === 'speed' ? SPEED_RESULTS : CARRY_RESULTS),
  summarize(rows) {
    const std = rows.filter((r) => r.card.shotType === 'standard_overlap');
    const rand = rows.filter((r) => r.card.shotType === 'random');
    const stdPct = typePct(rows, 'standard_overlap');
    const randomPct = typePct(rows, 'random');
    return {
      score: count(rows, 'pass'),
      scoreMax: rows.length,
      metrics: {
        standardPasses: count(std, 'pass'),
        randomPasses: count(rand, 'pass'),
        standardPassPct: stdPct,
        randomPassPct: randomPct,
        standardMinusRandomPct: stdPct === null || randomPct === null ? null : round(stdPct - randomPct, 1),
        failShort: count(rows, 'fail_short'),
        failLong: count(rows, 'fail_long'),
        failLow: count(rows, 'fail_low'),
        failHigh: count(rows, 'fail_high'),
        ...byClub(rows, OVERLAP_CLUBS, 'standard_overlap'),
        ...byClub(rows, OVERLAP_CLUBS, 'random'),
      },
    };
  },
};

// ---------------------------------------------------------------- Test 4

export const wedgeRandom75150: TestDefinition = {
  ...base,
  key: 'wedge_random_75_150',
  name: 'Random 75–150',
  scoredShots: 20,
  strikeResults: [],
  deal: ({ random }) =>
    Array.from({ length: 20 }, () => {
      const target = randInt(random, 75, 150);
      const half = round(target * 0.05, 2);
      return draft({ shotType: 'random', targetCarry: target, targetWindow: { lo: target - half, hi: target + half, lineHalf: half } });
    }),
  results: () => GRID,
  summarize(rows) {
    const passes = count(rows, 'success');
    const band = (lo: number, hi: number) => {
      const mine = rows.filter((r) => (r.card.targetCarry ?? 0) >= lo && (r.card.targetCarry ?? 0) <= hi);
      return pct(count(mine, 'success'), mine.length);
    };
    return {
      score: passes,
      scoreMax: rows.length,
      metrics: {
        passes,
        passPct: pct(passes, rows.length),
        ...gridMetrics(rows),
        passPct_75_100: band(75, 100),
        passPct_101_125: band(101, 125),
        passPct_126_150: band(126, 150),
      },
    };
  },
};
