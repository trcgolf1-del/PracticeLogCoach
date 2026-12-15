// Each test's deal and summary, checked against the worked numbers in its doc.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_TARGETS,
  drivingButtonFromOffline,
  finalize,
  overlapRandomRange,
  resultsFor,
  rollingAverage,
  scoredRows,
  startSession,
  strikeFailPct,
  tourExpectedMakes,
  trendline,
  type PlayerTargets,
  type Summary,
} from '../src/index.ts';
import { seededRandom } from '../src/rng.ts';
import { LAG_BUCKETS, MEDIUM_BANDS, SHORT_DISTANCES } from '../src/tests/putting.ts';
import { playAll, testEnv } from './helpers.ts';

const none = { timerSeconds: null };

const withS1S2: PlayerTargets = {
  ...DEFAULT_TARGETS,
  distanceControl: {
    '9i': { s1: 98, s2: 104 },
    '8i': { s1: 102, s2: 108 },
    '7i': { s1: 106, s2: 112 },
    '6i': { s1: 110, s2: 116 },
    '5i': { s1: 114, s2: 120 },
    '4i': { s1: 118, s2: 124 },
  },
};

// ---------------------------------------------------------------- driving

test('driving: worked example in test-1-launch-monitor.md §5', () => {
  // Carry offline of the seven synthetic shots.
  const offline = [-6.1, 3.9, -16.5, -38.2, -32.5, 4.1, -2.3];
  const buttons = offline.map(drivingButtonFromOffline);
  assert.deepEqual(buttons, ['fairway', 'fairway', 'miss_l', 'foul_l', 'foul_l', 'fairway', 'fairway']);
  const env = testEnv();
  let s = startSession('driving_t1', { club: 'driver', timerSeconds: null }, DEFAULT_TARGETS, env);
  s = playAll(s, env, (_c, i) => ({ result: buttons[i]! }));
  const { summary } = finalize(s, env);
  assert.equal(summary.metrics.fairwayPct, 57.1);
  assert.equal(summary.metrics.foulPct, 28.6);
  assert.equal(summary.metrics.ppd, 0);
  assert.equal(summary.metrics.foulsLeft, 2);
});

test('driving: band edges (scoring.md §1)', () => {
  assert.equal(drivingButtonFromOffline(15), 'fairway');
  assert.equal(drivingButtonFromOffline(15.1), 'miss_r');
  assert.equal(drivingButtonFromOffline(-30), 'miss_l');
  assert.equal(drivingButtonFromOffline(30.1), 'foul_r');
});

test('speed test: ceiling, peak, average, fade; order kept', () => {
  const env = testEnv();
  let s = startSession('driving_speed', none, DEFAULT_TARGETS, env);
  const speeds = [180, 182, 181, 184, 183, 179, 180, 178, 181, 177];
  s = playAll(s, env, (_c, i) => ({ value: speeds[i]! }));
  const { summary } = finalize(s, env);
  assert.equal(summary.metrics.ceiling, 183); // (184 + 183 + 182) / 3
  assert.equal(summary.metrics.peak, 184);
  assert.equal(summary.metrics.average, 180.5);
  assert.equal(summary.metrics.fade, -3); // balls 6–10 average 179.0, balls 1–5 average 182.0
  assert.equal(summary.score, 183);
});

test('speed test: wheel is whole mph 170–200', async () => {
  const { tap } = await import('../src/session.ts');
  const env = testEnv();
  const s = startSession('driving_speed', none, DEFAULT_TARGETS, env);
  assert.throws(() => tap(s, { value: 169 }, env), /170 to 200/);
  assert.throws(() => tap(s, { value: 180.5 }, env), /whole number/);
  assert.throws(() => tap(s, { result: 'pass' }, env), /wheel/);
});

// ---------------------------------------------------------------- approach

test('distance control: 12 cards, every club × S1/S2 once, ±2 mph window', () => {
  const s = startSession('approach_distance', none, withS1S2, testEnv());
  const combos = s.cards.map((c) => `${c.club}-${c.shotType}`).sort();
  assert.equal(new Set(combos).size, 12);
  const sixS2 = s.cards.find((c) => c.club === '6i' && c.shotType === 's2')!;
  assert.deepEqual(sixS2.targetWindow, { lo: 114, hi: 118 });
  assert.throws(() => startSession('approach_distance', none, DEFAULT_TARGETS, testEnv()), /Settings/);
});

test('distance control: strike fail counts as a fail and feeds strike fail %', () => {
  const env = testEnv();
  let s = startSession('approach_distance', none, withS1S2, env);
  s = playAll(s, env, (_c, i) => ({ result: i < 8 ? 'pass' : i < 10 ? 'fail' : 'fail_strike' }));
  const { summary } = finalize(s, env);
  assert.equal(summary.score, 8);
  assert.equal(summary.scoreMax, 12);
  assert.equal(summary.metrics.strikeFails, 2);
  assert.equal(strikeFailPct([summary]), 16.7);
});

