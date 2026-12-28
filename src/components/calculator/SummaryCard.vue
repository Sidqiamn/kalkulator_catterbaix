<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import emberSm from '../../assets/img/ember-sm.webp';
import { useCalculator } from '../../composables/useCalculator.js';
import { CONFIG } from '../../config.js';
import { hasCut, howSteps, lossText, packWords } from '../../lib/calc.js';
import { f0, f1, fs, prefersReducedMotion, rg } from '../../lib/format.js';
import { attachTilt } from '../../lib/tilt.js';
import BaseIcon from '../ui/BaseIcon.vue';
import BidangBreakdown from './BidangBreakdown.vue';
import CountUp from './CountUp.vue';

/* Kartu "Ringkasan kebutuhan": miring mengikuti kursor, tepinya bercahaya saat disorot dan setelah dihitung */
const { calc, r, stale, calcRev, hitung, computing, els } = useCalculator();
const [PAIL] = CONFIG.namaKemasan;
const [KG_PAIL] = CONFIG.kemasan;

const has = computed(() => Boolean(r.value) && r.value.area > 0);
const list = computed(() => (calc.value ? calc.value.st.list : []));   // bidang saat terakhir dihitung
const multi = computed(() => has.value && list.value.length > 1);
const one = computed(() => list.value[0] || null);
const cutCount = computed(() => list.value.filter(hasCut).length);
const steps = computed(() => (has.value ? howSteps(r.value, calc.value.st) : []));

/* status hasil di pojok kartu */
const status = computed(() =>
  !calc.value
    ? { dot: 'bg-white/35 shadow-[0_0_0_4px_rgba(255,255,255,.08)]', text: 'Belum dihitung' }
    : stale.value
      ? { dot: 'bg-gold shadow-[0_0_0_4px_rgba(233,185,73,.22)] animate-pulse', text: 'Perlu dihitung ulang' }
      : { dot: 'bg-[#56e39f] shadow-[0_0_0_4px_rgba(86,227,159,.18)]', text: 'Hasil terbaru' }
);

const rows = computed(() => {
  const R = r.value, ok = has.value;
  return [
    [multi.value ? 'Kebutuhan cat (total)' : 'Kebutuhan cat', ok ? `${rg(R.totLo, R.totHi)} kg` : '–'],
    ['Total kemasan', ok ? `${f0(R.kg)} kg` : '–'],
    ['Perkiraan sisa', ok ? `± ${f1(Math.max(0, R.sisa))} kg` : '–'],
    multi.value ? ['Jumlah bidang', `${list.value.length} bidang`] : ['Loss factor keseluruhan', ok ? lossText(one.value, R.items[0]) : '–']
  ];
});

/* kartu (els.sumCard) miring, diukur dari <aside> yang tidak ikut miring */
let stopTilt = () => {};
onMounted(() => { stopTilt = attachTilt(els.sumCard.value, els.sum.value); });

/* setelah dihitung: cahaya berjalan di tepi kartu lebih cepat selama beberapa detik */
const lit = ref(false);
let litTimer = 0;
watch(calcRev, () => {
  if (prefersReducedMotion()) return;
  lit.value = true;
  clearTimeout(litTimer);
  litTimer = setTimeout(() => { lit.value = false; }, 3600);
});

