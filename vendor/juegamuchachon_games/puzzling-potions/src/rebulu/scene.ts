import { Application, Container, Sprite } from 'pixi.js';
import { Match3Piece } from '../match3/Match3Piece';
import { Shelf } from '../ui/Shelf';
import { Cauldron } from '../ui/Cauldron';
import { SmokeCloud } from '../ui/SmokeCloud';
import { TiledBackground } from '../ui/TiledBackground';
import type { Frame, Position } from './engine.ts';
import { loadPracticeAssets } from './assets';
import { createPracticeAudio } from './audio';

// Stable renderer identities, independent of the upstream mode-dependent typesMap.
const textures = [
    '',
    'piece-dragon',
    'piece-frog',
    'piece-newt',
    'piece-snake',
    'piece-spider',
    'piece-yeti',
    'special-blast',
    'special-row',
    'special-column',
    'special-colour',
];
export type SceneOptions = { assetBase?: string; signal?: AbortSignal; reducedMotion?: boolean };
export type BoardSnapshot = { grid: number[][] };
export type PracticeView = {
    draw(state: BoardSnapshot): void;
    animate(frames: Frame[], before: BoardSnapshot): Promise<void>;
    select(cursor: Position, selected: Position | null): void;
    setAudioEnabled(value: boolean): void;
    cancel(): void;
    destroy(): void;
};
const tile = 44,
    width = 414,
    height = 590;
const x = (column: number) => (column - 3) * tile;
const y = (row: number) => (row - 4) * tile;

