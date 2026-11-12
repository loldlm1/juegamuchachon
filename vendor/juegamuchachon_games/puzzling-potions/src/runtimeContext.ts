import type { Application } from 'pixi.js';

// Legacy demo screens share this explicit context. Importing presentation never boots main.ts.
// Embedded Rebulú components receive their own application clock instead.
export let app: Application;
export function bindStandaloneApp(application: Application) {
    app = application;
}
