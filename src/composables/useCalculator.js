import { computed, effectScope, ref, shallowRef, watch } from 'vue';
import { CONFIG } from '../config.js';
import {
  AREA, BIDANG_MAX, CUT_MAX, applyPatch, areaInfo, calcKey, computeAll, cutWords, defaultCuts, freshState, loadState, newBidang, newCut,
  pdfWaLink, phoneError, textSummary, viewOf
} from '../lib/calc.js';
import { canDownloadFiles, copyText, isIOS, openTab, saveFile } from '../lib/files.js';
import { clone, fs, prefersReducedMotion, slug } from '../lib/format.js';
import { DRAFT_KEY, HISTORY_KEY, readHistory, store } from '../lib/storage.js';
import { toast } from './useToast.js';

/**
 * Semua isian kalkulator, hasil hitung, riwayat dan aksi (simpan, reset, popup luas, bidang).
 * Satu keadaan dipakai bersama oleh formulir, kartu ringkasan, popup dan bar ponsel.
 *
 * Isian lengkap (S) = { nama, hp, format, active, list: [bidang...] }. Formulir dan popup membaca `st`,
 * yaitu bidang aktif + isian bersama, dan mengubahnya lewat `patch` (isian bersama ke akar, sisanya ke
 * bidang aktif). Jadi popup luas & pengurangan otomatis bekerja pada bidang yang sedang dibuka.
 *
 * S tidak pernah diubah di tempat: setiap perubahan membuat objek baru (shallowRef), jadi "Urungkan"
 * dan salinan hasil hitung cukup menyimpan objek lamanya.
 */
