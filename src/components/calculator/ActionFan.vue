<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import pinIcon from '../../assets/icons/lokasi.webp';
import shopeeIcon from '../../assets/icons/shopee.webp';
import tokopediaIcon from '../../assets/icons/tokopedia.webp';
import waIcon from '../../assets/icons/whatsapp.webp';
import { useCalculator } from '../../composables/useCalculator.js';
import { toast } from '../../composables/useToast.js';
import { CONFIG } from '../../config.js';
import { storeWaLink } from '../../lib/calc.js';
import { prefersReducedMotion } from '../../lib/format.js';
import BaseButton from '../ui/BaseButton.vue';
import BaseIcon from '../ui/BaseIcon.vue';

/**
 * Tombol "Hitung kebutuhan" + "Reset". Setelah dihitung, garis tergambar dari tombol ke ikon
 * Tokopedia, Shopee dan WhatsApp, lalu tombol "Find Us!" meluncur masuk.
 * Lebar >= 36rem: ikon bertumpuk di kanan tombol; lebih sempit: kipas ke bawah.
 */
const { calc, st, calcRev, computing, stale, hitung, reset } = useCalculator();
const open = computed(() => Boolean(calc.value));
const label = computed(() => (computing.value ? 'Menghitung…' : stale.value ? 'Hitung ulang' : 'Hitung kebutuhan'));
const calm = prefersReducedMotion();

/* urutan animasi (ms) */
const T = { line: 90, pop: 380, popStep: 110, find: 760 };

/* ---------- tautan toko ---------- */
const link = (v) => String(v || '').trim() || null;
const shops = computed(() => [
  { key: 'tokopedia', name: 'Tokopedia', icon: tokopediaIcon, href: link(CONFIG.tautan.tokopedia), aria: 'Kunjungi Terbaix di Tokopedia' },
  { key: 'shopee', name: 'Shopee', icon: shopeeIcon, href: link(CONFIG.tautan.shopee), aria: 'Kunjungi Terbaix di Shopee' },
  {
    key: 'whatsapp',
    name: 'WhatsApp',
    icon: waIcon,
    // chat terbuka dengan pesan pesanan: angka dari hasil terakhir, nama & nomor HP terbaru
    href: calc.value
      ? storeWaLink(CONFIG.tautan.whatsapp || CONFIG.whatsapp, calc.value.r, { ...calc.value.st, nama: st.value.nama, hp: st.value.hp })
      : null,
    aria: 'Pesan lewat WhatsApp'
  }
]);
const findHref = link(CONFIG.tautan.maps);
const onEmptyLink = (e, href, msg) => {
  if (href) return;
  e.preventDefault();
  toast(msg);
};

/* ---------- garis penghubung ---------- */
const wrapEl = ref(null);
const btnBoxEl = ref(null);
const colEl = ref(null);
const slots = [];
const geo = ref(null);
const hover = ref(-1);
const n = (v) => v.toFixed(1);

/* ukur posisi tombol & ikon -> jalur garis penghubung */
function measure() {
  const wr = wrapEl.value.getBoundingClientRect();
  const br = btnBoxEl.value.getBoundingClientRect();
  const rects = slots.filter(Boolean).map((el) => el.getBoundingClientRect());
  if (rects.length < shops.value.length) return;
  const side = rects[0].left >= br.right - 1;
  const paths = rects.map((ir) => {
    if (side) {
      const ax = br.right - wr.left + 4, ay = br.top + br.height / 2 - wr.top;
      const tx = ir.left - wr.left - 7, ty = ir.top + ir.height / 2 - wr.top;
      const dx = (tx - ax) * 0.55;
      return `M${n(ax)} ${n(ay)}C${n(ax + dx)} ${n(ay)} ${n(tx - dx)} ${n(ty)} ${n(tx)} ${n(ty)}`;
    }
    const ax = br.left + br.width / 2 - wr.left, ay = br.bottom - wr.top + 4;
    const tx = ir.left + ir.width / 2 - wr.left, ty = ir.top - wr.top - 7;
    const dy = (ty - ay) * 0.55;
    return `M${n(ax)} ${n(ay)}C${n(ax)} ${n(ay + dy)} ${n(tx)} ${n(ty - dy)} ${n(tx)} ${n(ty)}`;
  });
  geo.value = { w: wr.width, h: wr.height, paths };
}

