import { pixiPipes } from '@assetpack/core/pixi';

export default {
    entry: './raw-assets',
    output: './public/assets/',
    cache: true,
    pipes: [
        ...pixiPipes({
            // Ogg otherwise chooses random serials, changing resource hashes on every clean build.
            audio: {
                outputs: [
                    {
                        formats: ['.mp3'], recompress: false,
                        options: { audioBitrate: 96, audioChannels: 1, audioFrequency: 48000 },
                    },
                    {
                        formats: ['.ogg'], recompress: false,
                        options: {
                            audioBitrate: 32, audioChannels: 1, audioFrequency: 22050,
                            outputOptions: ['-fflags +bitexact', '-flags:a +bitexact'],
                        },
                    },
                ],
            },
            texturePacker: {
                texturePacker: {
                    removeFileExtension: true,
                },
            },
            manifest: {
                output: './public/assets/assets-manifest.json',
            }
        }),
    ],
};
