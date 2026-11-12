import '@pixi/sound';
import {
    Assets,
    AssetsManifest,
    extensions,
    ExtensionType,
    Resolver,
    resolveTextureUrl,
    ResolveURLParser,
} from 'pixi.js';

// The original pipeline emits retina JSON atlases; preserve its resolver foundation.
extensions.add({
    extension: ExtensionType.ResolveParser,
    test: (value: string) => Resolver.RETINA_PREFIX.test(value) && value.endsWith('.json'),
    parse: resolveTextureUrl.parse,
} as ResolveURLParser);

let base: string | undefined;
let manifestReady: Promise<AssetsManifest> | undefined;
/** Immutable resource cache is shared only by views of one explicitly selected release. */
export async function loadPracticeAssets(assetBase: string, preload = false) {
    const absolute = new URL(assetBase.endsWith('/') ? assetBase : assetBase + '/', document.baseURI).href;
    if (base && base !== absolute) throw new Error('¡Qué Bolas! already selected a different asset release.');
    if (!manifestReady) {
        base = absolute;
        manifestReady = (async () => {
            const response = await fetch(new URL('assets-manifest.json', absolute));
            if (!response.ok) throw new Error('No se pudieron cargar los recursos de ¡Qué Bolas!.');
            const manifest: AssetsManifest = await response.json();
            if (!Array.isArray(manifest.bundles) || !manifest.bundles.some((bundle) => bundle.name === 'preload')) {
                throw new Error('Manifiesto de ¡Qué Bolas! inválido.');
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
