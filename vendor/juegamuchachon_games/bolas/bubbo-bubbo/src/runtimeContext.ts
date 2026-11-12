import type { Application } from 'pixi.js';

// Explicit legacy-demo context. Component imports never start main.ts or navigation.
export let app: Application;
export function bindStandaloneApp(application: Application) {
    app = application;
}
