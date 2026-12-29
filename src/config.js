/* =====================================================================
   PENGATURAN PRODUK
   Ubah angka di sini bila data produk berubah. Semua perhitungan,
   ringkasan, PDF/PNG dan pesan WhatsApp mengikuti nilai ini.
   ===================================================================== */
export const CONFIG = {
  dayaSebar: [11, 13],               // m²/kg per lapis (ketebalan kering 25 micron) — hanya untuk teks keterangan
  dayaSebarHitung: 12,               // m²/kg per lapis — angka yang dipakai kalkulator
  pengenceranMaks: 5,                // %
  kemasan: [25],                     // kg per kemasan (hanya pail 25 kg; kebutuhan selalu dibulatkan ke atas)
  namaKemasan: ['pail'],             // sebutan kemasan 25 kg
  lapisMaks: 2,                      // pilihan jumlah lapis: 1 atau 2
  loss: {
    // [label, loss factor %]
    metode: { kuas: ['Kuas', 5], roll: ['Roll', 10], spray: ['Air spray', 15], airless: ['Airless', 20] },
    bidang: { vertikal: ['Dinding (vertikal)', 15], plafon: ['Plafon', 25], horizontal: ['Bidang horizontal', 5] }
  },
  whatsapp: '',                      // nomor WhatsApp bisnis, mis. '6281234567890' (kosong = pengunjung memilih kontak sendiri)
  maksRiwayat: 12,                   // jumlah riwayat yang disimpan di perangkat pengunjung

  /*
   * Tombol yang muncul setelah "Hitung kebutuhan" diklik. Isi dengan alamat toko Anda.
   * Tombol yang tautannya masih kosong tetap tampil, tetapi hanya memberi pesan "belum tersedia".
   */
  tautan: {
    tokopedia: 'https://www.tokopedia.com/gnetindonesia',
    shopee: 'https://s.shopee.co.id/qlj0xFPZh',
    // nomor WhatsApp toko (mis. '6281234567890') -> chat terbuka dengan pesan pesanan berisi hasil hitung;
    // boleh juga tautan lengkap (https://...). Kosong = memakai `whatsapp` di atas.
    whatsapp: '6281313777570'
  }
};

/* Titik henti tata letak ponsel, sama dengan --breakpoint-md di styles/index.css */
export const MQ_MOBILE = '(width < 53.75rem)';
