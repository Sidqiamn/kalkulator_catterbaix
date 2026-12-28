<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import { useCalculator } from '../../composables/useCalculator.js';
import { packWords } from '../../lib/calc.js';
import { f1, fs } from '../../lib/format.js';
import BaseButton from '../ui/BaseButton.vue';

/* Bar ringkas di bawah layar ponsel saat formulir terlihat tetapi ringkasan tidak */
const { r, stale, hitung, computing, els } = useCalculator();
const formOnly = ref(false);
const has = computed(() => Boolean(r.value) && r.value.area > 0);
// muncul setelah ada hasil hitung
const show = computed(() => formOnly.value && has.value);

let io = null;
onMounted(() => {
  const form = els.form.value, sum = els.sum.value;
  let formIn = false, sumIn = false;
  io = new IntersectionObserver(
    (entries) => {
      entries.forEach((en) => {
        if (en.target === form) formIn = en.isIntersecting;
        else sumIn = en.isIntersecting;
      });
      formOnly.value = formIn && !sumIn;
    },
    { threshold: 0.02 }
  );
  io.observe(form);
  io.observe(sum);
});
onBeforeUnmount(() => io && io.disconnect());
</script>

<template>
  <Teleport to="body">
    <div
      class="fixed right-3 bottom-[max(12px,env(safe-area-inset-bottom))] left-3 z-70 flex items-center justify-between gap-3 rounded-[18px] bg-night py-2.5 pr-2.5 pl-[18px] text-white shadow-[0_16px_40px_-12px_rgba(5,7,31,.6)] transition-transform duration-450 ease-soft md:hidden"
      :class="show ? 'translate-y-0' : 'translate-y-[140%]'"
    >
      <div>
        <b class="block font-display text-lg leading-[1.2] font-bold" :class="stale && 'opacity-60'">{{ has ? `${fs(r.area)} m² · ${f1(r.totHi)} kg` : '–' }}</b>
        <span class="block text-[13px] text-frost/75">{{ stale ? 'Isian berubah, hitung ulang' : has ? packWords(r) : '' }}</span>
      </div>
      <BaseButton v-if="stale" variant="gold" size="sm" :disabled="computing" :tabindex="show ? 0 : -1" @click="hitung">
        {{ computing ? 'Menghitung…' : 'Hitung ulang' }}
      </BaseButton>
      <BaseButton v-else href="#sum" variant="gold" size="sm" :tabindex="show ? 0 : -1">Lihat rincian</BaseButton>
    </div>
  </Teleport>
</template>
