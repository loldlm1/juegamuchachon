import { Application, Container, Sprite, Texture, TilingSprite } from 'pixi.js';
import { BubbleView } from '../game/entities/BubbleView';
import { Cannon } from '../game/entities/Cannon';
import { BubbleReserve } from '../game/entities/BubbleReserve';
import { LoadScreen } from '../screens/LoadScreen';
import { LaserLine } from '../ui/LaserLine';
import type { Ball, BubbleKey, Point, ShotAction } from './engine.ts';
import { loadPracticeAssets } from './assets';
import { createPracticeAudio } from './audio';

export type SceneOptions = { assetBase?: string; signal?: AbortSignal; reducedMotion?: boolean };
// Renderer projections never require seed, future stream, private clock or score authority.
export type BoardSnapshot = {
    balls: Pick<Ball, 'id' | 'x' | 'y' | 'key'>[];
    queue: readonly BubbleKey[];
    pendingShot?: unknown;
};
export type PracticeView = {
    draw(state: BoardSnapshot): void;
    aim(angle: number): void;
    animate(action: ShotAction, before: BoardSnapshot): Promise<void>;
    cancel(): void;
    setAudioEnabled(value: boolean): void;
    destroy(): void;
};
const width = 428,
    height = 955,
    top = -945,
    cannonY = -70,
    dangerY = -145;

