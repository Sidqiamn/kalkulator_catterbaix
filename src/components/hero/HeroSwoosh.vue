<script setup>
import { useId } from 'vue';

/* Garis sapuan biru dan emas di bawah hero */
const id = useId();
</script>

<template>
  <svg
    viewBox="0 0 1440 220"
    preserveAspectRatio="none"
    aria-hidden="true"
    class="pointer-events-none absolute inset-x-0 bottom-0 h-[clamp(110px,15vw,230px)] w-full"
  >
    <defs>
      <linearGradient :id="`sw${id}`" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stop-color="#8fc2ff" stop-opacity="0" />
        <stop offset=".45" stop-color="#8fc2ff" stop-opacity=".55" />
        <stop offset="1" stop-color="#d9ecff" stop-opacity=".9" />
      </linearGradient>
      <linearGradient :id="`gd${id}`" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stop-color="#e9b949" stop-opacity="0" />
        <stop offset=".6" stop-color="#e9b949" stop-opacity=".75" />
        <stop offset="1" stop-color="#fbe39a" />
      </linearGradient>
    </defs>
    <path d="M0,214 C380,196 860,140 1440,22 L1440,92 C900,176 420,214 0,220 Z" :fill="`url(#sw${id})`" opacity=".42" />
    <path d="M-20,206 C420,186 900,126 1460,6" fill="none" stroke="rgba(19,24,92,.22)" stroke-width="2" vector-effect="non-scaling-stroke" />
    <path d="M-20,218 C460,198 940,146 1460,40" fill="none" :stroke="`url(#gd${id})`" stroke-width="1.6" vector-effect="non-scaling-stroke" />
  </svg>
</template>
