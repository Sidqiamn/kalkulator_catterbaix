<script setup>
import { ICONS } from './icons.js';

defineProps({
  name: { type: String, required: true },
  size: { type: String, default: 'size-5' }   // kelas ukuran Tailwind
});
</script>

<template>
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="2"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
    focusable="false"
    class="flex-none"
    :class="size"
    v-html="ICONS[name]"
  />
</template>
