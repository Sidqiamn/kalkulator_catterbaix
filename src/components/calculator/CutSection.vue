<script setup>
import { computed, nextTick, ref } from 'vue';
import { useCalculator } from '../../composables/useCalculator.js';
import { CUT_MAX, CUT_TYPES, cutArea, cutName, cutsTotal } from '../../lib/calc.js';
import { f1, f2, inStr, num, prefersReducedMotion } from '../../lib/format.js';
import BaseIcon from '../ui/BaseIcon.vue';
import SizeBox from './SizeBox.vue';
import { sizeBox } from './styles.js';

/**
 * Bagian "Hitung detail pengurangan" di popup luas: jendela, pintu, roster, dll.
 * Luas tiap baris = jumlah × lebar × tinggi, totalnya mengurangi luas bidang.
 */
const CUT_ICON = { jendela: 'window', pintu: 'door', pintuGanda: 'doubleDoor', ventilasi: 'vent', lainnya: 'area' };
const ADD_ORDER = ['jendela', 'pintu', 'pintuGanda', 'ventilasi', 'lainnya'];

const { st, setCutOn, addCut, updateCut, removeCut } = useCalculator();
const listEl = ref(null);
// teks ketikan per kolom ("<id>.w"); bila kosong, diambil dari nilai tersimpan
const texts = ref({});
const total = computed(() => cutsTotal(st.value));
const full = computed(() => st.value.cuts.length >= CUT_MAX);

const setText = (key, v) => { texts.value = { ...texts.value, [key]: v }; };
const textOf = (c, f) => texts.value[`${c.id}.${f}`] ?? (c[f] > 0 ? inStr(c[f]) : '');
const isBad = (t) => t.trim() !== '' && !(num(t) > 0);
const rows = computed(() =>
  st.value.cuts.map((c) => {
    const name = cutName(c), w = textOf(c, 'w'), h = textOf(c, 'h');
    return { c, name, low: name.toLowerCase(), area: cutArea(c), w, h, badW: isBad(w), badH: isBad(h), n: texts.value[`${c.id}.n`] ?? String(c.n) };
  })
);

const onSize = (c, f, value) => {
  setText(`${c.id}.${f}`, value);
  const v = num(value);
  updateCut(c.id, { [f]: v > 0 ? v : 0 });
};
const setN = (c, n) => updateCut(c.id, { n: Math.min(99, Math.max(1, n)) });
const stepN = (c, d) => {
  setText(`${c.id}.n`, undefined);
  setN(c, c.n + d);
};
const onN = (c, e) => {
  const digits = e.target.value.replace(/\D/g, '').slice(0, 2);
  if (digits !== e.target.value) e.target.value = digits;
  setText(`${c.id}.n`, digits);
  if (digits) setN(c, Number(digits));
};

const rowOf = (id) => listEl.value && listEl.value.querySelector(`[data-cut="${id}"]`);

/* baris baru: gulir ke baris itu dan beri sorotan sebentar */
const add = async (k) => {
  const id = addCut(k);
  await nextTick();
  const el = rowOf(id);
  if (!el) return;
  const calm = prefersReducedMotion();
  el.scrollIntoView({ block: 'nearest', behavior: calm ? 'auto' : 'smooth' });
  if (!calm) {
    el.animate([{ backgroundColor: 'rgba(233,185,73,.28)' }, { backgroundColor: 'rgba(233,185,73,0)' }], { duration: 1100, easing: 'ease-out' });
  }
};

/* fokus pindah ke baris sesudahnya / sebelumnya, atau ke tombol tambah */
const remove = async (c) => {
  const cuts = st.value.cuts;
  const i = cuts.indexOf(c);
  const near = cuts[i + 1] || cuts[i - 1];
  removeCut(c.id);
  await nextTick();
  const row = near && rowOf(near.id);
  const target = row ? row.querySelector('[data-del]') : listEl.value && listEl.value.querySelector('[data-add]');
  if (target) target.focus();
};
</script>

