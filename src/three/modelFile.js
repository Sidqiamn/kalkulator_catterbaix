/*
 * File model 3D ember + pemuatannya selama intro.
 * web: terkompresi Meshopt (±1,1 MB, butuh WebAssembly) · std: cadangan tanpa kompresi (±2 MB).
 * Bila file .glb disimpan di CDN atau hosting lain, isi alamatnya di file .env:
 *   VITE_MODEL_WEB=https://cdn.contoh.com/terbaix_bucket_web.glb
 *   VITE_MODEL_STD=https://cdn.contoh.com/terbaix_bucket_std.glb
 */
import webUrl from '../assets/models/terbaix_bucket_web.glb?url';
import stdUrl from '../assets/models/terbaix_bucket_std.glb?url';

const WEB = import.meta.env.VITE_MODEL_WEB || webUrl;
const STD = import.meta.env.VITE_MODEL_STD || stdUrl;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

/** Jalankan `fn` sampai berhasil, paling banyak 1 + pauses.length kali */
async function retry(fn, pauses) {
  for (let i = 0; ; i++) {
    try {
      return await fn(i);
    } catch (err) {
      if (i >= pauses.length) throw err;
      await wait(pauses[i]);
    }
  }
}

async function download(url, fresh, onProgress) {
  const res = await fetch(url, fresh ? { cache: 'reload' } : undefined);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const total = Number(res.headers.get('content-length')) || 0;
  const reader = res.body && total ? res.body.getReader() : null;
  const chunks = [];
  if (reader) {
    let got = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      chunks.push(value);
      got += value.length;
      onProgress(Math.min(1, got / total));
    }
  } else chunks.push(await res.arrayBuffer());
  onProgress(1);
  return URL.createObjectURL(new Blob(chunks, { type: 'model/gltf-binary' }));
}

let file = null;
const listeners = new Set();
/** Unduh file model sekali (dicoba ulang bila jaringan putus) -> alamat { web, std } untuk adegan 3D */
export function loadModelFile(onProgress) {
  if (onProgress) listeners.add(onProgress);
  if (!file) {
    file = retry((i) => download(WEB, i > 0, (p) => listeners.forEach((f) => f(p))), [500, 1500])
      .catch(() => WEB)   // biarkan GLTFLoader mencoba sendiri, lalu memakai file cadangan
      .then((web) => ({ web, std: STD }));
  }
  return file;
}

let code = null;
/** Kode adegan three.js, dimuat terpisah dari halaman */
export function loadSceneCode() {
  if (!code) {
    code = retry(() => import('./bucketScene.js'), [500, 1500]);
    // sekalian memuat cahaya studio (memberi tahu lewat null bila gagal, tidak pernah melempar galat)
    import('./studioLight.js').then((m) => m.loadStudioLight()).catch(() => {});
    code.catch(() => { code = null; });   // gagal: panggilan berikutnya mencoba lagi
  }
  return code;
}
