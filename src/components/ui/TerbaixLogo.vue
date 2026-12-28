<script setup>
import { useId } from 'vue';
import { LOGO_RED, LOGO_RED_GRAD, LOGO_VIEWBOX, LOGO_WHITE, RED_STOPS } from './logoPaths.js';

/**
 * Logo "Terbaix" sesuai label produk: huruf mengikuti warna teks dan sapuan kuas merah.
 * Tinggi logo mengikuti font-size, jadi ukurannya diatur lewat kelas text-[..].
 */
defineProps({
  href: { type: String, default: '#' },
  label: { type: String, default: 'Terbaix, ke beranda' }
});
const id = `tbxRed${useId()}`;
</script>

<template>
  <a :href="href" :aria-label="label" class="inline-flex flex-none items-center leading-none no-underline">
    <svg :viewBox="LOGO_VIEWBOX" aria-hidden="true" focusable="false" class="block h-[1.03em] w-auto overflow-visible">
      <defs>
        <linearGradient :id="id" gradientUnits="userSpaceOnUse" v-bind="LOGO_RED_GRAD">
          <stop v-for="[o, c] in RED_STOPS" :key="o" :offset="o" :stop-color="c" />
        </linearGradient>
      </defs>
      <path fill="currentColor" :d="LOGO_WHITE" />
      <path :fill="`url(#${id})`" :d="LOGO_RED" />
    </svg>
  </a>
</template>
