// Pure local adaptation of the editable Bubbo Bubbo foundation; see THIRD_PARTY.md.
// No transport, persisted scores, platform authority or presentation timing here.
import { boardConfig as C, REGULAR, SPECIAL, isSpecialType } from './boardConfig.ts';
import type { BubbleKey, RegularKey, SpecialKey } from './boardConfig.ts';
export type { BubbleKey, RegularKey, SpecialKey } from './boardConfig.ts';

export type Point = { x: number; y: number };
export type Ball = Point & { id: number; i: number; j: number; key: BubbleKey };
export type Phase = 1 | 2 | 3;
export type AcceptedShot = {
    id: number;
    angle: number;
    key: RegularKey;
    acceptedAt: number;
    phase: Phase;
    ordinaryRowMs: number;
    dueAt: number;
};
export type State = {
    balls: Ball[];
    queue: [RegularKey, RegularKey, RegularKey];
    score: number;
    elapsedMs: number;
    remainingMs: number;
    status: 'playing' | 'lost' | 'finished';
    freezeMs: number;
    dropGroup: number;
    groupCounts: Record<number, number>;
    pressureStarted: boolean;
    rowElapsedMs: number;
    seed: number;
    nextId: number;
    topParity: number;
    spawnCount: number;
    heterogeneity: number;
    angle: number;
    typeCounts: Record<string, number>;
    phase: Phase;
    rowPhase: Phase;
    rowDurationMs: number;
    rowUrgent: boolean;
    pendingShot: AcceptedShot | null;
    nextShotId: number;
    lostAt: number | null;
};
export type ShotAction = {
    key: BubbleKey;
    path: Point[];
    attached: Ball;
    matched: Ball[];
    detached: Ball[];
    destroyed: Ball[];
    powers: SpecialKey[];
    scoreDelta: number;
    group: number;
    phase: Phase;
    acceptedAt: number;
};
export type ShotResult = { state: State; action: ShotAction | null };

export const phaseAt = (elapsedMs: number): Phase => (elapsedMs < 60000 ? 1 : elapsedMs < 120000 ? 2 : 3);
export const ordinaryRowMs = (phase: Phase) => (phase === 1 ? 3000 : phase === 2 ? 2500 : 2000);
// Source garbageCollectLines removes only empty bottom lines: interior holes count.
export const logicalLineCount = (state: State) => Math.max(0, ...state.balls.map((b) => b.j + 1));

function random(state: State) {
    let n = state.seed;
    n ^= n << 13;
    n ^= n >>> 17;
    n ^= n << 5;
    state.seed = n >>> 0;
    return state.seed / 4294967296;
}

// Retains source ordinary ordering, weighted wheel and last-type rounding fallback.
function select(state: State, weights: Record<string, number>, total: number): RegularKey {
    let remaining = random(state) * total - (weights[REGULAR[0]] ?? 0);
    let index = 0;
    while (index < REGULAR.length - 1 && remaining > 0) {
        index++;
        remaining -= weights[REGULAR[index]] ?? 0;
    }
    return REGULAR[index];
}

export function clampAngle(angle: number) {
    return Number.isFinite(angle) ? Math.max(C.minAngle, Math.min(C.maxAngle, angle)) : -Math.PI / 2;
}

export function position(state: State, i: number, j: number): Point {
    const offset = state.pressureStarted ? state.rowElapsedMs / state.rowDurationMs - 1 : 0;
    return { x: -C.width / 2 + ((i + 1) * C.diameter) / 2, y: C.screenTop + (j + offset) * C.diameter };
}

function refreshPositions(state: State) {
    state.balls.forEach((ball) => Object.assign(ball, position(state, ball.i, ball.j)));
}

// Sparse indices retain source six-neighbour topology and row-major traversal order.
function neighbours(balls: Ball[], i: number, j: number, distance = 1) {
    return balls
        .filter((b) => {
            const dy = Math.abs(b.j - j),
                dx = Math.abs(b.i - i);
            return dy <= distance && dx <= distance * 2 - dy && (dx !== 0 || dy !== 0);
        })
        .sort((a, b) => a.j - b.j || a.i - b.i);
}

function createBall(state: State, i: number, j: number, key: BubbleKey): Ball {
    return { id: state.nextId++, i, j, key, ...position(state, i, j) };
}

