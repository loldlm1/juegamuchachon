import '@esotericsoftware/spine-pixi-v8';
import '@pixi/sound';
import { Assets, AssetsManifest } from 'pixi.js';

// Pixi owns shared immutable asset caches. A runtime module uses one explicit release base;
// multiple views of that release share it, but own their rendering/input/audio instances.
let base: string | undefined;
let manifestReady: Promise<AssetsManifest> | undefined;
export async function loadPracticeAssets(assetBase: string, preload = false) {
    const absolute = new URL(assetBase.endsWith('/') ? assetBase : assetBase + '/', document.baseURI).href;
    if (base && base !== absolute) throw new Error('Rebulú already selected a different asset release.');
    if (!manifestReady) {
        base = absolute;
        manifestReady = (async () => {
            const response = await fetch(new URL('assets-manifest.json', absolute));
            if (!response.ok) throw new Error('No se pudieron cargar los recursos de Rebulú.');
            const manifest: AssetsManifest = await response.json();
            if (!Array.isArray(manifest.bundles) || !manifest.bundles.some((bundle) => bundle.name === 'preload')) {
                throw new Error('Manifiesto de Rebulú inválido.');
            }
            await Assets.init({ manifest, basePath: absolute });
            return manifest;
        })().catch((error: unknown) => {
            base = undefined;
            manifestReady = undefined;
            throw error;
        });
    }
    const manifest = await manifestReady;
    await Assets.loadBundle(preload ? ['preload'] : manifest.bundles.map((bundle) => bundle.name));
}
