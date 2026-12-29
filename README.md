# Kalkulator Cat Terbaix 3D · Vue 3 + Tailwind CSS

Halaman kalkulator dengan ember 3D Terbaix. Bagian kalkulator, header, logo dan intro disamakan dengan situs
`catterbaix_bgp`; seluruh kode memakai Vue 3 (tanpa React).

- **Intro sekaligus pemuat konten**: logo Terbaix tampil sambil memuat font, gambar dan ember 3D. Halaman baru dibuka setelah ember siap bergerak.
- **Hero 3D**: ember berputar masuk, bisa diseret, ada tombol **Buka tutup**, dan tutupnya terbuka saat halaman digulir.
- **Kalkulator**: nama proyek + nomor HP, beberapa bidang, popup hitung luas dengan pengurangan jendela/pintu, 1–2 lapis, hasil dalam pail 25 kg, tombol Tokopedia/Shopee/WhatsApp, simpan PDF/PNG/teks, riwayat. **Simpan PDF** mengunduh file, lalu membuka chat WhatsApp toko dengan pesan yang sudah terisi (PDF dilampirkan pengunjung).

## Menjalankan

Butuh Node.js 20.19+ atau 22.12+.

```bash
npm install
npm run dev        # http://localhost:5173/
npm run build      # hasil di dist/
npm run preview    # cek hasil build, http://localhost:4173/
```

Hosting: unggah isi `dist/` ke hosting statis apa saja. Di Vercel, pilih preset **Vite**.

## Pengaturan (`src/config.js`)

| Isi | Kegunaan |
| --- | --- |
| `dayaSebarHitung`, `loss`, `pengenceranMaks` | angka rumus |
| `kemasan`, `namaKemasan` | kemasan (hanya pail 25 kg) |
| `lapisMaks` | pilihan jumlah lapis (2) |
| `tautan` | alamat Tokopedia, Shopee, dan nomor WhatsApp (juga tujuan chat setelah **Simpan PDF**; isi pesannya `PDF_WA_TEXT` di `src/lib/calc.js`) |

## Intro dan ember 3D

- Lama tampil minimal/maksimal: `minShow` (3 dtk) dan `maxWait` (12 dtk) di `src/preloader/preloader.js`. Intro menunggu ember 3D paling lama 8 detik (`HOLD_MS` di `src/composables/useBucketStage.js`). Setelah itu halaman tetap dibuka dan ember menyusul.
- Urutannya: logo muncul, ember 3D disiapkan selangkah demi selangkah, tunggu sampai frame lancar, tirai naik, baru ember mulai bergerak. Pekerjaan berat tidak pernah bersamaan dengan tirai.
- Logo digambar di Web Worker dan tirai digerakkan compositor browser, jadi keduanya tidak terganggu JavaScript halaman.
- Ember selalu digambar pada resolusi layar (sampai 2×). Canvas-nya hanya sebesar area di sekitar ember supaya ringan (`AREA` di `src/three/bucketScene.js`).
- Pantulan cahaya studio sudah dihitung di `src/assets/light/studio-light.bin`. Bila susunan lampu di `src/three/studioLight.js` diubah, ikuti petunjuk di awal file itu.
- Bila ember 3D gagal disiapkan (unduhan putus, GPU di-reset, WebGL ditolak), penyiapan diulang otomatis sampai tiga kali. Selama itu gambar ember tampil dan tetap bergerak.
- Cek kelancaran: buka `/?introdebug`, Console menampilkan tabel jumlah frame tersendat per tahap. Putar ulang intro: ketik `TerbaikPreloader.replay()` di Console.
- Bila "kurangi gerakan" aktif di perangkat pengunjung, animasi sengaja dikurangi.

## Skala tampilan

Di layar 1024 px ke atas, tampilan memakai skala 80%, sama dengan situs referensi. Ubah di `src/styles/index.css` (`html { font-size: 80%; }`).

## Struktur

```
src/
  main.js, App.vue            titik masuk dan susunan halaman
  config.js                   data produk, tautan toko
  composables/
    useCalculator.js          isian, bidang, hasil hitung, riwayat, simpan
    useBucketStage.js         pemuatan ember 3D, coba ulang, kaitan ke intro dan scroll
    useScroll.js, useToast.js gulir halus, notifikasi
  components/
    layout/                   header, footer, notifikasi
    hero/                     hero dan panggung ember
    calculator/               formulir, bidang, popup luas, kartu ringkasan, tombol toko
    ui/                       tombol, ikon, logo
  lib/                        rumus (calc.js), format angka, laporan PDF/PNG, penghubung intro
  three/                      adegan three.js, cahaya studio, pose ember, unduhan model
  preloader/                  intro (disisipkan ke index.html oleh vite.config.js)
  styles/index.css            warna merek, font, animasi
```

Draf isian dan riwayat disimpan di perangkat pengunjung (localStorage). Tidak ada data yang dikirim ke server atau spreadsheet.
