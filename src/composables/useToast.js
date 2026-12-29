import { reactive, readonly } from 'vue';

/* Notifikasi kecil di bawah layar (ditampilkan oleh components/layout/AppToast.vue) */
const state = reactive({ msg: '', act: '', show: false, hasAct: false });
let action = null;
let timer = 0;

/** toast(pesan, labelTombol?, aksi?, lamaMs?) -> dengan tombol (mis. "Urungkan") bila ada aksi */
export function toast(msg, act, fn, ms = fn ? 6000 : 3800) {
  action = fn || null;
  Object.assign(state, { msg, act: act || 'Urungkan', show: true, hasAct: Boolean(fn) });
  clearTimeout(timer);
  timer = setTimeout(() => { state.show = false; }, ms);
}

export function runToastAction() {
  const fn = action;
  action = null;
  state.show = false;
  if (fn) fn();
}

export const toastState = readonly(state);
