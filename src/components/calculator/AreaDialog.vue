<script setup>
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue';
import { useCalculator } from '../../composables/useCalculator.js';
import { lockScroll, unlockScroll } from '../../composables/useScroll.js';
import { AREA, areaInfo, cutWords } from '../../lib/calc.js';
import { f1, inStr, num, prefersReducedMotion } from '../../lib/format.js';
import BaseButton from '../ui/BaseButton.vue';
import BaseIcon from '../ui/BaseIcon.vue';
import CutSection from './CutSection.vue';
import ShapeFigure from './ShapeFigure.vue';
import { control, field, label, unitTag } from './styles.js';

/* Popup "Hitung luas permukaan": pilih bentuk, isi ukuran, kurangi jendela/pintu, lalu "Pakai luas" */
const { st, bidang, areaOpen, closeArea, applyArea, setShape, setShapeValue } = useCalculator();
const SHAPES = Object.keys(AREA);
const EXAMPLE = { p: 4, l: 3, d: 2, s: 4 };

const dlg = ref(null);
const bodyEl = ref(null);
const pickEl = ref(null);
const fieldsEl = ref(null);
const closing = ref(false);
const openCount = ref(0);
// teks ketikan per kolom ("rect.p"); bila kosong, diambil dari nilai tersimpan
const texts = ref({});

const shape = computed(() => st.value.shape);
const vals = computed(() => (shape.value ? st.value.shapes[shape.value] : null));
const info = computed(() => areaInfo(st.value));
const area = computed(() => info.value.gross);
const cutting = computed(() => info.value.cut > 0 && area.value != null);
const eq = computed(() =>
  !shape.value
    ? 'Pilih bentuk dan isi ukurannya'
    : area.value == null ? 'Isi ukuran untuk melihat luasnya' : `${AREA[shape.value].eq(vals.value)} = ${f1(area.value)} m²`
);
const share = computed(() => (cutting.value && !info.value.over ? Math.max(0, Math.min(100, (info.value.net / area.value) * 100)) : 100));

/* ---------- buka / tutup mengikuti areaOpen ---------- */
let returnTo = null;
let closeTimer = 0;
const focusFirst = () => {
  const el = shape.value ? fieldsEl.value && fieldsEl.value.querySelector('input') : pickEl.value && pickEl.value.querySelector('button');
  if (el) el.focus();
};
watch(
  areaOpen,
  (open) => {
    const d = dlg.value;
    if (!d) return;
    if (open) {
      clearTimeout(closeTimer);
      closing.value = false;
      texts.value = {};
      openCount.value++;
      if (d.open) return;
      returnTo = document.activeElement;
      d.showModal();
      lockScroll();
      focusFirst();
    } else if (d.open && !closing.value) {
      closing.value = true;
      closeTimer = setTimeout(() => d.close(), prefersReducedMotion() ? 0 : 180);
    }
  },
  { flush: 'post' }
);
const onClose = () => {
  closing.value = false;
  unlockScroll();
  closeArea();
  if (returnTo && returnTo.focus) returnTo.focus({ preventScroll: true });
};
onBeforeUnmount(() => clearTimeout(closeTimer));

/* klik di luar popup menutupnya (hanya bila tekanannya juga dimulai di luar) */
let downOnBackdrop = false;
const onBackdrop = (e) => { if (e.target === dlg.value && downOnBackdrop) closeArea(); };

/* isian bentuk muncul dengan gerakan halus */
watch(
  [shape, openCount],
  () => {
    const el = bodyEl.value;
    if (!areaOpen.value || !shape.value || !el || prefersReducedMotion()) return;
    el.animate([{ opacity: 0, transform: 'translateY(18px) scale(.98)' }, { opacity: 1, transform: 'none' }], {
      duration: 300,
      easing: 'cubic-bezier(.2,.8,.2,1)'
    });
  },
  { flush: 'post' }
);

