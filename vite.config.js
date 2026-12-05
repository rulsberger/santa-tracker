import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import dns from 'dns';
import { arcgisThemeVersionDefine, arcgisThemeVersionHtmlPlugin } from './arcgis-theme-version.js';

dns.setDefaultResultOrder('verbatim');

export default defineConfig(() => {
  return {
    server: {
      port: 3200
    },
    base: './',
    define: arcgisThemeVersionDefine,
    build: {
      // Keep CSS light-dark() native; lowering it breaks Calcite's color tokens in shadow DOM
      cssTarget: ['chrome123', 'edge123', 'firefox120', 'safari17.5']
    },
    plugins: [react(), arcgisThemeVersionHtmlPlugin()]
  };
});
