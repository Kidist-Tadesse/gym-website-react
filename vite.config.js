import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
    plugins: [react()],
    // Absolute paths: admin screens like /admin/members must find /assets/...
    base: '/',
    build: {
        outDir: 'dist',
        emptyOutDir: true,
    },
    // `npm run dev` (React on :5173) sends API calls to the Node server on :3000
    server: {
        proxy: {
            '/api': 'http://localhost:3000',
        },
    },
});
