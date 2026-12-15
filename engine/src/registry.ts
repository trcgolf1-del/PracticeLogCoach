import type { TestDefinition } from './definition.ts';
import { EngineError, type TestKey } from './types.ts';
import { drivingSpeed, drivingT1, drivingT2 } from './tests/driving.ts';
import { approachDistance, approachLr, approachShape } from './tests/approach.ts';
import { wedgeCore, wedgeCoreRandom, wedgeOverlaps, wedgeRandom75150 } from './tests/wedge.ts';
import { puttingLag, puttingMedium, puttingShort } from './tests/putting.ts';

/** Every test, in the order the app lists them. */
export const TESTS: readonly TestDefinition[] = [
  drivingT1,
  drivingT2,
  drivingSpeed,
  approachDistance,
  approachLr,
  approachShape,
  wedgeCore,
  wedgeCoreRandom,
  wedgeOverlaps,
  wedgeRandom75150,
  puttingShort,
  puttingMedium,
  puttingLag,
];

const byKey = new Map<string, TestDefinition>(TESTS.map((t) => [t.key, t]));

/**
 * Load a coach-built test so sessions can be started and scored on it.
 * Built-in tests cannot be replaced. A coach test can be re-registered with a
 * higher version when the coach edits it; old sessions keep their own version
 * in the database, and the app loads that version's definition before scoring them.
 */
export function registerTest(def: TestDefinition): void {
  const existing = byKey.get(def.key);
  if (existing && !def.key.startsWith('coach_')) throw new EngineError(`Cannot replace built-in test ${def.key}`);
  if (existing && def.version < existing.version) throw new EngineError(`${def.key} v${def.version} is older than v${existing.version}`);
  byKey.set(def.key, def);
}

export function getTest(key: TestKey): TestDefinition {
  const def = byKey.get(key);
  if (!def) throw new EngineError(`Unknown test: ${key}`);
  return def;
}
