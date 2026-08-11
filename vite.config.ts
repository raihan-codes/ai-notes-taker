import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
export default defineConfig({
  resolve: { alias: { 'meet-media-api-reference': new URL('./vendor/meet-media-api-samples/web/internal/meetmediaapiclient_impl.ts', import.meta.url).pathname, 'meet-media-api-enums': new URL('./vendor/meet-media-api-samples/web/types/enums.ts', import.meta.url).pathname } },
  plugins: [react(), VitePWA({ injectRegister: 'auto', registerType: 'autoUpdate', workbox: { maximumFileSizeToCacheInBytes: 26 * 1024 * 1024 }, manifest: { name: 'Local Meet Notes', short_name: 'Meet Notes', display: 'standalone', theme_color: '#0b1020', background_color: '#0b1020', icons: [] } })],
  worker: { format: 'es' }
});
