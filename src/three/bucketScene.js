/*
 * Adegan 3D ember Terbaix (three.js).
 * Dibuat oleh composables/useBucketStage.js, lalu digambar ulang setiap frame lewat render(V)
 * dengan pose dari stageController (posisi layar, ukuran, putaran, tutup terbuka).
 *
 * Dua hal yang menjaga gambar tetap tajam sekaligus ringan:
 * - resolusi selalu mengikuti layar (devicePixelRatio), tidak pernah diturunkan;
 * - canvas hanya sebesar area di sekitar ember, bukan seluruh layar, dan ikut bergeser bersama ember.
 *
 * Penyiapan di GPU dipecah menjadi langkah kecil. Di antara langkah, `beat()` memberi intro waktu untuk
 * menggambar. Cahaya studio sudah dihitung sebelumnya (studioLight.js), shader dikompilasi di latar.
 */
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { bakeStudioLight, loadStudioLight } from './studioLight.js';

const FOV = 30;
const FOV_T = Math.tan(THREE.MathUtils.degToRad(FOV) / 2);
const DIST = 1.6;
const BUCKET_H = 0.43;

/* bayangan kontak lembut di bawah ember */
function blobTex() {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  const gr = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  gr.addColorStop(0, 'rgba(255,255,255,1)');
  gr.addColorStop(0.4, 'rgba(255,255,255,.9)');
  gr.addColorStop(0.5, 'rgba(255,255,255,.5)');
  gr.addColorStop(0.72, 'rgba(255,255,255,.14)');
  gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr;
  g.fillRect(0, 0, 256, 256);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

const c01 = (v) => Math.min(1, Math.max(0, v));
const easeInOut = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
const easeOut = (x) => 1 - Math.pow(1 - x, 3);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

function wasmSupported() {
  try {
    new WebAssembly.Module(new Uint8Array([0, 97, 115, 109, 1, 0, 0, 0]));
    return true;
  } catch {
    return false;
  }
}

/**
 * @param {object} o
 * @param {HTMLElement} o.container  elemen tempat canvas ditambahkan
 * @param {{web: string, std: string}} o.models  web = Meshopt (butuh WebAssembly), std = cadangan
 * @param {() => object} o.getView   pose saat ini (untuk gambar pertama)
 * @param {() => Promise<void>} [o.beat]  jeda di antara langkah penyiapan GPU
 * @param {boolean} [o.safe]  mode aman (percobaan ulang): tidak meminta GPU berdaya tinggi
 * @param {(p: number) => void} [o.onProgress]
 * @param {() => void} [o.onReady]
 * @param {(why: string) => void} [o.onFail]
 */
export function createBucketScene({ container, models, getView, beat = () => wait(20), safe = false, onProgress, onReady, onFail }) {
  let disposed = false;
  const fail = (why, err) => {
    if (err) console.error(err);
    if (!disposed && onFail) onFail(why);
  };

  const canvas = document.createElement('canvas');
  canvas.style.cssText = 'position:absolute;top:0;left:0;display:block;will-change:transform';
  container.appendChild(canvas);

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: safe ? 'default' : 'high-performance' });
  } catch (err) {
    canvas.remove();
    fail('webgl', err);
    return { render() {}, refresh() {}, bbox: null, dispose() {} };
  }

  renderer.debug.checkShaderErrors = false;   // pemeriksaan shader menahan GPU, tidak dibutuhkan pengunjung
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1.18;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  const onLost = (e) => {
    e.preventDefault();
    ready = false;
    fail('lost');
  };
  canvas.addEventListener('webglcontextlost', onLost);

  const scene = new THREE.Scene();
  const sun = new THREE.DirectionalLight(0xffffff, 1.1);
  sun.position.set(-1.2, 2, 1.4);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(window.matchMedia('(max-width: 760px), (pointer: coarse)').matches ? 1024 : 2048);
  Object.assign(sun.shadow.camera, { left: -0.42, right: 0.42, top: 0.42, bottom: -0.42, near: 0.5, far: 6 });
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.002;
  sun.target.position.set(0, 0.2, 0);
  scene.add(sun, sun.target);

  const rig = new THREE.Group();
  const floatG = new THREE.Group();
  const spin = new THREE.Group();
  scene.add(rig);
  rig.add(floatG);
  floatG.add(spin);

  const contactMat = new THREE.MeshBasicMaterial({ map: blobTex(), color: 0x1a1f4d, transparent: true, opacity: 0.42, depthWrite: false, toneMapped: false });
  const contact = new THREE.Mesh(new THREE.PlaneGeometry(0.66, 0.66), contactMat);
  contact.rotation.x = -Math.PI / 2;
  contact.position.y = 0.0008;
  contact.renderOrder = 1;
  rig.add(contact);

  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.05, 30);

  /* tutup: lepas dari bibir ember, terangkat, miring ke belakang dan sedikit berputar */
  let lid = null;
  let lidLast = -1;
  const lidRest = new THREE.Matrix4();
  const LID_PIVOT = new THREE.Vector3(0, 0.367, 0);
  const _a = new THREE.Matrix4(), _b = new THREE.Matrix4(), _c = new THREE.Matrix4(), _m = new THREE.Matrix4();
  function setLid(t) {
    if (!lid || Math.abs(t - lidLast) < 1e-5) return;
    lidLast = t;
    const k = easeInOut(c01((t - 0.1) / 0.9));
    const up = 0.012 * easeOut(c01(t / 0.25)) + 0.17 * k;
    const tilt = -0.46 * easeInOut(c01((t - 0.18) / 0.82));
    _a.makeTranslation(-LID_PIVOT.x, -LID_PIVOT.y, -LID_PIVOT.z);
    _b.makeRotationX(tilt);
    _c.makeRotationY(0.28 * k);
    _m.makeTranslation(LID_PIVOT.x, LID_PIVOT.y + up, LID_PIVOT.z - 0.05 * k).multiply(_c).multiply(_b).multiply(_a).multiply(lidRest);
    _m.decompose(lid.position, lid.quaternion, lid.scale);
  }

  let ready = false;
  const target = new THREE.Vector3();
  const pv = new THREE.Vector3();
  const BOX = [];
  for (const x of [-0.168, 0.168]) for (const z of [-0.168, 0.168]) for (const y of [0, 1]) BOX.push([x, y, z]);

  const api = { bbox: null, render, refresh, dispose };

  /* area gambar: persegi AREA× tinggi ember (cukup untuk bayangan lantai dan tutup yang terangkat) */
  const AREA = 1.8;
  const MAX_DPR = 2;
  const view = { W: 0, H: 0, dpr: 0, step: 1, size: 0, w: 0, h: 0, x: -1, y: -1 };

  /** kelipatan px CSS terkecil yang jatuh tepat di piksel layar (skala 150% -> 2, 125% -> 4) */
  function pixelStep(dpr) {
    for (let s = 1; s <= 20; s++) if (Math.abs(s * dpr - Math.round(s * dpr)) < 1e-3) return s;
    return 1;
  }

  /**
   * Ukuran & letak canvas selalu kelipatan `step`: utuh dalam px CSS maupun piksel layar.
   * Ukuran pecahan membuat browser meregangkan gambarnya, dan hasilnya buram.
   */
  function layout(V) {
    const W = container.clientWidth, H = container.clientHeight;
    if (!W || !H) return false;
    const dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);
    const fresh = W !== view.W || Math.abs(H - view.H) > 1 || dpr !== view.dpr;
    if (fresh || V.size > view.size * 1.01) {
      const step = pixelStep(dpr);
      const up = (v) => Math.ceil(v / step) * step;
      const side = up(AREA * V.size * H);
      Object.assign(view, { W, H, dpr, step, size: V.size, w: Math.min(up(W), side), h: Math.min(up(H), side), x: -1, y: -1 });
      renderer.setSize(Math.round(view.w * dpr), Math.round(view.h * dpr), false);
      canvas.style.width = `${view.w}px`;
      canvas.style.height = `${view.h}px`;
    }
    const at = (c, full, len) => {
      const p = Math.min(Math.max(c * full - len / 2, 0), Math.max(0, full - len));
      return Math.round(p / view.step) * view.step;
    };
    const x = at(V.cx, W, view.w), y = at(V.cy, H, view.h);
    if (x !== view.x || y !== view.y) {
      view.x = x;
      view.y = y;
      canvas.style.transform = `translate3d(${x}px,${y}px,0)`;
    }
    return true;
  }

  /** Gambar satu frame. V = { cx, cy, size, yaw, elev, lid, bob } (cx, cy, size relatif terhadap panggung) */
  function render(V) {
    if (!ready || disposed || !layout(V)) return;
    const { W, H, w, h, x, y } = view;
    spin.rotation.y = V.yaw;
    floatG.position.y = V.bob;
    setLid(V.lid);
    const s = 1 + V.bob * 9;
    contact.scale.set(s, s, 1);
    contactMat.opacity = 0.42 - V.bob * 9;
    target.set(0, 0.2 + 0.08 * V.lid, 0);
    camera.position.set(0, target.y + DIST * Math.sin(V.elev), DIST * Math.cos(V.elev));
    camera.lookAt(target);
    camera.aspect = W / H;
    camera.zoom = (V.size * 2 * DIST * FOV_T) / BUCKET_H;
    // canvas = potongan (x, y, w, h) dari panggung penuh
    camera.setViewOffset(W, H, x - (V.cx - 0.5) * W, y - (V.cy - 0.5) * H, w, h);
    camera.updateProjectionMatrix();
    renderer.render(scene, camera);
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    for (const [bx, by, bz] of BOX) {
      pv.set(bx, by ? 0.395 : 0, bz).project(camera);
      const sx = x + (pv.x + 1) * 0.5 * w, sy = y + (1 - pv.y) * 0.5 * h;
      if (sx < x0) x0 = sx;
      if (sx > x1) x1 = sx;
      if (sy < y0) y0 = sy;
      if (sy > y1) y1 = sy;
    }
    api.bbox = { x0, x1, y0, y1 };
    drawn = signature(V);
  }

  /* gambar ulang hanya bila pose atau ukuran panggung berubah sejak gambar terakhir */
  let drawn = '';
  const signature = (V) =>
    [V.cx, V.cy, V.size, V.yaw, V.elev, V.lid].map((v) => v.toFixed(3)).join() + [container.clientWidth, container.clientHeight, window.devicePixelRatio].join();
  function refresh(V) {
    if (signature(V) !== drawn) render(V);
  }

  const wasmOK = wasmSupported();
  const loader = new GLTFLoader();
  if (wasmOK) loader.setMeshoptDecoder(MeshoptDecoder);

  const onLoad = async (gltf) => {
    if (disposed) return;
    try {
      const root = gltf.scene;
      const aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
      const textures = new Set(), surface = new Set();
      root.traverse((o) => {
        if (!o.isMesh) return;
        o.castShadow = true;
        o.receiveShadow = true;
        const m = o.material;
        for (const k of ['map', 'metalnessMap', 'roughnessMap']) {
          if (m[k]) {
            m[k].anisotropy = aniso;
            textures.add(m[k]);
            if (k !== 'map') surface.add(m[k]);
          }
        }
        if (m.name === 'Paint_White') {
          m.color.set('#ffffff');
          m.roughness = 0.22;
          m.emissive = new THREE.Color('#ffffff');
          m.emissiveIntensity = 0.06;
        }
      });
      lid = root.getObjectByName('Lid');
      if (lid) {
        lid.updateMatrix();
        lidRest.copy(lid.matrix);
      }
      spin.add(root);

      // tekstur kilap/logam cukup setengah resolusi (tidak terlihat bedanya); gambar label tetap 4K
      for (const t of surface) {
        const img = t.image;
        if (typeof ImageBitmap === 'function' && img instanceof ImageBitmap && img.width > 2048) {
          t.image = await createImageBitmap(img, { resizeWidth: 2048, resizeQuality: 'high', premultiplyAlpha: 'none', colorSpaceConversion: 'none' })
            .catch(() => img);
        }
      }

      /* ---------- penyiapan GPU, selangkah demi selangkah ---------- */
      await beat();
      scene.environment = (await loadStudioLight()) || bakeStudioLight(renderer);
      renderer.initTexture(scene.environment);
      for (const t of textures) {
        await beat();
        if (disposed) return;
        renderer.initTexture(t);
      }
      await beat();
      // shader dikompilasi di latar; paling lama 6 detik, setelah itu gambar pertama yang menyelesaikannya
      await Promise.race([renderer.compileAsync(scene, camera), wait(6000)]);
      await beat();
      if (disposed || renderer.getContext().isContextLost()) return;
      ready = true;
      render(getView());
      await beat();
      if (!disposed && ready && onReady) onReady();
    } catch (err) {
      ready = false;
      fail('setup', err);
    }
  };

  const urls = wasmOK ? [models.web, models.std] : [models.std];
  const tryLoad = (i) =>
    loader.load(
      urls[i],
      onLoad,
      (e) => { if (!disposed && onProgress) onProgress(e.total ? e.loaded / e.total : e.loaded / 914280); },
      (err) => {
        if (disposed) return;
        if (i + 1 < urls.length) {
          console.warn(`Model 3D tidak bisa dimuat dari ${urls[i]}, mencoba file cadangan.`);
          tryLoad(i + 1);
        } else fail('load', err);
      }
    );
  tryLoad(0);

  function dispose() {
    if (disposed) return;
    disposed = true;
    canvas.removeEventListener('webglcontextlost', onLost);
    scene.traverse((o) => {
      if (o.geometry) o.geometry.dispose();
      if (o.material) {
        for (const m of [].concat(o.material)) {
          for (const v of Object.values(m)) if (v && v.isTexture) v.dispose();
          m.dispose();
        }
      }
    });
    if (scene.environment) scene.environment.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
    canvas.remove();
  }

  return api;
}
