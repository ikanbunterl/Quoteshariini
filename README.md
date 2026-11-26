```md
# Quotes Hari Ini

Aplikasi statis 100% client-side yang menampilkan satu kutipan baru setiap hari. Kutipan dipilih secara deterministik berdasarkan tanggal WIB, bukan random server-side.

Aplikasi ini dirancang sebagai ruang baca yang tenang:

- satu kutipan per hari;
- tanpa feed;
- tanpa infinite scroll;
- tanpa backend;
- tanpa build step;
- dapat dibuka melalui HTTP statis maupun `file://`.

Versi dokumen: **v6.1**  
Tanggal efektif legal: **26 November 2026**  
Target peluncuran paket berbayar: **Q1 2027**

---

## Daftar Isi

1. [Prinsip Arsitektur](#prinsip-arsitektur)
2. [Struktur File](#struktur-file)
3. [Menjalankan Aplikasi](#menjalankan-aplikasi)
4. [Fitur Utama](#fitur-utama)
5. [Membership dan Trial](#membership-dan-trial)
6. [Streak dan Toleransi Libur](#streak-dan-toleransi-libur)
7. [Ekspor Catatan Markdown](#ekspor-catatan-markdown)
8. [Kontrak localStorage](#kontrak-localstorage)
9. [Keamanan Autentikasi Lokal](#keamanan-autentikasi-lokal)
10. [Konfigurasi Sebelum Rilis](#konfigurasi-sebelum-rilis)
11. [Analitik](#analitik)
12. [Uji dan Verifikasi](#uji-dan-verifikasi)
13. [Aksesibilitas](#aksesibilitas)
14. [Batasan Rilis Saat Ini](#batasan-rilis-saat-ini)
15. [Roadmap Singkat](#roadmap-singkat)

---

## Prinsip Arsitektur

- **Statis penuh**  
  Tidak ada backend, tidak ada build step, dan tidak ada dependensi runtime baru.

- **Deterministik**  
  Kutipan untuk tanggal yang sama selalu konsisten pada semua perangkat.

- **Privasi lokal dulu**  
  Data utama disimpan di `localStorage` perangkat pengguna.

- **Hemat gerak**  
  Aplikasi menghormati `prefers-reduced-motion: reduce` dan menghentikan animasi saat `document.hidden`.

- **Ringan**  
  Seluruh aplikasi hanya memakai 7 file inti.

---

## Struktur File

| File | Isi |
| --- | --- |
| `index.html` | Struktur halaman, header, kartu kutipan, dialog, toast, dan fallback noscript. |
| `style.css` | Design system, tema terang/gelap, responsivitas, dialog, audio capsule, dan animasi. |
| `app.js` | Logika utama: render kutipan, arsip, bookmark, catatan, auth lokal, trial, streak, share, audio glue, dialog, dan self-test. |
| `data.js` | `SITE_CONFIG`, `PRICING_DATA`, `QUOTES_DATA`, `CONTRIBUTOR_DATA`, dan `LEGAL_CONTENT`. |
| `audio.js` | Mesin soundscape prosedural berbasis Web Audio dengan 5 trek. |
| `ambient.js` | Kanvas `night-city`: langit dinamis WIB, gedung berlapis, jalan layang, dan kereta. |
| `README.md` | Dokumen ini. |

Semua halaman sekunder seperti Tentang, Ketentuan, Privasi, Pengembalian Dana, Paket, Bagikan, Arsip, Soundscape, dan Akun ditampilkan sebagai dialog atau drawer, bukan file HTML terpisah.

---

## Menjalankan Aplikasi

Tidak ada instalasi atau build step.

### Opsi 1: buka langsung

Buka `index.html` lewat browser.

### Opsi 2: server statis lokal

```bash
python3 -m http.server
```

atau:

```bash
npx serve .
```

Lalu buka URL lokal yang ditampilkan.

---

## Fitur Utama

### 1. Kutipan Harian Deterministik

- Satu kutipan aktif per tanggal WIB.
- Total minimal **100 kutipan**.
- Empat kategori: **Perspektif**, **Malam**, **Kerja**, dan **Relasi**.
- Setiap kutipan maksimal **150 karakter**.
- Tidak ada teks duplikat.
- Pemilihan kutipan memakai epoch shuffle deterministik.

### 2. Mode Acak

Tombol **Acak** menampilkan kutipan dari antrean acak sesi.

Untuk menjaga konsistensi berbagi:

- tanggal aktif salin/share pada mode acak adalah tanggal hari ini;
- URL yang disalin pada mode acak adalah URL bersih tanpa hash `#d=...`;
- kartu berbagi tetap memakai tanggal aktif yang benar.

### 3. Kanvas `night-city`

Latar prosedural menampilkan kota malam dengan:

- langit dinamis berdasarkan jam WIB;
- bintang yang muncul atau meredup sesuai fase langit;
- lapisan gedung jauh, tengah, dan dekat;
- kabut tipis di antara lapisan gedung;
- jalan layang dengan gelagar, pagar, rel logam, dan pilar;
- kereta 5 gerbong dengan lampu depan, lampu belakang, jendela hangat, dan pantulan lembut;
- loop 30 FPS berbasis delta-time;
- resize stabil untuk perilaku bilah alamat browser Android.

Tidak ada paralaks kursor dan tidak ada gambar latar eksternal.

### 4. Soundscape

`audio.js` menghasilkan 5 trek lo-fi secara prosedural lewat Web Audio API.

Trek:

1. Rintik Beranda  
2. Pukul 03.00  
3. Gerbong Terakhir  
4. Kopi Sudut Kafe  
5. Hening Kamar  

Fitur:

- mixer volume melodi dan latar;
- sleep timer;
- mode fokus 25 menit dengan lonceng akhir;
- posisi trek terakhir disimpan;
- kunci audio antar tab agar hanya satu tab yang memutar audio.

### 5. Tema Terang dan Gelap

- Tema mengikuti preferensi sistem saat pertama kali dibuka.
- Tema terang memakai permukaan semi-transparan dengan blur lembut agar teks tetap kontras di atas kanvas.
- Palet tema terang diperkuat untuk keterbacaan.
- `theme-color` diperbarui mengikuti tema aktif.

### 6. Arsip

- Paket Gratis: arsip 30 hari terakhir.
- Paket Plus/Supporter: arsip lebih luas sesuai status paket.
- Arsip mendukung filter kategori.
- Render awal dibatasi 50 item dengan tombol **Muat lebih banyak**.
- Batas render awal direset saat berpindah tab arsip atau menutup dialog.

### 7. Bookmark

- Pengguna gratis dapat menyimpan hingga **10 kutipan**.
- Pengguna Plus/Supporter tidak dibatasi oleh limit gratis.
- Bookmark disimpan sebagai daftar tanggal WIB.

### 8. Catatan Pribadi

- Setiap kutipan tanggal memiliki catatan margin lokal.
- Catatan dinonaktifkan pada mode acak.
- Catatan disimpan di `quotes-notes`.
- Supporter dapat mengekspor seluruh catatan ke Markdown.

### 9. Kartu Berbagi

Dua gaya kartu:

- **Kertas**: latar terang, tipografi klasik.
- **Malam**: latar kota gelap dengan siluet gedung deterministik.

Kartu memakai tanggal aktif yang benar dan diberi watermark untuk paket Gratis.

### 10. Dialog Aksesibel

- Fokus keyboard dijebak di dalam dialog.
- `Escape` menutup dialog.
- Klik pada overlay menutup dialog.
- Drawer mendukung geser turun pada area header.
- Input catatan memiliki `aria-label` yang jelas.

---

## Membership dan Trial

Aplikasi ini memakai model paket lokal untuk pratinjau produk.

| Paket | Status |
| --- | --- |
| Gratis | Aktif |
| Plus | Waitlist / pratinjau |
| Supporter | Waitlist / pratinjau |

### Trial Plus 3 Hari

Pengguna yang sudah masuk dengan paket Gratis dan belum pernah memakai trial dapat mengaktifkan **Uji Coba Plus 3 Hari** dari:

- dialog Paket;
- kartu profil akun.

Saat trial aktif:

- `tier` menjadi `plus`;
- `trialEndsAt` diisi `Date.now() + 3 hari`;
- `trialUsed` disetel `true`;
- perubahan disimpan ke sesi dan daftar pengguna lokal.

Aplikasi memeriksa kedaluwarsa trial pada:

- init;
- pemanggilan `getUserTier()`;
- render dialog.

Jika trial lewat, paket dikembalikan ke Gratis dan pengguna diberi toast informasi.

### Pengingat Trial

- Profil menampilkan sisa trial dalam hari/jam.
- Modal Paket menampilkan indikator halus bila trial aktif.
- Jika sisa trial kurang dari 24 jam, ditampilkan peringatan khusus.

---

## Streak dan Toleransi Libur

Streak dihitung saat pengguna membuka kutipan hari ini.

Struktur streak:

```json
{
  "lastDate": "2026-11-26",
  "count": 7,
  "best": 12,
  "graceWeek": "2026-11-23",
  "graceUsed": false
}
```

Aturan:

- Gap 1 hari: streak lanjut.
- Gap 2 hari dan jatah libur mingguan belum dipakai: streak tetap lanjut.
- Gap 2 hari dan jatah libur sudah dipakai: streak reset ke 1.
- Gap lebih dari 2 hari: streak reset ke 1.
- Jatah libur mingguan dihitung per minggu WIB.

Status jatah libur ditampilkan di profil akun.

---

## Ekspor Catatan Markdown

Tersedia untuk paket **Supporter**.

Lokasi tombol:

- tab Tentang, bagian data tools;
- kartu profil akun.

Jika pengguna bukan Supporter, aplikasi menampilkan toast penawaran upgrade.

Jika Supporter belum memiliki catatan, aplikasi menampilkan toast informasi dan tidak mengunduh file kosong.

Format file:

```md
# Catatan Pribadi — Quotes Hari Ini

## 26 November 2026

> "Isi kutipan pada tanggal tersebut" — Penulis

Isi catatan pribadi pengguna.
```

Nama file:

```text
quoteshariini-catatan-YYYY-MM-DD.md
```

---

## Kontrak localStorage

| Kunci | Isi | Fungsi |
| --- | --- | --- |
| `quotes-theme` | `"light"` atau `"dark"` | Menyimpan tema aktif. |
| `quotes-bookmarks` | Array tanggal WIB | Menyimpan daftar kutipan tersimpan. |
| `quotes-notes` | Objek `date -> text` | Menyimpan catatan pribadi per tanggal. |
| `quotes-streak` | Objek streak | Menyimpan hitungan streak dan jatah libur mingguan. |
| `quotes-auth-users` | Objek pengguna lokal | Menyimpan akun lokal, paket, `trialEndsAt`, dan `trialUsed`. |
| `quotes-auth-session` | Objek sesi | Menyimpan pengguna aktif dan token lokal. |
| `quotes-audio-piano` | Angka 0–100 | Volume melodi soundscape. |
| `quotes-audio-noise` | Angka 0–100 | Volume latar soundscape. |
| `quotes-last-track` | Angka `1` sampai `5` | Trek soundscape terakhir. |
| `quotes-audio-lock` | String `timestamp:tabId` | Mencegah beberapa tab memutar audio bersamaan. |

### Migrasi Trek Audio

Nilai lama pada `quotes-last-track` otomatis dipetakan:

| ID lama | ID baru |
| --- | --- |
| 6 | 2 |
| 11 | 3 |
| 13 | 4 |
| 7 | 5 |

Kunci lama yang usang dibersihkan saat aplikasi dimuat.

---

## Keamanan Autentikasi Lokal

Autentikasi pada rilis ini bersifat **lokal statis** dan dimaksudkan untuk demo/pratinjau produk.

Batasan penting:

- Akun disimpan di `localStorage` perangkat.
- Kata sandi tidak diverifikasi oleh server.
- Kata sandi disimpan secara lokal dan tidak boleh dianggap sebagai penyimpanan produksi.
- Jangan gunakan kata sandi asli atau sensitif pada aplikasi ini.
- Pengguna dapat menghapus seluruh data lewat pengaturan peramban.

Untuk produksi, autentikasi lokal ini harus diganti dengan backend resmi dan verifikasi paket yang aman.

---

## Konfigurasi Sebelum Rilis

Ubah di `data.js`:

### 1. `SITE_CONFIG`

```js
const SITE_CONFIG = {
  domain: "quoteshariini.id",
  waitlistUrl: "https://tally.so/r/quoteshariini",
  email: "halo@quoteshariini.id",
  launchLabel: "Q1 2027",
  archiveDays: 30,
  freeBookmarkLimit: 10
};
```

Pastikan:

- `domain` sesuai domain final;
- `waitlistUrl` mengarah ke formulir waitlist resmi;
- `email` memakai kontak resmi;
- `archiveDays` dan `freeBookmarkLimit` sesuai kebijakan paket.

### 2. `LEGAL_CONTENT`

Perbarui isi:

- Tentang;
- Ketentuan;
- Privasi;
- Pengembalian Dana.

Setelah isi legal berubah, naikkan `LEGAL_VERSION` dengan format `YYYY-MM-DD`.

---

## Analitik

Fungsi `track()` memakai analitik bila tersedia:

- `window.plausible`
- `window.umami`

Aplikasi tidak memuat analitik secara paksa.

Event utama:

- `quote_view`
- `random_quote`
- `copy_quote`
- `bookmark_added`
- `share_card_created`
- `waitlist_click`
- `legal_opened`
- `pricing_opened`
- `trial_started`
- `export_notes_md`

---

## Uji dan Verifikasi

Konsol browser hanya mengekspos API aman:

```js
window.QuotesApp = Object.freeze({
  pickQuoteForDate,
  getWIBDateStr,
  selfTest
});
```

Jalankan:

```js
QuotesApp.selfTest()
```

Self-test memeriksa:

- `epochShuffle` menghasilkan permutasi valid;
- `shiftDate` benar;
- batas tanggal WIB benar;
- pemilihan kutipan deterministik;
- jumlah kutipan minimal 100;
- tidak ada kutipan duplikat;
- semua kutipan maksimal 150 karakter;
- ID trek audio berurutan dari 1 sampai 5;
- `updateUserTier()` menyimpan paket ke daftar pengguna lokal;
- status paket tetap ada setelah logout lalu login;
- logika toleransi streak menjaga hitungan untuk gap 2 hari sekali per minggu;
- streak reset bila gap 2 hari terjadi dua kali pada minggu yang sama;
- `AmbientCanvas` tersedia dan tidak memakai listener paralaks kursor.

Untuk perilaku visual tertentu, seperti stabilitas kanvas saat bilah alamat browser Android berubah tinggi, tetap disarankan melakukan uji manual di perangkat nyata.

---

## Aksesibilitas

- Warna tema terang dirancang untuk kontras teks yang baik.
- Permukaan semi-transparan membantu keterbacaan di atas kanvas.
- Tombol audio utama dapat diketuk pada label dan judul trek.
- Input catatan memiliki label aksesibel.
- Dialog mendukung fokus keyboard dan tombol tutup.
- Animasi dihormati melalui `prefers-reduced-motion`.

---

## Batasan Rilis Saat Ini

- Belum ada pembayaran nyata.
- Paket Plus dan Supporter masih berada dalam alur waitlist/pratinjau.
- Autentikasi Google bersifat simulasi lokal.
- Data pengguna tinggal di perangkat masing-masing.
- Belum ada sinkronisasi server.

---

## Roadmap Singkat

- **Sekarang**: rilis statis, konten 100 kutipan, soundscape lokal, auth lokal, trial 3 hari, streak dengan toleransi, ekspor catatan Supporter.
- **Q1 2027**: pembukaan waitlist dan persiapan paket berbayar.
- **Setelah itu**: backend autentikasi, pembayaran, sinkronisasi lintas perangkat, dan verifikasi paket resmi.

---

© 2026 Quotes Hari Ini.
```