function createCalculator() {
  const S = shallowRef(loadState(store.get(DRAFT_KEY)));
  const st = computed(() => viewOf(S.value));
  const history = shallowRef(readHistory());
  const canFiles = ref(true);
  const areaOpen = ref(false);
  // naik setiap kali formulir diisi ulang dari luar (reset, muat riwayat, popup luas)
  const syncRev = ref(0);
  const flashRev = ref(0);

  /*
   * Hasil hanya dihitung saat tombol "Hitung kebutuhan" diklik: calc = { st (salinan isian), r (hasil), at }.
   * Bila isian yang memengaruhi hasil berubah sesudahnya, hasil ditandai "perlu dihitung ulang" (stale).
   */
  const calc = shallowRef(null);
  const calcRev = ref(0);
  const computing = ref(false);
  const r = computed(() => (calc.value ? calc.value.r : null));
  const stale = computed(() => Boolean(calc.value) && calcKey(calc.value.st) !== calcKey(S.value));
  // id bidang yang luasnya belum diisi saat "Hitung kebutuhan" diklik
  const needLuasId = ref(null);
  const needLuas = computed(() => needLuasId.value !== null && needLuasId.value === st.value.id);

  const bidang = computed(() => ({ list: S.value.list, active: S.value.active, count: S.value.list.length, max: BIDANG_MAX }));

  /* elemen DOM yang dipakai lintas komponen (dipasang lewat :ref) */
  const els = {
    form: shallowRef(null),
    sum: shallowRef(null),
    sumCard: shallowRef(null),
    luas: shallowRef(null),
    hp: shallowRef(null)
  };

  /* draf tersimpan otomatis */
  let draftTimer = 0;
  watch(S, (s) => {
    clearTimeout(draftTimer);
    draftTimer = setTimeout(() => store.set(DRAFT_KEY, s), 350);
  });

  /* di pratinjau Claude tanpa izin unduhan, hanya format teks yang tersedia */
  canDownloadFiles().then((ok) => {
    if (ok) return;
    canFiles.value = false;
    S.value = { ...S.value, format: 'txt' };
  });

  /** ubah isian: `p` berupa objek atau fungsi (bidang aktif + isian bersama) -> objek */
  const patch = (p) => { S.value = applyPatch(S.value, typeof p === 'function' ? p(viewOf(S.value)) : p); };
  const resync = () => { syncRev.value++; };

  const setLuas = (v) => {
    if (v > 0) needLuasId.value = null;
    patch({ luas: v, src: '', kotor: 0, potong: 0 });
  };

  /* ---------- bidang ---------- */
  const goBidang = (i) => {
    const s = S.value;
    const a = Math.max(0, Math.min(s.list.length - 1, i));
    if (a !== s.active) S.value = { ...s, active: a };
  };

  /** tambah bidang di akhir dan langsung buka bidang itu; kembalikan id-nya (null bila sudah maksimal) */
  const addBidang = () => {
    const s = S.value;
    if (s.list.length >= BIDANG_MAX) {
      toast(`Maksimal ${BIDANG_MAX} bidang dalam satu proyek.`);
      return null;
    }
    const b = newBidang(s.list[s.active], s.list);
    S.value = { ...s, list: [...s.list, b], active: s.list.length };
    return b.id;
  };

  const removeBidang = (id) => {
    const s = S.value;
    const i = s.list.findIndex((b) => b.id === id);
    if (i < 0 || s.list.length <= 1) return;
    const gone = s.list[i];
    const prevActive = s.active;
    const list = s.list.filter((b) => b.id !== id);
    S.value = { ...s, list, active: s.active > i || s.active >= list.length ? Math.max(0, s.active - 1) : s.active };
    if (needLuasId.value === id) needLuasId.value = null;
    toast(`Bidang ${i + 1} dihapus.`, 'Urungkan', () => {
      const x = S.value;
      if (x.list.some((b) => b.id === gone.id) || x.list.length >= BIDANG_MAX) return;
      const back = [...x.list];
      back.splice(Math.min(i, back.length), 0, gone);
      S.value = { ...x, list: back, active: Math.min(prevActive, back.length - 1) };
    });
  };

  /* ---------- popup luas ---------- */
  const setShape = (k) => patch({ shape: k });
  const setShapeValue = (k, f, v) => patch((s) => ({ shapes: { ...s.shapes, [k]: { ...s.shapes[k], [f]: v > 0 ? v : 0 } } }));

  /* pengurangan luas (jendela, pintu, dll.) */
  const setCutOn = (on) => patch((s) => ({ cutOn: on, cuts: on && s.cuts.length === 0 ? defaultCuts() : s.cuts }));
  const addCut = (k) => {
    const c = newCut(k);
    patch((s) => (s.cuts.length >= CUT_MAX ? {} : { cutOn: true, cuts: [...s.cuts, c] }));
    return c.id;
  };
  const updateCut = (id, p) => patch((s) => ({ cuts: s.cuts.map((c) => (c.id === id ? { ...c, ...p } : c)) }));
  const removeCut = (id) => patch((s) => ({ cuts: s.cuts.filter((c) => c.id !== id) }));

  const openArea = () => { areaOpen.value = true; };
  const closeArea = () => { areaOpen.value = false; };
  const applyArea = () => {
    const s = st.value;
    const info = areaInfo(s);
    if (!info.ok) return;
    const round = (v) => Math.round(v * 100) / 100;
    const luas = round(info.net);
    const base = AREA[s.shape].d(s.shapes[s.shape]);
    const cut = info.cut > 0;
    needLuasId.value = null;
    patch({
      luas,
      src: cut ? `${base}, dikurangi ${cutWords(s.cuts)}` : base,
      kotor: cut ? round(info.gross) : 0,
      potong: cut ? round(info.cut) : 0
    });
    resync();
    closeArea();
    setTimeout(() => { flashRev.value++; }, 220);
    toast(cut ? `Luas permukaan diisi ${fs(luas)} m² (${fs(info.gross)} m² dikurangi ${fs(info.cut)} m²).` : `Luas permukaan diisi ${fs(luas)} m².`);
  };

  /* reset: semua isian dikosongkan (termasuk nama, nomor HP, luas dan isian popup); hasil hitung dihapus */
  const reset = () => {
    const prev = S.value;
    const prevCalc = calc.value;
    S.value = freshState(canFiles.value ? undefined : 'txt');
    calc.value = null;
    needLuasId.value = null;
    resync();
    toast(prev.list.length > 1 ? `Semua isian dan ${prev.list.length} bidang dikosongkan.` : 'Semua isian dikosongkan.', 'Urungkan', () => {
      S.value = prev;
      calc.value = prevCalc;
      resync();
    });
  };

  /* ---------- tombol "Hitung kebutuhan": periksa isian, hitung, lalu ringkasan berdenyut ---------- */
  let calcTimer = 0;
  const commit = () => {
    const snap = clone(S.value);
    const res = computeAll(snap);
    calc.value = { st: snap, r: res, at: Date.now() };
    calcRev.value++;
    computing.value = false;
    // kartu ringkasan berdenyut; memakai properti `scale` agar tidak bentrok dengan transform efek miring (tilt)
    const card = els.sumCard.value;
    if (card && card.animate && !prefersReducedMotion()) {
      card.animate([{ scale: '1' }, { scale: '1.035', offset: 0.3 }, { scale: '1' }], { duration: 520, easing: 'cubic-bezier(.2,.8,.2,1)' });
    }
  };
  const focusHp = (err) => {
    toast(`Periksa nomor HP. ${err}`);
    if (els.hp.value) els.hp.value.focus();
  };
  const hitung = () => {
    const s = S.value;
    const empty = s.list.findIndex((b) => !(b.luas > 0));
    if (empty >= 0) {
      const same = empty === s.active;
      needLuasId.value = s.list[empty].id;
      if (!same) S.value = { ...s, active: empty };
      toast(
        s.list.length > 1
          ? `Isi luas bidang ${empty + 1} dulu, atau hapus bidang itu bila tidak dipakai.`
          : 'Isi luas permukaan dulu, atau hitung lewat "Tidak tahu luasnya?".'
      );
      // tunggu bidang tujuan tampil sebelum memindahkan fokus
      setTimeout(() => { if (els.luas.value) els.luas.value.focus({ preventScroll: same }); }, same ? 0 : 120);
      return;
    }
    const hpErr = phoneError(s.hp);
    if (hpErr) return focusHp(hpErr);
    clearTimeout(calcTimer);
    if (prefersReducedMotion()) return commit();
    // jeda singkat "Menghitung..." agar perubahan hasil terasa
    computing.value = true;
    calcTimer = setTimeout(commit, 480);
  };

  /* ---------- riwayat ---------- */
  const addHistory = (name, res, s) => {
    const list = store.get(HISTORY_KEY) || [];
    list.unshift({
      id: Date.now().toString(36),
      name: name || 'Proyek tanpa nama',
      at: Date.now(),
      st: clone(s),
      sum: { area: res.area, n25: res.n25, kg: res.kg, bidang: s.list.length }
    });
    store.set(HISTORY_KEY, list.slice(0, CONFIG.maksRiwayat));
    history.value = readHistory();
  };

  const loadHistory = (id) => {
    const h = (store.get(HISTORY_KEY) || []).find((x) => x && x.id === id);
    if (!h) return;
    const loaded = loadState({ ...h.st, format: canFiles.value ? h.st.format : 'txt', active: 0 });
    S.value = loaded;
    needLuasId.value = null;
    // riwayat adalah hasil yang pernah dihitung: langsung tampilkan hasilnya
    if (loaded.list.every((b) => b.luas > 0)) {
      calc.value = { st: clone(loaded), r: computeAll(loaded), at: h.at };
      calcRev.value++;
    } else calc.value = null;
    resync();
    toast(`Proyek "${h.name}" dimuat.`);
  };

  const deleteHistory = (id) => {
    const list = store.get(HISTORY_KEY) || [];
    const i = list.findIndex((h) => h && h.id === id);
    if (i < 0) return;
    const [gone] = list.splice(i, 1);
    store.set(HISTORY_KEY, list);
    history.value = readHistory();
    toast('Riwayat dihapus.', 'Urungkan', () => {
      const l = store.get(HISTORY_KEY) || [];
      l.splice(i, 0, gone);
      store.set(HISTORY_KEY, l);
      history.value = readHistory();
    });
  };

  /* ---------- simpan hasil (PDF, PNG atau teks) ---------- */
  /**
   * Setelah PDF terunduh: buka chat WhatsApp toko dengan pesan yang sudah terisi. Tautan wa.me tidak bisa
   * membawa file, jadi PDF dilampirkan sendiri oleh pengunjung.
   * Tab baru bisa diblokir browser, dan di iPhone/iPad menutupi konfirmasi unduhan: di situ lewat tombol notifikasi.
   */
  const lanjutWa = (href) => {
    const opened = !isIOS() && openTab(href);
    toast(
      opened ? 'PDF terunduh. Lampirkan di chat WhatsApp, lalu kirim.' : 'PDF siap. Lanjutkan ke WhatsApp, lalu lampirkan PDF-nya.',
      'Buka WhatsApp',
      () => openTab(href),
      20000
    );
  };

  /** hasil siap disimpan/dibagikan? bila belum, beri tahu cara memperbaruinya */
  const ensureResult = () => {
    if (!calc.value) {
      toast('Klik "Hitung kebutuhan" terlebih dulu.', 'Hitung sekarang', hitung);
      return false;
    }
    if (stale.value) {
      toast('Isian berubah. Hitung ulang agar hasilnya sesuai.', 'Hitung ulang', hitung);
      return false;
    }
    return true;
  };

  let busy = false;
  const simpan = async () => {
    if (!ensureResult()) return;
    // angka dari hasil terakhir, nama & nomor HP terbaru
    const s = { ...calc.value.st, nama: S.value.nama, hp: S.value.hp, format: S.value.format };
    const res = calc.value.r;
    const hpErr = phoneError(s.hp);
    if (hpErr) return focusHp(hpErr);
    const name = s.nama.trim();
    if (s.format === 'txt') {
      const ok = await copyText(textSummary(res, s));
      addHistory(name, res, s);
      toast(ok ? 'Ringkasan disalin. Tersimpan juga di riwayat.' : 'Gagal menyalin. Hasil tetap tersimpan di riwayat.');
      return;
    }
    if (busy) return;
    busy = true;
    try {
      const { drawReport, reportBlob } = await import('../lib/report.js');
      const canvas = await drawReport(res, s);
      const blob = await reportBlob(canvas, s.format);
      addHistory(name, res, s);
      const ok = await saveFile(`${slug(name)}-terbaix.${s.format}`, blob);
      const wa = s.format === 'pdf' ? pdfWaLink() : null;
      if (ok === true && wa) lanjutWa(wa);
      else if (ok === true) toast(`${s.format.toUpperCase()} siap. Tersimpan juga di riwayat.`);
      else if (ok === false) toast('Penyimpanan dibatalkan. Hasil tetap ada di riwayat.');
      else {
        canFiles.value = false;
        patch({ format: 'txt' });
        toast('Unduhan tidak tersedia di tampilan ini. Ringkasan bisa disalin sebagai teks.');
      }
    } catch (e) {
      console.error(e);
      toast('File belum bisa dibuat. Coba format Teks (salin).');
    } finally {
      busy = false;
    }
  };

  return {
    S, st, bidang, r, calc, stale, calcRev, computing, needLuas, history, canFiles, areaOpen, syncRev, flashRev, els,
    patch, setLuas, setShape, setShapeValue, setCutOn, addCut, updateCut, removeCut,
    goBidang, addBidang, removeBidang,
    openArea, closeArea, applyArea, reset, hitung, ensureResult, simpan, loadHistory, deleteHistory
  };
}

let instance = null;
/** Keadaan kalkulator yang sama untuk semua komponen */
export function useCalculator() {
  if (!instance) instance = effectScope(true).run(createCalculator);
  return instance;
}