/** Original source presentation driven by current snapshots/effects; no local rules run here. */
export async function createBoardView(
    host: HTMLElement,
    callbacks: { aim(angle: number): void; fire(): void; tick(): void },
    options: SceneOptions = {},
): Promise<PracticeView> {
    const app = new Application(),
        audio = createPracticeAudio();
    const reduced = options.reducedMotion ?? window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let disposed = false,
        initialized = false,
        epoch = 0;
    let loader: LoadScreen | undefined, cannon: Cannon | undefined, laser: LaserLine | undefined;
    const reserves: BubbleReserve[] = [],
        bubbles = new Set<BubbleView>();
    const sprites = new Map<number, BubbleView>();
    const pending = new Set<() => void>();
    const listeners: [EventTarget, string, EventListener][] = [];
    let press: { id: number; x: number; y: number } | null = null;
    const cancelPress = () => {
        press = null;
    };
    const cancel = () => {
        epoch++;
        audio.cancelEffects();
        for (const finish of [...pending]) finish();
        for (const bubble of bubbles) bubble.cancel();
        cannon?.cancel();
        reserves.forEach((reserve) => reserve.cancel());
        laser?.cancel();
        cancelPress();
    };
    const destroy = () => {
        if (disposed) return;
        disposed = true;
        cancel();
        audio.dispose();
        options.signal?.removeEventListener('abort', destroy);
        listeners.forEach(([node, type, fn]) => node.removeEventListener(type, fn));
        loader?.destroy({ children: true });
        loader = undefined;
        for (const bubble of bubbles) bubble.destroy();
        bubbles.clear();
        sprites.clear();
        cannon?.destroy();
        reserves.forEach((reserve) => reserve.destroy());
        laser?.destroy();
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
            backgroundColor: 0x030320,
            preference: 'webgl',
            sharedTicker: false,
            autoDensity: true,
            resolution: Math.min(window.devicePixelRatio || 1, 2),
        });
        initialized = true;
        if (disposed || options.signal?.aborted) {
            app.destroy({ removeView: true, releaseGlobalResources: false }, { children: true });
            check();
        }
        // Scale the complete source field to the host and viewport without changing world/input coordinates.
        app.canvas.style.cssText = `display:block;width:100%;height:auto;max-width:min(${width}px,calc((100svh - 2rem) * ${width / height}));margin-inline:auto;touch-action:none`;
        app.canvas.setAttribute('aria-hidden', 'true');
        host.appendChild(app.canvas);
        const base = options.assetBase ?? new URL('assets/', document.baseURI).href;
        await loadPracticeAssets(base, true);
        check();
        loader = new LoadScreen(reduced);
        loader.resize(width, height);
        app.stage.addChild(loader);
        const loading = () => loader?.update(app.ticker);
        app.ticker.add(loading);
        await loadPracticeAssets(base);
        check();
        app.ticker.remove(loading);
        loader.destroy({ children: true });
        loader = undefined;
        app.stage.label = 'bolas-practice-stage';
        const background = new TilingSprite({
            texture: Texture.from('background-tile'),
            width,
            height,
            tileScale: { x: 2, y: 2 },
        });
        app.stage.addChild(background);
        const world = new Container({ label: 'bolas-world' });
        world.position.set(width / 2, -top);
        app.stage.addChild(world);
        const field = new Container({ label: 'bolas-field' }),
            effects = new Container({ label: 'bolas-effects' });
        world.addChild(field);
        const bottom = Sprite.from('bottom-tray');
        bottom.anchor.set(0.5, 1);
        bottom.width = width;
        bottom.height = 115;
        world.addChild(bottom);
        laser = new LaserLine();
        laser.view.position.set(-width / 2, dangerY);
        world.addChild(laser.view);
        const guide = Sprite.from('shot-visualiser');
        guide.anchor.set(0.5, 1);
        guide.position.set(0, cannonY);
        guide.alpha = 0.65;
        guide.height = 160;
        world.addChild(guide, effects);
        cannon = new Cannon(reduced);
        cannon.view.position.set(0, cannonY);
        cannon.view.scale.set(0.45);
        world.addChild(cannon.view);
        for (let index = 0; index < 2; index++) {
            const reserve = new BubbleReserve(reduced);
            reserve.view.scale.set(0.32);
            reserve.view.position.set(-170 + index * 60, cannonY + 10);
            reserve.view.label = `bolas-preview-${index + 1}`;
            reserves.push(reserve);
            world.addChild(reserve.view);
        }
        const createBubble = (key: BubbleKey) => {
            const bubble = new BubbleView(key, reduced);
            bubbles.add(bubble);
            return bubble;
        };
        const releaseBubble = (bubble: BubbleView) => {
            bubbles.delete(bubble);
            bubble.destroy();
        };
        const clearEffects = () => {
            for (const bubble of [...bubbles]) if (bubble.view.parent === effects) releaseBubble(bubble);
        };
        let angle = -Math.PI / 2;
        const aim = (value: number) => {
            if (disposed || !Number.isFinite(value)) return;
            angle = value;
            cannon!.rotation = angle + Math.PI / 2;
            guide.rotation = angle + Math.PI / 2;
        };
        const draw = (state: BoardSnapshot) => {
            if (disposed) return;
            const ids = new Set(state.balls.map((ball) => ball.id));
            for (const [id, bubble] of sprites)
                if (!ids.has(id)) {
                    releaseBubble(bubble);
                    sprites.delete(id);
                }
            for (const ball of state.balls) {
                let bubble = sprites.get(ball.id);
                if (!bubble) {
                    bubble = createBubble(ball.key);
                    sprites.set(ball.id, bubble);
                    field.addChild(bubble.view);
                }
                if (bubble.type !== ball.key) bubble.type = ball.key;
                bubble.view.label = `ball-${ball.id}-${ball.key}`;
                bubble.view.position.set(ball.x, ball.y);
                bubble.view.alpha = 1;
                bubble.view.scale.set(1);
            }
            cannon!.type = state.pendingShot ? 'empty' : state.queue[0];
            reserves.forEach((reserve, index) => {
                reserve.type = state.queue[index + 1];
            });
            aim(angle);
        };
        const tween = (duration: number, update: (progress: number) => void) => {
            if (disposed) return Promise.resolve();
            if (reduced) {
                update(1);
                return Promise.resolve();
            }
            const start = performance.now();
            update(0);
            return new Promise<void>((resolve) => {
                const finish = () => {
                    app.ticker.remove(step);
                    pending.delete(finish);
                    resolve();
                };
                const step = () => {
                    if (disposed) {
                        finish();
                        return;
                    }
                    const progress = Math.min(1, (performance.now() - start) / duration);
                    update(progress);
                    if (progress === 1) finish();
                };
                pending.add(finish);
                app.ticker.add(step);
            });
        };
        const animate = async (action: ShotAction, before: BoardSnapshot) => {
            if (disposed) return;
            cancel();
            clearEffects();
            const generation = epoch;
            draw(before);
            const projectile = createBubble(action.key);
            effects.addChild(projectile.view);
            const path = action.path.length > 1 ? action.path : [{ x: 0, y: cannonY }, action.attached];
            await tween(260, (progress) => {
                const value = progress * (path.length - 1),
                    index = Math.min(path.length - 2, Math.floor(value)),
                    a = path[index],
                    b = path[index + 1],
                    part = value - index;
                projectile.view.position.set(a.x + (b.x - a.x) * part, a.y + (b.y - a.y) * part);
            });
            if (disposed || generation !== epoch) return;
            projectile.view.position.set(action.attached.x, action.attached.y);
            projectile.shimmer();
            audio.effect(action.powers, action.detached.length > 0);
            if (!reduced) laser!.pulse();
            const lookup = (ball: Ball) => (ball.id === action.attached.id ? projectile : sprites.get(ball.id));
            const cleared = [...action.matched, ...action.destroyed];
            await tween(160, (progress) => {
                for (const ball of cleared) {
                    const bubble = lookup(ball);
                    if (bubble) {
                        bubble.view.alpha = 1 - progress;
                        bubble.view.scale.set(1 + progress * 0.3);
                    }
                }
            });
            if (disposed || generation !== epoch) return;
            await tween(220, (progress) => {
                for (const ball of action.detached) {
                    const bubble = lookup(ball);
                    if (bubble) {
                        bubble.view.y = ball.y + progress * 100;
                        bubble.view.alpha = 1 - progress;
                    }
                }
            });
            if (disposed || generation !== epoch) return;
            clearEffects();
        };
        const point = (event: PointerEvent): Point => {
            const rect = app.canvas.getBoundingClientRect();
            return {
                x: ((event.clientX - rect.left) * width) / rect.width - width / 2,
                y: ((event.clientY - rect.top) * height) / rect.height + top,
            };
        };
        const target = (event: PointerEvent) => {
            const at = point(event);
            callbacks.aim(Math.atan2(at.y - cannonY, at.x));
        };
        const down = (event: PointerEvent) => {
            if (disposed || event.button !== 0 || press) return;
            press = { id: event.pointerId, x: event.clientX, y: event.clientY };
            target(event);
            host.focus({ preventScroll: true });
        };
        const move = (event: PointerEvent) => {
            if (disposed) return;
            if (press && Math.hypot(event.clientX - press.x, event.clientY - press.y) > 10) {
                cancelPress();
                return;
            }
            if (event.pointerType !== 'touch') target(event);
        };
        const up = (event: PointerEvent) => {
            if (disposed || !press || press.id !== event.pointerId) return;
            const start = press;
            cancelPress();
            if (Math.hypot(event.clientX - start.x, event.clientY - start.y) > 10) return;
            target(event);
            callbacks.fire();
        };
        listeners.push(
            [app.canvas, 'pointerdown', down as EventListener],
            [app.canvas, 'pointermove', move as EventListener],
            [app.canvas, 'pointerup', up as EventListener],
            [app.canvas, 'pointercancel', cancelPress],
            [app.canvas, 'pointerleave', cancelPress],
            [window, 'blur', cancelPress],
            [window, 'scroll', cancelPress],
            [host, 'blur', cancelPress],
        );
        listeners.forEach(([node, type, fn]) => node.addEventListener(type, fn));
        app.ticker.maxFPS = 60;
        app.ticker.add(() => {
            callbacks.tick();
            if (!reduced) laser?.update(app.ticker.deltaTime);
        });
        return {
            draw,
            aim,
            animate,
            setAudioEnabled: audio.enable,
            cancel: () => {
                cancel();
                clearEffects();
            },
            destroy,
        };
    } catch (error) {
        destroy();
        throw error;
    }
}