let last = { h: 0, top: 0 };
let ro = null;
function layout() {
  const wrap = wrapEl.value, col = colEl.value;
  if (!wrap) return;
  // tinggi & posisi kolom tombol berubah saat kipas terbuka: animasikan dari posisi lama (FLIP)
  const h = wrap.offsetHeight, top = col.offsetTop;
  if (!calm && last.h && last.h !== h) {
    const opt = { duration: 480, easing: 'cubic-bezier(.2,.8,.2,1)' };
    wrap.animate([{ height: `${last.h}px` }, { height: `${h}px` }], opt);
    if (last.top !== top) col.animate([{ transform: `translateY(${last.top - top}px)` }, { transform: 'none' }], opt);
  }
  last = { h, top };
  if (ro) ro.disconnect();
  ro = null;
  if (!open.value) {
    geo.value = null;
    return;
  }
  measure();
  ro = new ResizeObserver(measure);
  ro.observe(wrap);
}
onMounted(layout);
watch([open, calcRev], layout, { flush: 'post' });
onBeforeUnmount(() => ro && ro.disconnect());

/* titik emas yang berjalan di sepanjang garis, berulang */
const dotBegin = (i) => `${1.5 + i * 0.35}s;s${calcRev.value}x${i}.end+2.2s`;
</script>

