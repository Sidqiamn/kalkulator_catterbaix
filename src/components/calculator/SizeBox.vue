<script setup>
import { sizeBox } from './styles.js';

/* Kolom ukuran kecil dengan keterangan di dalam kotak ("lebar", "tinggi") */
defineProps({ id: String, cap: String, value: String, invalid: Boolean, aria: String });
defineEmits(['input']);
</script>

<template>
  <span class="relative block w-[68px] max-sm:w-auto max-sm:min-w-0 max-sm:flex-1">
    <input
      :id="id"
      inputmode="decimal"
      autocomplete="off"
      :value="value"
      :aria-label="aria"
      :aria-invalid="invalid"
      :class="[sizeBox, 'px-2 pt-3.5 pb-0.5 text-center']"
      @input="$emit('input', $event.target.value)"
    />
    <i aria-hidden="true" class="pointer-events-none absolute inset-x-0 top-[5px] text-center text-[10.5px] leading-none font-semibold not-italic text-muted">
      {{ cap }}
    </i>
  </span>
</template>
