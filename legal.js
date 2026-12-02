/* ============================================================
Quotes Hari Ini — legal.js (v7.0 · revisi 3)
Pecahan dari data.js: versi dokumen hukum dan naskah halaman
Tentang, Ketentuan, Privasi, serta Pengembalian Dana. Naskah
mengikuti draf resmi PRD v7.0 dan pedoman humanizer: kalimat
aktif, tanpa klise, tanpa rincian pengujian internal.

Revisi 3: klaim kontributor pembaca dicabut karena fitur titip
kutipan belum tersedia. Naskah Tentang tidak lagi menyebut kiriman
pembaca maupun tombol Titip kutipan.

Dua mount di tab Tentang diisi app.js setelah quotes.json siap:
- <div class="contrib-grid"></div>  diisi kisi 4 kontributor utama.
- <div class="contrib-extra"></div> diisi kartu Tim Quotes Hari Ini
  dan daftar tokoh terkurasi.
Jangan mengubah bentuk kedua tag tersebut; app.js mencarinya
secara literal saat menyuntikkan kartu kontributor.
============================================================ */

const LEGAL_VERSION = "2026-12-01";

const LEGAL_CONTENT = {
  effectiveDate: "1 Desember 2026",
  nextReview: "Q1 2027",

  tentang: `
<h3>Kenapa Quotes Hari Ini dibuat</h3>
<p>Quotes Hari Ini menyajikan satu kutipan reflektif setiap pukul 00.00 WIB. Situs ini sengaja dirancang tanpa linimasa panjang atau guliran tanpa batas agar kamu bisa membaca satu kalimat dengan tenang, lalu kembali melanjutkan aktivitas.</p>

<h3>Cara kerja</h3>
<p>Setiap perangkat mendapatkan urutan kutipan harian yang diacak secara lokal berdasarkan identitas perangkat atau akunmu, sehingga kutipan yang muncul setiap hari terasa personal namun tetap sama ketika halaman dimuat ulang. Koleksi kutipan kami terus bertambah dari tulisan tim internal serta kutipan tokoh dan penulis pilihan, terbagi dalam empat kategori: <b>#Overthinking</b>, <b>#Jam2Pagi</b>, <b>#HustlePelan</b>, dan <b>#SatuFrekuensi</b>.</p>

<h3>Api konsistensi</h3>
<p>Ikon api mencatat kebiasaan membaca harianmu lewat lima tingkatan: Bara Awal (1–50 hari), Api Menyala (51–100 hari), Api Membara (101–200 hari), Api Biru (201–365 hari), dan Api Plasma (366 hari ke atas). Kamu bisa memantau progres serta melihat pratinjau setiap tingkat di menu Akun.</p>

<h3>Tim & kontributor</h3>
<p>Empat orang di bawah ini membangun dan merawat situs ini. Jumlah kutipan terkurasi dihitung langsung dari koleksi yang aktif, jadi angkanya selalu mengikuti isi database.</p>
<div class="contrib-grid"></div>
<div class="contrib-extra"></div>

<h3>Kontak</h3>
<p>Pertanyaan dan kerja sama: <b>haloquoteshariini@gmail.com</b>.</p>
`,

  tos: `
<h3>Penggunaan layanan</h3>
<p>Quotes Hari Ini disediakan sebagaimana adanya untuk penggunaan pribadi. Kami berupaya menjaga situs tetap dapat diakses setiap saat, namun tidak menjamin layanan selalu bebas dari gangguan teknis atau pemeliharaan berkala.</p>

<h3>Hak cipta dan atribusi</h3>
<p>Kamu bebas membaca, menyimpan, menyalin, dan mengunduh kartu kutipan untuk dibagikan ke media sosial atau keperluan non-komersial. Saat membagikan kutipan ke ruang publik, cantumkan sumber <b>quoteshariini.id</b> dan jangan mengubah isi kalimat hingga menggeser makna aslinya. Penggunaan koleksi kutipan untuk produk komersial massal memerlukan izin tertulis dari tim kami.</p>

<h3>Batasan penggunaan</h3>
<p>Pengguna dilarang menjalankan skrip otomatis untuk menyedot seluruh basis data kutipan (scraping), mengganggu kestabilan server, atau mengakali pembatasan fitur pada paket gratis.</p>

<h3>Acara musiman dan paket keanggotaan</h3>
<p>Acara musiman seperti Blind Box Mantra berjalan pada tanggal yang ditentukan dan hanya dapat dibuka satu kali per peramban. Pilihan kemasan terkunci di perangkatmu sampai periode acara berakhir. Paket Plus, Supporter, dan Founding Patron saat ini masih berada dalam tahap pratinjau menjelang peluncuran Q1 2027, dan belum ada penagihan biaya apa pun.</p>
`,

  privacy: `
<h3>Penyimpanan lokal di peramban</h3>
<p>Quotes Hari Ini menyimpan seluruh data pengguna langsung di penyimpanan lokal peramban (<code>localStorage</code>) tanpa mengirimkannya ke server eksternal:</p>
<ul>
<li><code>quotes-theme</code>: pilihan tampilan terang atau gelap.</li>
<li><code>quotes-user-seed</code>: kode acak perangkat untuk menentukan urutan kutipan harianmu. Kode ini ikut tersimpan saat kamu mengekspor data, dan dipulihkan saat impor agar urutan kutipanmu tidak berubah.</li>
<li><code>quotes-bookmarks</code>: daftar kutipan harian dan mantra yang kamu simpan.</li>
<li><code>quotes-notes</code>: catatan pribadi yang kamu tulis di bawah kutipan.</li>
<li><code>quotes-streak</code>: jumlah hari kunjungan berturut-turut dan status jatah libur mingguan.</li>
<li><code>quotes-auth-users</code> dan <code>quotes-auth-session</code>: data akun lokal dan sesi masuk. Kata sandi diamankan menggunakan hash SHA-256 dan tidak pernah disertakan saat kamu mengekspor data JSON.</li>
<li><code>quotes-audio-piano</code>, <code>quotes-audio-noise</code>, <code>quotes-last-track</code>, dan <code>quotes-audio-lock</code>: pengaturan volume dan trek suara terakhir.</li>
<li><code>quotes-blindbox-2027</code>: pilihan kemasan Blind Box Mantra yang kamu buka selama periode acara. Kunci ini hanya ditulis pada 25–31 Desember 2026 WIB.</li>
</ul>

<h3>Statistik kunjungan</h3>
<p>Kami dapat menggunakan layanan analitik ringan seperti Plausible atau Umami untuk menghitung jumlah kunjungan halaman secara agregat tanpa melacak identitas pribadi atau memakai kuki iklan.</p>

<h3>Kendali atas datamu</h3>
<p>Kamu memegang kendali penuh atas seluruh data di peramban ini. Gunakan tombol Export JSON di tab Tentang untuk mencadangkan preferensi serta catatanmu kapan saja, atau hapus data situs melalui pengaturan peramban untuk membersihkan semuanya.</p>
`,

  refund: `
<h3>Status transaksi</h3>
<p>Hingga tanggal berlaku dokumen ini, Quotes Hari Ini belum memproses pembayaran atau langganan berbayar apa pun. Seluruh paket berbayar masih berstatus pratinjau menuju peluncuran Q1 2027.</p>

<h3>Rencana kebijakan pengembalian dana (Q1 2027)</h3>
<ul>
<li>Setelah pembayaran dibuka pada Q1 2027, pelanggan paket Plus dan Supporter dapat mengajukan pengembalian dana penuh dalam waktu 7 hari kalender sejak transaksi pertama.</li>
<li>Pembayaran Founding Patron yang bersifat satu kali dapat dikembalikan dalam jendela 7 hari yang sama selama manfaat pendiri belum diaktifkan.</li>
<li>Perpanjangan otomatis dapat dihentikan kapan saja sebelum siklus tagihan berikutnya berjalan, dan akses tetap aktif hingga akhir periode yang sudah dibayar.</li>
</ul>

<h3>Hubungi kami</h3>
<p>Untuk pertanyaan terkait kerja sama, privasi, maupun rencana keanggotaan, hubungi kami melalui email di <b>haloquoteshariini@gmail.com</b>.</p>
<p class="note">Dokumen ini kami perbarui sebelum peluncuran Q1 2027.</p>
`
};