<template>
  <section aria-labelledby="cutT" class="rounded-2xl border border-line bg-white">
    <div class="flex items-start gap-3.5 px-4 py-3.5">
      <button
        type="button"
        role="switch"
        :aria-checked="st.cutOn"
        aria-labelledby="cutT"
        aria-describedby="cutD"
        class="relative mt-0.5 h-[26px] w-[46px] flex-none rounded-full transition-colors duration-200"
        :class="st.cutOn ? 'bg-accent' : 'bg-[#cfd5e8]'"
        @click="setCutOn(!st.cutOn)"
      >
        <span
          aria-hidden="true"
          class="absolute top-[3px] left-[3px] size-5 rounded-full bg-white shadow-[0_1px_3px_rgba(10,20,80,.3)] transition-transform duration-200 ease-soft"
          :class="st.cutOn && 'translate-x-5'"
        />
      </button>
      <div class="min-w-0">
        <h4 id="cutT" class="flex flex-wrap items-center gap-x-2 gap-y-1 font-sans text-[15.5px] leading-[1.3] font-bold tracking-normal">
          <span class="cursor-pointer" @click="setCutOn(!st.cutOn)">Hitung detail pengurangan</span>
          <em class="inline-flex items-center gap-1 rounded-full bg-[#eaf0ff] px-2 py-[3px] text-[11.5px] leading-none font-bold text-accent not-italic">
            <BaseIcon name="check" size="size-3" />
            Direkomendasikan
          </em>
        </h4>
        <p id="cutD" class="mt-1 text-[13.5px] leading-[1.45] text-muted">Masukkan bagian yang tidak dicat (misal: jendela, pintu, atau ornamen).</p>
      </div>
    </div>

    <div v-if="st.cutOn" ref="listEl" class="border-t border-line-soft px-4 pt-3 pb-4">
      <div
        aria-hidden="true"
        class="mb-1.5 grid grid-cols-[minmax(0,1fr)_112px_176px_76px_36px] gap-x-2.5 px-1 text-[12px] font-semibold text-muted max-sm:hidden"
      >
        <span>Jenis</span>
        <span class="text-center">Jumlah</span>
        <span class="text-center">Ukuran per item</span>
        <span class="text-right">Total luas</span>
        <span />
      </div>

      <p v-if="!rows.length" class="rounded-xl border border-dashed border-line bg-field px-3 py-3.5 text-center text-[13.5px] text-muted">
        Belum ada bagian yang dikurangi. Tambahkan jendela, pintu atau bagian lain di bawah.
      </p>

      <ul class="grid gap-2">
        <li
          v-for="r in rows"
          :key="r.c.id"
          :data-cut="r.c.id"
          class="grid grid-cols-[auto_minmax(0,1fr)_auto_36px] items-center gap-x-2.5 gap-y-2 rounded-xl px-1 py-1 [grid-template-areas:'type_type_total_del'_'qty_size_size_size'] max-sm:border max-sm:border-line-soft max-sm:bg-[#fafbfe] max-sm:px-2.5 max-sm:py-2.5 sm:grid-cols-[minmax(0,1fr)_112px_176px_76px_36px] sm:[grid-template-areas:'type_qty_size_total_del']"
        >
          <div class="flex min-w-0 items-center gap-2.5 [grid-area:type]">
            <span class="grid size-9 flex-none place-items-center rounded-[10px] bg-[#eef1fb] text-accent">
              <BaseIcon :name="CUT_ICON[r.c.k]" size="size-[19px]" />
            </span>
            <input
              v-if="r.c.k === 'lainnya'"
              :value="r.c.name"
              maxlength="40"
              placeholder="Nama bagian"
              aria-label="Nama bagian lain yang tidak dicat"
              :class="[sizeBox, 'min-w-0 px-2.5 text-left']"
              @input="updateCut(r.c.id, { name: $event.target.value })"
            />
            <b v-else class="truncate text-[15px] font-[650]">{{ r.name }}</b>
          </div>

          <div class="flex h-11 items-center rounded-[10px] border border-line bg-field [grid-area:qty] max-sm:w-[112px]">
            <button
              type="button"
              :aria-label="`Kurangi jumlah ${r.low}`"
              :disabled="r.c.n <= 1"
              class="grid h-full w-9 place-items-center rounded-l-[10px] text-muted hover:text-accent disabled:opacity-35"
              @click="stepN(r.c, -1)"
            >
              <BaseIcon name="minus" size="size-4" />
            </button>
            <input
              inputmode="numeric"
              autocomplete="off"
              :value="r.n"
              :aria-label="`Jumlah ${r.low}`"
              class="h-full w-full min-w-0 border-0 bg-transparent text-center text-[15px] font-bold text-ink tabular-nums focus:outline-none"
              @input="onN(r.c, $event)"
              @blur="setText(`${r.c.id}.n`, undefined)"
            />
            <button
              type="button"
              :aria-label="`Tambah jumlah ${r.low}`"
              :disabled="r.c.n >= 99"
              class="grid h-full w-9 place-items-center rounded-r-[10px] text-muted hover:text-accent disabled:opacity-35"
              @click="stepN(r.c, 1)"
            >
              <BaseIcon name="plus" size="size-4" />
            </button>
          </div>

          <div class="flex min-w-0 items-center gap-1.5 [grid-area:size]">
            <SizeBox :id="`cw-${r.c.id}`" cap="lebar" :value="r.w" :invalid="r.badW" :aria="`Lebar ${r.low} dalam meter`" @input="onSize(r.c, 'w', $event)" />
            <span aria-hidden="true" class="text-[14px] font-semibold text-muted">×</span>
            <SizeBox :id="`ch-${r.c.id}`" cap="tinggi" :value="r.h" :invalid="r.badH" :aria="`Tinggi ${r.low} dalam meter`" @input="onSize(r.c, 'h', $event)" />
            <span aria-hidden="true" class="text-[13.5px] text-muted">m</span>
          </div>

          <b class="text-right text-[14.5px] font-bold whitespace-nowrap tabular-nums [grid-area:total]">{{ r.area > 0 ? `${f2(r.area)} m²` : '–' }}</b>

          <button
            type="button"
            data-del
            :aria-label="`Hapus ${r.low}`"
            class="grid size-9 place-items-center rounded-[10px] text-muted transition-colors [grid-area:del] hover:bg-[#fdecec] hover:text-err"
            @click="remove(r.c)"
          >
            <BaseIcon name="trash" size="size-[18px]" />
          </button>
        </li>
      </ul>

      <div class="mt-3 flex flex-wrap items-center gap-2 border-t border-dashed border-line pt-3">
        <span class="mr-0.5 text-[13px] font-semibold text-muted">Tambah bagian:</span>
        <button
          v-for="(k, i) in ADD_ORDER"
          :key="k"
          type="button"
          :data-add="i === 0 ? '' : undefined"
          :disabled="full"
          class="inline-flex h-9 items-center gap-1.5 rounded-full border border-[#c9d2f3] bg-[#f4f6ff] pr-3 pl-2.5 text-[13.5px] font-[650] text-accent transition-colors duration-200 hover:border-accent hover:bg-[#eaeeff] disabled:opacity-45"
          @click="add(k)"
        >
          <BaseIcon name="plus" size="size-[15px]" />
          {{ CUT_TYPES[k].t }}
        </button>
      </div>
      <p v-if="full" class="mt-2 text-[12.5px] text-muted">Maksimal {{ CUT_MAX }} baris pengurangan.</p>

      <div class="mt-3 flex items-center justify-between rounded-xl bg-field px-3.5 py-2.5 text-[14px]">
        <span class="font-semibold text-muted">Total pengurangan</span>
        <b class="font-bold tabular-nums">{{ total > 0 ? `${f1(total)} m²` : '–' }}</b>
      </div>
    </div>
  </section>
</template>
