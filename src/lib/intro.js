/**
 * Penghubung halaman ke intro/pemuat (src/preloader/preloader.js).
 * Intro menunggu font + semua aset halaman; bagian yang butuh waktu lebih (ember 3D, gambar kalkulator)
 * menahan intro lewat fungsi di sini. Di halaman tanpa intro, semuanya langsung lanjut.
 */
const pre = () => window.TerbaikPreloader || {};
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const once = (name) => new Promise((r) => window.addEventListener(`terbaik:${name}`, () => r(), { once: true }));

/** intro sedang tampil? */
export const introRunning = () => document.documentElement.classList.contains('tb-loading');

/**
 * Tahan intro sampai `promise` selesai (berhasil atau gagal), paling lama `maxMs`.
 * Panggil sedini mungkin (saat modul dimuat), sebelum aset halaman selesai dimuat.
 */
export function holdIntro(promise, maxMs) {
  const p = pre();
  if (p.waitFor && introRunning()) p.waitFor(promise, maxMs);
}

/** progres sebuah sumber (0..1) untuk garis progres intro; bobot = porsi relatif terhadap font/aset halaman */
export function introProgress(key, value, weight) {
  const p = pre();
  if (p.progress && introRunning()) p.progress(key, value, weight);
}

/**
 * Waktu yang aman untuk pekerjaan GPU berat: setelah logo intro selesai muncul (animasinya tenang),
 * atau setelah intro selesai bila tirainya sudah mulai terbuka. Langsung bila tidak ada intro.
 */
export async function introCalm() {
  if (!introRunning()) return;
  if (pre().leaving) await once('loaded');
  // 'loaded' = pengaman bila intro dilewati karena galat; batas waktu = pengaman terakhir
  else if (!pre().looping) await Promise.race([once('loop'), once('loaded'), wait(4500)]);
}

/** jeda di antara dua langkah GPU: dua frame (paling lama 150 ms), dan tidak pernah saat tirai terbuka */
export async function introBeat() {
  await Promise.race([new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))), wait(150)]);
  if (introRunning() && pre().leaving) await once('loaded');
}

/** halaman mulai digambar di balik tirai, sesaat sebelum tirai terbuka */
export const onIntroPrepare = (fn) => {
  if (!introRunning() || pre().leaving) return () => {};
  window.addEventListener('terbaik:prepare', fn, { once: true });
  return () => window.removeEventListener('terbaik:prepare', fn);
};

/** intro sudah dilepas: animasi berat di halaman boleh mulai. Langsung bila tidak ada intro. */
export async function introDone() {
  if (introRunning()) await once('loaded');
}
