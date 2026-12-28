# AGENTS.md

Panduan untuk agen AI (dan developer baru) yang mengubah kode proyek ini. Cara menjalankan dan daftar pengaturan ada di `README.md`; file ini berisi aturan, alasan di baliknya, dan jebakan yang mudah terlewat.

## Proyek

Halaman kalkulator kebutuhan cat Terbaix: hero ember 3D dan kalkulator. Vue 3 (`<script setup>`, JavaScript), Tailwind CSS 4, three.js, GSAP, Lenis, Vite. Situs statis tanpa backend, di-hosting di Vercel.

## Perintah

```bash
npm install
npm run dev        # http://localhost:5173/
npm run build      # hasil di dist/
npm run preview    # cek hasil build, http://localhost:4173/
```

Butuh Node.js 20.19+ atau 22.12+. Tidak ada tes otomatis dan linter, jadi periksa perubahan dengan langkah di "Sebelum selesai".

## Peringatan: tombol hitung mengirim data sungguhan

Setiap klik **Hitung kebutuhan** mengirim satu baris (termasuk nama proyek dan nomor HP) ke spreadsheet milik pemilik, juga dari `localhost`. Saat menguji, blokir permintaan ke `script.google.com` di browser (DevTools > Network request blocking, atau intersepsi di skrip uji). Jangan memakai data pelanggan asli.

## Keputusan pemilik

Jangan diubah tanpa diminta:

- Kode memakai Vue. Jangan menambahkan React.
- Kemasan hanya pail 25 kg, tidak ada galon.
- Jumlah lapis hanya 1 atau 2.
- "Informasi proyek" (nama proyek, nomor HP) ada di paling atas formulir.
- Setelah dihitung hanya muncul ikon Tokopedia, Shopee dan WhatsApp. Tombol "Find Us!" sudah dihapus.
- Header biru navy dengan logo dari `components/ui/logoPaths.js`.
- Penulisan loss factor:
  - gabungan metode dan bidang: `loss factor keseluruhan 40%`
  - per bagian: `Plafon (Loss factor 25%)`, `Air spray (Loss factor 15%)`
- Angka bulat ditulis tanpa koma: `2.500 kg`, bukan `2.500,0 kg`. Sudah diatur di `src/lib/format.js`.
- Tabel di PDF/PNG tidak memuat baris "Daya sebar".
- Ember 3D harus tajam. Jangan menurunkan resolusinya demi kecepatan.

## Ubah di mana

| Yang diubah | File |
| --- | --- |
| Angka rumus, kemasan, loss factor, tautan toko, database | `src/config.js` |
| Rumus, teks langkah hitung, pesan WhatsApp | `src/lib/calc.js` |
| Laporan PDF dan PNG (digambar di canvas) | `src/lib/report.js` |
| Kolom yang dikirim ke spreadsheet | `src/lib/database.js` |
| Isian, hasil, riwayat, aksi tombol | `src/composables/useCalculator.js` |
| Formulir, popup luas, kartu ringkasan, ikon toko | `src/components/calculator/` |
| Hero dan gerakan ember saat digulir | `src/components/hero/HeroBucket.vue` |
| Adegan, cahaya dan pose ember | `src/three/` |
| Intro | `src/preloader/`, dihubungkan ke halaman lewat `src/lib/intro.js` |
| Warna, font, titik henti, animasi CSS | `src/styles/index.css` |

Satu istilah bisa muncul di beberapa tempat: kartu ringkasan, "Lihat cara menghitung", PDF/PNG, dan teks WhatsApp. Cari di seluruh `src/` sebelum mengganti kata.

## Rumus

```
daya sebar      = dayaSebarHitung × (1 + pengenceran)      // 12 m²/kg
teoritis/lapis  = luas ÷ daya sebar
praktis/lapis   = teoritis × (1 + loss metode + loss bidang)
kebutuhan       = praktis × jumlah lapis
pail            = total semua bidang ÷ 25, dibulatkan ke atas SEKALI (bukan per bidang)
```

`dayaSebar: [11, 13]` di config hanya untuk teks keterangan. Komentar di awal `calc.js` masih menyebut 11 m²/kg; yang berlaku adalah `dayaSebarHitung`.

Hasil acuan (2 lapis):

| Isian | Kebutuhan | Kemasan |
| --- | --- | --- |
| 102 m², dinding, roll, encer 0% | 21,25 kg | 1 pail |
| 120.000 m², plafon, air spray, encer 4% | 26.923,08 kg | 1077 pail |
| Dua bidang: 102 m² dinding, roll, 0% + 888 m² plafon, roll, 3% | 215,23 kg | 9 pail |

`src/lib/calc.js` bisa diimpor langsung di Node, jadi `computeAll()` dapat dicek tanpa browser.

## Aturan kode

