import { defineConfig } from 'vite'
// относительные пути: сборка открывается и на GitHub Pages, и из любой папки сервера
export default defineConfig({ base: './', build: { chunkSizeWarningLimit: 1600 }, worker: { format: 'es' }, server: { port: 5210, strictPort: true, headers: { 'Document-Policy': 'js-profiling' } } })
