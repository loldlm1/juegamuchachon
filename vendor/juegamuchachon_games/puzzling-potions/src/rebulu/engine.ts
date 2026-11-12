/*!
Rebulú contains adapted PixiJS Open Games code.
Copyright 2025 PixiJS

Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the “Software”), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED “AS IS”, WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
*/
// Adapted from PixiJS Open Games Match3{Actions,Process,Stats,Special} and specials.
// Copyright 2025 PixiJS, MIT; see NOTICE and THIRD_PARTY.md.
import {
    match3CreateGrid,
    match3CloneGrid,
    match3SwapPieces,
    match3GetMatches,
    match3ApplyGravity,
    match3FillUp,
    match3ForEach,
    match3GetPieceType,
    match3IncludesPosition,
    match3PositionToString,
} from './Match3Utility.ts';
import type { Match3Grid, Match3Position } from './Match3Utility.ts';

export type Position = Match3Position;
export const ROWS = 9,
    COLUMNS = 7;
// Fixed identities: future ordinary refills must never renumber earned specials.
export const SPECIAL = { blast: 7, row: 8, column: 9, colour: 10 } as const;
export const isSpecial = (type: number) => Object.values(SPECIAL).includes(type as 7);
export type Phase = 1 | 2 | 3;
export const LIMITS = { cascadeRounds: 64, reshuffles: 32 } as const;
export type Round = {
    grid: Match3Grid;
    seed: number;
    score: number;
    remainingMs: number;
    status: 'playing' | 'ended';
    ordinaryTypes: number[];
    phase: Phase;
    endReason?: 'work-limit';
};
export type Action = { kind: 'swap'; from: Position; to: Position } | { kind: 'tap'; at: Position };
export type Frame = {
    kind: 'swap' | 'clear' | 'fall' | 'reshuffle';
    grid: Match3Grid;
    combo: number;
    score: number;
    popped: { position: Position; type: number }[];
    moves?: Position[][];
    spawned?: Position[];
    from?: Position;
    to?: Position;
    phase?: Phase;
    ordinaryTypes?: number[];
};
export type Recovery = { kind: 'none' | 'shuffle' | 'fallback' | 'blocked'; attempts: number };
export type Resolution = {
    phase: Phase;
    ordinaryTypes: number[];
    frames: Frame[];
    round: number;
    done: boolean;
    recovery?: Recovery;
};
export const findMatches = match3GetMatches;
const copy = match3CloneGrid;
const positions = (grid: Match3Grid) => {
    const list: Position[] = [];
    match3ForEach(grid, (p) => list.push(p));
    return list;
};
const valid = (p: unknown): p is Position =>
    !!p &&
    typeof p === 'object' &&
    Number.isInteger((p as Position).row) &&
    Number.isInteger((p as Position).column) &&
    (p as Position).row >= 0 &&
    (p as Position).row < ROWS &&
    (p as Position).column >= 0 &&
    (p as Position).column < COLUMNS;

// Serializable xorshift32 state, local only. Future competition owns its own private seed.
function random(state: Round) {
    let x = state.seed;
    x ^= x << 13;
    x ^= x >>> 17;
    x ^= x << 5;
    state.seed = x >>> 0;
    return state.seed / 4294967296;
}
export function newRound(seed: number): Round {
    const state: Round = {
        grid: [],
        seed: seed >>> 0 || 1,
        score: 0,
        remainingMs: 180000,
        status: 'playing',
        ordinaryTypes: [1, 2, 3, 4],
        phase: 1,
    };
    state.grid = match3CreateGrid(ROWS, COLUMNS, state.ordinaryTypes, () => random(state));
    recoverBoard(state);
    return state;
}
export function advance(state: Round, elapsedMs: number) {
    if (state.status !== 'playing' || !Number.isFinite(elapsedMs) || elapsedMs <= 0) return;
    state.remainingMs = Math.max(0, state.remainingMs - elapsedMs);
    state.phase = state.remainingMs <= 60000 ? 3 : state.remainingMs <= 120000 ? 2 : 1;
    state.ordinaryTypes = Array.from({ length: state.phase + 3 }, (_, i) => i + 1);
    if (state.remainingMs === 0) state.status = 'ended';
}
export function legalSwap(grid: Match3Grid, from: Position, to: Position) {
    if (!valid(from) || !valid(to) || Math.abs(from.row - to.row) + Math.abs(from.column - to.column) !== 1)
        return false;
    if (isSpecial(grid[from.row][from.column]) || isSpecial(grid[to.row][to.column])) return true;
    const temp = copy(grid);
    match3SwapPieces(temp, from, to);
    return match3GetMatches(temp, [from, to]).length > 0;
}

