<script setup>
import BaseIcon from '../ui/BaseIcon.vue';
import { control } from './styles.js';

/* Pilihan bergaya sama dengan kotak input. options = [[nilai, teks], ...] */
defineProps({ id: String, options: { type: Array, required: true } });
const model = defineModel({ type: String });
</script>

<template>
  <div class="relative">
    <select :id="id" v-model="model" :class="[control, 'pr-10']">
      <option v-for="[v, t] in options" :key="v" :value="v">{{ t }}</option>
    </select>
    <BaseIcon name="chev" size="size-[18px]" class="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-[#7a83ad]" />
  </div>
</template>
