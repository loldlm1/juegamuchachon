import { createState, beginShot, continueShot, advance, clampAngle } from './engine.ts';
import type { State, ShotAction } from './engine.ts';
export type LocalState = Omit<State, 'status'> & {
    status: 'idle' | 'playing' | 'lost' | 'ending' | 'ended' | 'error' | 'disposed';
    busy: boolean;
    message: string;
};
export interface BoardView {
    draw(state: State): void;
    aim(angle: number): void;
    animate(action: ShotAction, before: State): Promise<void>;
    cancel?(): void;
    destroy(): void;
}
// One local owner of clock/input; presentation never supplies score or a result transport.
export function createSession(
    view: BoardView,
    options: { now: () => number; seed: () => number; change: (s: LocalState) => void },
) {
    let state = createState(options.seed()),
        status: LocalState['status'] = 'idle',
        busy = false,
        dead = false,
        generation = 0,
        last = 0,
        angle = -Math.PI / 2;
    let message = 'Pulsa Empezar práctica.';
    let complete = () => {};
    const emit = () => options.change({ ...state, status, busy, message });
    function tick() {
        if (dead || !['playing', 'lost', 'ending'].includes(status)) return;
        const now = options.now(),
            delta = Math.max(0, now - last);
        last = now;
        const due = state.pendingShot?.dueAt;
        if (due !== undefined && state.elapsedMs + delta >= due) {
            const consumed = Math.max(0, due - state.elapsedMs);
            state = advance(state, consumed);
            const before = structuredClone(state),
                result = continueShot(state);
            state = result.state;
            if (result.action) void present(result.action, before, generation);
            else {
                busy = false;
                complete();
            }
            state = advance(state, Math.max(0, delta - consumed));
        } else state = advance(state, delta);
        if (state.remainingMs === 0) {
            status = busy ? 'ending' : 'ended';
            message = busy ? 'Terminando la jugada…' : `Práctica terminada · ${state.score} puntos.`;
        } else if (state.status === 'lost') {
            status = 'lost';
            message = `Tu juego terminó · ${state.score} puntos. Tu puntuación está fijada. El reloj sigue hasta 0:00.`;
        }
        if (!busy || state.pendingShot) view.draw(state);
        emit();
    }
    function start() {
        if (dead) return;
        generation++;
        view.cancel?.();
        complete();
        state = createState(options.seed());
        status = 'playing';
        busy = false;
        last = options.now();
        angle = -Math.PI / 2;
        message = 'Apunta y dispara para unir tres o más bolas iguales.';
        view.draw(state);
        view.aim(angle);
        emit();
    }
    function aim(value: number) {
        if (dead || status !== 'playing' || busy || !Number.isFinite(value)) return;
        angle = clampAngle(value);
        view.aim(angle);
    }
    async function fire() {
        if (dead || status !== 'playing' || busy) return;
        tick();
        if (status !== 'playing') return;
        const accepted = beginShot(state, angle);
        if (accepted === state) return;
        state = accepted;
        busy = true;
        message = 'Disparo en curso';
        generation++;
        view.draw(state);
        emit();
        await new Promise<void>((resolve) => {
            complete = resolve;
        });
    }
    async function present(action: ShotAction, before: State, version: number) {
        try {
            await view.animate(action, before);
            if (dead || version !== generation) return;
            busy = false;
            tick();
            view.draw(state);
            if (status === 'playing')
                message =
                    state.freezeMs > 0
                        ? 'Descenso congelado. El reloj continúa.'
                        : action.scoreDelta > 0
                          ? `Jugada +${action.scoreDelta} puntos.`
                          : 'Bola colocada. Sigue apuntando.';
            emit();
        } catch {
            if (dead || version !== generation) return;
            busy = false;
            status = 'error';
            message = 'La práctica se interrumpió. Vuelve a practicar.';
            emit();
        } finally {
            if (version === generation) complete();
        }
    }
    function dispose() {
        if (dead) return;
        dead = true;
        generation++;
        complete();
        busy = false;
        status = 'disposed';
        view.destroy();
        emit();
    }
    emit();
    return { start, tick, aim, fire, dispose, snapshot: () => structuredClone(state), currentAngle: () => angle };
}
