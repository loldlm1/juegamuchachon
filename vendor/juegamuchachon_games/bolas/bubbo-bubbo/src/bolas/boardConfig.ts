// Editable rules/geometry adapted from PixiJS open-games/bubbo-bubbo.
// Pin, MIT notice, exclusions and bounded local adaptations: THIRD_PARTY.md.
export const REGULAR = ['yellow', 'green', 'red', 'blue'] as const;
export const SPECIAL = ['bomb', 'super', 'timer'] as const;
export type RegularKey = (typeof REGULAR)[number];
export type SpecialKey = (typeof SPECIAL)[number];
export type BubbleKey = RegularKey | SpecialKey;

const diameter = 428 / 13;
export const boardConfig = {
    width: 428,
    diameter,
    radius: diameter / 2,
    screenTop: -925,
    cannonX: 0,
    cannonY: -70,
    dangerY: -145,
    startingLines: 10,
    maxBubbleIndex: 24,
    roundMs: 180000,
    minHeterogeneity: 0.5,
    heterogeneityIncrement: 0.01,
    specialEvery: 3,
    specialChance: 0.01,
    blastRadius: 2,
    freezeMs: 5000,
    scoreIncrement: 10,
    rowDurationMs: 3000,
    urgentMinLines: 8,
    urgentRowMs: 150,
    flightMs: 260,
    minAngle: -Math.PI + 0.15,
    maxAngle: -0.15,
    muzzleOffset: 80,
    flightStep: 12,
    flightLimit: 512,
    snapLimit: 96,
} as const;

export function isSpecialType(key: BubbleKey): key is SpecialKey {
    return (SPECIAL as readonly string[]).includes(key);
}
