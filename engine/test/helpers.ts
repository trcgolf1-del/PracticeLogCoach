import { seededRandom, type Card, type Env, type Session } from '../src/index.ts';
import { currentCard, tap } from '../src/session.ts';

/** Reproducible env: seeded randomness, sequential ids, a clock that ticks 1 s per call. */
export function testEnv(seed = 1): Env {
  let id = 0;
  let t = Date.parse('2026-11-05T12:00:00Z');
  return {
    now: () => new Date((t += 1000)).toISOString(),
    newId: () => `id-${++id}`,
    random: seededRandom(seed),
  };
}

/** Tap every remaining shot using `pick` to choose each result. */
export function playAll(s: Session, env: Env, pick: (card: Card, i: number) => { result: string } | { value: number }): Session {
  let i = 0;
  let card = currentCard(s);
  while (card) {
    s = tap(s, pick(card, i++), env);
    card = currentCard(s);
  }
  return s;
}
