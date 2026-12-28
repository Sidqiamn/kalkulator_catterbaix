import { onBeforeUnmount, onMounted } from 'vue';
import Lenis from 'lenis';
import 'lenis/dist/lenis.css';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { prefersReducedMotion } from '../lib/format.js';

gsap.registerPlugin(ScrollTrigger);

let lenis = null;

/** Gulir halus ke sebuah elemen */
export function goTo(target) {
  if (!target) return;
  // jarak dalam px desain; ikut skala tampilan (font dasar <html>, 80% di desktop)
  const k = parseFloat(getComputedStyle(document.documentElement).fontSize) / 16 || 1;
  const offset = (target.id === 'kalkulator' ? -40 : -84) * k;
  if (lenis) lenis.scrollTo(target, { offset, duration: 1.4 });
  else target.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'start' });
}

/** Kunci gulir halaman selama popup terbuka */
export function lockScroll() {
  document.documentElement.style.overflow = 'hidden';
  if (lenis) lenis.stop();
}
export function unlockScroll() {
  document.documentElement.style.overflow = '';
  if (lenis) lenis.start();
}

/** Klik tautan "#id" -> gulir halus ke elemen tujuan */
function onAnchorClick(e) {
  if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  const a = e.target.closest && e.target.closest('a[href^="#"]');
  if (!a) return;
  const id = decodeURIComponent(a.getAttribute('href').slice(1));
  const target = id && document.getElementById(id);
  if (!target) return;
  e.preventDefault();
  goTo(target);
}

/** Scroll halus Lenis yang disinkronkan dengan GSAP ScrollTrigger. Dipanggil sekali di App.vue. */
export function useSmoothScroll() {
  const raf = (time) => lenis && lenis.raf(time * 1000);
  let hashTimer = 0;

  onMounted(() => {
    if (!prefersReducedMotion()) {
      lenis = new Lenis({ lerp: 0.1, smoothWheel: true, wheelMultiplier: 0.95, autoRaf: false });
      lenis.on('scroll', ScrollTrigger.update);
      gsap.ticker.add(raf);
      gsap.ticker.lagSmoothing(0);
    }
    document.addEventListener('click', onAnchorClick);
    // halaman dibuka dengan alamat #bagian
    if (location.hash.length > 1) {
      const target = document.getElementById(decodeURIComponent(location.hash.slice(1)));
      if (target) hashTimer = setTimeout(() => goTo(target), 120);
    }
  });

  onBeforeUnmount(() => {
    clearTimeout(hashTimer);
    document.removeEventListener('click', onAnchorClick);
    if (!lenis) return;
    gsap.ticker.remove(raf);
    gsap.ticker.lagSmoothing(500, 33);
    lenis.destroy();
    lenis = null;
  });
}
