<script setup>
import { computed, ref, watch } from 'vue';
import { useCalculator } from '../../composables/useCalculator.js';
import { bidangName, bidangShort } from '../../lib/calc.js';
import { fs, prefersReducedMotion } from '../../lib/format.js';
import BaseIcon from '../ui/BaseIcon.vue';
import AddBidangButton from './AddBidangButton.vue';
import BidangFields from './BidangFields.vue';

/**
 * Bagian bidang di langkah "Informasi proyek".
 * - Satu bidang: isian tampil seperti biasa + tombol "Tambahkan bidang".
 * - Beberapa bidang: bingkai dengan penomoran 1/N, panah kiri/kanan, titik bernomor untuk lompat,
 *   geser (usap) di ponsel, dan tombol hapus bidang (bisa diurungkan).
 */
const EASE = 'cubic-bezier(.2,.8,.2,1)';
const { st, bidang, goBidang, addBidang, removeBidang, els } = useCalculator();
const list = computed(() => bidang.value.list);
const active = computed(() => bidang.value.active);
const count = computed(() => bidang.value.count);
const multi = computed(() => count.value > 1);

const slideEl = ref(null);
const sweepEl = ref(null);
const frameEl = ref(null);
const railEl = ref(null);
const announce = ref('');
let focusNext = false;

/* arah perpindahan (maju = 1, mundur = -1), dihitung sebelum tampilan diperbarui */
const dir = ref(1);
let last = { idx: active.value, multi: multi.value };
let becameMulti = false;
watch(
  () => st.value.id,
  (id, oldId) => {
    const oldIdx = list.value.findIndex((b) => b.id === oldId);
    dir.value = oldIdx >= 0 ? (active.value > oldIdx ? 1 : -1) : active.value >= last.idx ? 1 : -1;
    becameMulti = multi.value && !last.multi;
  }
);
watch([active, multi], () => { last = { idx: active.value, multi: multi.value }; }, { flush: 'post' });

/* bidang berganti: isian meluncur masuk, pita biru menyapu seperti rol cat */
watch(
  () => st.value.id,
  () => {
    const b = st.value, d = dir.value;
    announce.value = `Bidang ${active.value + 1} dari ${count.value}: ${bidangName(b)}${b.luas > 0 ? `, ${fs(b.luas)} m²` : ''}`;
    if (focusNext) {
      focusNext = false;
      requestAnimationFrame(() => els.luas.value && els.luas.value.focus({ preventScroll: true }));
    }
    if (prefersReducedMotion()) return;
    if (slideEl.value) {
      slideEl.value.animate(
        [{ opacity: 0, transform: `translateX(${d * 56}px)`, filter: 'blur(5px)' }, { opacity: 1, transform: 'none', filter: 'blur(0)' }],
        { duration: 480, easing: EASE }
      );
    }
    if (sweepEl.value) {
      sweepEl.value.animate(
        [
          { transform: `translateX(${d > 0 ? '-170%' : '170%'})`, opacity: 0 },
          { opacity: 1, offset: 0.35 },
          { transform: `translateX(${d > 0 ? '170%' : '-170%'})`, opacity: 0 }
        ],
        { duration: 720, easing: 'cubic-bezier(.45,.05,.25,1)' }
      );
    }
    if (becameMulti && frameEl.value) {
      frameEl.value.animate([{ opacity: 0.4, transform: 'scale(.985)' }, { opacity: 1, transform: 'none' }], { duration: 420, easing: EASE });
    }
    // titik bidang aktif tetap terlihat bila deretnya bisa digulir
    const pill = railEl.value && railEl.value.querySelector('[aria-selected="true"]');
    if (pill) pill.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'smooth' });
  },
  { flush: 'post' }
);

/* rapikan fokus bila tombol yang sedang fokus hilang (mis. panah di bidang terakhir) */
watch(
  [active, multi],
  () => {
    if (document.activeElement !== document.body || !frameEl.value || !multi.value) return;
    const t = [...frameEl.value.querySelectorAll('.bidang-nav:not(:disabled)')].find((b) => b.offsetParent !== null);
    if (t) t.focus({ preventScroll: true });
  },
  { flush: 'post' }
);

const prev = () => goBidang(active.value - 1);
const next = () => goBidang(active.value + 1);
const onAdd = () => {
  focusNext = true;
  if (!addBidang()) focusNext = false;
};

const pillTitle = (b, i) => `Bidang ${i + 1}: ${bidangName(b)}${b.luas > 0 ? `, ${fs(b.luas)} m²` : ', luas belum diisi'}`;

/* panah keyboard di deret titik bidang */
const onRailKey = (e) => {
  const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1, Home: -99, End: 99 }[e.key];
  if (!step) return;
  e.preventDefault();
  const i = Math.max(0, Math.min(count.value - 1, active.value + step));
  goBidang(i);
  requestAnimationFrame(() => {
    const b = railEl.value && railEl.value.querySelector(`[data-i="${i}"]`);
    if (b) b.focus();
  });
};

/* usap ke kiri/kanan di ponsel untuk berpindah bidang */
let swipe = null;
const onSwipeStart = (e) => {
  if (e.pointerType !== 'touch' || e.target.closest('input[type="range"], select')) return;
  swipe = { x: e.clientX, y: e.clientY };
};
const onSwipeEnd = (e) => {
  const s = swipe;
  swipe = null;
  if (!s) return;
  const dx = e.clientX - s.x, dy = e.clientY - s.y;
  if (Math.abs(dx) > 64 && Math.abs(dx) > Math.abs(dy) * 1.6) (dx < 0 ? next : prev)();
};
</script>

