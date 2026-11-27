# Quotes Hari Ini

Aplikasi web statis untuk membaca satu kutipan reflektif setiap hari. Dirancang sebagai ruang jeda yang tenang—tanpa *feed*, tanpa *infinite scroll*, dan berjalan 100% di sisi klien (*client-side*) tanpa server maupun proses *build*.

**Demo Langsung:** [https://ikanbunterl.github.io/Quoteshariini/](https://ikanbunterl.github.io/Quoteshariini/)  
**Versi:** `v6.1`

---

## Latar Belakang & Tujuan

Media sosial dan aplikasi bacaan modern umumnya dirancang untuk menahan perhatian pengguna selama mungkin lewat aliran konten tanpa henti. **Quotes Hari Ini** mengambil pendekatan sebaliknya:

1. **Membatasi konsumsi harian:** Hanya ada satu kutipan utama per hari yang berganti otomatis setiap pukul **00.00 WIB**, lengkap dengan hitung mundur menuju hari berikutnya.
2. **Privasi lokal secara bawaan:** Seluruh catatan pribadi, kutipan tersimpan, dan riwayat baca disimpan langsung di `localStorage` peramban pengguna tanpa pelacakan akun terpusat.
3. **Ringan dan mandiri:** Tidak bergantung pada *framework*, *bundler*, maupun berkas audio/gambar eksternal sehingga tetap cepat dimuat di berbagai perangkat.

---

## Fitur Utama

### 1. Kutipan Harian Deterministik
- **Rotasi berbasis tanggal WIB:** Pemilihan kutipan menggunakan algoritma *epoch shuffle* deterministik berdasarkan tanggal WIB (`UTC+7`), sehingga kutipan pada tanggal yang sama selalu konsisten di semua perangkat tanpa memerlukan database.
- **100 kutipan terkurasi:** Terbagi merata dalam 4 kategori (**Perspektif**, **Malam**, **Kerja**, dan **Relasi**), masing-masing maksimal 150 karakter, bebas duplikat, serta dilengkapi konteks singkat dan nama penulis.
- **Mode Acak:** Tombol acak memungkinkan pengguna membaca kutipan lain dari antrean sesi tanpa mengubah kutipan utama hari ini.

### 2. Latar Kota Dinamis (`ambient.js`)
- **Siklus langit waktu nyata:** Gradasi warna langit, kemunculan bintang, serta nyala lampu jendela gedung berubah otomatis mengikuti jam WIB aktif (dini hari, pagi, siang, senja, hingga malam).
- **Lanskap berlapis:** Menampilkan siluet gedung bertingkat dengan variasi bentuk atap, kabut tipis, jalan layang berpilar, serta kereta 5 gerbong dengan lampu sorot dan pantulan cahaya yang melintas secara berkala.
- **Performa adaptif:** Berjalan pada 30 FPS berbasis *delta-time*, berhenti otomatis saat tab tidak aktif, menghormati pengaturan sistem `prefers-reduced-motion`, serta menjaga posisi kanvas tetap stabil saat bilah alamat browser ponsel berubah ukuran.

### 3. Soundscape Lo-Fi Prosedural (`audio.js`)
- **Sintesis audio langsung di browser:** Menghasilkan 5 trek musik ambien (*Rintik Beranda*, *Pukul 03.00*, *Gerbong Terakhir*, *Kopi Sudut Kafe*, dan *Hening Kamar*) menggunakan **Web Audio API** tanpa mengunduh file MP3.
- **Kontrol suasana & fokus:** Dilengkapi pengatur volume terpisah untuk *Melodi* dan *Latar*, *Sleep Timer* (15 & 30 menit), mode **Fokus 25 menit** dengan lonceng penutup, equalizer visual, serta sinkronisasi antar-tab agar audio tidak bertumpuk.

### 4. Catatan Pribadi, Arsip & Kartu Berbagi
- **Catatan margin:** Pengguna dapat menulis refleksi pribadi pada tiap kutipan harian dan mencadangkan seluruh data lokal ke berkas JSON (atau mengekspor catatan ke format Markdown `.md` pada paket Supporter).
- **Laci Arsip & Bookmark:** Menyimpan kutipan favorit serta menelusuri kutipan hari-hari sebelumnya dengan filter kategori dan pemuatan bertahap (50 kutipan per halaman).
- **Kartu Berbagi (PNG):** Merender gambar beresolusi tinggi langsung di kanvas browser dalam rasio `9:16` (Story) dan `4:5` (Feed) dengan pilihan gaya **Kertas** (terang) dan **Malam** (gelap).

### 5. Kebiasaan Membaca & Pratinjau Paket
- **Streak dengan toleransi libur:** Mencatat konsistensi baca harian dengan jatah libur (*grace period*) 1 hari per minggu WIB agar ritme membaca tetap fleksibel.
- **Pratinjau paket lokal:** Menyediakan simulasi akun lokal untuk menguji paket **Gratis**, uji coba **Plus 3 hari** (arsip penuh, bookmark tanpa batas, kartu tanpa watermark), dan **Supporter**.

---

## Struktur Proyek

```text
Quoteshariini/
├── index.html      # Struktur halaman semantik, header, kartu kutipan, dan dialog
├── style.css       # Variabel tema terang/gelap, tata letak responsif, dan animasi UI
├── app.js          # Logika utama, manajemen state, arsip, streak, share card, & auth lokal
├── data.js         # Konfigurasi situs, daftar paket, 100 kutipan, tim, & dokumen legal
├── audio.js        # Mesin soundscape lo-fi prosedural berbasis Web Audio API
├── ambient.js      # Kanvas latar kota dinamis berbasis jam WIB
└── README.md       # Dokumentasi proyek dan panduan deploy
```

---

## Menjalankan di Lokal

Karena proyek ini tidak membutuhkan proses kompilasi atau instalasi paket, cukup jalankan server statis lokal dari direktori utama:

```bash
# Menggunakan Python
python3 -m http.server 8080

# Atau menggunakan Node.js
npx serve . -l 8080
```

Kemudian buka `http://localhost:8080` di peramban.

---

## Panduan Deploy & Migrasi Domain

### 1. Deploy Sementara di GitHub Pages
Saat ini aplikasi berjalan melalui GitHub Pages pada alamat `https://ikanbunterl.github.io/Quoteshariini/`:
1. Masuk ke repositori GitHub, buka **Settings → Pages**.
2. Pada bagian **Build and deployment**, pilih **Deploy from a branch**.
3. Pilih branch `main` dan folder `/ (root)`, lalu klik **Save**.

### 2. Migrasi ke Custom Domain (Nanti)
Ketika domain utama sudah siap digunakan:
1. Buka berkas `data.js` dan sesuaikan objek `SITE_CONFIG`:
   ```js
   const SITE_CONFIG = {
     domain: "domainkamu.id", // Ubah sesuai domain baru
     waitlistUrl: "[https://tally.so/r/quoteshariini](https://tally.so/r/quoteshariini)",
     email: "halo@domainkamu.id",
     launchLabel: "Q1 2027",
     archiveDays: 30,
     freeBookmarkLimit: 10
   };
   ```
2. Jika tetap menggunakan hosting GitHub Pages, masukkan nama domain baru pada kolom **Custom domain** di **Settings → Pages**, arahkan DNS (`A` record / `CNAME`) dari penyedia domain ke GitHub Pages, lalu aktifkan opsi **Enforce HTTPS**.
3. Jika berpindah ke Cloudflare Pages, Vercel, atau Netlify, hubungkan repositori tanpa *build command* dan arahkan direktori publikasi ke `.` (root).

> **Catatan:** Fitur salin papan klip, berbagi berkas gambar (`navigator.share`), dan Web Audio API memerlukan protokol aman (`https://`) agar berfungsi penuh di perangkat mobile.

---

## Pengujian & Verifikasi

Untuk memastikan seluruh fungsi inti berjalan normal setelah perubahan kode atau pemindahan domain, buka **DevTools Console** di peramban lalu jalankan:

```js
QuotesApp.selfTest()
```

Perintah tersebut akan memverifikasi determinisme tanggal WIB, jumlah dan batas panjang kutipan, urutan ID trek audio (`1`–`5`), persistensi akun lokal, perhitungan toleransi *streak*, serta inisialisasi kanvas dan mengembalikan `"ok"` jika seluruh pengujian lolos.

---

## Lisensi & Atribusi

Hak cipta © 2026 **Quotes Hari Ini**. Kutipan dan kartu berbagi dapat digunakan secara bebas untuk keperluan pribadi maupun non-komersial dengan tetap mencantumkan atribusi ke sumber situs.
