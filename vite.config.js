import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
export default defineConfig({
    plugins: [
        react(),
        VitePWA({
            registerType: 'autoUpdate',
            includeAssets: ['icon.svg'],
            manifest: {
                name: 'MemoryVault AI',
                short_name: 'MemoryVault',
                description: 'Kho ký ức cá nhân riêng tư có AI',
                theme_color: '#07090f',
                background_color: '#07090f',
                display: 'standalone',
                start_url: '/',
                icons: [
                    { src: '/icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' }
                ]
            }
        })
    ],
    server: {
        proxy: {
            '/api': 'http://localhost:8787'
        }
    }
});
