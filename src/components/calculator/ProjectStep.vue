<script setup>
import { computed, ref, watch } from 'vue';
import { useCalculator } from '../../composables/useCalculator.js';
import { phoneError } from '../../lib/calc.js';
import { databaseOn } from '../../lib/database.js';
import BaseIcon from '../ui/BaseIcon.vue';
import ActionFan from './ActionFan.vue';
import BidangPanel from './BidangPanel.vue';
import StepCard from './StepCard.vue';
import { control, field, label } from './styles.js';

const { st, patch, syncRev, els } = useCalculator();

// pesan salah nomor HP baru muncul setelah kolom ditinggalkan (atau saat menyimpan)
const hpTouched = ref(false);
const hpErr = computed(() => phoneError(st.value.hp));
const showHpErr = computed(() => Boolean(hpErr.value) && hpTouched.value);
// formulir diisi ulang dari luar (reset, riwayat): sembunyikan lagi pesan nomor HP
watch(syncRev, () => { hpTouched.value = false; });

const onHp = (e) => {
  const clean = e.target.value.replace(/[^\d\s+().-]/g, '');
  if (clean !== e.target.value) e.target.value = clean;   // huruf yang terketik langsung dibuang
  patch({ hp: clean });
};
</script>

<template>
  <StepCard :n="1" title-id="s1t" title="Informasi proyek" desc="Isi nama proyek dan nomor HP, lalu luas dan kondisi bidang yang akan dicat.">
    <div class="grid grid-cols-2 gap-x-[18px] gap-y-4 max-sm:grid-cols-1">
      <div :class="field">
        <label for="nama" :class="label">Nama proyek</label>
        <input
          id="nama"
          maxlength="60"
          autocomplete="off"
          placeholder="Contoh: Rumah Pak Budi"
          :value="st.nama"
          :class="control"
          @input="patch({ nama: $event.target.value })"
        />
      </div>

      <div :class="field">
        <label for="hp" :class="label">Nomor HP <span class="font-medium text-muted">opsional</span></label>
        <input
          id="hp"
          :ref="els.hp"
          type="tel"
          inputmode="tel"
          autocomplete="tel"
          maxlength="20"
          placeholder="Contoh: 0812 3456 7890"
          :value="st.hp"
          :aria-invalid="showHpErr"
          :aria-describedby="showHpErr ? 'hpErr' : undefined"
          :class="control"
          @input="onHp"
          @blur="hpTouched = true"
        />
        <span v-if="showHpErr" id="hpErr" class="text-[13px] font-[550] text-err">{{ hpErr }}</span>
      </div>

      <p v-if="databaseOn()" class="col-span-full -mt-1 flex items-start gap-2 text-[13px] leading-[1.45] text-muted">
        <BaseIcon name="lock" size="size-[15px]" class="mt-[1px] text-accent" />
        <span>Nama proyek, nomor HP, dan hasil hitung dikirim ke tim Terbaix saat Anda menekan Hitung kebutuhan, agar kami dapat membantu pesanan Anda.</span>
      </p>

      <hr aria-hidden="true" class="col-span-full my-0.5 border-0 border-t border-dashed border-line" />
    </div>

    <BidangPanel />
    <ActionFan />
  </StepCard>
</template>
