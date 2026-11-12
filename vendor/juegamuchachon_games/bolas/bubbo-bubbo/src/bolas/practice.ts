import { createSession } from './session.ts';
import type { LocalState } from './session.ts';
const names: Record<string, string> = {
    yellow: 'bola amarilla',
    green: 'bola verde',
    red: 'bola roja',
    blue: 'bola azul',
};
type Root = HTMLElement & { bolasCleanup?: () => void };
export type PracticeOptions = { assetBase?: string; reducedMotion?: boolean };
export async function mountBolas(
    root: Root,
    loadScene: () => Promise<Pick<typeof import('./scene.ts'), 'createBoardView'>> = () => import('./scene.ts'),
    options: PracticeOptions = {},
) {
    if (root.bolasCleanup) return;
    const get = <T extends HTMLElement>(id: string) => root.querySelector<T>(`#bolas-${id}`)!;
    const host = get('board'),
        start = get<HTMLButtonElement>('start'),
        restart = get<HTMLButtonElement>('restart'),
        exit = get('exit'),
        status = get('status');
    const menu = get<HTMLDetailsElement>('menu'),
        left = get<HTMLButtonElement>('left'),
        right = get<HTMLButtonElement>('right'),
        fire = get<HTMLButtonElement>('fire');
    const startup = new AbortController();
    root.dataset.status = 'loading';
    start.disabled = true;
    status.textContent = 'Cargando ¡Qué Bolas!…';
    let dead = false,
        session: ReturnType<typeof createSession> | undefined;
    const listeners: [EventTarget, string, EventListener][] = [];
    const on = (node: EventTarget, type: string, fn: EventListener) => {
        node.addEventListener(type, fn);
        listeners.push([node, type, fn]);
    };
    function update(s: LocalState) {
        if (dead) return;
        root.dataset.status = s.status;
        root.dataset.busy = String(s.busy);
        get('score').textContent = String(s.score);
        const sec = Math.ceil(s.remainingMs / 1000);
        get('time').textContent = `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;
        get('phase').textContent =
            `Etapa ${s.phase} de 3 · descenso ${s.phase === 1 ? '3' : s.phase === 2 ? '2,5' : '2'} s`;
        get('pressure').textContent = s.rowUrgent ? 'Relleno urgente del tablero · 0,15 s por fila.' : '';
        if (status.textContent !== s.message) status.textContent = s.message;
        get('preview').textContent =
            `Actual: ${names[s.queue[0]]}. Siguientes: 1, ${names[s.queue[1]]}; 2, ${names[s.queue[2]]}.`;
        get('freeze').textContent =
            s.freezeMs > 0 ? `❄ Descenso congelado · ${Math.ceil(s.freezeMs / 1000)} s. El reloj continúa.` : '';
        start.hidden = !['idle', 'error'].includes(s.status);
        restart.disabled = s.status === 'idle';
        const disabled = s.status !== 'playing' || s.busy || menu.open;
        for (const control of [left, right, fire]) control.disabled = disabled;
        host.setAttribute('aria-disabled', String(disabled));
        get('end').hidden = !['ended', 'lost', 'error'].includes(s.status);
    }
    function cleanup() {
        if (dead) return;
        dead = true;
        startup.abort();
        listeners.forEach(([n, t, f]) => n.removeEventListener(t, f));
        session?.dispose();
        root.dataset.status = 'disposed';
        delete root.bolasCleanup;
    }
    root.bolasCleanup = cleanup;
    on(exit, 'click', cleanup);
    on(window, 'pagehide', cleanup);
    const shoot = () => {
        if (!menu.open) void session?.fire();
    };
    const adjust = (delta: number) => {
        if (session && !menu.open) session.aim(session.currentAngle() + delta);
    };
    try {
        const { createBoardView } = await loadScene();
        if (dead) return;
        const view = await createBoardView(
            host,
            {
                aim: (angle: number) => {
                    if (!menu.open) session?.aim(angle);
                },
                fire: shoot,
                tick: () => session?.tick(),
            },
            { ...options, signal: startup.signal },
        );
        if (dead || !root.isConnected) {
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
        const resume = () => {
            menu.open = false;
            host.focus();
        };
        on(get('resume'), 'click', resume);
        on(menu, 'keydown', ((e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                e.preventDefault();
                resume();
            }
        }) as EventListener);
        const begin = () => {
            menu.open = false;
            session?.start();
            host.focus();
        };
        on(start, 'click', begin);
        on(restart, 'click', begin);
        on(left, 'click', () => adjust(-0.07));
        on(right, 'click', () => adjust(0.07));
        on(fire, 'click', shoot);
        on(menu, 'toggle', () => {
            if (session)
                update({
                    ...session.snapshot(),
                    status: root.dataset.status as LocalState['status'],
                    busy: root.dataset.busy === 'true',
                    message: status.textContent || '',
                });
        });
        on(host, 'keydown', ((e: KeyboardEvent) => {
            if (e.repeat) return;
            if (e.key === 'Escape') {
                e.preventDefault();
                menu.open = false;
                host.focus();
            } else if (!menu.open && ['ArrowLeft', 'ArrowRight', 'Enter', ' '].includes(e.key)) {
                e.preventDefault();
                if (e.key === 'ArrowLeft') adjust(-0.07);
                else if (e.key === 'ArrowRight') adjust(0.07);
                else shoot();
            }
        }) as EventListener);
        const audio = get<HTMLButtonElement>('audio');
        audio.disabled = false;
        on(audio, 'click', () => {
            const enabled = audio.getAttribute('aria-pressed') !== 'true';
            audio.setAttribute('aria-pressed', String(enabled));
            audio.textContent = enabled ? 'Silenciar sonido' : 'Activar sonido';
            view.setAudioEnabled?.(enabled);
        });
        start.textContent = 'Empezar práctica';
        start.disabled = false;
    } catch {
        if (dead) return;
        session?.dispose();
        root.dataset.status = 'error';
        status.textContent = 'No pudimos iniciar la práctica.';
        start.disabled = false;
        start.hidden = false;
        start.textContent = 'Volver a intentar';
        on(start, 'click', () => {
            cleanup();
            void mountBolas(root, loadScene, options);
        });
    }
}
