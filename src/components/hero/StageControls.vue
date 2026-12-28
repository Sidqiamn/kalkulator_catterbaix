<script setup>
import BaseIcon from '../ui/BaseIcon.vue';

/* Lapisan kontrol: area seret untuk memutar, tombol buka tutup, petunjuk dan status memuat */
const props = defineProps({ stage: { type: Object, required: true } });
const { els, gl, pct, lidOpen, hint, toggleLid } = props.stage;
</script>

<template>
  <div class="pointer-events-none overflow-hidden">
    <div
      :ref="els.hit"
      tabindex="0"
      role="group"
      aria-roledescription="model 3D"
      aria-label="Ember cat Terbaix. Seret atau tekan panah kiri dan kanan untuk memutar."
      class="pointer-events-auto absolute top-0 left-0 size-2.5 cursor-grab touch-pan-y rounded-[28px] [-webkit-tap-highlight-color:transparent] focus-visible:outline-2 focus-visible:outline-offset-[6px] focus-visible:outline-[#3a55e0] focus-visible:outline-dashed data-[grab=true]:cursor-grabbing"
      :class="gl === 'fail' && 'hidden'"
    />
    <div
      :ref="els.ctrl"
      class="pointer-events-none absolute top-0 left-0 flex items-center gap-3 whitespace-nowrap"
      :class="gl === 'fail' && 'hidden'"
    >
      <button
        type="button"
        :aria-pressed="lidOpen"
        :disabled="gl !== 'ready'"
        class="group pointer-events-auto inline-flex min-h-11 items-center gap-[9px] rounded-full border border-ctl-line bg-white/94 pr-[18px] pl-3.5 text-[14.5px] leading-none font-[650] text-navy shadow-[0_10px_22px_-16px_rgba(10,14,60,.5)] backdrop-blur-[8px] transition-[background-color,border-color,opacity] duration-200 hover:border-[#b9c2de] hover:bg-white aria-pressed:border-gold disabled:opacity-0"
        @click="toggleLid"
      >
        <BaseIcon name="lid" class="group-aria-pressed:text-gold" />
        <span>{{ lidOpen ? 'Tutup kembali' : 'Buka tutup' }}</span>
      </button>
      <span class="inline-flex items-center gap-[7px] text-[13.5px] text-[#5d6589] transition-opacity duration-400" :class="gl !== 'ready' && 'opacity-0'">
        <BaseIcon name="rotate" size="size-[17px]" />
        {{ hint }}
      </span>
    </div>
    <div
      role="status"
      class="absolute bottom-7 left-1/2 -translate-x-1/2 rounded-full border border-ctl-line bg-white/94 px-4 py-2.5 text-[13.5px] whitespace-nowrap text-navy transition-opacity duration-400"
      :class="(gl !== 'loading' || pct >= 100) && 'opacity-0'"
    >
      Memuat model 3D <b>{{ pct }}%</b>
    </div>
  </div>
</template>
