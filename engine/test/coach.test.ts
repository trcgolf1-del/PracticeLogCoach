import { test } from 'node:test';
import assert from 'node:assert/strict';
import { defineTest, finalize, getTest, registerTest, startSession, stats, tap, voidShot, DEFAULT_TARGETS, type Summary, type TestSpec } from '../src/index.ts';
import { playAll, testEnv } from './helpers.ts';

const wedgeSpec: TestSpec = {
  key: 'coach_ladder_50_100',
  version: 1,
  name: 'Ladder 50 to 100',
  section: 'wedge',
  scoredShots: 6,
  hasVoid: true,
  scoring: 'cnt',
  deck: { type: 'list', shuffle: true, cards: [50, 60, 70, 80, 90, 100].map((y) => ({ label: `${y} yd`, club: 'SW' })) },
  buttons: [
    { key: 'pass', label: 'Pass', points: 1, kind: 'success' },
    { key: 'fail', label: 'Fail', points: 0, kind: 'miss' },
    { key: 'fail_strike', label: 'Fail (strike)', points: 0, kind: 'strike' },
  ],
};
const opts = { timerSeconds: null };
const sum = (testKey: string, score: number): Summary => ({ sessionId: 's', testKey: testKey as never, engineVersion: 't', score, scoreMax: null, metrics: {} });

test('coach test: count scoring, strike fails, void re-deals', () => {
  registerTest(defineTest(wedgeSpec));
  const env = testEnv(3);
  let s = startSession('coach_ladder_50_100', opts, DEFAULT_TARGETS, env);
  assert.equal(s.cards.length, 6);
  s = voidShot(s, env);
  const picks = ['pass', 'pass', 'fail', 'pass', 'fail_strike', 'pass'];
  s = playAll(s, env, (_c, i) => ({ result: picks[i] as string }));
  const { summary } = finalize(s, env);
  assert.equal(summary.score, 4);
  assert.equal(summary.scoreMax, 6);
  assert.equal(summary.metrics.count_fail_strike, 1);
  assert.equal(summary.metrics.strikeFails, 1);
});

test('coach test: points scoring and number scoring', () => {
  const pts = defineTest({ ...wedgeSpec, key: 'coach_pts', scoring: 'pts', hasVoid: false, deck: { type: 'repeat', label: '7i 150' }, buttons: [
    { key: 'pin', label: 'Inside 10 ft', points: 3, kind: 'success' },
    { key: 'green', label: 'Green', points: 1, kind: 'miss' },
    { key: 'off', label: 'Off', points: -1, kind: 'miss' },
  ] });
  registerTest(pts);
  const env = testEnv(4);
  let s = startSession('coach_pts', opts, DEFAULT_TARGETS, env);
  const picks = ['pin', 'green', 'off', 'pin', 'green', 'green'];
  s = playAll(s, env, (_c, i) => ({ result: picks[i] as string }));
  assert.equal(finalize(s, env).summary.score, 3 + 1 - 1 + 3 + 1 + 1);

  registerTest(defineTest({ ...wedgeSpec, key: 'coach_num', scoring: 'avg', buttons: [], numRange: { min: 100, max: 130 }, deck: { type: 'repeat', label: 'Driver' } }));
  s = startSession('coach_num', opts, DEFAULT_TARGETS, env);
  s = playAll(s, env, (_c, i) => ({ value: 110 + i }));
  const r = finalize(s, env).summary;
  assert.equal(r.score, 112.5);
  assert.equal(r.metrics.best, 115);
  assert.throws(() => tap(startSession('coach_num', opts, DEFAULT_TARGETS, env), { result: 'pass' }, env));
});

test('bad specs are refused in plain words; built-ins cannot be replaced', () => {
  assert.throws(() => defineTest({ ...wedgeSpec, buttons: [wedgeSpec.buttons[1] as never, wedgeSpec.buttons[2] as never] }), /success button/);
  assert.throws(() => defineTest({ ...wedgeSpec, scoredShots: 5 }), /one card per shot/);
  assert.throws(() => defineTest({ ...wedgeSpec, buttons: [wedgeSpec.buttons[0] as never, wedgeSpec.buttons[0] as never] }), /share the key/);
  assert.throws(() => registerTest({ ...getTest('putting_short') }), /built-in/);
  assert.throws(() => registerTest(defineTest({ ...wedgeSpec, version: 0 })));
});

test('stats: last, avg 5, best and delta vs the 5 before', () => {
  const xs = [4, 5, 5, 6, 6, 7, 8, 8, 9, 9].map((v) => sum('driving_speed', v));
  assert.deepEqual(stats(xs), { n: 10, last: 9, avg5: 8.2, best: 9, delta: 3 });
  assert.equal(stats(xs.slice(0, 3)).delta, null);
  assert.deepEqual(stats([]), { n: 0, last: null, avg5: null, best: null, delta: null });
  assert.equal(stats(xs, 'score', false).best, 4);
});
