import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig, normalizePath } from 'vite';
import vue from '@vitejs/plugin-vue';
import tailwindcss from '@tailwindcss/vite';
import pxtorem from 'postcss-pxtorem';

const root = dirname(fileURLToPath(import.meta.url));

/*
 * Intro / pemuat (src/preloader/): disisipkan langsung ke HTML di tempat komentar <!-- tb-intro -->,
 * bukan sebagai modul, agar mulai tampil & bergerak sebelum bundle JavaScript selesai diunduh.
 */
function introPlugin() {
  const dir = resolve(root, 'src/preloader');
  const dirN = normalizePath(dir);
  const read = (f) => readFileSync(join(dir, f), 'utf8').trim();
  return {
    name: 'terbaix-intro',
    transformIndexHtml: {
      order: 'pre',
      handler(html) {
        if (!html.includes('<!-- tb-intro -->')) return html;
        return html
          .replace('</head>', () => `  <style>\n${read('preloader.css')}\n</style>\n    <script>\n${read('head.js')}\n</script>\n  </head>`)
          .replace('<!-- tb-intro -->', () => `<div id="tb-preloader" aria-hidden="true"><canvas class="tb-curtain"></canvas><canvas class="tb-logo"></canvas></div>\n    <script>\n${read('preloader.js')}\n</script>`);
      }
    },
    // perubahan file intro -> muat ulang halaman (bukan HMR)
    handleHotUpdate({ file, server }) {
      if (normalizePath(file).startsWith(dirN)) {
        server.ws.send({ type: 'full-reload' });
        return [];
      }
    }
  };
}

// base './' = alamat file relatif, jadi hasil build bisa diletakkan di subfolder mana pun
export default defineConfig({
  base: './',
  plugins: [introPlugin(), vue(), tailwindcss()],
  /*
   * Semua ukuran px di CSS (termasuk kelas Tailwind seperti text-[15px]) diubah ke rem saat build,
   * sehingga seluruh tampilan ikut skala font dasar <html> (80% di desktop, lihat styles/index.css).
   * px di JavaScript (kanvas PDF/PNG, model 3D) tidak terpengaruh. Garis 1px dan media query tetap px.
   */
  css: {
    postcss: {
      plugins: [pxtorem({ rootValue: 16, propList: ['*'], minPixelValue: 2, mediaQuery: false })]
    }
  },
  build: { chunkSizeWarningLimit: 900 },
  // mode dev: siapkan semua pustaka sejak awal, supaya halaman tidak dimuat ulang di tengah intro
  optimizeDeps: {
    include: ['vue', 'gsap', 'gsap/ScrollTrigger', 'lenis', 'jspdf', 'three', 'three/addons/loaders/GLTFLoader.js', 'three/addons/libs/meshopt_decoder.module.js']
  },
  server: { warmup: { clientFiles: ['./src/main.js', './src/three/bucketScene.js'] } }
});
