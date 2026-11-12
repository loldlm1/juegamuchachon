export default {
    base: './',
    build: {
        outDir: 'dist/runtime',
        emptyOutDir: true,
        copyPublicDir: false,
        lib: { entry: 'src/rebulu/runtime.ts', formats: ['es'], fileName: () => 'rebulu.js', cssFileName: 'rebulu' },
    },
};