**State kalkulator**
- Semua komponen memakai satu keadaan dari `useCalculator()`. Jangan membuat salinan isian di komponen.
- `S` tidak pernah diubah di tempat. Ubah lewat `patch()` atau aksi yang ada, karena "Urungkan" dan salinan hasil bergantung pada objek lamanya.
- `st` = bidang aktif + isian bersama (`nama`, `hp`, `format`).
- Hasil hanya dihitung saat tombol diklik. Isian baru yang memengaruhi hasil harus masuk ke `calcKey()`, supaya tanda "Perlu dihitung ulang" muncul.
- Isian baru juga perlu nilai awal di `DEF_B` dan pemeriksaan di `mergeBidang()`, supaya draf dan riwayat lama di perangkat pengunjung tetap terbaca.

**Teks dan angka**
- Semua teks untuk pengunjung berbahasa Indonesia. Komentar kode juga.
- Angka ditampilkan lewat `src/lib/format.js` (`fs`, `f0`, `f1`, `f2`, `rg`) dan dibaca dengan `num()`, karena pengunjung mengetik koma desimal.
- Teks di `report.js` digambar di canvas dan tidak berpindah baris sendiri. Pakai `fitText()` untuk teks yang panjangnya bisa berubah.

**Input**
- Bila isi input dibersihkan (misalnya huruf dibuang dari nomor HP), tulis juga hasilnya ke `e.target.value`. Vue tidak mengembalikan isi kolom bila nilainya di state tidak berubah.

**Gaya**
- Ukuran `px` di CSS dan kelas Tailwind diubah ke `rem` saat build, dan font dasar di desktop 80%. Tulis ukuran seperti biasa; hasilnya di layar lebih kecil. `px` di atribut `style` dan JavaScript tidak ikut diubah.
- Titik henti berbeda dari bawaan Tailwind: `xs` 520, `sm` 600, `md` 860, `lg` 960 px. `xl` tidak ada.
- Tulis nama kelas Tailwind secara utuh. Kelas yang dirangkai (`` `text-${warna}` ``) tidak ikut dibuat.
- Setiap animasi baru harus menghormati `prefersReducedMotion()` atau media query `prefers-reduced-motion`.

**Spreadsheet**
- Nama dan urutan kolom di `buildRecord()` harus sama dengan Apps Script yang sudah terpasang (`integrasi/` di proyek `catterbaix_bgp`). Jangan mengubahnya sepihak.
- Semua kode di sini bisa dibaca pengunjung. Jangan menaruh kunci rahasia atau service account.

## Intro dan ember 3D

Bagian ini paling mudah rusak. Urutannya: logo muncul, ember disiapkan, frame ditunggu lancar, tirai naik, intro dilepas, baru ember bergerak.

- Intro ditahan sampai ember siap (`holdIntro`, paling lama 8 detik). Bila menambah aset berat, tahan dengan cara yang sama dan selalu beri batas waktu.
- Pekerjaan GPU berat dimulai setelah `introCalm()` dan dipecah dengan `introBeat()` di antara langkah. Jangan menjalankannya saat tirai terbuka.
- Animasi berat di halaman baru dimulai setelah `introDone()`.
- Jangan mengukur kecepatan GPU saat intro berjalan. Hasilnya salah dan pernah membuat ember buram.
- Ukuran dan posisi canvas ember harus kelipatan `pixelStep()`. Angka pecahan membuat gambarnya diregangkan dan buram di skala layar 125% atau 150%.
- Ember yang gagal dimuat dicoba ulang otomatis di `useBucketStage.js`. Selama itu gambar cadangan tetap tampil dan bergerak.
- `studio-light.bin` adalah hasil hitung dari `studio()` di `studioLight.js`. Bila susunan lampunya diubah, ikuti petunjuk di awal file itu.
- `preloader.js` disisipkan mentah ke HTML, tanpa transpile dan tanpa `import`. Fungsi `TBRenderer` dikirim ke Web Worker sebagai teks, jadi tidak boleh memakai variabel, `window` atau `document` dari luar.
- Nama `TerbaikPreloader` dan event `terbaik:*` memang memakai huruf k. Jangan "diperbaiki" menjadi Terbaix.
- Atribut `data-intro-logo`, `data-intro-stage` dan id `#app` dipakai oleh intro. Jangan dihapus.

Alat uji: `/?introdebug` menampilkan tabel frame tersendat di Console, `/?introworker=0` memaksa intro berjalan tanpa Web Worker, dan `TerbaikPreloader.replay()` di Console memutar ulang intro.

## Sebelum selesai

1. `npm run build` berhasil dan Console browser bersih dari galat.
2. Bila rumus tersentuh, hasil acuan di atas masih cocok.
3. Alur utama dicoba: isi luas, hitung, tambah bidang, hitung ulang, simpan PDF, reset, urungkan.
4. Tampilan dicek di lebar desktop (±1265 px), tablet (820 px) dan ponsel (390 px), tanpa geser ke samping.
5. Bila intro atau ember tersentuh, tahap "muncul" dan "keluar" di `/?introdebug` tidak tersendat, dan ember tajam di skala layar 150%.
6. `README.md` dan file ini diperbarui bila pengaturan, struktur, atau keputusan pemilik berubah.
