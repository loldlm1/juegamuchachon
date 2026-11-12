import { act, advance, newRound, isSpecial } from './engine.ts';
import type { Frame, Position, Round } from './engine.ts';
export type LocalState = Omit<Round, 'status'> & {
    status: 'playing' | 'ending' | 'ended' | 'idle' | 'disposed';
    busy: boolean;
    message: string;
};
export interface BoardView {
    draw(state: Round): void;
    animate(frames: Frame[], before: Round): Promise<void>;
    select(cursor: Position, selected: Position | null): void;
    cancel?(): void;
    destroy(): void;
}
export function createSession(
    view: BoardView,
    options: { now: () => number; seed: () => number; change: (s: LocalState) => void },
) {
    let state = newRound(options.seed()),
        status: LocalState['status'] = 'idle',
        selected: Position | null = null;
    let cursor = { row: 0, column: 0 },
        busy = false,
        disposed = false,
        generation = 0,
        last = 0,
        message = 'Pulsa Empezar práctica.';
    const emit = () => options.change({ ...state, status, busy, message });
    const tick = () => {
        if (disposed || status !== 'playing') return;
        const now = options.now(),
            phase = state.phase;
        advance(state, Math.max(0, now - last));
        last = now;
        if (state.phase !== phase && !busy)
            message = `Etapa ${state.phase} de 3 · Las nuevas piezas usan ${state.ordinaryTypes.length} tipos.`;
        if (state.status === 'ended') {
            status = busy ? 'ending' : 'ended';
            selected = null;
            message = busy ? 'Terminando la jugada…' : 'Práctica terminada.';
            view.select(cursor, null);
        }
        emit();
    };
    function start() {
        if (disposed) return;
        generation++;
        view.cancel?.();
        state = newRound(options.seed());
        selected = null;
        cursor = { row: 0, column: 0 };
        last = options.now();
        status = 'playing';
        busy = false;
        message = 'Forma combinaciones de tres o más.';
        view.draw(state);
        view.select(cursor, selected);
        emit();
    }
    async function choose(at: Position) {
        if (
            disposed ||
            status !== 'playing' ||
            busy ||
            !Number.isInteger(at.row) ||
            !Number.isInteger(at.column) ||
            at.row < 0 ||
            at.row > 8 ||
            at.column < 0 ||
            at.column > 6
        )
            return;
        tick();
        if (status !== 'playing') return;
        cursor = at;
        const special = isSpecial(state.grid[at.row][at.column]);
        if (!selected && !special) {
            selected = { ...at };
            view.select(cursor, selected);
            emit();
            return;
        }
        const previous = selected;
        selected = null;
        view.select(cursor, null);
        const before = structuredClone(state);
        const action = previous ? { kind: 'swap', from: previous, to: at } : { kind: 'tap', at };
        const result = act(state, action);
        if (!result.accepted) {
            message = 'Ese intercambio no forma una combinación.';
            if (!previous || Math.abs(previous.row - at.row) + Math.abs(previous.column - at.column) !== 1) {
                emit();
                return;
            }
            const swapped = before.grid.map((row) => row.slice());
            [swapped[previous.row][previous.column], swapped[at.row][at.column]] = [
                swapped[at.row][at.column],
                swapped[previous.row][previous.column],
            ];
            result.frames.push(
                { kind: 'swap', grid: swapped, score: state.score, combo: 0, popped: [], from: previous, to: at },
                { kind: 'swap', grid: before.grid, score: state.score, combo: 0, popped: [], from: at, to: previous },
            );
        }
        busy = true;
        message =
            result.recovery && result.recovery.kind !== 'none' ? 'Reorganizando el tablero…' : 'Resolviendo la jugada…';
        const current = ++generation;
        emit();
        try {
            await view.animate(result.frames, before);
            if (disposed || current !== generation) return;
            view.draw(state);
            busy = false;
            // Charge animation wall time before exposing another input, even without a ticker frame.
            if (status === 'playing') tick();
            status = state.status === 'ended' ? 'ended' : 'playing';
            const combo = Math.max(0, ...result.frames.map((frame) => frame.combo));
            message =
                state.endReason === 'work-limit'
                    ? 'No pudimos continuar la práctica. Vuelve a practicar.'
                    : state.status === 'ended'
                      ? 'Práctica terminada.'
                      : !result.accepted
                        ? 'Ese intercambio no forma una combinación.'
                        : result.recovery && result.recovery.kind !== 'none'
                          ? 'Tablero reorganizado. Sigue jugando.'
                          : combo > 1
                            ? `Cascada ×${combo}`
                            : 'Combinación resuelta.';
            emit();
        } catch {
            if (disposed || current !== generation) return;
            busy = false;
            status = 'ended';
            state.status = 'ended';
            message = 'No pudimos continuar la práctica. Vuelve a practicar.';
            emit();
        }
    }
    function move(dr: number, dc: number) {
        if (disposed || status !== 'playing' || busy) return;
        cursor = {
            row: Math.max(0, Math.min(8, cursor.row + dr)),
            column: Math.max(0, Math.min(6, cursor.column + dc)),
        };
        view.select(cursor, selected);
        return { cursor: { ...cursor }, type: state.grid[cursor.row][cursor.column] };
    }
    function cancel() {
        if (disposed) return;
        selected = null;
        view.select(cursor, null);
    }
    function dispose() {
        if (disposed) return;
        disposed = true;
        generation++;
        busy = false;
        status = 'disposed';
        view.destroy();
        emit();
    }
    emit();
    return {
        start,
        tick,
        choose,
        move,
        cancel,
        dispose,
        snapshot: () => structuredClone(state),
        current: () => ({ ...cursor }),
    };
}