/** Snapshot/effect presentation only. This module imports no local simulation or Phoenix route/auth. */
export async function createBoardView(
    host: HTMLElement,
    callbacks: { choose(at: Position): void; tick(): void },
    options: SceneOptions = {},
): Promise<PracticeView> {
    const app = new Application();
    const audio = createPracticeAudio();
    const reduced = options.reducedMotion ?? window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let disposed = false,
        initialized = false,
        generation = 0;
    const pieces: Match3Piece[] = [];
    const destroy = () => {
        if (disposed) return;
        disposed = true;
        generation++;
        audio.dispose();
        for (const piece of pieces) piece.cancelAnimation();
        options.signal?.removeEventListener('abort', destroy);
        if (initialized) app.destroy({ removeView: true, releaseGlobalResources: false }, { children: true });
    };
    const check = () => {
        if (disposed || options.signal?.aborted) throw new DOMException('Práctica cancelada.', 'AbortError');
    };
    options.signal?.addEventListener('abort', destroy, { once: true });
    try {
        check();
        await app.init({
            width,
            height,
            backgroundColor: 0xf8f5ef,
            preference: 'webgl',
            resolution: Math.min(window.devicePixelRatio || 1, 2),
            autoDensity: true,
            sharedTicker: false,
        });
        initialized = true;
        // A pending Application.init may resolve after disposal. It still owns a renderer to release.
        if (disposed || options.signal?.aborted) {
            app.destroy({ removeView: true, releaseGlobalResources: false }, { children: true });
            check();
        }
        app.canvas.style.cssText = 'display:block;width:100%;height:auto;touch-action:none';
        app.canvas.setAttribute('aria-hidden', 'true');
        host.appendChild(app.canvas);
        await loadPracticeAssets(options.assetBase ?? new URL('assets/', document.baseURI).href, true);
        check();
        const cauldron = new Cauldron(true, app.ticker, reduced);
        cauldron.position.set(width / 2, height / 2);
        app.stage.addChild(cauldron);
        const smoke = new SmokeCloud(() => app.ticker, reduced);
        smoke.width = width;
        smoke.height = 30;
        app.stage.addChild(smoke);
        await loadPracticeAssets(options.assetBase ?? new URL('assets/', document.baseURI).href);
        check();
        smoke.destroy({ children: true });
        const background = new TiledBackground(() => app.ticker, reduced, { width, height });
        app.stage.addChildAt(background, 0);
        cauldron.position.set(width / 2, height - 76);
        cauldron.scale.set(0.65);
        const board = new Container({ label: 'rebulu-board' });
        board.position.set(width / 2, 242);
        app.stage.addChild(board);
        const shelf = new Shelf();
        shelf.setup({ rows: 9, columns: 7, tileSize: tile });
        board.addChild(shelf);
        for (let row = 0; row < 9; row++)
            for (let column = 0; column < 7; column++) {
                const piece = new Match3Piece(() => app.ticker, reduced);
                piece.label = `rebulu-piece-${row}-${column}`;
                piece.row = row;
                piece.column = column;
                piece.onTap = (at) => callbacks.choose(at);
                piece.onMove = (from, to) => {
                    callbacks.choose(from);
                    callbacks.choose(to);
                };
                board.addChild(piece);
                pieces.push(piece);
            }
        const cursor = Sprite.from('highlight'),
            selected = Sprite.from('highlight');
        for (const mark of [cursor, selected]) {
            mark.anchor.set(0.5);
            mark.width = tile;
            mark.height = tile;
            mark.eventMode = 'none';
            board.addChild(mark);
        }
        cursor.tint = 0x2c136c;
        cursor.alpha = 0.7;
        selected.tint = 0xffd42a;
        selected.visible = false;
        let displayedGrid: number[][] | undefined;
        const drawGrid = (grid: number[][]) => {
            if (disposed) return;
            displayedGrid = grid.map((row) => [...row]);
            for (const piece of pieces) {
                const type = grid[piece.row][piece.column];
                piece.setup({
                    name: textures[type] || 'piece-dragon',
                    type,
                    size: tile,
                    highlight: type >= 7,
                    interactive: true,
                });
                piece.visible = type !== 0;
                piece.position.set(x(piece.column), y(piece.row));
            }
        };
        const cancel = () => {
            generation++;
            audio.cancelEffects();
            displayedGrid = undefined;
            for (const piece of pieces) piece.cancelAnimation();
        };
        app.ticker.add(callbacks.tick);
        return {
            draw(state: BoardSnapshot) {
                // Periodic unchanged server snapshots must not reset a held pointer.
                // Animation and cancellation still force setup to invalidate old continuations.
                if (displayedGrid?.every((row, r) => row.every((type, c) => type === state.grid[r][c]))) return;
                drawGrid(state.grid);
            },
            select(at, active) {
                if (disposed) return;
                cursor.position.set(x(at.column), y(at.row));
                selected.visible = !!active;
                if (active) selected.position.set(x(active.column), y(active.row));
            },
            async animate(frames: Frame[], before: BoardSnapshot) {
                if (disposed) return;
                const current = ++generation;
                drawGrid(before.grid);
                for (const frame of frames) {
                    if (disposed || current !== generation) return;
                    if (!reduced) {
                        if (frame.kind === 'swap' && frame.from && frame.to) {
                            const from = pieces[frame.from.row * 7 + frame.from.column];
                            const to = pieces[frame.to.row * 7 + frame.to.column];
                            await Promise.all([
                                from.animateSwap(x(frame.to.column), y(frame.to.row)),
                                to.animateSwap(x(frame.from.column), y(frame.from.row)),
                            ]);
                        } else if (frame.kind === 'clear') {
                            audio.effect(frame.popped.some((piece) => piece.type >= 7));
                            await Promise.all(
                                frame.popped.map(({ position }) =>
                                    pieces[position.row * 7 + position.column].animatePop(),
                                ),
                            );
                        } else if (frame.kind === 'fall') {
                            drawGrid(frame.grid);
                            const falling = new Set<Match3Piece>();
                            for (const move of frame.moves ?? []) {
                                const from = move[0],
                                    to = move[move.length - 1],
                                    piece = pieces[to.row * 7 + to.column];
                                piece.y = y(from.row);
                                falling.add(piece);
                            }
                            for (const at of frame.spawned ?? []) {
                                const piece = pieces[at.row * 7 + at.column];
                                piece.y = y(at.row) - tile * 3;
                                falling.add(piece);
                            }
                            await Promise.all(
                                [...falling].map((piece) => piece.animateFall(x(piece.column), y(piece.row))),
                            );
                        }
                    } else if (frame.kind === 'clear') audio.effect(frame.popped.some((piece) => piece.type >= 7));
                    if (disposed || current !== generation) return;
                    drawGrid(frame.grid);
                }
            },
            setAudioEnabled(value) {
                audio.enable(value);
            },
            cancel,
            destroy,
        };
    } catch (error) {
        destroy();
        throw error;
    }
}
