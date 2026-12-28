<script setup>
import { CONFIG } from '../../config.js';

const [DS_MIN, DS_MAX] = CONFIG.dayaSebar;
const year = new Date().getFullYear();
</script>

<template>
  <footer class="relative z-4 bg-mist px-page pb-8 max-md:pb-28">
    <div class="mx-auto flex max-w-[1240px] flex-wrap justify-between gap-2 border-t border-line pt-5 text-[13px] text-muted">
      <span>© {{ year }} Terbaix.</span>
      <span>Daya sebar teoritis {{ DS_MIN }}–{{ DS_MAX }} m²/kg per lapis. Hasil kalkulator bersifat estimasi.</span>
    </div>
  </footer>
</template>
