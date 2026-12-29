<script setup>
import { ref } from 'vue';
import { gsap } from 'gsap';
import { CONFIG } from '../../config.js';
import { useBucketStage } from '../../composables/useBucketStage.js';
import BaseButton from '../ui/BaseButton.vue';
import BaseIcon from '../ui/BaseIcon.vue';
import HeroSwoosh from './HeroSwoosh.vue';
import StageCanvas from './StageCanvas.vue';
import StageControls from './StageControls.vue';
import { PIN_LVH } from './layout.js';

/**
 * Hero halaman kalkulator 3D: teks di kiri, ember di kanan. Hero tertahan selama PIN_LVH saat digulir:
 * ember berputar satu putaran, kamera naik dan tutupnya terbuka, lalu kalkulator naik menutupi hero.
 */
const wrap = ref(null);
const hero = ref(null);
const spot = ref(null);

const stage = useBucketStage({
  scope: wrap,
  hero,
  spot,
  buildTimeline: ({ S, P }, { reduce }) => {
    const io = 'power2.inOut';
    return gsap
      .timeline({
        defaults: { ease: 'none' },
        scrollTrigger: { trigger: wrap.value, start: 'top top', end: 'bottom bottom', scrub: reduce ? true : 0.7, invalidateOnRefresh: true }
      })
      .fromTo(S, { yaw: -0.32, hero: 1 }, { yaw: -0.32 - Math.PI * 2, hero: 0, ease: io, duration: 1 }, 0)
      .fromTo(
        S,
        { cx: () => P.hero.cx, cy: () => P.hero.cy, size: () => P.hero.size, elev: 0.17, glow: 0.55 },
        { cx: () => P.open.cx, cy: () => P.open.cy, size: () => P.open.size, elev: 0.62, glow: 1, ease: io, duration: 0.5 },
        0.12
      )
      .fromTo(S, { lid: 0 }, { lid: 1, ease: 'power1.inOut', duration: 0.4 }, 0.22)
      .fromTo('[data-scroll-cue]', { autoAlpha: 1 }, { autoAlpha: 0, duration: 0.1 }, 0)
      .set({}, {}, 1);
  }
});
const { gl } = stage;

/* judul, teks dan tombol hero muncul bergantian */
const rise = (d) => ({ animationDelay: `${d * 90 + 120}ms` });

const [DS_MIN, DS_MAX] = CONFIG.dayaSebar;
const FACTS = [
  [`${DS_MIN}–${DS_MAX} m²/kg`, 'daya sebar per lapis'],
  ['2 lapis', 'dijamin menutup'],
  ['30 menit', 'kering sentuh permukaan']
];
</script>

<template>
  <div ref="wrap" :data-gl="gl" class="relative" :style="{ height: `${100 + PIN_LVH}lvh` }">
    <section
      id="beranda"
      ref="hero"
      aria-labelledby="heroTitle"
      class="bg-hero sticky top-0 grid h-lvh items-center overflow-hidden px-page pt-[100px] pb-[72px] text-navy max-lg:items-start max-lg:pt-[104px] max-lg:pb-10"
    >
      <div aria-hidden="true" class="bg-rays pointer-events-none absolute -top-[30%] -right-[10%] h-[150%] w-3/4" />
      <HeroSwoosh />
      <StageCanvas :stage="stage" class="absolute inset-0 z-1" />
      <StageControls :stage="stage" class="absolute inset-0 z-3" />

      <div
        class="pointer-events-none relative z-2 mx-auto grid w-full max-w-[1240px] grid-cols-[minmax(0,1.04fr)_minmax(0,1fr)] items-center gap-[clamp(24px,4vw,64px)] max-lg:grid-cols-1 max-lg:gap-3.5"
      >
        <div class="pointer-events-auto">
          <h1
            id="heroTitle"
            :style="rise(0)"
            class="animate-rise max-w-[8.8em] text-[clamp(42px,5.6vw,78px)] leading-[1.02] font-extrabold tracking-[-.03em] max-sm:text-[clamp(36px,10.4vw,46px)]"
          >
            Kalkulator kebutuhan cat
          </h1>
          <p :style="rise(1)" class="animate-rise mt-[22px] max-w-[33em] text-[clamp(17px,1.35vw,19px)] leading-[1.6] text-hero-muted max-sm:mt-3.5 max-sm:text-base">
            Hitung kebutuhan cat Terbaix Hyper White dengan mudah dan akurat. Dapatkan rekomendasi jumlah kemasan yang tepat sesuai luas dan kondisi permukaan.
          </p>
          <div :style="rise(2)" class="animate-rise mt-[30px] flex flex-wrap gap-3 max-sm:mt-5">
            <BaseButton href="#kalkulator" variant="main" class="max-sm:flex-auto">
              <BaseIcon name="calc" />
              Mulai hitung
            </BaseButton>
          </div>
          <ul :style="rise(3)" class="animate-rise mt-10 flex flex-wrap gap-y-3.5 max-lg:hidden">
            <li v-for="[b, s] in FACTS" :key="b" class="grid gap-0.5 border-l border-[#e2e6f1] px-[26px] first:border-l-0 first:pl-0">
              <b class="font-display text-[22px] leading-[1.2] font-bold whitespace-nowrap">{{ b }}</b>
              <span class="text-[13.5px] text-hero-soft">{{ s }}</span>
            </li>
          </ul>
        </div>
        <div ref="spot" class="relative h-[min(70svh,640px)] max-lg:h-[clamp(250px,42svh,400px)]" />
      </div>

      <div data-scroll-cue class="pointer-events-none absolute bottom-7 left-1/2 z-3 -translate-x-1/2 max-lg:hidden">
        <span
          class="inline-flex items-center gap-2 text-[13.5px] font-semibold whitespace-nowrap text-[#5d6589] transition-opacity duration-500"
          :class="gl === 'ready' ? 'opacity-100' : 'opacity-0'"
        >
          <BaseIcon name="down" size="size-[18px]" class="animate-bounce" />
          Gulir untuk membuka tutupnya
        </span>
      </div>
    </section>
  </div>
</template>
