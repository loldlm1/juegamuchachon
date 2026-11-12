import { sound, IMediaInstance } from '@pixi/sound';

/** Audio is optional and owns instances, never another view's global mute/stop state. */
export function createPracticeAudio() {
    let enabled = false,
        disposed = false,
        generation = 0,
        effectGeneration = 0;
    const instances = new Map<IMediaInstance, boolean>();
    const stop = () => {
        generation++;
        effectGeneration++;
        for (const instance of instances.keys()) instance.stop();
        instances.clear();
    };
    const play = async (alias: string, loop = false) => {
        if (!enabled || disposed || !sound.exists(alias)) return;
        const current = generation,
            effect = effectGeneration;
        try {
            const instance = await sound.find(alias).play({ loop, volume: loop ? 0.25 : 0.4 });
            if (disposed || !enabled || current !== generation || (!loop && effect !== effectGeneration)) {
                instance.stop();
                return;
            }
            instances.set(instance, loop);
            instance.once('end', () => instances.delete(instance));
        } catch {
            /* Blocked/missing audio cannot change local rules or input. */
        }
    };
    return {
        enable(value: boolean) {
            if (disposed) return;
            enabled = value;
            stop();
            if (enabled) void play('audio/bubbo-bubbo-bg-music.wav', true);
        },
        effect(powers: readonly string[], detached = false) {
            for (const power of powers) void play(`audio/powerup-${power === 'timer' ? 'time' : power}.wav`);
            void play(detached ? 'audio/bubbles-falling.wav' : 'audio/bubble-land-sfx.wav');
        },
        cancelEffects() {
            effectGeneration++;
            for (const [instance, loop] of instances)
                if (!loop) {
                    instance.stop();
                    instances.delete(instance);
                }
        },
        dispose() {
            if (disposed) return;
            disposed = true;
            stop();
        },
    };
}
