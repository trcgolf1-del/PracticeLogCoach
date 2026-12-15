import type { PlayerTargets } from './types.ts';

/**
 * Starting values for Settings, from the test docs.
 * S1/S2 are blank until set; overlap carries are placeholders; overlap speeds not measured yet.
 */
export const DEFAULT_TARGETS: PlayerTargets = {
  distanceControl: {
    '9i': { s1: null, s2: null },
    '8i': { s1: null, s2: null },
    '7i': { s1: null, s2: null },
    '6i': { s1: null, s2: null },
    '5i': { s1: null, s2: null },
    '4i': { s1: null, s2: null },
  },
  wedgeCoreSpeed: { LW: 79, SW: 89, GW: 99, PW: 108 },
  wedgeRandomRange: {
    LW: { min: 70, max: 90 },
    SW: { min: 94, max: 107 },
    GW: { min: 111, max: 125 },
    PW: { min: 129, max: 141 },
  },
  overlapCarry: { '9i': 140, PW: 120, GW: 105, SW: 90 },
  overlapSpeed: { '9i': null, PW: null, GW: null, SW: null },
};
