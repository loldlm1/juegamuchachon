import { mountBolas } from './practice';
import type { PracticeOptions } from './practice';
import './practice.css';
export { createBoardView } from './scene';
export type { SceneOptions, PracticeView, BoardSnapshot } from './scene';
export type { ShotAction, Point, Ball, BubbleKey } from './engine';
export const BOLAS_VERSION = '0.2.0';
const owners = new WeakMap<HTMLElement, { ready: Promise<void>; dispose(): void }>();

/** Explicit connected-host ownership. Practice contains no platform transport or storage. */
export function mountPractice(host: HTMLElement, options: PracticeOptions & { onExit?: () => void } = {}) {
    const existing = owners.get(host);
    if (existing) return existing;
    const root = document.createElement('section') as HTMLElement & { bolasCleanup?: () => void };
    root.className = 'bolas-practice';
    root.setAttribute('aria-label', '¡Qué Bolas! · Práctica');
    root.innerHTML = `<h1>¡Qué Bolas! <small>Práctica</small></h1>
      <p>Juega a solas durante tres minutos. Sin entradas, premios ni clasificación.</p>
      <dl class="bolas-meters"><div><dt>Puntos</dt><dd id="bolas-score">0</dd></div><div><dt>Tiempo</dt><dd id="bolas-time">3:00</dd></div></dl>
      <p id="bolas-phase">Etapa 1 de 3 · descenso 3 s</p>
      <p id="bolas-status" role="status" aria-live="polite">Cargando ¡Qué Bolas!…</p>
      <div id="bolas-board" role="group" aria-label="Tablero de ¡Qué Bolas!" aria-describedby="bolas-controls bolas-preview" tabindex="0"></div>
      <p id="bolas-preview"></p><p id="bolas-pressure"></p><p id="bolas-freeze"></p>
      <p id="bolas-controls">Apunta y toca para disparar y unir tres o más bolas iguales. Con teclado, usa las flechas izquierda y derecha para apuntar y Entrar o Espacio para disparar. No puedes disparar mientras se resuelve una jugada.</p>
      <div class="bolas-actions"><button id="bolas-left" disabled>Apuntar a la izquierda</button><button id="bolas-right" disabled>Apuntar a la derecha</button><button id="bolas-fire" disabled>Disparar</button></div>
      <p>El descenso cambia a 2,5 s tras el primer minuto y 2 s tras el segundo. Con menos de ocho filas, el relleno urgente usa 0,15 s. Los poderes conservan sus efectos; congelar el descenso no añade tiempo.</p>
      <p id="bolas-end" hidden>Tu práctica terminó. Puedes volver a practicar.</p>
      <details id="bolas-menu"><summary>Menú de práctica</summary><p>El reloj continúa mientras el menú está abierto.</p><button id="bolas-resume">Continuar práctica</button></details>
      <div class="bolas-actions"><button id="bolas-start" disabled>Empezar práctica</button><button id="bolas-restart" disabled>Volver a practicar</button><button id="bolas-audio" aria-pressed="false" disabled>Activar sonido</button><button id="bolas-exit">Salir de práctica</button></div>`;
    host.appendChild(root);
    let disposed = false;
    const exit = root.querySelector<HTMLButtonElement>('#bolas-exit')!;
    function dispose() {
        if (disposed) return;
        disposed = true;
        root.bolasCleanup?.();
        exit.removeEventListener('click', leave);
        window.removeEventListener('pagehide', dispose);
        root.remove();
        owners.delete(host);
    }
    function leave() {
        dispose();
        options.onExit?.();
    }
    const ready = mountBolas(root, undefined, options);
    exit.addEventListener('click', leave);
    window.addEventListener('pagehide', dispose);
    const handle = { ready, dispose };
    owners.set(host, handle);
    return handle;
}
