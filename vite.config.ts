import { policyPaths, renderPolicy } from './server/policies';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';

export default defineConfig(() => {
  return {
    build: {
      rollupOptions: {
        output: {
          manualChunks(id) {
            const modulePath = id.replaceAll('\\', '/');
            if (/\/node_modules\/(?:react|react-dom|scheduler)\//.test(modulePath)) return 'vendor-react';
            if (/\/node_modules\/(?:lucide-react|motion|framer-motion)\//.test(modulePath)) return 'vendor-ui';
            if (modulePath.includes('/node_modules/lunar-javascript/')) return 'vendor-lunar';
            if (modulePath.includes('/node_modules/iztro/')) return 'vendor-iztro';
            if (modulePath.includes('/node_modules/polygon-clipping/')) return 'vendor-geometry';
          },
        },
      },
    },
    resolve: {
      alias: [{find:'@', replacement:path.resolve(import.meta.dirname,'.')},{find: /^(?:\.\/|\.\/lib\/)readingLocale$/, replacement: path.resolve(import.meta.dirname, 'src/lib/readingLocale.browser.ts')}],
    },
    plugins: [
      react(),
      {
        name: 'keep-chart-audit-offline',
        generateBundle(_, bundle) {
          for (const entry of Object.values(bundle)) {
            if (entry.type !== 'chunk') continue;
            for (const id of Object.keys(entry.modules)) {
              if (/\/(?:@openfate\/|scripts\/openFateCheck\.ts\b)/i.test(id.replaceAll('\\', '/'))) {
                this.error('Internal chart audit dependency in client bundle: ' + entry.fileName);
              }
            }
          }
        },
      },
      {
        name: 'static-policy-pages',
        apply: 'build',
        generateBundle() {
          for (const path of policyPaths) {
            this.emitFile({type: 'asset', fileName: path.slice(1) + '/index.html', source: renderPolicy(path)});
          }
        },
      },
      tailwindcss(),
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(import.meta.dirname, 'dist');
          const srcAssets = path.resolve(import.meta.dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
    ],
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