function gridType(state: State, i: number, j: number): BubbleKey {
    state.spawnCount++;
    if (state.spawnCount % C.specialEvery === 0 && random(state) < C.specialChance) {
        return SPECIAL[Math.floor(random(state) * SPECIAL.length)];
    }
    const weights: Record<string, number> = Object.fromEntries(REGULAR.map((k) => [k, state.heterogeneity]));
    let total = REGULAR.length * state.heterogeneity;
    neighbours(state.balls, i, j).forEach((ball) => {
        weights[ball.key] = (weights[ball.key] ?? state.heterogeneity) + 1;
        total++;
    });
    return select(state, weights, total);
}

function addTopRow(state: State) {
    state.balls.forEach((ball) => ball.j++);
    state.topParity = state.balls.length ? 1 - state.topParity : 0;
    for (let i = state.topParity; i <= C.maxBubbleIndex; i += 2) {
        const key = gridType(state, i, 0);
        state.typeCounts[key] = (state.typeCounts[key] ?? 0) + 1;
        state.balls.push(createBall(state, i, 0, key));
    }
    refreshPositions(state);
}

function scheduleRow(state: State) {
    state.rowPhase = phaseAt(state.elapsedMs);
    state.rowUrgent = logicalLineCount(state) < C.urgentMinLines;
    state.rowDurationMs = state.rowUrgent ? C.urgentRowMs : ordinaryRowMs(state.rowPhase);
    state.rowElapsedMs = 0;
    addTopRow(state);
}

function nextKey(state: State, current?: RegularKey): RegularKey {
    const weights = { ...state.typeCounts };
    if (current !== undefined) weights[current] = 0;
    return select(
        state,
        weights,
        Object.values(weights).reduce((a, b) => a + b, 0),
    );
}

export function createState(seed = 0x7f4a7c15): State {
    const state: State = {
        balls: [],
        queue: ['yellow', 'green', 'red'],
        score: 0,
        elapsedMs: 0,
        remainingMs: C.roundMs,
        status: 'playing',
        freezeMs: 0,
        dropGroup: 0,
        groupCounts: {},
        pressureStarted: false,
        rowElapsedMs: 0,
        seed: seed >>> 0 || 1,
        nextId: 1,
        topParity: 0,
        spawnCount: 0,
        heterogeneity: C.minHeterogeneity,
        angle: -Math.PI / 2,
        typeCounts: {},
        phase: 1,
        rowPhase: 1,
        rowDurationMs: C.rowDurationMs,
        rowUrgent: false,
        pendingShot: null,
        nextShotId: 1,
        lostAt: null,
    };
    for (let j = 0; j < C.startingLines; j++) addTopRow(state);
    state.queue[0] = nextKey(state);
    state.queue[1] = nextKey(state, state.queue[0]);
    state.queue[2] = nextKey(state, state.queue[0]);
    return state;
}

function clusterAt(state: State, initial: Ball, matchType: boolean) {
    const cluster: Ball[] = [],
        visited = new Set<number>(),
        pending = [initial];
    while (pending.length) {
        const current = pending.pop()!;
        if (visited.has(current.id)) continue;
        visited.add(current.id);
        const special = isSpecialType(current.key);
        if (!matchType || current.key === initial.key || special) {
            cluster.push(current);
            if (matchType && special) continue;
            pending.push(
                ...neighbours(state.balls, current.i, current.j).filter(
                    (b) => !visited.has(b.id) && (!matchType || !isSpecialType(b.key) || current === initial),
                ),
            );
        }
    }
    return cluster;
}

function validSlot(state: State, i: number, j: number) {
    const bottom = Math.max(0, ...state.balls.map((b) => b.j));
    const parity = (state.topParity + j) % 2;
    return (
        Number.isInteger(i) &&
        Number.isInteger(j) &&
        j >= 0 &&
        j <= bottom + 1 &&
        i >= parity &&
        i <= C.maxBubbleIndex - parity &&
        i % 2 === parity &&
        !state.balls.some((b) => b.i === i && b.j === j)
    );
}

function danger(state: State) {
    return state.balls.some((b) => b.y + C.radius > C.dangerY);
}

/** Deterministic attachment seam used by rule fixtures and the bounded flight solver. */
export function attach(before: State, i: number, j: number, key: BubbleKey = before.queue[0]): ShotResult {
    if (before.status !== 'playing' || before.remainingMs <= 0 || before.pendingShot)
        return { state: before, action: null };
    return resolveAttachment(before, i, j, key, { phase: phaseAt(before.elapsedMs), acceptedAt: before.elapsedMs });
}

