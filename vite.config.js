import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import dns from 'dns';
import { arcgisThemeVersionDefine, arcgisThemeVersionHtmlPlugin } from './arcgis-theme-version.js';

dns.setDefaultResultOrder('verbatim');

export default defineConfig(() => {
    return {
        server: {
            port: 3000
        },
        base: './',
        define: arcgisThemeVersionDefine,
        plugins: [react(), arcgisThemeVersionHtmlPlugin()]
    };
});
