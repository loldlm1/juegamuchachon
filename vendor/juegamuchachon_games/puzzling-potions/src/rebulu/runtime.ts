import { mountRebulu } from './practice';
import type { PracticeOptions } from './practice';
import './practice.css';
export { createBoardView } from './scene';
export type { SceneOptions, PracticeView, BoardSnapshot } from './scene';
export type { Frame, Position } from './engine';
export type { PracticeView as BoardView } from './scene';

export const REBULU_VERSION = '0.2.0';
const owners = new WeakMap<HTMLElement, { dispose(): void; ready: Promise<void> }>();

/** Mount a self-contained local practice. The caller owns a connected, empty host. */
export function mountPractice(host: HTMLElement, options: PracticeOptions & { onExit?: () => void } = {}) {
    const existing = owners.get(host);
    if (existing) return existing;
    const root = document.createElement('section') as HTMLElement & { rebuluCleanup?: () => void };
    root.className = 'rebulu-practice';
    root.setAttribute('aria-label', 'Rebulú · Práctica');
    root.innerHTML = `<h1>Rebulú <small>Práctica</small></h1>
      <p>Juega a solas durante tres minutos. Sin entradas, premios ni clasificación.</p>
      <dl class="rebulu-meters"><div><dt>Puntos</dt><dd id="rebulu-score">0</dd></div><div><dt>Tiempo</dt><dd id="rebulu-time">3:00</dd></div><div><dt>Etapa</dt><dd id="rebulu-phase">1 de 3</dd></div></dl>
      <p id="rebulu-status" role="status" aria-live="polite">Cargando Rebulú…</p>
      <div id="rebulu-board" role="group" aria-label="Tablero de Rebulú, nueve filas y siete columnas" aria-describedby="rebulu-controls rebulu-cell" tabindex="0"></div>
      <p id="rebulu-cell">Fila 1, columna 1.</p>
      <p id="rebulu-controls">Toca dos piezas vecinas o arrastra para intercambiarlas. Con teclado, usa las flechas y Entrar o Espacio para elegir. Escape cancela la selección. Toca una pieza especial para activarla.</p>
      <p>Las nuevas piezas usan cuatro tipos al empezar, cinco tras el primer minuto y seis tras el segundo. Los poderes ganados se conservan.</p>
      <p id="rebulu-end" hidden>Práctica terminada. Puedes volver a practicar.</p>
      <div class="rebulu-actions"><button id="rebulu-start" disabled>Empezar práctica</button><button id="rebulu-restart" disabled>Volver a practicar</button><button id="rebulu-audio" aria-pressed="false" disabled>Activar sonido</button><button id="rebulu-exit">Salir de práctica</button></div>`;
    host.appendChild(root);
    let disposed = false;
    const exit = root.querySelector<HTMLButtonElement>('#rebulu-exit')!;
    function dispose() {
        if (disposed) return;
        disposed = true;
        root.rebuluCleanup?.();
        exit.removeEventListener('click', leave);
        window.removeEventListener('pagehide', dispose);
        root.remove();
        owners.delete(host);
    }
    function leave() {
        dispose();
        options.onExit?.();
    }
    // Binding registers its disposal listener synchronously before the first await.
    const ready = mountRebulu(root, undefined, options);
    exit.addEventListener('click', leave);
    window.addEventListener('pagehide', dispose);
    const handle = { ready, dispose };
    owners.set(host, handle);
    return handle;
}