function resolveAttachment(
    before: State,
    i: number,
    j: number,
    key: BubbleKey,
    accepted: { phase: Phase; acceptedAt: number },
    consumeQueue = true,
): ShotResult {
    if (!validSlot(before, i, j)) return { state: before, action: null };
    const state = structuredClone(before),
        attached = createBall(state, i, j, key);
    state.balls.push(attached);
    const action: ShotAction = {
        key,
        path: [],
        attached: { ...attached },
        matched: [],
        detached: [],
        destroyed: [],
        powers: [],
        scoreDelta: 0,
        group: state.dropGroup,
        ...accepted,
    };
    const cluster = clusterAt(state, attached, true);
    const specials = cluster.filter((b) => isSpecialType(b.key));
    const valid = cluster.length > 2;
    if (valid) state.dropGroup++;
    action.group = state.dropGroup;
    const remove = (ball: Ball, drop: boolean, detached = false) => {
        if (!state.balls.some((b) => b.id === ball.id)) return;
        state.balls = state.balls.filter((b) => b.id !== ball.id);
        if (drop) {
            (detached ? action.detached : action.matched).push({ ...ball });
            const count = (state.groupCounts[state.dropGroup] ?? 0) + 1;
            state.groupCounts[state.dropGroup] = count;
            const points = C.scoreIncrement * count;
            state.score += points;
            action.scoreDelta += points;
        } else action.destroyed.push({ ...ball });
    };
    cluster.forEach((ball) => {
        if ((specials.length && ball.id === attached.id) || (!valid && !specials.length)) return;
        remove(ball, !isSpecialType(ball.key));
    });
    specials.forEach((ball) => {
        action.powers.push(ball.key as SpecialKey);
        if (ball.key === 'timer') state.freezeMs = C.freezeMs;
        else if (ball.key === 'super')
            state.balls.filter((b) => b.j === ball.j).forEach((b) => remove(b, !isSpecialType(b.key)));
        else neighbours(state.balls, ball.i, ball.j, C.blastRadius).forEach((b) => remove(b, true));
    });
    const visited = new Set<number>();
    [...state.balls].forEach((ball) => {
        if (visited.has(ball.id)) return;
        const component = clusterAt(state, ball, false);
        component.forEach((b) => visited.add(b.id));
        if (!component.some((b) => b.j === 0)) component.forEach((b) => remove(b, true, true));
    });
    if (consumeQueue) state.queue = [state.queue[1], state.queue[2], nextKey(state, state.queue[1])];
    if (danger(state) && state.remainingMs > 0) {
        state.status = 'lost';
        state.lostAt = state.elapsedMs;
    }
    if (!state.pressureStarted && state.status === 'playing' && state.remainingMs > 0) {
        state.pressureStarted = true;
        scheduleRow(state);
    }
    return { state, action };
}

// Finite replacement for source's unbounded nearest-three neighbour recursion.
function snap(state: State, hit: Ball, previous: Point): { i: number; j: number } | null {
    const visited = new Set<string>();
    let current = { i: hit.i, j: hit.j };
    let side: boolean | undefined;
    for (let step = 0; step < C.snapLimit; step++) {
        const signature = `${current.i},${current.j}`;
        if (visited.has(signature)) return null;
        visited.add(signature);
        const coords = [
            { i: current.i - 2, j: current.j },
            { i: current.i + 2, j: current.j },
            { i: current.i - 1, j: current.j + 1 },
            { i: current.i + 1, j: current.j + 1 },
            { i: current.i - 1, j: current.j - 1 },
            { i: current.i + 1, j: current.j - 1 },
        ]
            .map((p) => ({ ...p, ...position(state, p.i, p.j) }))
            .filter((p) => side === undefined || previous.x < p.x === side)
            .sort(
                (a, b) =>
                    Math.hypot(previous.x - a.x, previous.y - a.y) - Math.hypot(previous.x - b.x, previous.y - b.y),
            );
        const candidate = coords.slice(0, 3).find((p) => validSlot(state, p.i, p.j));
        if (candidate) return candidate;
        if (!coords.length) return null;
        side ??= previous.x < position(state, current.i, current.j).x;
        current = coords[0];
    }
    return null;
}

/** Accept input separately from collision. The final board belongs to continuation. */
export function beginShot(before: State, angle: number): State {
    if (before.status !== 'playing' || before.remainingMs <= 0 || before.pendingShot || !Number.isFinite(angle))
        return before;
    const state = structuredClone(before),
        phase = phaseAt(before.elapsedMs);
    state.pendingShot = {
        id: state.nextShotId++,
        angle: clampAngle(angle),
        key: before.queue[0],
        acceptedAt: before.elapsedMs,
        phase,
        ordinaryRowMs: ordinaryRowMs(phase),
        dueAt: Math.min(C.roundMs, before.elapsedMs + C.flightMs),
    };
    // CannonSystem loads the next ball immediately, before any pressure draws during flight.
    state.queue = [state.queue[1], state.queue[2], nextKey(state, state.queue[1])];
    return state;
}