export function hasLegalAction(grid: Match3Grid) {
    if (grid.some((row) => row.some(isSpecial))) return true;
    for (let row = 0; row < ROWS; row++)
        for (let column = 0; column < COLUMNS; column++) {
            const from = { row, column };
            if (legalSwap(grid, from, { row: row + 1, column }) || legalSwap(grid, from, { row, column: column + 1 }))
                return true;
        }
    return false;
}

/** At most 32 permutations, then a known playable ordinary pattern. No score/time awards.
 * Earned specials retain identity/count. The fallback keeps their original coordinates.
 * An impossible special-only arrangement ends safely; ordinary deadboards never do.
 */
export function recoverBoard(
    state: Round,
    options: { force?: boolean; ordinaryTypes?: number[]; random?: () => number } = {},
): Recovery {
    if (!options.force && hasLegalAction(state.grid)) return { kind: 'none', attempts: 0 };
    const original = copy(state.grid),
        draw = options.random ?? (() => random(state));
    const all = positions(original),
        pieces = original.flat();
    for (let attempt = 1; attempt <= LIMITS.reshuffles; attempt++) {
        const shuffled = pieces.slice();
        for (let i = shuffled.length - 1; i > 0; i--) {
            const j = Math.floor(draw() * (i + 1));
            [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
        }
        const candidate = original.map((row, r) => row.map((_, c) => shuffled[r * COLUMNS + c]));
        if (!findMatches(candidate).length && hasLegalAction(candidate)) {
            state.grid = candidate;
            return { kind: 'shuffle', attempts: attempt };
        }
    }
    const types = options.ordinaryTypes ?? state.ordinaryTypes;
    const fallback = Array.from({ length: ROWS }, (_, r) =>
        Array.from({ length: COLUMNS }, (_, c) => types[(r + c) % types.length]),
    );
    // Swap (0,1) with (1,1) forms the top-left three; no premade matches.
    fallback[0][0] = types[0];
    fallback[0][1] = types[1];
    fallback[0][2] = types[0];
    fallback[1][1] = types[0];
    for (const p of all)
        if (isSpecial(original[p.row][p.column])) fallback[p.row][p.column] = original[p.row][p.column];
    state.grid = fallback;
    if (!findMatches(fallback).length && hasLegalAction(fallback))
        return { kind: 'fallback', attempts: LIMITS.reshuffles };
    // In particular 63 identical specials cannot be arranged without a triple.
    // Preserve the earned board instead of silently deleting its powers.
    state.grid = original;
    state.status = 'ended';
    state.endReason = 'work-limit';
    return { kind: 'blocked', attempts: LIMITS.reshuffles };
}

/** Source effects: row, column, 12-neighbour diamond, or most numerous ordinary type. */
export function specialTargets(grid: Match3Grid, type: number, at: Position): Position[] {
    const all = positions(grid);
    if (type === SPECIAL.row) return all.filter((p) => p.row === at.row);
    if (type === SPECIAL.column) return all.filter((p) => p.column === at.column);
    if (type === SPECIAL.blast)
        return all.filter((p) => {
            const distance = Math.abs(p.row - at.row) + Math.abs(p.column - at.column);
            return distance > 0 && distance <= 2;
        });
    if (type === SPECIAL.colour) {
        const counts: Record<number, number> = {};
        let selected = 0,
            max = 0;
        match3ForEach(grid, (_, t) => {
            if (t < 1 || t > 6) return;
            counts[t] = (counts[t] || 0) + 1;
            if (counts[t] >= max) {
                max = counts[t];
                selected = t;
            }
        });
        return all.filter((p) => grid[p.row][p.column] === selected && selected !== 0);
    }
    return [];
}

/** All siblings disappear before effects. FIFO is the explicit renderer-neutral
 * adaptation of source pop requests; GSAP completion races are not a rules API.
 * No spawning during this queue: each of at most 63 occupied cells pops once.
 */
export function popBatch(state: Round, list: Position[], causedBySpecial = false): Frame['popped'] {
    const popped: Frame['popped'] = [],
        effects: { type: number; position: Position }[] = [];
    const mark = (list: Position[], special: boolean) => {
        for (const position of list) {
            const type = match3GetPieceType(state.grid, position);
            if (!type) continue;
            state.grid[position.row][position.column] = 0;
            popped.push({ position: { ...position }, type });
            state.score += special ? 3 : 1;
            if (isSpecial(type)) effects.push({ type, position });
        }
    };
    mark(list, causedBySpecial);
    for (let i = 0; i < effects.length; i++) {
        const { type, position } = effects[i];
        mark(specialTargets(state.grid, type, position), true);
    }
    return popped;
}

/** One source process stage, before gravity/refill. Exposed for cross-language oracles. */
export function resolveMatchStage(state: Round, combo: number): Frame['popped'] {
    const popped: Frame['popped'] = [],
        matches = match3GetMatches(state.grid);
    for (const match of matches) state.score += match.length + matches.length * combo;
    for (const type of [SPECIAL.blast, SPECIAL.row, SPECIAL.column, SPECIAL.colour]) {
        const current = match3GetMatches(state.grid);
        if (type === SPECIAL.blast) {
            const first = new Map<string, Position>();
            for (const match of current)
                for (const p of match) {
                    const key = match3PositionToString(p);
                    if (!first.has(key)) first.set(key, p);
                }
            // Source object-key insertion follows the first occurrence, not the second
            // occurrence encountered while scanning vertical matches.
            const crosses = [...first.values()].filter(
                (p) => current.filter((match) => match3IncludesPosition(match, p)).length > 1,
            );
            const lists = crosses.flatMap((p) => current.filter((match) => match3IncludesPosition(match, p)));
            popped.push(...popBatch(state, lists.flat()));
            for (const p of crosses) state.grid[p.row][p.column] = type;
        } else {
            // Each handler captures its groups; reverse/sequential pop -> effect -> spawn.
            for (const match of current.slice().reverse()) {
                const horizontal = match[0].row === match[1].row;
                const creates =
                    (type === SPECIAL.row && match.length === 4 && !horizontal) ||
                    (type === SPECIAL.column && match.length === 4 && horizontal) ||
                    (type === SPECIAL.colour && match.length >= 5);
                if (!creates) continue;
                popped.push(...popBatch(state, match));
                const middle = match[Math.floor(match.length / 2)];
                state.grid[middle.row][middle.column] = type;
            }
        }
    }
    // Source starts all remaining ordinary match groups before awaiting any power.
    popped.push(...popBatch(state, match3GetMatches(state.grid).flat()));
    return popped;
}

function snapshot(
    state: Round,
    resolution: Resolution,
    kind: Frame['kind'],
    combo: number,
    popped: Frame['popped'] = [],
    extra: Partial<Frame> = {},
) {
    resolution.frames.push({
        kind,
        combo,
        popped,
        grid: copy(state.grid),
        score: state.score,
        phase: resolution.phase,
        ordinaryTypes: resolution.ordinaryTypes.slice(),
        ...extra,
    });
}

/** Acceptance captures refill conditions once. A continuation may finish after expiry;
 * only this already accepted finite action may do so, never a new input.
 */
export function beginAction(state: Round, input: unknown): Resolution | null {
    if (state.status !== 'playing' || !input || typeof input !== 'object') return null;
    const action = input as Action;
    const resolution: Resolution = {
        phase: state.phase,
        ordinaryTypes: state.ordinaryTypes.slice(),
        frames: [],
        round: 0,
        done: false,
    };
    let popped: Frame['popped'] = [];
    if (action.kind === 'swap') {
        if (!legalSwap(state.grid, action.from, action.to)) return null;
        match3SwapPieces(state.grid, action.from, action.to);
        snapshot(state, resolution, 'swap', 0, [], { from: action.from, to: action.to });
        // Origin first; destination is only the source's else-if fallback.
        const at = [action.from, action.to].find((p) => isSpecial(state.grid[p.row][p.column]));
        if (at) popped = popBatch(state, [at]);
    } else if (action.kind === 'tap') {
        if (!valid(action.at) || !isSpecial(state.grid[action.at.row][action.at.column])) return null;
        popped = popBatch(state, [action.at]);
    } else return null;
    if (popped.length) snapshot(state, resolution, 'clear', 0, popped);
    return resolution;
}

export function continueAction(state: Round, resolution: Resolution, draw: () => number = () => random(state)) {
    if (resolution.done) return;
    const combo = ++resolution.round,
        popped = resolveMatchStage(state, combo);
    if (popped.length) snapshot(state, resolution, 'clear', combo, popped);
    const moves = match3ApplyGravity(state.grid);
    // Source generates a complete temporary board even when there are no holes.
    const spawned = match3FillUp(state.grid, resolution.ordinaryTypes, draw);
    if (moves.length || spawned.length) snapshot(state, resolution, 'fall', combo, [], { moves, spawned });
    const unstable = match3GetMatches(state.grid).length > 0;
    if (!unstable || combo >= LIMITS.cascadeRounds) {
        resolution.recovery = recoverBoard(state, {
            force: unstable,
            ordinaryTypes: resolution.ordinaryTypes,
            random: draw,
        });
        if (resolution.recovery.kind !== 'none') snapshot(state, resolution, 'reshuffle', combo);
        resolution.done = true;
    }
}

/** Resolve logical effects before animation. No transport, storage or financial result. */
export function act(
    state: Round,
    input: unknown,
): { accepted: boolean; frames: Frame[]; phase?: Phase; recovery?: Recovery } {
    const resolution = beginAction(state, input);
    if (!resolution) return { accepted: false, frames: [] };
    while (!resolution.done) continueAction(state, resolution);
    return { accepted: true, frames: resolution.frames, phase: resolution.phase, recovery: resolution.recovery };
}
