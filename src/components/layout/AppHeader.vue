<script setup>
import { onBeforeUnmount, onMounted, ref } from 'vue';
import BaseButton from '../ui/BaseButton.vue';
import TerbaixLogo from '../ui/TerbaixLogo.vue';

/* bayangan muncul setelah halaman digulir */
const scrolled = ref(false);
const onScroll = () => { scrolled.value = window.scrollY > 24; };
onMounted(() => {
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });
});
onBeforeUnmount(() => window.removeEventListener('scroll', onScroll));
</script>

<template>
  <header
    class="bg-header fixed inset-x-0 top-0 z-60 text-white transition-shadow duration-350 ease-out"
    :class="
      scrolled
        ? 'shadow-[inset_0_-1px_0_rgba(233,185,73,.3),0_14px_30px_-18px_rgba(5,7,31,.6)]'
        : 'shadow-[inset_0_-1px_0_rgba(233,185,73,.3)]'
    "
  >
    <div class="mx-auto flex h-[72px] max-w-[calc(1240px_+_2*max(5vw,16px))] items-center justify-between gap-[18px] px-page">
      <!-- data-intro-logo: tempat logo intro mendarat (src/preloader) -->
      <TerbaixLogo href="#beranda" class="text-[30px] text-white max-xs:text-[27px]" data-intro-logo />
      <BaseButton href="#kalkulator" variant="gold" size="nav">Mulai hitung</BaseButton>
    </div>
  </header>
</template>
