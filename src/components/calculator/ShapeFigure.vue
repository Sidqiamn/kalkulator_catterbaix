<script setup>
import { computed } from 'vue';
import { CUT_TYPES } from '../../lib/calc.js';
import { clamp, fs } from '../../lib/format.js';

/* Gambar bentuk bidang di popup, dengan ukuran yang sedang diisi */
const props = defineProps({
  shape: { type: String, required: true },
  v: { type: Object, required: true },
  cuts: { type: Array, default: () => [] }
});

const ACCENT = '#2b44dc';
const FILL = 'rgba(43,68,220,.13)';
const MUTED = '#575f88';
const TEXT = {
  fill: '#0f1442',
  font: '650 16px "Plus Jakarta Sans", system-ui, sans-serif',
  paintOrder: 'stroke',
  stroke: '#f5f7fd',
  strokeWidth: 4,
  strokeLinejoin: 'round'
};
const MAX_DRAWN = 14;
const n = (z) => Number(z.toFixed(1));

/* persegi panjang / persegi: ukuran gambar mengikuti perbandingan sisi */
const box = computed(() => {
  const sq = props.shape === 'square';
  const P = sq ? props.v.s : props.v.p;
  const L = sq ? props.v.s : props.v.l;
  const ratio = clamp(P > 0 && L > 0 ? P / L : sq ? 1 : 1.8, 0.45, 3.2);
  let w = 196, h = w / ratio;
  if (h > 112) { h = 112; w = h * ratio; }
  return {
    P, L, w, h,
    x: Math.round((320 - w - 64) / 2),
    y: Math.round((180 - h - 40) / 2) + 2,
    lp: P > 0 ? `${fs(P)} m` : sq ? 'Sisi' : 'Panjang',
    ll: L > 0 ? `${fs(L)} m` : sq ? 'Sisi' : 'Lebar'
  };
});

/**
 * Bagian yang tidak dicat digambar sebagai lubang di bidang: pintu menempel di lantai,
 * jendela setinggi ambang 0,9 m, roster di dekat atas. Lebar disusun merata dari kiri ke kanan;
 * bila terlalu banyak, lebarnya diperkecil agar tetap muat (gambar hanya ilustrasi).
 */
const openings = computed(() => {
  const { x, y, w, h, P, L } = box.value;
  const items = [];
  for (const c of props.cuts) {
    if (!(c.n >= 1 && c.w > 0 && c.h > 0)) continue;
    for (let i = 0; i < c.n && items.length < MAX_DRAWN; i++) items.push(c);
  }
  if (!items.length || !(P > 0 && L > 0)) return [];
  const sx = w / P, sy = h / L;
  const sum = items.reduce((a, c) => a + c.w, 0);
  const minGap = P * 0.035;
  const k = Math.min(1, (P - minGap * (items.length + 1)) / sum);
  const gap = (P - sum * k) / (items.length + 1);
  let at = gap;
  return items.map((c) => {
    const iw = c.w * k;
    const ih = Math.min(c.h, L * 0.92);
    const pos = CUT_TYPES[c.k].pos;
    const roof = Math.max(0, L - ih - L * 0.06);
    const bottom = pos === 'floor' ? 0 : pos === 'top' ? roof : clamp(0.9, 0, roof);
    const rx = x + at * sx, ry = y + (L - bottom - ih) * sy, rw = Math.max(3, iw * sx), rh = Math.max(3, ih * sy);
    at += iw + gap;
    const midX = n(rx + rw / 2), midY = n(ry + rh / 2);
    return {
      x: n(rx), y: n(ry), w: n(rw), h: n(rh), midX, midY,
      dash: c.k === 'lainnya' ? '4 3' : undefined,
      // garis kusen: jendela silang, pintu ganda satu garis tengah
      line:
        c.k === 'jendela' && rw > 10 && rh > 10
          ? `M${midX} ${n(ry)}v${n(rh)}M${n(rx)} ${midY}h${n(rw)}`
          : c.k === 'pintuGanda' && rw > 8 ? `M${midX} ${n(ry)}v${n(rh)}` : '',
      ring: c.k === 'ventilasi' && rw > 7 && rh > 7 ? n(Math.min(rw, rh) * 0.28) : 0,
      knob:
        pos === 'floor' && rw > 6 && rh > 12
          ? { x: n(c.k === 'pintuGanda' ? rx + rw / 2 + Math.min(4, rw * 0.1) : rx + rw * 0.8), y: n(ry + rh * 0.55) }
          : null
    };
  });
});
</script>

<template>
  <svg viewBox="0 0 320 180" aria-hidden="true">
    <template v-if="shape === 'circle'">
      <circle cx="160" cy="88" r="64" :fill="FILL" :stroke="ACCENT" stroke-width="2.5" />
      <line x1="96" y1="88" x2="224" y2="88" :stroke="ACCENT" stroke-width="2" stroke-dasharray="5 4" />
      <circle cx="160" cy="88" r="3.5" :fill="ACCENT" />
      <text x="160" y="76" text-anchor="middle" :style="TEXT">{{ v.d > 0 ? `Ø ${fs(v.d)} m` : 'Diameter' }}</text>
    </template>
    <template v-else>
      <rect :x="box.x" :y="box.y" :width="n(box.w)" :height="n(box.h)" rx="4" :fill="FILL" :stroke="ACCENT" stroke-width="2.5" />
      <g v-for="(o, i) in openings" :key="i">
        <rect :x="o.x" :y="o.y" :width="o.w" :height="o.h" rx="1.5" fill="#fff" :stroke="ACCENT" stroke-width="1.6" :stroke-dasharray="o.dash" />
        <path v-if="o.line" :d="o.line" :stroke="ACCENT" stroke-width="1.1" opacity=".55" />
        <circle v-if="o.ring" :cx="o.midX" :cy="o.midY" :r="o.ring" fill="none" :stroke="ACCENT" stroke-width="1" opacity=".6" />
        <circle v-if="o.knob" :cx="o.knob.x" :cy="o.knob.y" r="1.7" :fill="ACCENT" />
      </g>
      <path
        :d="`M${box.x} ${n(box.y + box.h + 14)}h${n(box.w)}M${box.x} ${n(box.y + box.h + 8)}v12M${n(box.x + box.w)} ${n(box.y + box.h + 8)}v12`"
        fill="none"
        :stroke="MUTED"
        stroke-width="1.3"
      />
      <text :x="n(box.x + box.w / 2)" :y="n(box.y + box.h + 34)" text-anchor="middle" :style="TEXT">{{ box.lp }}</text>
      <path
        :d="`M${n(box.x + box.w + 14)} ${box.y}v${n(box.h)}M${n(box.x + box.w + 8)} ${box.y}h12M${n(box.x + box.w + 8)} ${n(box.y + box.h)}h12`"
        fill="none"
        :stroke="MUTED"
        stroke-width="1.3"
      />
      <text :x="n(box.x + box.w + 24)" :y="n(box.y + box.h / 2 + 5)" :style="TEXT">{{ box.ll }}</text>
    </template>
  </svg>
</template>