<template>
  <div class="@container mt-[22px]">
    <div ref="wrapEl" class="relative flex flex-col" :class="open && '@xl:flex-row @xl:items-center @xl:py-1'">
      <!-- tombol -->
      <div ref="colEl" class="flex gap-2.5" :class="open ? '@xl:w-[220px] @xl:flex-none @xl:flex-col' : 'flex-wrap'">
        <span ref="btnBoxEl" class="relative flex max-xs:flex-auto" :class="open && 'flex-auto @xl:flex-none'">
          <i
            v-if="stale && !computing"
            aria-hidden="true"
            class="stale-ring pointer-events-none absolute -inset-[3px] rounded-[17px] border-2 border-gold"
          />
          <BaseButton variant="blue" :aria-busy="computing" class="relative w-full" :class="open && '@xl:w-[220px]'" @click="hitung">
            <i v-if="computing" aria-hidden="true" class="size-[18px] animate-spin rounded-full border-2 border-white/35 border-t-white" />
            <BaseIcon v-else name="calc" />
            {{ label }}
          </BaseButton>
        </span>
        <BaseButton variant="line" class="max-xs:flex-auto" :class="open && '@xl:w-full'" @click="reset">
          <BaseIcon name="reset" />
          Reset
        </BaseButton>
      </div>

      <template v-if="open">
        <!-- garis penghubung -->
        <svg
          v-if="geo"
          :key="`l${calcRev}`"
          aria-hidden="true"
          class="pointer-events-none absolute inset-0 overflow-visible"
          :width="geo.w"
          :height="geo.h"
          :viewBox="`0 0 ${geo.w} ${geo.h}`"
        >
          <path
            v-for="(d, i) in geo.paths"
            :key="i"
            :d="d"
            pathLength="1"
            fill="none"
            stroke-linecap="round"
            class="fan-line transition-[stroke,stroke-width] duration-200"
            :class="hover === i ? 'stroke-accent [stroke-width:2.4]' : 'stroke-navy/45 [stroke-width:1.5]'"
            :style="{ '--d': `${i * T.line}ms` }"
          />
          <template v-if="!calm">
            <circle v-for="(d, i) in geo.paths" :key="`s${i}`" r="3.2" fill="#e9b949" opacity="0">
              <animateMotion :id="`s${calcRev}x${i}`" dur="1.4s" :begin="dotBegin(i)" :path="d" fill="freeze" />
              <animate attributeName="opacity" dur="1.4s" :begin="dotBegin(i)" values="0;1;1;0" keyTimes="0;.15;.8;1" />
            </circle>
          </template>
        </svg>

        <div :key="`c${calcRev}`" class="contents">
          <!-- ikon toko -->
          <ul class="mt-[62px] flex justify-center gap-[clamp(16px,6vw,30px)] @xl:mt-0 @xl:ml-[clamp(44px,9cqi,92px)] @xl:flex-col @xl:gap-3.5">
            <li v-for="(s, i) in shops" :key="s.key" :ref="(el) => { slots[i] = el; }" class="relative size-[64px] @xl:size-[66px]">
              <span class="fan-pop block size-full" :style="{ '--d': `${T.pop + i * T.popStep}ms` }">
                <span class="fan-float block size-full" :style="{ '--f': `${i * -1.1}s` }">
                  <a
                    :href="s.href || '#'"
                    :target="s.href ? '_blank' : undefined"
                    :rel="s.href ? 'noopener' : undefined"
                    :aria-label="s.aria"
                    class="group relative grid size-full place-items-center rounded-full bg-[radial-gradient(circle_at_35%_30%,#f4f5f8,#dcdfe6)] shadow-[inset_0_-3px_6px_rgba(15,20,66,.08),0_8px_18px_-10px_rgba(15,20,66,.45)] outline-offset-4 transition-[transform,box-shadow] duration-250 ease-soft hover:scale-110 hover:shadow-[0_14px_26px_-10px_rgba(15,20,66,.5)] focus-visible:scale-110"
                    @click="onEmptyLink($event, s.href, `Tautan ${s.name} belum tersedia.`)"
                    @mouseenter="hover = i"
                    @mouseleave="hover = -1"
                    @focus="hover = i"
                    @blur="hover = -1"
                  >
                    <img :src="s.icon" alt="" width="192" height="192" class="size-[46px] drop-shadow-[0_3px_3px_rgba(0,0,0,.18)] @xl:size-[48px]" />
                    <span
                      aria-hidden="true"
                      class="pointer-events-none absolute -top-8 left-1/2 -translate-x-1/2 translate-y-1 rounded-lg bg-ink px-2.5 py-1 text-[12px] font-bold whitespace-nowrap text-white opacity-0 transition-[opacity,translate] duration-200 group-hover:translate-y-0 group-hover:opacity-100 group-focus-visible:translate-y-0 group-focus-visible:opacity-100"
                    >
                      {{ s.name }}
                    </span>
                  </a>
                </span>
              </span>
            </li>
          </ul>

          <!-- Find Us -->
          <div
            class="fan-slide mt-6 grid justify-items-center gap-2 @xl:mt-0 @xl:ml-[clamp(18px,5cqi,44px)] @xl:justify-items-start"
            :style="{ '--d': `${T.find}ms` }"
          >
            <p class="max-w-[16em] text-center text-[13px] leading-[1.4] text-muted @xl:text-left">
              Pesan lewat toko online kami, atau kunjungi cabang terdekat.
            </p>
            <a
              :href="findHref || '#'"
              :target="findHref ? '_blank' : undefined"
              :rel="findHref ? 'noopener' : undefined"
              class="group inline-flex h-[64px] items-center gap-4 rounded-full bg-[linear-gradient(180deg,#eceef3,#dfe2e9)] py-1.5 pr-1.5 pl-6 text-[19px] font-[650] text-ink no-underline shadow-[0_10px_22px_-14px_rgba(15,20,66,.5)] transition-[transform,box-shadow] duration-250 ease-soft hover:-translate-y-0.5 hover:shadow-[0_16px_28px_-14px_rgba(15,20,66,.55)]"
              @click="onEmptyLink($event, findHref, 'Lokasi toko belum tersedia.')"
            >
              Find Us!
              <span class="relative grid size-[52px] place-items-center overflow-hidden rounded-[14px] bg-white shadow-[0_2px_6px_rgba(15,20,66,.12)]">
                <i aria-hidden="true" class="pin-ring absolute bottom-[7px] left-1/2 h-[9px] w-[30px] -translate-x-1/2 rounded-[50%] border-2 border-brand-red/55" />
                <img
                  :src="pinIcon"
                  alt=""
                  width="160"
                  height="160"
                  class="pin-drop relative size-[40px] transition-transform duration-300 ease-soft group-hover:-translate-y-1"
                  :style="{ '--d': `${T.find + 160}ms` }"
                />
              </span>
            </a>
          </div>
        </div>
      </template>
    </div>
  </div>
</template>
