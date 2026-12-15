// Shared types for the scoring engine.
// Field names follow app/database-schema.md so rows map one-to-one onto tables.

export type BuiltInTestKey =
  | 'driving_t1'
  | 'driving_t2'
  | 'driving_speed'
  | 'approach_distance'
  | 'approach_lr'
  | 'approach_shape'
  | 'wedge_core'
  | 'wedge_core_random'
  | 'wedge_overlaps'
  | 'wedge_random_75_150'
  | 'putting_short'
  | 'putting_medium'
  | 'putting_lag';

/** Built-in tests plus coach-built tests (keys start with coach_). */
export type TestKey = BuiltInTestKey | `coach_${string}`;

export type Section = 'driving' | 'approach' | 'wedge' | 'putting';

export type SessionStatus = 'in_progress' | 'paused' | 'finalized' | 'discarded';

export type EventType = 'result' | 'void' | 'undo' | 'review_edit';

export type IronClub = '4i' | '5i' | '6i' | '7i' | '8i' | '9i';
export type Wedge = 'PW' | 'GW' | 'SW' | 'LW';
export type OverlapClub = '9i' | 'PW' | 'GW' | 'SW';

export type WindSpeed = '0-5' | '5-10' | '10-15' | '15+';
export type WindDir = 'DW' | 'DLR' | 'DRL' | 'LR' | 'RL' | 'ILR' | 'IRL' | 'I';

/** Options chosen on the start screen and timer page. */
export interface SessionOptions {
  mode?: string | null;
  club?: string | null;
  /** null = No limit. Otherwise 30, 45 or 60. */
  timerSeconds: number | null;
  windSpeed?: WindSpeed | null;
  windDir?: WindDir | null;
}

/** A target window, frozen on the card. Units depend on the test (mph, yd). */
export interface TargetWindow {
  lo: number;
  hi: number;
  /** Half-width of the left/right band in yards, for line-scored tests. */
  lineHalf?: number;
}

/** One dealt shot. */
export interface Card {
  id: string;
  sessionId: string;
  dealIndex: number;
  club: string | null;
  shotType: string;
  targetBallSpeed: number | null;
  targetCarry: number | null;
  targetWindow: TargetWindow | null;
  puttDistanceFt: number | null;
  /** Set when a Void re-deals this card to the back of the deck. */
  replacesCardId: string | null;
  /** The void event that created this card; null for cards dealt at Start. */
  createdByEventId: string | null;
}

/** A card before ids and positions are assigned. */
export type CardDraft = Omit<Card, 'id' | 'sessionId' | 'dealIndex' | 'replacesCardId' | 'createdByEventId'>;

/** One button press. Append-only. */
export interface ShotEvent {
  id: string;
  sessionId: string;
  cardId: string;
  seq: number;
  type: EventType;
  result: string | null;
  /** Speed test only: whole mph. */
  value: number | null;
  source: 'button' | 'review';
  supersedesEventId: string | null;
  createdAt: string;
}

export interface Session {
  id: string;
  testKey: TestKey;
  testVersion: number;
  options: SessionOptions;
  status: SessionStatus;
  cards: Card[];
  events: ShotEvent[];
  startedAt: string;
  pausedAt: string | null;
  finalizedAt: string | null;
}

/** A scored card with its current result, as the summary functions see it. */
export interface ScoredRow {
  card: Card;
  result: string | null;
  value: number | null;
}

export interface Summary {
  sessionId: string;
  testKey: TestKey;
  engineVersion: string;
  /** e.g. passes, fairways, strokes gained, lag score, speed ceiling. */
  score: number;
  /** null where the score has no maximum (strokes gained, lag score, speed). */
  scoreMax: number | null;
  metrics: Record<string, number | null>;
}

/** Everything set in Settings with pickers. */
export interface PlayerTargets {
  distanceControl: Record<IronClub, { s1: number | null; s2: number | null }>;
  wedgeCoreSpeed: Record<Wedge, number>;
  wedgeRandomRange: Record<Wedge, { min: number; max: number }>;
  overlapCarry: Record<OverlapClub, number>;
  overlapSpeed: Record<OverlapClub, number | null>;
}

/** Injected so sessions can be reproduced in tests and ids made on the phone. */
export interface Env {
  now: () => string;
  newId: () => string;
  random: () => number;
}

export class EngineError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'EngineError';
  }
}
