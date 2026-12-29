<script setup>
import { runToastAction, toastState as t } from '../../composables/useToast.js';

const EASE = 'cubic-bezier(.2,.8,.2,1)';
</script>

<template>
  <div
    role="status"
    aria-live="polite"
    :style="{ transition: t.show ? `translate .4s ${EASE}, visibility 0s` : `translate .4s ${EASE}, visibility 0s linear .4s` }"
    class="fixed bottom-6 left-1/2 z-80 flex w-max max-w-[calc(100vw-24px)] -translate-x-1/2 items-center gap-3.5 rounded-[14px] bg-ink py-3 pr-3 pl-[18px] text-[14.5px] text-white shadow-[0_16px_40px_-12px_rgba(5,7,31,.6)] max-md:bottom-24"
    :class="t.show ? 'visible translate-y-0' : 'invisible translate-y-[calc(100%+60px)]'"
  >
    <span>{{ t.msg }}</span>
    <button
      v-if="t.hasAct"
      type="button"
      class="min-h-10 flex-none rounded-[10px] border-0 bg-white/12 px-3.5 text-sm leading-none font-bold whitespace-nowrap text-gold-2"
      @click="runToastAction"
    >
      {{ t.act }}
    </button>
  </div>
</template>