/* ---------- pilihan bentuk & ukuran ---------- */
const choose = async (k) => {
  setShape(k);
  await nextTick();
  const input = fieldsEl.value && fieldsEl.value.querySelector('input');
  if (input) input.focus();
};
const onPickKey = (e) => {
  const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
  if (!step) return;
  e.preventDefault();
  const k = SHAPES[(Math.max(0, SHAPES.indexOf(shape.value)) + step + SHAPES.length) % SHAPES.length];
  setShape(k);
  const b = pickEl.value.querySelector(`[data-shape="${k}"]`);
  if (b) b.focus();
};
const textOf = (f) => texts.value[`${shape.value}.${f}`] ?? (vals.value[f] > 0 ? inStr(vals.value[f]) : '');
const isBad = (t) => t.trim() !== '' && !(num(t) > 0);
const onField = (f, value) => {
  texts.value = { ...texts.value, [`${shape.value}.${f}`]: value };
  const v = num(value);
  setShapeValue(shape.value, f, v > 0 ? v : 0);
};
</script>

<template>
  <dialog
    ref="dlg"
    aria-labelledby="dlgTitle"
    aria-describedby="dlgDesc"
    data-lenis-prevent
    class="m-auto max-h-[calc(100dvh_-_32px)] w-[min(720px,calc(100vw_-_32px))] max-w-[calc(100vw_-_32px)] overflow-auto overscroll-contain rounded-3xl border-0 bg-white p-0 text-ink shadow-[0_40px_80px_-24px_rgba(5,7,31,.6)] backdrop:bg-[rgba(5,7,31,.58)] backdrop:backdrop-blur-[3px] max-sm:mx-0 max-sm:mt-auto max-sm:mb-0 max-sm:max-h-[92dvh] max-sm:w-full max-sm:max-w-full max-sm:rounded-b-none"
    :class="
      closing
        ? 'animate-dlg-out backdrop:animate-fade-out max-sm:animate-sheet-out'
        : 'open:animate-dlg-in open:backdrop:animate-fade-in max-sm:open:animate-sheet-in'
    "
    @pointerdown="downOnBackdrop = $event.target === dlg"
    @click="onBackdrop"
    @cancel.prevent="closeArea"
    @close="onClose"
  >
    <form novalidate class="m-0 grid gap-[18px] p-6 max-sm:px-4 max-sm:pt-5 max-sm:pb-[calc(16px_+_env(safe-area-inset-bottom))]" @submit.prevent="applyArea">
      <div class="flex items-start justify-between gap-4">
        <div>
          <h3 id="dlgTitle" class="text-[22px] font-bold max-sm:text-xl">
            Hitung luas permukaan<span
              v-if="bidang.count > 1"
              class="ml-2 inline-block translate-y-[-2px] rounded-full bg-[#eceefc] px-2.5 py-1 align-middle font-sans text-[13px] font-bold text-accent"
            >Bidang {{ bidang.active + 1 }}</span>
          </h3>
          <p id="dlgDesc" class="mt-1 text-[14.5px] text-muted">
            Pilih bentuk bidang, isi ukurannya dalam meter, lalu kurangi jendela, pintu atau bagian lain yang tidak dicat.
          </p>
        </div>
        <button
          type="button"
          aria-label="Tutup"
          class="grid size-11 flex-none place-items-center rounded-xl border border-line bg-white text-muted hover:border-accent hover:text-ink"
          @click="closeArea"
        >
          <BaseIcon name="x" />
        </button>
      </div>

      <div ref="pickEl" role="radiogroup" aria-label="Bentuk bidang" class="grid grid-cols-3 gap-2.5" @keydown="onPickKey">
        <button
          v-for="k in SHAPES"
          :key="k"
          type="button"
          role="radio"
          :data-shape="k"
          :aria-checked="shape === k"
          class="grid min-h-11 justify-items-center gap-2 rounded-2xl border-[1.5px] border-line bg-field px-2 pt-4 pb-3.5 text-center text-[14.5px] leading-[1.2] font-[650] text-ink transition-[border-color,background-color,box-shadow] duration-200 hover:border-[#7b8ce6] aria-checked:border-accent aria-checked:bg-[#eceefc] aria-checked:ring-3 aria-checked:ring-accent/16 max-sm:px-1 max-sm:py-3 max-sm:text-[13.5px]"
          @click="choose(k)"
        >
          <svg viewBox="0 0 52 52" aria-hidden="true" fill="rgba(43,68,220,.14)" stroke="#2b44dc" stroke-width="2.2" stroke-linejoin="round" class="size-[52px] max-sm:size-10">
            <rect v-if="k === 'rect'" x="5" y="14" width="42" height="24" rx="2.5" />
            <circle v-else-if="k === 'circle'" cx="26" cy="26" r="19" />
            <rect v-else x="9" y="9" width="34" height="34" rx="2.5" />
          </svg>
          {{ AREA[k].t }}
        </button>
      </div>

      <p v-if="!shape" class="rounded-2xl border border-dashed border-line bg-field p-[18px] text-center text-[14.5px] text-muted">
        Pilih salah satu bentuk di atas untuk mulai mengisi ukuran.
      </p>
      <template v-else>
        <div ref="bodyEl" class="grid grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] items-center gap-[18px] max-sm:grid-cols-1 max-sm:gap-3.5">
          <ShapeFigure
            :shape="shape"
            :v="vals"
            :cuts="st.cutOn ? st.cuts : []"
            class="block aspect-[320/180] h-auto w-full rounded-2xl border border-line bg-field"
          />
          <div ref="fieldsEl" class="grid gap-3">
            <div v-for="[f, lab] in AREA[shape].f" :key="`${shape}.${f}`" :class="field">
              <label :for="`ar-${f}`" :class="label">{{ lab }}</label>
              <span class="relative block">
                <input
                  :id="`ar-${f}`"
                  inputmode="decimal"
                  autocomplete="off"
                  :placeholder="`contoh ${EXAMPLE[f]}`"
                  :value="textOf(f)"
                  :aria-invalid="isBad(textOf(f))"
                  :class="[control, 'pr-10']"
                  @input="onField(f, $event.target.value)"
                />
                <i :class="unitTag">m</i>
              </span>
            </div>
          </div>
        </div>
        <CutSection :key="openCount" />
      </template>

      <div aria-live="polite" class="rounded-2xl bg-[linear-gradient(170deg,#18207a,#0e1356)] px-[18px] py-3.5 text-white">
        <div class="flex items-center justify-between gap-3">
          <div class="min-w-0">
            <span class="block text-[13.5px] font-[650] text-frost/80">{{ cutting ? 'Luas dicat' : 'Luas permukaan' }}</span>
            <template v-if="cutting">
              <small class="mt-[3px] block text-[13px] text-frost/70 tabular-nums">Luas bidang {{ eq }}</small>
              <small class="mt-0.5 block text-[13px] text-frost/70 tabular-nums">
                Dikurangi {{ cutWords(st.cuts) || 'bagian tidak dicat' }} = −{{ f1(info.cut) }} m²
              </small>
            </template>
            <small v-else class="mt-[3px] block text-[13px] text-frost/70">{{ eq }}</small>
          </div>
          <b class="flex-none font-display text-[28px] leading-none font-extrabold tracking-[-.02em] whitespace-nowrap max-xs:text-[25px]">
            {{ area == null ? '–' : info.over ? '0 m²' : `${f1(cutting ? info.net : area)} m²` }}
          </b>
        </div>
        <div v-if="cutting && !info.over" class="mt-3">
          <div class="h-1.5 overflow-hidden rounded-full bg-[repeating-linear-gradient(135deg,rgba(255,255,255,.18)_0_4px,rgba(255,255,255,.06)_4px_8px)]">
            <div class="h-full rounded-full bg-gold" :style="{ width: `${share}%` }" />
          </div>
          <span class="mt-1.5 block text-[12px] text-frost/65">{{ Math.round(share) }}% dari luas bidang dicat, {{ Math.round(100 - share) }}% tidak dicat</span>
        </div>
        <p v-if="info.over" role="alert" class="mt-2.5 rounded-lg bg-[#ff5a5a]/16 px-2.5 py-2 text-[13px] leading-[1.4] font-semibold text-[#ffd2d2]">
          Pengurangan ({{ f1(info.cut) }} m²) sama atau lebih besar dari luas bidang ({{ f1(area) }} m²). Periksa ukurannya.
        </p>
      </div>

      <div class="flex flex-wrap justify-end gap-2.5">
        <BaseButton variant="line" class="max-sm:flex-1" @click="closeArea">Batal</BaseButton>
        <BaseButton variant="blue" type="submit" :disabled="!info.ok" class="max-sm:flex-1">
          <BaseIcon name="check" />
          Pakai luas
        </BaseButton>
      </div>
    </form>
  </dialog>
</template>
