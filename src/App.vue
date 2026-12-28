<script setup>
import CalculatorSection from './components/calculator/CalculatorSection.vue';
import HeroBucket from './components/hero/HeroBucket.vue';
import { OVERLAP_LVH } from './components/hero/layout.js';
import AppFooter from './components/layout/AppFooter.vue';
import AppHeader from './components/layout/AppHeader.vue';
import AppToast from './components/layout/AppToast.vue';
import { useSmoothScroll } from './composables/useScroll.js';

/* Halaman: header, hero ember 3D (putar, buka tutup saat digulir), kalkulator, footer */
useSmoothScroll();
</script>

<template>
  <AppHeader />
  <main class="bg-mist">
    <HeroBucket />
    <!-- kalkulator naik menutupi hero -->
    <CalculatorSection :style="{ marginTop: `-${OVERLAP_LVH}lvh` }" />
  </main>
  <AppFooter />
  <AppToast />
</template>