/** One finite flight/snap/power pass; repeated completion is inert, including at 180000. */
export function continueShot(before: State): ShotResult {
    const shot = before.pendingShot;
    if (!shot) return { state: before, action: null };
    const state = structuredClone(before);
    state.pendingShot = null;
    if (before.status === 'lost' || before.lostAt !== null) return { state, action: null };
    return resolveFlight(state, shot);
}

// Immediate pure fixture seam; the session uses beginShot/continueShot across time.
export function shoot(before: State, angle: number): ShotResult {
    const accepted = beginShot(before, angle);
    return accepted === before ? { state: before, action: null } : continueShot(accepted);
}

function resolveFlight(before: State, shot: AcceptedShot): ShotResult {
    const angle = shot.angle;
    let vx = Math.cos(angle) * C.flightStep;
    const vy = Math.sin(angle) * C.flightStep;
    let point = { x: Math.cos(angle) * C.muzzleOffset, y: C.cannonY + Math.sin(angle) * C.muzzleOffset };
    const path: Point[] = [{ ...point }];
    let slot: { i: number; j: number } | null = null;
    for (let step = 0; step < C.flightLimit; step++) {
        const previous = point;
        point = { x: point.x + vx, y: point.y + vy };
        const wall = C.width / 2 - C.radius;
        if (point.x < -wall || point.x > wall) {
            point.x = Math.max(-wall, Math.min(wall, point.x));
            vx = -vx;
        }
        path.push({ ...point });
        const hit = before.balls.find((b) => Math.hypot(point.x - b.x, point.y - b.y) < C.diameter * 0.9);
        if (hit) {
            slot = snap(before, hit, previous);
            break;
        }
        const roof = position(before, before.topParity, 0).y;
        if (point.y <= roof) {
            const candidates = Array.from({ length: 13 }, (_, index) => before.topParity + index * 2)
                .filter((i) => validSlot(before, i, 0))
                .sort(
                    (a, b) =>
                        Math.abs(position(before, a, 0).x - point.x) - Math.abs(position(before, b, 0).x - point.x),
                );
            if (candidates.length) slot = { i: candidates[0], j: 0 };
            break;
        }
    }
    if (!slot) return { state: before, action: null };
    const result = resolveAttachment(
        before,
        slot.i,
        slot.j,
        shot.key,
        { phase: shot.phase, acceptedAt: shot.acceptedAt },
        false,
    );
    if (result.action) {
        result.state.angle = angle;
        result.action.path = [...path, { x: result.action.attached.x, y: result.action.attached.y }];
    }
    return result;
}

/** Finite common clock; each row keeps its scheduling-time duration and phase. */
export function advance(before: State, deltaMs: number): State {
    if (!Number.isFinite(deltaMs) || deltaMs < 0 || before.status === 'finished') return before;
    const state = structuredClone(before);
    let remaining = Math.min(deltaMs, state.remainingMs);
    if (state.status === 'playing' && danger(state)) {
        state.status = 'lost';
        state.lostAt = state.elapsedMs;
    }
    while (remaining > 0) {
        const pressure = state.status === 'playing' && state.pressureStarted && state.freezeMs === 0;
        const step = Math.min(
            remaining,
            state.freezeMs > 0 ? state.freezeMs : pressure ? state.rowDurationMs - state.rowElapsedMs : remaining,
        );
        state.elapsedMs += step;
        remaining -= step;
        if (state.freezeMs > 0) state.freezeMs = Math.max(0, state.freezeMs - step);
        else if (pressure) {
            state.rowElapsedMs += step;
            refreshPositions(state);
            if (danger(state)) {
                state.status = 'lost';
                state.lostAt = state.elapsedMs;
            } else if (state.rowElapsedMs >= state.rowDurationMs && state.elapsedMs < C.roundMs) {
                state.heterogeneity += C.heterogeneityIncrement;
                scheduleRow(state);
            }
        }
    }
    state.phase = phaseAt(state.elapsedMs);
    state.remainingMs = Math.max(0, C.roundMs - state.elapsedMs);
    if (state.remainingMs === 0) state.status = 'finished';
    return state;
}
