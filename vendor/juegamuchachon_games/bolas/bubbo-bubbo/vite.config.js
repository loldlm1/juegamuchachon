export default {
    base: './',
    cacheDir: '.vite',
    build: { rollupOptions: { input: { upstream: 'index.html', practice: 'practice.html' } } },
};
