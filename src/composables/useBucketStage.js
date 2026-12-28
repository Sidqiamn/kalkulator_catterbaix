import { onBeforeUnmount, onMounted, ref, shallowRef } from 'vue';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { clamp, prefersReducedMotion } from '../lib/format.js';
import { holdIntro, introBeat, introCalm, introDone, introProgress, onIntroPrepare } from '../lib/intro.js';
import { loadModelFile, loadSceneCode } from '../three/modelFile.js';
import { createStageController } from '../three/stageController.js';

gsap.registerPlugin(ScrollTrigger);

/*
 * Intro = pemuat konten. Begitu kode halaman berjalan, file model dan kode 3D langsung diunduh.
 * Intro ditahan sampai ember 3D sudah pernah digambar (siap bergerak), paling lama 8 detik.
 */
const HOLD_MS = 8000;
let releaseIntro = () => {};
holdIntro(new Promise((r) => { releaseIntro = r; }), HOLD_MS);
loadModelFile((p) => introProgress('model', p, 3));
loadSceneCode().catch(() => {});

/* jeda sebelum mencoba lagi bila penyiapan 3D gagal (GPU sibuk/di-reset, jaringan putus) */
const RETRY_MS = [250, 1200, 4000];
/* batas satu kali percobaan */
const TRY_MS = 20000;

/**
 * Panggung ember 3D.
 *
 * @param {object} o
 * @param {import('vue').Ref} o.scope      elemen pembungkus (selector GSAP dicari di dalamnya)
 * @param {import('vue').Ref} o.hero       bagian hero = sistem koordinat panggung
 * @param {import('vue').Ref} o.spot       tempat ember di hero
 * @param {(ctl, info: {reduce: boolean}) => gsap.core.Timeline} o.buildTimeline
 *        timeline scroll yang mengisi ctl.S (pose ember) memakai titik pose ctl.P
 */
export function useBucketStage({ scope, hero, spot, buildTimeline }) {
  const els = {
    stage: shallowRef(null), glow: shallowRef(null), glowW: shallowRef(null), poster: shallowRef(null),
    canvasHost: shallowRef(null), hit: shallowRef(null), ctrl: shallowRef(null)
  };
  const gl = ref('loading'); // 'loading' | 'ready' | 'fail'
  const pct = ref(0);
  const lidOpen = ref(false);
  const posterGone = ref(false);
  const hint = window.matchMedia('(hover: none)').matches ? 'Geser untuk memutar' : 'Seret untuk memutar';

  let ctl = null, ctx = null, scene = null, dead = false;
  let tries = 0, run = 0, tryTimer = 0, retryTimer = 0, posterTimer = 0;

  // ember baru digambar terus-menerus setelah tirai intro lewat, jadi GPU sepenuhnya untuk tirai & logo
  let playing = false, offPrepare = () => {};
  const tick = () => { if (playing) ctl.tick(); };
  const refresh = () => ScrollTrigger.refresh();

  function dropScene() {
    clearTimeout(tryTimer);
    clearTimeout(posterTimer);
    ctl.setGl(null);
    if (scene) scene.dispose();
    scene = null;
  }

  /** siapkan ember 3D; bila gagal, coba lagi beberapa kali sebelum menyerah */
  async function start() {
    const id = ++run;
    const alive = () => !dead && id === run;
    const failed = (why) => {
      if (!alive()) return;
      run++;
      console.warn(`[Terbaix] Ember 3D belum siap (${why}), percobaan ${tries + 1}.`);
      dropScene();
      posterGone.value = false;      // gambar cadangan tampil lagi (tetap bergerak)
      ctl.markGlShown(false);
      if (tries >= 2) releaseIntro();   // jangan tahan pengunjung terlalu lama
      if (tries < RETRY_MS.length) {
        gl.value = 'loading';
        retryTimer = setTimeout(start, RETRY_MS[tries++]);
      } else {
        gl.value = 'fail';
        releaseIntro();
      }
    };
    gl.value = 'loading';
    tryTimer = setTimeout(() => failed('waktu habis'), TRY_MS);
    try {
      const [models, { createBucketScene }] = await Promise.all([
        loadModelFile((p) => { pct.value = Math.round(clamp(p, 0, 1) * 100); }),
        loadSceneCode()
      ]);
      await introCalm();
      if (!alive()) return;
      scene = createBucketScene({
        container: els.canvasHost.value,
        models,
        safe: tries > 1,
        beat: introBeat,
        getView: () => { ctl.tick(false); return ctl.V; },
        onReady: () => {
          if (!alive()) return;
          clearTimeout(tryTimer);
          gl.value = 'ready';
          releaseIntro();
          // berjalan stabil 30 detik: jatah percobaan dikembalikan
          tryTimer = setTimeout(() => { tries = 0; }, 30000);
          posterTimer = setTimeout(() => {
            if (!alive()) return;
            ctl.markGlShown();
            posterGone.value = true;
          }, playing ? 900 : 0);
          if (playing) ctl.enter();
        },
        onFail: failed
      });
      if (alive()) ctl.setGl(scene);
      else if (scene) dropScene();
    } catch (err) {
      console.error(err);
      failed('kode 3D');
    }
  }

  /* pengunjung kembali ke tab ini setelah 3D gagal: beri kesempatan baru */
  const onVisible = () => {
    if (document.visibilityState !== 'visible' || gl.value !== 'fail') return;
    tries = 1;
    start();
  };

  onMounted(() => {
    const reduce = prefersReducedMotion();
    ctl = createStageController(
      {
        wrap: hero.value,
        stage: els.stage.value,
        heroSpot: spot.value,
        hit: els.hit.value,
        ctrl: els.ctrl.value,
        glow: els.glow.value,
        glowW: els.glowW.value,
        poster: () => els.poster.value
      },
      { reduce, onLidShown: (open) => { lidOpen.value = open; }, canToggleLid: () => gl.value === 'ready' }
    );
    ctx = gsap.context(() => {
      ScrollTrigger.config({ ignoreMobileResize: true });
      ctl.measure();
      ScrollTrigger.addEventListener('refreshInit', ctl.measure);
      buildTimeline(ctl, { reduce });
      gsap.ticker.add(tick);
    }, scope.value);

    if (document.readyState !== 'complete') window.addEventListener('load', refresh, { once: true });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(refresh);
    document.addEventListener('visibilitychange', onVisible);

    // tepat sebelum tirai terbuka: ember digambar sekali pada posisi yang benar
    offPrepare = onIntroPrepare(() => {
      ctl.tick(false);
      if (scene) scene.refresh(ctl.V);
    });
    introDone().then(() => {
      if (dead) return;
      playing = true;
      if (gl.value === 'ready') ctl.enter();
    });
    start();
  });

  onBeforeUnmount(() => {
    dead = true;
    clearTimeout(retryTimer);
    offPrepare();
    window.removeEventListener('load', refresh);
    document.removeEventListener('visibilitychange', onVisible);
    ScrollTrigger.removeEventListener('refreshInit', ctl.measure);
    gsap.ticker.remove(tick);
    dropScene();
    ctl.destroy();
    ctx.revert();
  });

  return { els, gl, pct, lidOpen, posterGone, hint, toggleLid: () => ctl && ctl.toggleLid() };
}