/* gambar ember berganti dengan gerakan halus */
const packEl = ref(null);
watch(
  () => (has.value ? `${r.value.n25}-${calcRev.value}` : 'kosong'),
  () => {
    if (!packEl.value || prefersReducedMotion()) return;
    packEl.value.animate([{ opacity: 0.35, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], {
      duration: 420,
      easing: 'cubic-bezier(.2,.7,.2,1)'
    });
  },
  { flush: 'post' }
);

onBeforeUnmount(() => {
  stopTilt();
  clearTimeout(litTimer);
});
</script>

<template>
  <aside id="sum" :ref="els.sum" aria-labelledby="sumTitle" class="sticky top-[92px] max-md:static max-md:order-first">
    <div :ref="els.sumCard" :data-lit="lit ? '' : undefined" class="sum-tilt">
      <span aria-hidden="true" class="sum-glow" />
      <div
        class="bg-summary relative isolate overflow-clip rounded-3xl px-6 pt-[26px] pb-[22px] text-white shadow-[0_30px_60px_-30px_rgba(10,14,70,.7)] after:pointer-events-none after:absolute after:-top-10 after:-right-[60px] after:size-[220px] after:rounded-full after:border-[1.5px] after:border-gold/25"
      >
        <span aria-hidden="true" class="sum-spot" />
        <div class="flex items-center justify-between gap-3">
          <h3 id="sumTitle" class="text-lg font-semibold">Ringkasan kebutuhan</h3>
          <span class="inline-flex items-center gap-[7px] text-[12.5px] font-[650] text-frost/75">
            <i class="size-2 rounded-full" :class="status.dot" />
            {{ status.text }}
          </span>
        </div>

        <div
          v-if="stale"
          class="mt-3.5 flex items-center justify-between gap-3 rounded-2xl border border-gold/35 bg-gold/12 py-2 pr-2 pl-3.5 text-[13px] leading-[1.35] text-gold-2"
        >
          <span>Isian berubah sejak dihitung.</span>
          <button
            type="button"
            :disabled="computing"
            class="inline-flex min-h-9 flex-none items-center gap-1.5 rounded-xl bg-gold px-3 text-[13px] font-bold text-ink transition-colors hover:bg-gold-2 disabled:opacity-60"
            @click="hitung"
          >
            <BaseIcon name="calc" size="size-4" />
            {{ computing ? 'Menghitung…' : 'Hitung ulang' }}
          </button>
        </div>

        <div class="transition-opacity duration-300" :class="stale && 'opacity-55'">
          <div
            aria-live="polite"
            class="tilt-depth-1 mt-4 flex items-baseline gap-2 font-display text-[clamp(48px,4.8vw,64px)] leading-none font-extrabold tracking-[-.03em] tabular-nums"
          >
            <CountUp :to="has ? r.area : null" :rev="calcRev" />
            <small class="font-display text-[22px] leading-none font-bold tracking-normal text-frost/80">m²</small>
          </div>
          <p class="mt-1.5 text-sm text-frost/70">
            Total luas dicat<b v-if="multi" class="ml-1.5 rounded-full bg-white/10 px-2 py-0.5 text-[12px] font-bold text-white/90">{{ list.length }} bidang</b>
          </p>
          <p
            v-if="has && !multi && hasCut(one)"
            class="mt-2 inline-flex flex-wrap items-center gap-x-1.5 rounded-full border border-white/12 bg-white/6 px-3 py-1 text-[12.5px] text-frost/80 tabular-nums"
          >
            <BaseIcon name="window" size="size-[15px]" class="text-gold-2" />
            Luas bidang {{ fs(one.kotor) }} m² − {{ fs(one.potong) }} m² tidak dicat
          </p>
          <p
            v-if="multi && cutCount > 0"
            class="mt-2 inline-flex flex-wrap items-center gap-x-1.5 rounded-full border border-white/12 bg-white/6 px-3 py-1 text-[12.5px] text-frost/80"
          >
            <BaseIcon name="window" size="size-[15px]" class="text-gold-2" />
            Jendela/pintu sudah dikurangi di {{ cutCount }} bidang
          </p>

          <!-- jumlah pail -->
          <div
            ref="packEl"
            class="mt-[18px] flex min-h-[150px] items-end justify-center gap-7 rounded-[18px] border border-white/8 bg-linear-to-b from-white/3 to-white/8 px-2.5 pt-4 pb-3"
          >
            <div class="tilt-depth-2 flex items-end justify-center self-stretch">
              <div v-if="has" class="grid justify-items-center gap-1.5">
                <div class="flex h-[104px] items-end">
                  <img
                    v-for="i in Math.min(r.n25, 3)"
                    :key="i"
                    :src="emberSm"
                    alt=""
                    width="233"
                    height="300"
                    class="h-[104px] w-auto drop-shadow-[0_10px_10px_rgba(0,0,0,.35)]"
                    :class="i > 1 && '-ml-[46px]'"
                  />
                </div>
                <div class="flex items-baseline gap-1.5 text-[13.5px] text-frost/75">
                  <b class="font-display text-lg leading-none font-bold text-white">{{ r.n25 }} ×</b>
                  {{ PAIL }} {{ KG_PAIL }} kg
                </div>
              </div>
              <div v-else class="flex max-w-[17em] flex-col items-center gap-2 self-center text-center text-sm leading-[1.45] text-frost/65">
                <BaseIcon name="calc" size="size-7" class="text-gold-2/80" />
                <p>Isi data proyek, lalu klik <b class="text-white">Hitung kebutuhan</b>.</p>
              </div>
            </div>
          </div>
          <p aria-live="polite" class="mt-3.5 text-center text-base leading-[1.4] font-semibold">
            {{ has ? `Butuh ${packWords(r)}` : 'Belum dihitung' }}
          </p>

          <BidangBreakdown v-if="multi" />

          <h4 class="mt-5 font-sans text-[15px] leading-[1.2] font-semibold text-frost/85">Rincian perhitungan</h4>
          <dl class="mt-2">
            <div v-for="[k, v] in rows" :key="k" class="flex justify-between gap-3 border-b border-white/10 py-2.5 text-[14.5px]">
              <dt class="text-frost/72">{{ k }}</dt>
              <dd class="m-0 font-bold whitespace-nowrap tabular-nums">{{ v }}</dd>
            </div>
          </dl>

          <details class="group mt-3 text-[13.5px] text-frost/80">
            <summary class="flex list-none items-center gap-1.5 py-2 font-[650] text-gold-2 [&::-webkit-details-marker]:hidden">
              Lihat cara menghitung
              <BaseIcon name="chev" size="size-4" class="transition-transform duration-250 group-open:rotate-180" />
            </summary>
            <ol class="mt-1.5 mb-1 grid list-decimal gap-1.5 pl-5 leading-normal">
              <li v-for="(parts, i) in steps" :key="i">
                <template v-for="(p, j) in parts" :key="j"><b v-if="p.b">{{ p.b }}</b><template v-else>{{ p }}</template></template>
              </li>
              <li v-if="!has">Klik "Hitung kebutuhan" untuk melihat langkah perhitungannya.</li>
            </ol>
          </details>
        </div>

        <p class="mt-4 text-[12.5px] leading-normal text-frost/60">
          Hasil perhitungan bersifat estimasi. Kebutuhan nyata bisa berbeda tergantung kondisi dan daya serap permukaan.
        </p>
      </div>
      <!-- tepi bercahaya -->
      <span aria-hidden="true" class="sum-ring-base" />
      <span aria-hidden="true" class="sum-ring-cursor" />
      <span aria-hidden="true" class="sum-ring" />
    </div>
  </aside>
</template>
