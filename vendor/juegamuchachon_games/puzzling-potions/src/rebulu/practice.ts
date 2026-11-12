import { createSession } from './session.ts';
import type { LocalState } from './session.ts';
import type { Position } from './engine.ts';

const names = [
    '',
    'dragón',
    'rana',
    'tritón',
    'serpiente',
    'araña',
    'yeti',
    'explosión',
    'limpiafila',
    'limpiacolumna',
    'limpiacolor',
];
type PracticeRoot = HTMLElement & { rebuluCleanup?: () => void };

export type PracticeOptions = { assetBase?: string; reducedMotion?: boolean };
export async function mountRebulu(
    root: PracticeRoot,
    loadScene: () => Promise<Pick<typeof import('./scene.ts'), 'createBoardView'>> = () => import('./scene.ts'),
    options: PracticeOptions = {},
) {
    if (root.rebuluCleanup) return;
    const host = root.querySelector<HTMLElement>('#rebulu-board')!;
    const start = root.querySelector<HTMLButtonElement>('#rebulu-start')!,
        restart = root.querySelector<HTMLButtonElement>('#rebulu-restart')!;
    const exit = root.querySelector<HTMLAnchorElement>('#rebulu-exit')!,
        status = root.querySelector<HTMLElement>('#rebulu-status')!;
    const score = root.querySelector<HTMLElement>('#rebulu-score')!,
        time = root.querySelector<HTMLElement>('#rebulu-time')!;
    const phase = root.querySelector<HTMLElement>('#rebulu-phase')!;
    const cell = root.querySelector<HTMLElement>('#rebulu-cell')!,
        end = root.querySelector<HTMLElement>('#rebulu-end')!;
    const startup = new AbortController();
    let disposed = false,
        session: ReturnType<typeof createSession> | undefined;
    const listeners: [EventTarget, string, EventListener][] = [];
    const on = (node: EventTarget, event: string, handler: EventListener) => {
        node.addEventListener(event, handler);
        listeners.push([node, event, handler]);
    };
    const describe = (at: Position) => {
        const state = session?.snapshot();
        cell.textContent = `Fila ${at.row + 1}, columna ${at.column + 1}${state ? `: ${names[state.grid[at.row][at.column]]}` : ''}.`;
    };
    const choose = (p: Position) => {
        if (session) {
            void session.choose(p);
            describe(session.current());
        }
    };
    const update = (state: LocalState) => {
        if (disposed) return;
        root.dataset.status = state.status;
        root.dataset.busy = String(state.busy);
        score.textContent = String(state.score);
        phase.textContent = `${state.phase} de 3`;
        const remaining = Math.ceil(state.remainingMs / 1000);
        time.textContent = `${Math.floor(remaining / 60)}:${String(remaining % 60).padStart(2, '0')}`;
        // Keep live announcements stable; never announce every ticker frame.
        if (status.textContent !== state.message) status.textContent = state.message;
        start.hidden = state.status === 'playing' || state.status === 'ending' || state.status === 'ended';
        restart.disabled = state.status === 'idle';
        end.hidden = state.status !== 'ended';
        host.setAttribute('aria-disabled', String(state.status !== 'playing' || state.busy));
    };
    function cleanup() {
        if (disposed) return;
        disposed = true;
        startup.abort();
        listeners.forEach(([node, event, handler]) => node.removeEventListener(event, handler));
        session?.dispose();
        root.dataset.status = 'disposed';
        delete root.rebuluCleanup;
    }
    root.rebuluCleanup = cleanup;
    on(exit, 'click', cleanup);
    on(window, 'pagehide', cleanup);
    try {
        const { createBoardView } = await loadScene();
        if (disposed) return;
        const view = await createBoardView(
            host,
            { choose, tick: () => session?.tick() },
            { ...options, signal: startup.signal },
        );
        // Application.init is async: navigation may have disposed this mount meanwhile.
        if (disposed || !root.isConnected) {
            view.destroy();
            cleanup();
            return;
        }
        session = createSession(view, {
            now: () => performance.now(),
            seed: () => crypto.getRandomValues(new Uint32Array(1))[0],
            change: update,
        });
        view.draw(session.snapshot());
        on(start, 'click', () => {
            session?.start();
            host.focus();
            describe({ row: 0, column: 0 });
        });
        on(restart, 'click', () => {
            session?.start();
            host.focus();
            describe({ row: 0, column: 0 });
        });
        on(host, 'keydown', ((event: KeyboardEvent) => {
            if (event.repeat) return;
            const directions: Record<string, [number, number]> = {
                ArrowUp: [-1, 0],
                ArrowDown: [1, 0],
                ArrowLeft: [0, -1],
                ArrowRight: [0, 1],
            };
            if (directions[event.key]) {
                event.preventDefault();
                const next = session?.move(...directions[event.key]);
                if (next) describe(next.cursor);
            } else if (['Enter', ' '].includes(event.key)) {
                event.preventDefault();
                choose(session!.current());
            } else if (event.key === 'Escape') {
                event.preventDefault();
                session?.cancel();
            }
        }) as EventListener);
        const audio = root.querySelector<HTMLButtonElement>('#rebulu-audio');
        if (audio) {
            audio.disabled = false;
            on(audio, 'click', () => {
                const enabled = audio.getAttribute('aria-pressed') !== 'true';
                audio.setAttribute('aria-pressed', String(enabled));
                audio.textContent = enabled ? 'Silenciar sonido' : 'Activar sonido';
                view.setAudioEnabled?.(enabled);
            });
        }
        start.textContent = 'Empezar práctica';
        start.disabled = false;
    } catch {
        if (disposed) return;
        session?.dispose();
        root.dataset.status = 'error';
        status.textContent = 'No pudimos iniciar la práctica.';
        start.disabled = false;
        start.hidden = false;
        start.textContent = 'Volver a intentar';
        on(start, 'click', () => {
            cleanup();
            void mountRebulu(root, loadScene, options);
        });
    }
}