test('L/R dispersion: windows by target (lr-dispersion-test.md §2–3)', () => {
  const s = startSession('approach_lr', { mode: 'distance', timerSeconds: null }, DEFAULT_TARGETS, testEnv(3));
  for (const c of s.cards) {
    const t = c.targetCarry!;
    assert.ok(t >= 150 && t <= 250);
    const half = t < 200 ? 5 : 7.5;
    assert.deepEqual(c.targetWindow, { lo: t - half, hi: t + half, lineHalf: Math.round(t * 5) / 100 });
  }
  assert.equal(resultsFor(s, s.cards[0]!).length, 10); // 3×3 grid + Fail (strike)
  const d = startSession('approach_lr', { mode: 'direction', timerSeconds: null }, DEFAULT_TARGETS, testEnv(3));
  assert.deepEqual(resultsFor(d, d.cards[0]!), ['left', 'success', 'right', 'fail_strike']);
});

test('L/R dispersion: grid splits carry and line', () => {
  const env = testEnv();
  let s = startSession('approach_lr', { mode: 'distance', timerSeconds: null }, DEFAULT_TARGETS, env);
  const taps = ['success', 'success', 'success', 'success', 'success', 'long_l', 'short', 'left', 'right', 'short_r', 'long', 'fail_strike'];
  s = playAll(s, env, (_c, i) => ({ result: taps[i]! }));
  const { summary } = finalize(s, env);
  assert.equal(summary.score, 5);
  assert.equal(summary.metrics.carryPassPct, 63.6); // 7 of 11 judged shots in the carry window
  assert.equal(summary.metrics.linePassPct, 63.6); // 7 of 11 in the line band
  assert.equal(summary.metrics.long, 2);
  assert.equal(summary.metrics.short, 2);
});

test('shot shape: 10 cards, 5 draws and 5 fades, no club more than twice', () => {
  for (let seed = 1; seed <= 50; seed++) {
    const s = startSession('approach_shape', { mode: 'visual', timerSeconds: null }, DEFAULT_TARGETS, testEnv(seed));
    assert.equal(s.cards.filter((c) => c.shotType === 'draw').length, 5);
    const perClub = new Map<string, number>();
    for (const c of s.cards) perClub.set(c.club!, (perClub.get(c.club!) ?? 0) + 1);
    assert.ok([...perClub.values()].every((n) => n <= 2));
  }
});

// ---------------------------------------------------------------- wedges

test('wedge core: each wedge twice at its core speed ±1', () => {
  const s = startSession('wedge_core', none, DEFAULT_TARGETS, testEnv());
  const gw = s.cards.filter((c) => c.club === 'GW');
  assert.equal(gw.length, 2);
  assert.deepEqual(gw[0]!.targetWindow, { lo: 98, hi: 100 });
});

test('wedge core + randoms: 8 core, 8 random in range, ±4 yd', () => {
  const s = startSession('wedge_core_random', none, DEFAULT_TARGETS, testEnv(5));
  const rand = s.cards.filter((c) => c.shotType === 'random');
  assert.equal(rand.length, 8);
  for (const c of rand) {
    const r = DEFAULT_TARGETS.wedgeRandomRange[c.club as 'LW'];
    assert.ok(c.targetCarry! >= r.min && c.targetCarry! <= r.max);
    assert.equal(c.targetWindow!.hi - c.targetWindow!.lo, 8);
  }
  assert.deepEqual(resultsFor(s, rand[0]!), ['pass', 'fail_short', 'fail_long', 'fail_strike']);
});

test('overlaps: random ranges match the doc and cover 75–140 with no gaps', () => {
  assert.deepEqual(overlapRandomRange(DEFAULT_TARGETS, '9i'), { min: 120, max: 139 });
  assert.deepEqual(overlapRandomRange(DEFAULT_TARGETS, 'PW'), { min: 105, max: 119 });
  assert.deepEqual(overlapRandomRange(DEFAULT_TARGETS, 'GW'), { min: 90, max: 104 });
  assert.deepEqual(overlapRandomRange(DEFAULT_TARGETS, 'SW'), { min: 75, max: 89 });
});

test('overlaps: carry phase ±2 until a ball speed is set, then ±1 mph', () => {
  const s = startSession('wedge_overlaps', none, DEFAULT_TARGETS, testEnv());
  const std9 = s.cards.find((c) => c.club === '9i' && c.shotType === 'standard_overlap')!;
  assert.deepEqual(std9.targetWindow, { lo: 138, hi: 142 });
  assert.deepEqual(resultsFor(s, std9), ['pass', 'fail_short', 'fail_long', 'fail_strike']);
  const withSpeed = { ...DEFAULT_TARGETS, overlapSpeed: { ...DEFAULT_TARGETS.overlapSpeed, '9i': 112 } };
  const t = startSession('wedge_overlaps', none, withSpeed, testEnv());
  const fast = t.cards.find((c) => c.club === '9i' && c.shotType === 'standard_overlap')!;
  assert.deepEqual(fast.targetWindow, { lo: 111, hi: 113 });
  assert.deepEqual(resultsFor(t, fast), ['pass', 'fail_low', 'fail_high', 'fail_strike']);
});

