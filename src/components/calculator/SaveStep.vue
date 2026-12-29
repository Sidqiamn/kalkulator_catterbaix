<script setup>
import { computed } from 'vue';
import { useCalculator } from '../../composables/useCalculator.js';
import { computeAll, loadState, packWords, pdfWaLink, waLink } from '../../lib/calc.js';
import { dateStr, fs } from '../../lib/format.js';
import BaseButton from '../ui/BaseButton.vue';
import BaseIcon from '../ui/BaseIcon.vue';
import StepCard from './StepCard.vue';
import { label } from './styles.js';

const { st, calc, stale, patch, simpan, ensureResult, history, loadHistory, deleteHistory, canFiles } = useCalculator();

const FORMATS = [
  { v: 'pdf', text: 'PDF', action: 'Simpan PDF' },
  { v: 'png', text: 'Gambar (PNG)', action: 'Simpan gambar' },
  { v: 'txt', text: 'Teks (salin)', action: 'Salin teks' }
];
const formats = computed(() => (canFiles.value ? FORMATS : FORMATS.filter((f) => f.v === 'txt')));
const cur = computed(() => formats.value.find((f) => f.v === st.value.format) || formats.value[0]);
const shareHref = computed(() =>
  calc.value && !stale.value ? waLink(calc.value.r, { ...calc.value.st, nama: st.value.nama, hp: st.value.hp }) : '#'
);
const onShare = (e) => { if (!ensureResult()) e.preventDefault(); };

/* riwayat lama dihitung ulang dengan aturan sekarang (selalu pail 25 kg) */
const rows = computed(() =>
  history.value.map((h) => {
    const s = loadState(h.st || {});
    const R = computeAll(s);
    return { id: h.id, name: h.name, at: h.at, area: Number(h.sum.area) || R.area || 0, packs: packWords(R), nb: s.list.length };
  })
);

const onFmtKey = (e) => {
  const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
  if (!step) return;
  e.preventDefault();
  const L = formats.value;
  const { v } = L[(L.indexOf(cur.value) + step + L.length) % L.length];
  patch({ format: v });
  const b = e.currentTarget.querySelector(`[data-v="${v}"]`);
  if (b) b.focus();
};
</script>

<template>
  <StepCard :n="2" title-id="s2t" title="Simpan hasil" desc="Simpan perhitungan untuk dibawa ke toko atau dikirim ke tukang.">
    <div class="grid gap-[7px]">
      <span id="fmtL" :class="label">Simpan sebagai</span>
      <div
        role="radiogroup"
        aria-labelledby="fmtL"
        class="grid h-12 gap-1 rounded-xl border border-line bg-field p-1"
        :class="formats.length === 3 ? 'grid-cols-3' : 'grid-cols-1'"
        @keydown="onFmtKey"
      >
        <button
          v-for="f in formats"
          :key="f.v"
          type="button"
          role="radio"
          :data-v="f.v"
          :aria-checked="cur.v === f.v"
          :tabindex="cur.v === f.v ? 0 : -1"
          class="rounded-[9px] border-0 bg-transparent px-1 text-[14.5px] leading-[1.15] font-[650] text-muted transition-colors duration-200 aria-checked:bg-white aria-checked:text-ink aria-checked:shadow-[0_1px_3px_rgba(10,20,80,.16)] max-xs:text-[13px]"
          @click="patch({ format: f.v })"
        >
          {{ f.text }}
        </button>
      </div>
    </div>

    <div class="mt-[22px] flex flex-wrap gap-2.5">
      <BaseButton variant="blue" class="max-sm:flex-auto" @click="simpan">
        <BaseIcon :name="cur.v === 'txt' ? 'copy' : 'download'" />
        {{ cur.action }}
      </BaseButton>
      <BaseButton variant="line" :href="shareHref" target="_blank" rel="noopener" class="max-sm:flex-auto" @click="onShare">
        <BaseIcon name="chat" />
        Bagikan ke WhatsApp
      </BaseButton>
    </div>
    <p v-if="cur.v === 'pdf' && pdfWaLink()" class="mt-3 text-[13px] leading-[1.45] text-muted">
      Setelah PDF terunduh, lanjutkan di chat WhatsApp Terbaix. Pesannya sudah terisi, tinggal lampirkan PDF-nya.
    </p>

    <div v-if="rows.length" class="mt-[22px] border-t border-line pt-[18px]">
      <h4 class="mb-2.5 text-[15px] font-semibold">Riwayat di perangkat ini</h4>
      <ul class="grid gap-2">
        <li
          v-for="h in rows"
          :key="h.id"
          class="grid grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-2 rounded-[14px] border border-line bg-field py-2.5 pr-2.5 pl-3.5"
        >
          <div>
            <b class="block truncate text-[15px]">{{ h.name }}</b>
            <span class="text-[13px] text-muted">{{ dateStr(h.at) }} · {{ fs(h.area) }} m²{{ h.nb > 1 ? ` (${h.nb} bidang)` : '' }} · {{ h.packs }}</span>
          </div>
          <BaseButton variant="line" size="sm" @click="loadHistory(h.id)">Muat</BaseButton>
          <button
            type="button"
            :aria-label="`Hapus ${h.name}`"
            class="grid size-11 place-items-center rounded-xl border border-line bg-white text-muted hover:border-err hover:text-err"
            @click="deleteHistory(h.id)"
          >
            <BaseIcon name="trash" />
          </button>
        </li>
      </ul>
    </div>
  </StepCard>
</template>
