<script setup>
import { computed, onBeforeUnmount, ref, watch } from 'vue';
import { CONFIG } from '../../config.js';
import { useCalculator } from '../../composables/useCalculator.js';
import { clamp, inStr, num } from '../../lib/format.js';
import BaseIcon from '../ui/BaseIcon.vue';
import SelectBox from './SelectBox.vue';
import { control, controlBox, field, hint, label, unitTag } from './styles.js';

/**
 * Isian satu bidang: luas, jenis bidang, metode, lapis, pengenceran, warna.
 * Dipasang ulang (key = id bidang) setiap kali bidang lain dibuka, jadi kolom luas selalu
 * mulai dari nilai bidang itu.
 */
const { st, patch, setLuas, openArea, needLuas, syncRev, flashRev, els, bidang } = useCalculator();

const optionsOf = (group) => Object.entries(group).map(([k, [t]]) => [k, t]);
const BIDANG = optionsOf(CONFIG.loss.bidang);
const METODE = optionsOf(CONFIG.loss.metode);
const LAPIS = Array.from({ length: CONFIG.lapisMaks }, (_, i) => i + 1);
const maxEncer = CONFIG.pengenceranMaks;

const multi = computed(() => bidang.value.count > 1);
const jenis = computed({ get: () => st.value.bidang, set: (v) => patch({ bidang: v }) });
const metode = computed({ get: () => st.value.metode, set: (v) => patch({ metode: v }) });

/* ---------- luas ---------- */
const luasText = () => (st.value.luas > 0 ? inStr(st.value.luas) : '');
const text = ref(luasText());
const invalid = ref(false);

/* isi ulang kolom luas bila nilainya diubah dari luar (reset, riwayat, popup) */
watch(syncRev, () => {
  text.value = luasText();
  invalid.value = false;
});

const onLuas = (value) => {
  const v = num(value);
  const empty = value.trim() === '';
  const bad = !empty && !(v >= 0);
  text.value = value;
  invalid.value = bad;
  setLuas(bad || empty ? 0 : v);
};

/* sorot kolom luas setelah diisi dari popup */
let flashed = null;
const unflash = () => { if (flashed) flashed.classList.remove('animate-flash'); };
watch(flashRev, () => {
  const el = els.luas.value;
  if (!el) return;
  flashed = el;
  unflash();
  void el.offsetWidth;
  el.classList.add('animate-flash');
  el.addEventListener('animationend', unflash, { once: true });
});
onBeforeUnmount(() => { if (flashed) flashed.removeEventListener('animationend', unflash); });

/* ---------- jumlah lapis ---------- */
const setLapis = (v) => patch({ lapis: clamp(v, 1, CONFIG.lapisMaks) });
const onLapisKey = (e) => {
  const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
  if (!step) return;
  e.preventDefault();
  const v = clamp(st.value.lapis + step, 1, CONFIG.lapisMaks);
  setLapis(v);
  const b = e.currentTarget.querySelector(`[data-v="${v}"]`);
  if (b) b.focus();
};
</script>

<template>
  <div class="grid grid-cols-2 gap-x-[18px] gap-y-4 max-sm:grid-cols-1">
    <div :class="field">
      <label for="luas" :class="label">
        Luas permukaan
        <span v-if="multi" class="font-semibold text-accent">bidang {{ bidang.active + 1 }}</span>
      </label>
      <span class="relative block">
        <input
          id="luas"
          :ref="els.luas"
          inputmode="decimal"
          autocomplete="off"
          :value="text"
          placeholder="Contoh: 120"
          :aria-invalid="invalid || needLuas"
          :aria-describedby="needLuas ? 'luasErr' : st.src ? 'luasSrc' : undefined"
          :class="[control, 'pr-10']"
          @input="onLuas($event.target.value)"
        />
        <i :class="unitTag">m²</i>
      </span>
      <button
        type="button"
        aria-haspopup="dialog"
        class="flex min-h-[46px] w-full items-center gap-2.5 rounded-xl border border-dashed border-[#8494e8] bg-[#f2f4fd] px-3.5 py-[9px] text-left text-sm leading-[1.35] font-[550] text-muted transition-colors duration-200 hover:border-solid hover:border-accent hover:bg-[#eaecfc]"
        @click="openArea"
      >
        <BaseIcon name="ruler" size="size-[22px]" class="text-accent" />
        <span>Tidak tahu luasnya? <b class="font-bold text-accent">Klik di sini untuk menghitung luas</b></span>
        <BaseIcon name="arrow" size="size-[18px]" class="ml-auto text-accent" />
      </button>
      <span v-if="needLuas" id="luasErr" class="text-[13px] font-[550] text-err">Isi luas permukaan untuk menghitung kebutuhan cat.</span>
      <span v-if="st.src" id="luasSrc" :class="hint">Dihitung dari {{ st.src }}</span>
    </div>

    <div :class="field">
      <label for="bidang" :class="label">Jenis bidang</label>
      <SelectBox id="bidang" v-model="jenis" :options="BIDANG" />
      <span :class="hint">Loss factor {{ CONFIG.loss.bidang[st.bidang][1] }}%</span>
    </div>

    <div :class="field">
      <label for="metode" :class="label">Metode aplikasi</label>
      <SelectBox id="metode" v-model="metode" :options="METODE" />
      <span :class="hint">Loss factor {{ CONFIG.loss.metode[st.metode][1] }}%</span>
    </div>

    <div :class="field">
      <span id="lapisL" :class="label">Jumlah lapis</span>
      <div role="radiogroup" aria-labelledby="lapisL" class="grid h-12 grid-cols-2 gap-1 rounded-xl border border-line bg-field p-1" @keydown="onLapisKey">
        <button
          v-for="v in LAPIS"
          :key="v"
          type="button"
          role="radio"
          :data-v="v"
          :aria-checked="st.lapis === v"
          class="rounded-[9px] border-0 bg-transparent text-[15px] leading-none font-[650] text-muted transition-colors duration-200 aria-checked:bg-white aria-checked:text-ink aria-checked:shadow-[0_1px_3px_rgba(10,20,80,.16)]"
          @click="setLapis(v)"
        >
          {{ v }}
        </button>
      </div>
      <span :class="hint">2 lapis dijamin menutup permukaan</span>
    </div>

    <div :class="field">
      <label for="encer" :class="label">Pengenceran air <output for="encer" class="font-bold text-accent">{{ st.encer }}%</output></label>
      <input
        id="encer"
        type="range"
        min="0"
        :max="maxEncer"
        step="1"
        :value="st.encer"
        :style="{ '--p': `${(st.encer / maxEncer) * 100}%` }"
        class="range-tbx"
        @input="patch({ encer: Number($event.target.value) })"
      />
      <div aria-hidden="true" class="-mt-2 flex justify-between px-1 text-[12.5px] text-muted">
        <span>0%</span>
        <span>maks. {{ maxEncer }}%</span>
      </div>
    </div>

    <div :class="field">
      <span :class="label">Warna</span>
      <div :class="[controlBox, 'flex items-center gap-2.5 font-[650]']">
        <i aria-hidden="true" class="size-6 rounded-full border border-[#cfd6ea] bg-white shadow-[inset_0_-2px_4px_rgba(0,0,0,.06)]" />
        Hyper White
        <small class="ml-auto text-[13.5px] font-medium text-muted">putih</small>
      </div>
    </div>
  </div>
</template>