<template>
  <div class="mt-4 grid gap-3.5">
    <section v-if="multi" ref="frameEl" aria-label="Bidang yang dicat" class="bidang-frame">
      <div class="flex items-center gap-3.5">
        <!-- penomoran "2/3": angka bergulir naik (maju) atau turun (mundur); total "meletup" saat berubah -->
        <div aria-hidden="true" class="bidang-count">
          <span class="bidang-count-cur">
            <span :key="active" :class="dir < 0 ? 'count-in-down' : 'count-in-up'">{{ active + 1 }}</span>
          </span>
          <i class="bidang-count-slash" />
          <span class="bidang-count-tot"><span :key="count" class="count-pop">{{ count }}</span></span>
        </div>
        <div class="min-w-0 flex-1">
          <p class="truncate text-[11.5px] leading-none font-bold tracking-[.09em] whitespace-nowrap text-accent uppercase">Bidang {{ active + 1 }} dari {{ count }}</p>
          <p class="mt-1.5 truncate text-[15px] leading-tight font-[650] text-ink">
            <span class="max-xs:hidden">{{ bidangName(st) }}</span><span class="xs:hidden">{{ bidangShort(st) }}</span><span v-if="st.luas > 0" class="font-medium text-muted">&nbsp;· {{ fs(st.luas) }} m²</span>
          </p>
        </div>
        <button
          type="button"
          :aria-label="`Hapus bidang ${active + 1}`"
          class="inline-flex h-10 flex-none items-center gap-1.5 rounded-xl border border-line bg-white px-3 text-[13px] font-[650] text-muted transition-colors hover:border-err hover:text-err max-xs:w-10 max-xs:justify-center max-xs:px-0"
          @click="removeBidang(st.id)"
        >
          <BaseIcon name="trash" size="size-[17px]" />
          <span class="max-xs:hidden">Hapus</span>
        </button>
      </div>

      <!-- titik bernomor: lompat langsung ke bidang; garis biru terisi sampai bidang aktif -->
      <div class="flex items-center gap-3">
        <div ref="railEl" role="tablist" aria-label="Daftar bidang" class="bidang-rail min-w-0 flex-1" @keydown="onRailKey">
          <div class="bidang-rail-inner" :style="{ '--fill': active / (count - 1) }">
            <i aria-hidden="true" class="bidang-rail-track" />
            <button
              v-for="(b, i) in list"
              :id="`btab-${b.id}`"
              :key="b.id"
              type="button"
              role="tab"
              :data-i="i"
              :data-filled="String(b.luas > 0)"
              :aria-selected="i === active"
              aria-controls="bidangPanel"
              :tabindex="i === active ? 0 : -1"
              :title="pillTitle(b, i)"
              class="bidang-pill"
              @click="goBidang(i)"
            >
              {{ i + 1 }}
            </button>
          </div>
        </div>
        <!-- panah di ponsel (di layar lebar panah ada di sisi bingkai) -->
        <div class="flex flex-none gap-1.5 sm:hidden">
          <button type="button" aria-label="Bidang sebelumnya" :disabled="active === 0" class="bidang-nav is-prev is-mini" @click="prev">
            <BaseIcon name="arrow" size="size-[18px]" class="bidang-nav-icon rotate-180" />
          </button>
          <button type="button" aria-label="Bidang berikutnya" :disabled="active === count - 1" class="bidang-nav is-next is-mini" @click="next">
            <BaseIcon name="arrow" size="size-[18px]" class="bidang-nav-icon" />
          </button>
        </div>
      </div>

      <div
        class="relative"
        style="touch-action: pan-y pinch-zoom"
        @pointerdown="onSwipeStart"
        @pointerup="onSwipeEnd"
        @pointercancel="swipe = null"
      >
        <div aria-hidden="true" class="pointer-events-none absolute -inset-x-2 -inset-y-1 overflow-hidden rounded-2xl">
          <i ref="sweepEl" class="bidang-sweep" />
        </div>
        <div id="bidangPanel" ref="slideEl" role="tabpanel" :aria-labelledby="`btab-${st.id}`" class="relative">
          <BidangFields :key="st.id" />
        </div>
        <!-- panah di sisi bingkai (layar lebar), seperti korsel -->
        <button
          v-if="active > 0"
          :key="`p${count}`"
          type="button"
          :aria-label="`Bidang sebelumnya (${active})`"
          class="bidang-nav is-prev is-side max-sm:hidden"
          @click="prev"
        >
          <BaseIcon name="arrow" class="bidang-nav-icon rotate-180" />
        </button>
        <button
          v-if="active < count - 1"
          :key="`n${count}`"
          type="button"
          :aria-label="`Bidang berikutnya (${active + 2})`"
          class="bidang-nav is-next is-side max-sm:hidden"
          @click="next"
        >
          <BaseIcon name="arrow" class="bidang-nav-icon" />
        </button>
      </div>
    </section>
    <div v-else ref="slideEl"><BidangFields :key="st.id" /></div>

    <AddBidangButton :count="count" :max="bidang.max" @add="onAdd" />
    <p class="sr-only" aria-live="polite">{{ announce }}</p>
  </div>
</template>
