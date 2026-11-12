export default {
    base: './',
    build: { rollupOptions: { input: { upstream: 'index.html', practice: 'practice.html' } } },
    server: {
        host: true,
        port: 8000
    },
    define: {
        APP_VERSION: JSON.stringify(process.env.npm_package_version),
    },
}