import { sound, IMediaInstance } from '@pixi/sound';

/** Own only instances started by this view; never mute/stop another application's sounds. */
export function createPracticeAudio() {
    let enabled = false;
    let disposed = false;
    let generation = 0;
    let effectGeneration = 0;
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
            // Missing/blocked browser audio never changes a practice result or input path.
        }
    };
    return {
        enable(value: boolean) {
            if (disposed) return;
            enabled = value;
            stop();
            if (enabled) void play('common/bgm-game.mp3', true);
        },
        effect(special: boolean) {
            void play(special ? 'common/sfx-special.wav' : 'common/sfx-match.wav');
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