test('random 75–150: ±5% windows, grid buttons, no strike button', () => {
  const s = startSession('wedge_random_75_150', none, DEFAULT_TARGETS, testEnv(9));
  assert.equal(s.cards.length, 20);
  const c = s.cards[0]!;
  assert.equal(c.targetWindow!.lineHalf, Math.round(c.targetCarry! * 5) / 100);
  assert.ok(!resultsFor(s, c).includes('fail_strike'));
});

// ---------------------------------------------------------------- putting

test('short putting: tour expectation is 10.86 (short-putting-test.md §4)', () => {
  assert.equal(Math.round(tourExpectedMakes(SHORT_DISTANCES.flatMap((d) => [d, d])) * 100) / 100, 10.86);
  const env = testEnv();
  let s = startSession('putting_short', none, DEFAULT_TARGETS, env);
  s = playAll(s, env, (c) => ({ result: c.puttDistanceFt! <= 6 ? 'make' : 'miss' }));
  const { summary } = finalize(s, env);
  assert.equal(summary.metrics.makes, 8);
  assert.equal(summary.score, -2.86);
});

test('medium putting: stratified draw holds expectation at 1.96 ± 0.06', () => {
  const random = seededRandom(11);
  const values: number[] = [];
  for (let i = 0; i < 2000; i++) {
    const s = startSession('putting_medium', none, DEFAULT_TARGETS, { ...testEnv(), random });
    const d = s.cards.map((c) => c.puttDistanceFt!);
    MEDIUM_BANDS.forEach(([lo, hi]) => assert.equal(d.filter((x) => x >= lo && x <= hi).length, 2));
    values.push(tourExpectedMakes(d));
  }
  const mean = values.reduce((a, b) => a + b, 0) / values.length;
  const sd = Math.sqrt(values.reduce((a, b) => a + (b - mean) ** 2, 0) / values.length);
  assert.ok(Math.abs(mean - 1.96) < 0.01, `mean ${mean}`);
  assert.ok(sd <= 0.06, `sd ${sd}`);
});

test('medium putting: strokes gained uses the session draw', () => {
  const env = testEnv(4);
  let s = startSession('putting_medium', none, DEFAULT_TARGETS, env);
  s = playAll(s, env, (_c, i) => ({ result: i < 2 ? 'make' : 'miss' }));
  const expected = tourExpectedMakes(s.cards.map((c) => c.puttDistanceFt!));
  const { summary } = finalize(s, env);
  assert.equal(summary.score, Math.round((2 - expected) * 100) / 100);
});

test('lag putting: one per bucket; the model gives +0.08 at 8% and −2.95 at 10%', () => {
  const s = startSession('putting_lag', none, DEFAULT_TARGETS, testEnv());
  const d = s.cards.map((c) => c.puttDistanceFt!);
  LAG_BUCKETS.forEach(([lo, hi]) => assert.equal(d.filter((x) => x >= lo && x <= hi).length, 1));

  // Rayleigh proximity model from lag-putting-test.md §7, at bucket midpoints.
  const expected = (p: number) =>
    LAG_BUCKETS.reduce((t, [lo, hi]) => {
      const sigma = (p * (lo + hi)) / 2 / Math.sqrt(Math.PI / 2);
      const inside = 1 - Math.exp(-9 / (2 * sigma ** 2));
      const outside = Math.exp(-36 / (2 * sigma ** 2));
      return t + inside - 2 * outside;
    }, 0);
  assert.equal(Math.round(expected(0.08) * 100) / 100, 0.08);
  assert.equal(Math.round(expected(0.1) * 100) / 100, -2.95);
});

test('lag putting: +1 / 0 / −2 scoring', () => {
  const env = testEnv();
  let s = startSession('putting_lag', none, DEFAULT_TARGETS, env);
  const taps = ['inside_3', 'inside_3', 'inside_3', '3_to_6', '3_to_6', '3_to_6', 'outside_6', 'outside_6'];
  s = playAll(s, env, (_c, i) => ({ result: taps[i]! }));
  assert.equal(finalize(s, env).summary.metrics.lagScore, -1);
});

// ---------------------------------------------------------------- trendlines

test('trendline appears after 5 sessions and shows the last 5', () => {
  const mk = (score: number): Summary => ({ sessionId: String(score), testKey: 'wedge_core', engineVersion: 'x', score, scoreMax: 8, metrics: {} });
  const four = [5, 6, 4, 7].map(mk);
  assert.equal(trendline(four, 'score'), null);
  assert.equal(rollingAverage(four, 'score'), 5.5);
  const six = [5, 6, 4, 7, 6, 8].map(mk);
  assert.deepEqual(trendline(six, 'score'), [6, 4, 7, 6, 8]);
  assert.equal(rollingAverage(six, 'score'), 6.2);
});

test('rows keep their frozen targets', () => {
  const env = testEnv();
  let s = startSession('wedge_core', none, DEFAULT_TARGETS, env);
  s = playAll(s, env, () => ({ result: 'pass' }));
  assert.ok(scoredRows(s).every((r) => r.card.targetBallSpeed !== null));
});
