/*
 * Cahaya studio untuk ember: panel bercahaya yang dipantulkan permukaannya.
 *
 * Menghitungnya di perangkat pengunjung (PMREM three.js) adalah pekerjaan GPU terberat saat memuat dan
 * membuat intro tersendat. Karena itu hasilnya sudah dihitung sebelumnya dan disimpan di
 * assets/light/studio-light.bin (±130 KB). bakeStudioLight() hanya dipakai bila file itu gagal dimuat.
 *
 * Bila susunan panel di studio() diubah, file .bin tidak lagi cocok: ganti isi loadStudioLight() menjadi
 * `return Promise.resolve(null)` agar cahaya dihitung langsung dari studio().
 */
import * as THREE from 'three';
import lightUrl from '../assets/light/studio-light.bin?url';

function studio() {
  const s = new THREE.Scene();
  s.background = new THREE.Color('#0b0d2a');
  const tgt = new THREE.Vector3(0, 0.2, 0);
  const mat = (hex, k) => new THREE.MeshBasicMaterial({ color: new THREE.Color(hex).multiplyScalar(k), side: THREE.DoubleSide, toneMapped: false });
  const panel = (w, h, hex, k, pos, rotX) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat(hex, k));
    m.position.set(pos[0], pos[1], pos[2]);
    if (rotX === undefined) m.lookAt(tgt);
    else m.rotation.x = rotX;
    s.add(m);
  };
  panel(3, 2.5, '#fff6ea', 5, [-2.5, 1.5, 2.5]);
  panel(2.5, 2, '#e8f0ff', 2.6, [3, 1, 1.5]);
  panel(4, 4, '#ffffff', 3, [0, 4, 0], Math.PI / 2);
  panel(4, 1.5, '#ffffff', 2.6, [0.5, 1.2, -3]);
  panel(2.5, 1.5, '#ffffff', 2.2, [-3, 0.8, -2]);
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.5, 1, 64), mat('#ffd98a', 1.6));
  ring.scale.setScalar(1.5);
  ring.position.set(-3, 0.6, -1);
  ring.lookAt(tgt);
  s.add(ring);
  panel(6, 6, '#c9d2ff', 0.9, [0, -2, 0], -Math.PI / 2);
  return s;
}

/** cadangan: hitung cahaya studio langsung di GPU */
export function bakeStudioLight(renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const s = studio();
  const { texture } = pmrem.fromScene(s, 0, 0.1, 50);
  pmrem.dispose();
  s.traverse((o) => {
    if (o.geometry) o.geometry.dispose();
    if (o.material) o.material.dispose();
  });
  return texture;
}

/* isi file: cubemap 256 px, 6 sisi × 6 tingkat kekasaran, tiap piksel RGB + eksponen bersama (RGBE) */
const SIZE = 256;
const LEVELS = 6;
const PER_FACE = Array.from({ length: LEVELS }, (_, l) => (SIZE >> l) ** 2).reduce((a, b) => a + b, 0);

/** bidang G, R−G, B−G dan eksponen (masing-masing berupa selisih antar-piksel) -> half float RGBA */
function decode(bytes) {
  const n = PER_FACE * 6;
  if (bytes.length !== n * 4) throw new Error('ukuran studio-light.bin tidak sesuai');
  // tabel: eksponen × mantisa 8 bit -> half float
  const half = Array.from({ length: 33 }, (_, e) =>
    Uint16Array.from({ length: 256 }, (_, m) => THREE.DataUtils.toHalfFloat(Math.min(65504, (m / 255) * 2 ** (e - 16)))));
  const out = new Uint16Array(n * 4);
  const one = THREE.DataUtils.toHalfFloat(1);
  let g = 0, dr = 0, db = 0, e = 0;
  for (let i = 0; i < n; i++) {
    g = (g + bytes[i]) & 255;
    dr = (dr + bytes[n + i]) & 255;
    db = (db + bytes[2 * n + i]) & 255;
    e = (e + bytes[3 * n + i]) & 255;
    const t = half[e], o = i * 4;
    out[o] = t[(g + dr) & 255];
    out[o + 1] = t[g];
    out[o + 2] = t[(g + db) & 255];
    out[o + 3] = one;
  }
  return out;
}

async function load() {
  const res = await fetch(lightUrl);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const raw = new Uint8Array(await res.arrayBuffer());
  // sebagian server sudah membuka gzip-nya sendiri
  const zipped = raw[0] === 0x1f && raw[1] === 0x8b;
  const bytes = zipped
    ? new Uint8Array(await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer())
    : raw;
  return decode(bytes);
}

let pixels = null;
/** cahaya studio siap pakai, atau null bila file tidak bisa dimuat/dibaca di browser ini */
export async function loadStudioLight() {
  if (!pixels) {
    pixels = load().catch((err) => {
      console.warn('[Terbaix] Cahaya studio dihitung di perangkat:', err.message);
      return null;
    });
  }
  const data = await pixels;
  if (!data) return null;
  let at = 0;
  const faces = Array.from({ length: 6 }, () => {
    const mipmaps = Array.from({ length: LEVELS }, (_, l) => {
      const width = SIZE >> l, len = width * width * 4;
      const mip = { data: data.subarray(at, at + len), width, height: width };
      at += len;
      return mip;
    });
    return { mipmaps, width: SIZE, height: SIZE };
  });
  const tex = new THREE.CompressedCubeTexture(faces, THREE.RGBAFormat, THREE.HalfFloatType);
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.colorSpace = THREE.LinearSRGBColorSpace;
  tex.generateMipmaps = false;
  tex.isPMREMTexture = true;   // sudah disaring per tingkat kekasaran, tidak perlu dihitung lagi
  tex.needsUpdate = true;
  return tex;
}
