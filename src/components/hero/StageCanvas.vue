<script setup>
import ember from '../../assets/img/ember.webp';

/* Lapisan gambar panggung 3D: cahaya, gambar cadangan (sebelum model siap), canvas three.js */
const props = defineProps({ stage: { type: Object, required: true } });
const { els, gl, posterGone } = props.stage;
</script>

<template>
  <!-- data-intro-stage: panggung masuk halus saat intro selesai (styles/index.css) -->
  <div :ref="els.stage" data-intro-stage aria-hidden="true" class="pointer-events-none overflow-hidden">
    <div :ref="els.glow" class="bg-glow absolute top-0 left-0 size-[100px] origin-top-left rounded-full will-change-transform" />
    <div :ref="els.glowW" class="bg-glow-warm absolute top-0 left-0 size-[100px] origin-top-left rounded-full opacity-0 will-change-transform" />
    <!-- tepi kiri/kanan gambar dipudarkan agar bayangan bawaannya tidak terlihat seperti kotak -->
    <img
      v-if="!posterGone"
      :ref="els.poster"
      :src="ember"
      alt=""
      width="900"
      height="1100"
      decoding="async"
      fetchpriority="high"
      class="absolute top-0 left-0 h-[100px] w-auto max-w-none origin-top-left [mask-image:linear-gradient(90deg,transparent,#000_14%,#000_86%,transparent)] transition-opacity duration-700 will-change-transform"
      :class="gl === 'ready' && 'opacity-0'"
    />
    <div :ref="els.canvasHost" class="absolute inset-0 transition-opacity duration-700" :class="gl === 'ready' ? 'opacity-100' : 'opacity-0'" />
  </div>
</template>
