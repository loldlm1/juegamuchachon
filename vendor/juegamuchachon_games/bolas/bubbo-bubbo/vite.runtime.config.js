export default {
    base: './',
    cacheDir: '.vite',
    build: {
        outDir: 'dist/runtime', emptyOutDir: true, copyPublicDir: false,
        lib: { entry: 'src/bolas/runtime.ts', formats: ['es'], fileName: () => 'bolas.js', cssFileName: 'bolas' },
    },
};
