import { sound, IMediaInstance } from '@pixi/sound';

/** Own only instances started by this view; never mute/stop another application's sounds. */
export function createPracticeAudio() {
    let enabled = false;
    let disposed = false;
    let generation = 0;
    const instances = new Set<IMediaInstance>();
    const stop = () => {
        generation++;
        for (const instance of instances) instance.stop();
        instances.clear();
    };
    const play = async (alias: string, loop = false) => {
        if (!enabled || disposed || !sound.exists(alias)) return;
        const current = generation;
        try {
            const instance = await sound.find(alias).play({ loop, volume: loop ? 0.25 : 0.4 });
            if (disposed || !enabled || current !== generation) {
                instance.stop();
                return;
            }
            instances.add(instance);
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
        dispose() {
            if (disposed) return;
            disposed = true;
            stop();
        },
    };
}
