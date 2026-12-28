<script setup>
import { useCalculator, useDatabaseRetry } from '../../composables/useCalculator.js';
import AreaDialog from './AreaDialog.vue';
import MobileBar from './MobileBar.vue';
import ProjectStep from './ProjectStep.vue';
import SaveStep from './SaveStep.vue';
import SummaryCard from './SummaryCard.vue';

/* Kalkulator lengkap: langkah formulir di kiri, ringkasan lengket di kanan */
const { els } = useCalculator();
useDatabaseRetry();
</script>

<template>
  <section id="kalkulator" aria-labelledby="calcTitle" class="relative z-4 bg-mist px-page pt-[clamp(40px,5vw,72px)] pb-[clamp(56px,7vw,96px)]">
    <svg
      viewBox="0 0 1440 90"
      preserveAspectRatio="none"
      aria-hidden="true"
      class="pointer-events-none absolute inset-x-0 -top-[89px] h-[90px] w-full fill-mist"
    >
      <path d="M0,90 L0,64 C300,10 760,-8 1440,52 L1440,90 Z" />
    </svg>
    <div class="mx-auto max-w-[1240px]">
      <div class="mb-7 flex flex-wrap items-end justify-between gap-x-8 gap-y-3">
        <h2 id="calcTitle" class="text-[clamp(30px,3.4vw,44px)] font-bold">Hitung kebutuhan cat Anda</h2>
        <p class="max-w-[34em] text-muted">
          Isi data proyek, lalu klik Hitung kebutuhan. Ringkasan dihitung dengan rumus daya sebar Terbaix.
        </p>
      </div>

      <div
        class="grid grid-cols-[minmax(0,1fr)_minmax(330px,400px)] items-start gap-7 max-[62.5rem]:grid-cols-[minmax(0,1fr)_330px] max-[62.5rem]:gap-5 max-md:grid-cols-1"
      >
        <form :ref="els.form" novalidate autocomplete="off" class="m-0 grid gap-[18px]" @submit.prevent>
          <ProjectStep />
          <SaveStep />
        </form>
        <SummaryCard />
      </div>
    </div>
    <AreaDialog />
    <MobileBar />
  </section>
</template>
