import { pixiPipes } from '@assetpack/core/pixi';

export default {
    entry: './raw-assets',
    output: './public/assets/',
    cache: true,
    pipes: [
        ...pixiPipes({
            cacheBust: false,
            // Preserve original formats/codec settings; stable Ogg serials make exports reproducible.
            audio: {
                outputs: [
                    { formats: ['.mp3'], recompress: false, options: { audioBitrate: 96, audioChannels: 1, audioFrequency: 48000 } },
                    { formats: ['.ogg'], recompress: false, options: { audioBitrate: 32, audioChannels: 1, audioFrequency: 22050,
                        outputOptions: ['-fflags +bitexact', '-flags:a +bitexact'] } },
                ],
            },
            texturePacker: {
                texturePacker: {
                    removeFileExtension: true,
                },
            },
            manifest: {
                output: './public/assets/assets-manifest.json',
            },
        }),
    ],
};
