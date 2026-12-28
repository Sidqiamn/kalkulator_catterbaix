<script setup>
import { computed, ref } from 'vue';
import { prefersReducedMotion } from '../../lib/format.js';
import BaseIcon from '../ui/BaseIcon.vue';

/* Tombol "Tambahkan bidang" dengan efek kilau dan riak saat diklik */
const props = defineProps({ count: Number, max: Number });
defineEmits(['add']);
const full = computed(() => props.count >= props.max);
const ripple = ref(null);

const onDown = (e) => {
  const el = ripple.value;
  if (!el || !el.animate || prefersReducedMotion()) return;
  const r = e.currentTarget.getBoundingClientRect();
  el.style.left = `${e.clientX - r.left}px`;
  el.style.top = `${e.clientY - r.top}px`;
  el.animate(
    [{ transform: 'translate(-50%,-50%) scale(0)', opacity: 0.45 }, { transform: 'translate(-50%,-50%) scale(1)', opacity: 0 }],
    { duration: 650, easing: 'cubic-bezier(.2,.7,.2,1)' }
  );
};
</script>

<template>
  <button type="button" :disabled="full" class="add-bidang group" @pointerdown="onDown" @click="$emit('add')">
    <span ref="ripple" aria-hidden="true" class="add-bidang-ripple" />
    <span aria-hidden="true" class="add-bidang-orb"><BaseIcon name="plus" /></span>
    <span class="grid min-w-0 text-left">
      <b class="text-[15px] leading-tight font-bold">{{ full ? `Maksimal ${max} bidang` : 'Tambahkan bidang' }}</b>
      <small class="mt-0.5 text-[12.5px] leading-snug font-medium text-muted">
        {{ count > 1 ? 'Semua bidang dijumlahkan dalam satu ringkasan' : 'Dinding lain, plafon atau lantai dihitung sekaligus' }}
      </small>
    </span>
    <span
      v-if="count > 1"
      aria-hidden="true"
      class="ml-auto flex-none rounded-full bg-white/80 px-2.5 py-1 text-[12px] font-bold text-accent tabular-nums max-xs:hidden"
    >
      {{ count }}/{{ max }}
    </span>
  </button>
</template>
