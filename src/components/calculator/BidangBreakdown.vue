<script setup>
import { computed } from 'vue';
import { useCalculator } from '../../composables/useCalculator.js';
import { goTo } from '../../composables/useScroll.js';
import { CONFIG, MQ_MOBILE } from '../../config.js';
import { BIDANG_COLORS, bidangName, hasCut } from '../../lib/calc.js';
import { fs, rg } from '../../lib/format.js';

/* Rincian per bidang: batang porsi kebutuhan + daftar yang bisa diklik untuk membuka bidang itu */
const { calc, calcRev, bidang, goBidang } = useCalculator();

const rows = computed(() => {
  const { st: S, r: R } = calc.value;
  return S.list.map((b, i) => {
    const ri = R.items[i];
    const here = bidang.value.list.findIndex((x) => x.id === b.id);
    return {
      id: b.id,
      here,
      current: here >= 0 && here === bidang.value.active,
      color: BIDANG_COLORS[i % BIDANG_COLORS.length],
      grow: ri.totHi / (R.totHi || 1),
      name: bidangName(b),
      meta: `${fs(ri.area)} m² · ${CONFIG.loss.metode[b.metode][0].toLowerCase()} · ${b.lapis} lapis${hasCut(b) ? ' · ada pengurangan' : ''}`,
      kg: `${rg(ri.totLo, ri.totHi)} kg`
    };
  });
});

const open = (i) => {
  goBidang(i);
  // di ponsel ringkasan ada di atas formulir: gulir ke bidang yang dibuka
  if (!window.matchMedia(MQ_MOBILE).matches) return;
  requestAnimationFrame(() => {
    const el = document.getElementById('bidangPanel');
    if (el) goTo(el.closest('section') || el);
  });
};
</script>

<template>
  <div class="mt-5">
    <div class="flex items-baseline justify-between gap-3">
      <h4 class="font-sans text-[15px] leading-[1.2] font-semibold text-frost/85">Per bidang</h4>
      <span class="text-[12.5px] text-frost/60">porsi kebutuhan cat</span>
    </div>
    <div :key="calcRev" aria-hidden="true" class="sum-share mt-2.5 flex h-2 gap-[3px] overflow-hidden rounded-full bg-white/8">
      <i v-for="(b, i) in rows" :key="b.id" class="block h-full rounded-full" :style="{ flexGrow: b.grow, background: b.color, '--d': `${120 + i * 90}ms` }" />
    </div>
    <ul class="mt-2">
      <li v-for="(b, i) in rows" :key="b.id">
        <button
          type="button"
          :disabled="b.here < 0"
          :aria-current="b.current ? 'true' : undefined"
          :title="b.here < 0 ? 'Bidang ini sudah dihapus' : `Buka bidang ${i + 1} di formulir`"
          class="sum-row -mx-2 flex w-[calc(100%+16px)] items-center gap-3 rounded-xl border-b border-white/8 px-2 py-2.5 text-left disabled:cursor-default"
          :class="b.current && 'bg-white/7'"
          @click="open(b.here)"
        >
          <i
            aria-hidden="true"
            class="grid size-6 flex-none place-items-center rounded-full font-display text-[11.5px] font-bold text-white not-italic"
            :style="{ background: b.color, boxShadow: b.current ? '0 0 0 3px rgba(255,255,255,.22)' : undefined }"
          >
            {{ i + 1 }}
          </i>
          <span class="min-w-0 flex-1">
            <b class="block truncate text-[14px] leading-tight font-semibold">{{ b.name }}</b>
            <small class="mt-0.5 block truncate text-[12px] text-frost/62 tabular-nums">{{ b.meta }}</small>
          </span>
          <span class="text-[13.5px] font-bold whitespace-nowrap tabular-nums">{{ b.kg }}</span>
        </button>
      </li>
    </ul>
  </div>
</template>
