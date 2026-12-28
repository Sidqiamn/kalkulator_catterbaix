<script setup>
import { onBeforeUnmount, ref, watch } from 'vue';
import { fs, prefersReducedMotion } from '../../lib/format.js';

/* Angka yang "menghitung" ke nilai baru; setiap hitungan baru (rev) mulai dari 0. null = "–" */
const props = defineProps({ to: { type: Number, default: null }, rev: { type: Number, default: 0 } });
const text = ref(props.to == null ? '–' : fs(props.to));
let shown = props.to;
let raf = 0;

watch(
  () => [props.to, props.rev],
  ([to, rev], [, oldRev]) => {
    cancelAnimationFrame(raf);
    if (to == null) {
      shown = null;
      text.value = '–';
      return;
    }
    const fresh = rev !== oldRev;
    const from = fresh ? 0 : shown == null ? to : shown;
    if (prefersReducedMotion() || Math.abs(to - from) < 0.05) {
      shown = to;
      text.value = fs(to);
      return;
    }
    text.value = fs(from);
    const t0 = performance.now();
    const step = (now) => {
      const k = Math.min(1, Math.max(0, now - t0) / (fresh ? 900 : 520));
      shown = k < 1 ? from + (to - from) * (1 - (1 - k) ** 3) : to;
      text.value = fs(shown);
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
  }
);
onBeforeUnmount(() => cancelAnimationFrame(raf));
</script>

<template>
  <span>{{ text }}</span>
</template>
