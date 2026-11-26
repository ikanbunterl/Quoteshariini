/* ============================================================
Quotes Hari Ini — data.js (v6.1)
PRD v6.1: hapus bgImage, waitlist resmi, typo legal diperbaiki,
100 kutipan unik <= 150 karakter, 4 kategori merata.
============================================================ */

const LEGAL_VERSION = "2026-11-26";

const SITE_CONFIG = {
  domain: "quoteshariini.id",
  waitlistUrl: "https://tally.so/r/quoteshariini",
  email: "halo@quoteshariini.id",
  launchLabel: "Q1 2027",
  archiveDays: 30,
  freeBookmarkLimit: 10
};

const PRICING_DATA = [
  {
    id: "gratis",
    name: "Gratis",
    tagline: "Akses harian dasar",
    monthly: 0,
    yearly: 0,
    priceLabel: "Rp 0",
    yearlyLabel: "selamanya",
    status: "active",
    badge: "Paket saat ini",
    benefits: [
      "1 kutipan baru setiap hari",
      "Arsip 30 hari terakhir",
      "Simpan hingga 10 kutipan",
      "Kartu berbagi dengan watermark"
    ]
  },
  {
    id: "plus",
    name: "Plus",
    tagline: "Arsip penuh dan sinkronisasi",
    monthly: 19000,
    yearly: 180000,
    priceLabel: "Rp 19.000/bln",
    yearlyLabel: "Rp 180.000/thn",
    status: "soon",
    badge: "Segera hadir · Q1 2027",
    featured: true,
    benefits: [
      "Akses seluruh arsip tanpa batas waktu",
      "Simpan kutipan dan catatan tanpa batas",
      "Kartu berbagi tanpa watermark",
      "Sinkronisasi lintas perangkat"
    ]
  },
  {
    id: "supporter",
    name: "Supporter",
    tagline: "Dukungan penuh pengembangan",
    monthly: 49000,
    yearly: 480000,
    priceLabel: "Rp 49.000/bln",
    yearlyLabel: "Rp 480.000/thn",
    status: "soon",
    badge: "Segera hadir · Q1 2027",
    benefits: [
      "Semua manfaat paket Plus",
      "Ekspor seluruh catatan ke Markdown",
      "Akses awal fitur baru",
      "Pencantuman nama di halaman kontributor"
    ]
  }
];

const QUOTES_DATA = [
  // Perspektif
  { id: "q001", text: "Tidak semua luka harus diceritakan. Sebagian cukup disimpan sebagai pelajaran.", author: "Irkham", category: "Perspektif", context: "Catatan sore" },
  { id: "q002", text: "Luka tidak selalu hilang. Kita belajar hidup bersamanya.", author: "Maxwell", category: "Perspektif", context: "Refleksi akhir pekan" },
  { id: "q003", text: "Maafkan dirimu yang dulu. Dia melakukan yang terbaik dengan yang dia tahu.", author: "Sinta", category: "Perspektif", context: "Catatan harian" },
  { id: "q004", text: "Bahagia tumbuh dari cara kamu menjalani hari, bukan dari garis akhir.", author: "Redaksi", category: "Perspektif", context: "Obrolan pagi" },
  { id: "q005", text: "Hidupmu tidak perlu menang di mata orang lain. Langkahmu cukup.", author: "Baskara", category: "Perspektif", context: "Jeda siang" },
  { id: "q006", text: "Pikiran yang muncul belum tentu fakta. Biarkan ia lewat tanpa diikuti.", author: "Irkham", category: "Perspektif", context: "Catatan pinggir" },
  { id: "q007", text: "Hari buruk tidak mendefinisikan dirimu. Ia cuaca yang akan berganti.", author: "Maxwell", category: "Perspektif", context: "Sore hari" },
  { id: "q008", text: "Penyesalan bisa jadi guru. Jangan biarkan ia menjadi rumah.", author: "Sinta", category: "Perspektif", context: "Catatan malam" },
  { id: "q009", text: "Ketenangan lahir saat kamu bisa duduk bersama masalah tanpa panik.", author: "Redaksi", category: "Perspektif", context: "Refleksi singkat" },
  { id: "q010", text: "Masa lalu tidak bisa diedit. Cara kamu membacanya masih bisa berubah.", author: "Baskara", category: "Perspektif", context: "Catatan sore" },
  { id: "q011", text: "Berhenti sejenak bisa menjadi cara paling jujur untuk melanjutkan.", author: "Irkham", category: "Perspektif", context: "Jeda sore" },
  { id: "q012", text: "Tidak semua hal perlu kamu kendalikan. Sebagian cukup dilepas dengan sadar.", author: "Maxwell", category: "Perspektif", context: "Catatan harian" },
  { id: "q013", text: "Rapuh tidak melawan kuat. Ia tanda kamu masih berusaha.", author: "Sinta", category: "Perspektif", context: "Obrolan sore" },
  { id: "q014", text: "Kesalahan adalah tanda kamu sedang belajar, bukan bukti kamu buruk.", author: "Redaksi", category: "Perspektif", context: "Catatan kerja" },
  { id: "q015", text: "Cemas sering bicara dengan suara yakin. Itu tidak berarti ia benar.", author: "Baskara", category: "Perspektif", context: "Catatan pagi" },
  { id: "q016", text: "Kamu boleh berhenti tanpa menjelaskan kepada siapa pun.", author: "Irkham", category: "Perspektif", context: "Catatan singkat" },
  { id: "q017", text: "Pendapat orang tentangmu sering lebih tentang mereka daripada tentangmu.", author: "Maxwell", category: "Perspektif", context: "Refleksi sore" },
  { id: "q018", text: "Hadir tidak selalu berarti produktif. Merasakan apa yang ada sudah cukup.", author: "Sinta", category: "Perspektif", context: "Catatan pagi" },
  { id: "q019", text: "Tidak semua yang tertunda itu gagal. Sebagian sedang menunggu waktu tumbuh.", author: "Redaksi", category: "Perspektif", context: "Catatan sore" },
  { id: "q020", text: "Pertanyaan tidak selalu butuh jawaban. Sebagian hanya perlu ditemani.", author: "Irkham", category: "Perspektif", context: "Catatan malam" },
  { id: "q021", text: "Kamu tidak harus selalu punya penjelasan. Kadang cukup akui apa yang terasa.", author: "Baskara", category: "Perspektif", context: "Catatan singkat" },
  { id: "q022", text: "Sudut pandang baru sering muncul setelah kamu berhenti mempertahankan yang lama.", author: "Maxwell", category: "Perspektif", context: "Refleksi sore" },
  { id: "q023", text: "Tidak semua jarak berarti menjauh. Kadang ia memberi ruang untuk melihat.", author: "Sinta", category: "Perspektif", context: "Obrolan sore" },
  { id: "q024", text: "Hal sederhana bisa menjadi pegangan saat dunia terasa terlalu cepat.", author: "Redaksi", category: "Perspektif", context: "Catatan pagi" },
  { id: "q025", text: "Kamu boleh berubah tanpa meminta izin pada versi dirimu yang dulu.", author: "Irkham", category: "Perspektif", context: "Catatan harian" },

  // Malam
  { id: "q026", text: "Malam tidak harus kamu isi jawaban. Cukup napas yang melambat.", author: "Baskara", category: "Malam", context: "Catatan larut malam" },
  { id: "q027", text: "Besok belum terjadi. Jangan habiskan malam ini untuk menderita di sana.", author: "Maxwell", category: "Malam", context: "Sebelum tidur" },
  { id: "q028", text: "Kepalamu tidak perlu menampung semua skenario yang belum terjadi.", author: "Sinta", category: "Malam", context: "Jam 2 pagi" },
  { id: "q029", text: "Tarik napas. Tidak semua harus selesai sebelum tidur.", author: "Redaksi", category: "Malam", context: "Catatan malam" },
  { id: "q030", text: "Fajar selalu datang, meski terasa lambat.", author: "Irkham", category: "Malam", context: "Menjelang pagi" },
  { id: "q031", text: "Malam ini hanya meminta kamu berhenti sebentar.", author: "Baskara", category: "Malam", context: "Catatan larut malam" },
  { id: "q032", text: "Jika sulit tidur, kecilkan tugasmu: bernapas, berbaring, bertahan.", author: "Maxwell", category: "Malam", context: "Sebelum tidur" },
  { id: "q033", text: "Pikiran berisik tidak harus dipercaya. Ia perlu ditenangkan.", author: "Sinta", category: "Malam", context: "Catatan malam" },
  { id: "q034", text: "Tuliskan yang berisik di kepalamu. Pikiran mereda setelah punya tempat.", author: "Redaksi", category: "Malam", context: "Catatan meja" },
  { id: "q035", text: "Gelisah sering kali hanya tubuh yang meminta perhatian.", author: "Irkham", category: "Malam", context: "Catatan singkat" },
  { id: "q036", text: "Letakkan hari ini. Besok punya bebannya sendiri.", author: "Baskara", category: "Malam", context: "Sebelum tidur" },
  { id: "q037", text: "Kamu tidak sendirian. Di jam sepi ini, ada yang juga sedang berjuang.", author: "Maxwell", category: "Malam", context: "Jam sepi" },
  { id: "q038", text: "Tidur adalah cara mengembalikan dirimu, bukan pelarian.", author: "Sinta", category: "Malam", context: "Catatan malam" },
  { id: "q039", text: "Sebagian yang berantakan bisa menunggu pagi.", author: "Redaksi", category: "Malam", context: "Menjelang pagi" },
  { id: "q040", text: "Alihkan fokus ke satu hal yang bisa disentuh: napas, meja, lantai.", author: "Irkham", category: "Malam", context: "Catatan singkat" },
  { id: "q041", text: "Masa depan tidak perlu dipecahkan malam ini.", author: "Baskara", category: "Malam", context: "Catatan larut malam" },
  { id: "q042", text: "Saat tubuh takut pada yang belum terjadi, ingatkan: detik ini kamu aman.", author: "Maxwell", category: "Malam", context: "Catatan malam" },
  { id: "q043", text: "Berhenti menonton film yang sama. Masa lalu tidak bisa kamu putar ulang.", author: "Sinta", category: "Malam", context: "Refleksi malam" },
  { id: "q044", text: "Malam adalah jeda agar pikiran bernapas, bukan waktu menyelesaikan semua.", author: "Redaksi", category: "Malam", context: "Catatan malam" },
  { id: "q045", text: "Cukup lewati malam ini dengan lembut.", author: "Irkham", category: "Malam", context: "Sebelum tidur" },
  { id: "q046", text: "Lampu yang redup boleh menjadi tanda bahwa kamu boleh melambat.", author: "Baskara", category: "Malam", context: "Catatan larut malam" },
  { id: "q047", text: "Sunyi tidak selalu kosong. Kadang ia memberi ruang bagi napas.", author: "Maxwell", category: "Malam", context: "Jam sepi" },
  { id: "q048", text: "Simpan sebagian pertanyaanmu untuk pagi yang lebih terang.", author: "Sinta", category: "Malam", context: "Menjelang pagi" },
  { id: "q049", text: "Malam menjaga hal-hal yang terlalu berat untuk dipikul siang.", author: "Redaksi", category: "Malam", context: "Catatan malam" },
  { id: "q050", text: "Jika tidur belum datang, temani tubuhmu dengan sabar.", author: "Irkham", category: "Malam", context: "Sebelum tidur" },

  // Kerja
  { id: "q051", text: "Ukur produktivitas dari makna yang kamu kerjakan, bukan sekadar jumlah selesai.", author: "Maxwell", category: "Kerja", context: "Catatan kerja" },
  { id: "q052", text: "Istirahat menyiapkan tenaga untuk hari esok.", author: "Sinta", category: "Kerja", context: "Jeda siang" },
  { id: "q053", text: "Menunggu motivasi sering kalah cepat dari langkah kecil. Mulai saja dulu.", author: "Redaksi", category: "Kerja", context: "Pagi hari" },
  { id: "q054", text: "Versi pertama tidak harus bagus. Ia hanya harus ada.", author: "Irkham", category: "Kerja", context: "Catatan proyek" },
  { id: "q055", text: "Konsistensi berarti kembali setelah hari berantakan, bukan sempurna tiap hari.", author: "Baskara", category: "Kerja", context: "Catatan kerja" },
  { id: "q056", text: "Langkah kecil yang konsisten mengalahkan rencana besar yang tidak dimulai.", author: "Maxwell", category: "Kerja", context: "Catatan pagi" },
  { id: "q057", text: "Fokus adalah memilih satu hal dan setia sebentar.", author: "Sinta", category: "Kerja", context: "Jeda siang" },
  { id: "q058", text: "Energi yang habis adalah data bahwa kamu perlu mengisi ulang.", author: "Redaksi", category: "Kerja", context: "Catatan sore" },
  { id: "q059", text: "Kerja keras tanpa pemulihan perlahan membuatmu kehilangan diri.", author: "Irkham", category: "Kerja", context: "Catatan kerja" },
  { id: "q060", text: "Target yang menggerus kesehatan perlu ditinjau ulang.", author: "Baskara", category: "Kerja", context: "Refleksi kerja" },
  { id: "q061", text: "Nilaimu tidak dihitung dari output hari ini. Kamu bukan mesin produksi.", author: "Maxwell", category: "Kerja", context: "Catatan sore" },
  { id: "q062", text: "Bangkit tidak harus megah. Bangun, mandi, coba lagi.", author: "Sinta", category: "Kerja", context: "Pagi hari" },
  { id: "q063", text: "Keraguan boleh ikut, tetapi jangan biarkan ia menyetir.", author: "Redaksi", category: "Kerja", context: "Catatan singkat" },
  { id: "q064", text: "Jangan menunggu semangat. Bangun sistem yang tetap berjalan tanpanya.", author: "Irkham", category: "Kerja", context: "Catatan kerja" },
  { id: "q065", text: "Mulai dari nol tidak membuatmu kosong. Kamu membawa pelajaran yang tak terlihat.", author: "Baskara", category: "Kerja", context: "Catatan proyek" },
  { id: "q066", text: "Keberanian sering lahir setelah kamu berkata 'ya'.", author: "Maxwell", category: "Kerja", context: "Catatan pagi" },
  { id: "q067", text: "Arah yang tepat lebih penting daripada tergesa-gesa.", author: "Sinta", category: "Kerja", context: "Jeda siang" },
  { id: "q068", text: "Libur adalah bagian dari strategi bertahan.", author: "Redaksi", category: "Kerja", context: "Akhir pekan" },
  { id: "q069", text: "Gagal sekali tidak membuatmu pecundang. Berhenti mencoba layak ditinjau.", author: "Irkham", category: "Kerja", context: "Catatan kerja" },
  { id: "q070", text: "Kamu tidak terlambat. Kamu berjalan di waktumu sendiri.", author: "Baskara", category: "Kerja", context: "Catatan sore" },
  { id: "q071", text: "Selesaikan satu hal kecil sebelum menambah daftar baru.", author: "Maxwell", category: "Kerja", context: "Catatan kerja" },
  { id: "q072", text: "Rencana sederhana yang dijalankan mengalahkan rencana sempurna yang disimpan.", author: "Sinta", category: "Kerja", context: "Catatan proyek" },
  { id: "q073", text: "Ukur kemajuan dari arah, bukan dari kecepatan.", author: "Redaksi", category: "Kerja", context: "Jeda siang" },
  { id: "q074", text: "Istirahat yang direncanakan menjaga ritme kerja lebih lama.", author: "Irkham", category: "Kerja", context: "Akhir pekan" },
  { id: "q075", text: "Pekerjaan yang baik butuh batas agar kamu tetap utuh.", author: "Baskara", category: "Kerja", context: "Refleksi kerja" },

  // Relasi
  { id: "q076", text: "Rindu itu aneh. Datang tanpa permisi, pergi tanpa pamit.", author: "Maxwell", category: "Relasi", context: "Catatan hati" },
  { id: "q077", text: "Rumah bisa berupa seseorang yang membuatmu merasa aman.", author: "Sinta", category: "Relasi", context: "Obrolan sore" },
  { id: "q078", text: "Perpisahan tidak selalu tentang cinta yang hilang. Dua orang bisa tumbuh ke arah berbeda.", author: "Redaksi", category: "Relasi", context: "Catatan pribadi" },
  { id: "q079", text: "Cinta yang sehat tidak membuatmu kehilangan diri sendiri.", author: "Irkham", category: "Relasi", context: "Catatan hati" },
  { id: "q080", text: "Beberapa orang datang untuk menemani. Lebih sedikit yang tinggal.", author: "Baskara", category: "Relasi", context: "Obrolan sore" },
  { id: "q081", text: "Tidak semua hubungan harus bertahan selamanya. Beberapa cukup indah untuk dikenang.", author: "Maxwell", category: "Relasi", context: "Catatan pribadi" },
  { id: "q082", text: "Kamu layak mendapat cinta yang tidak membuatmu ragu.", author: "Sinta", category: "Relasi", context: "Catatan hati" },
  { id: "q083", text: "Rindu tidak selalu menjadi alasan untuk kembali.", author: "Redaksi", category: "Relasi", context: "Catatan singkat" },
  { id: "q084", text: "Jangan membuat rumah di hati seseorang yang hanya singgah saat bosan.", author: "Irkham", category: "Relasi", context: "Catatan pribadi" },
  { id: "q085", text: "Kenangan kadang datang hanya untuk dilepas, bukan untuk kembali.", author: "Baskara", category: "Relasi", context: "Obrolan sore" },
  { id: "q086", text: "Melepas berarti berhenti menyakiti diri dengan harapan yang sama.", author: "Maxwell", category: "Relasi", context: "Catatan hati" },
  { id: "q087", text: "Kembalinya seseorang perlu dibuktikan oleh tindakan.", author: "Sinta", category: "Relasi", context: "Catatan pribadi" },
  { id: "q088", text: "Move on boleh pelan, asal tidak kembali ke tempat yang sama.", author: "Redaksi", category: "Relasi", context: "Catatan singkat" },
  { id: "q089", text: "Harapan boleh ada. Jangan menunggu di pintu yang sudah lama tertutup.", author: "Irkham", category: "Relasi", context: "Catatan hati" },
  { id: "q090", text: "Terus melihat hidupnya hanya memperlambat luka menutup.", author: "Baskara", category: "Relasi", context: "Catatan pribadi" },
  { id: "q091", text: "Akhir yang jujur lebih baik daripada bertahan karena takut sendirian.", author: "Maxwell", category: "Relasi", context: "Obrolan sore" },
  { id: "q092", text: "Rasa yang tersisa adalah bukti kamu pernah mencintai sungguh-sungguh.", author: "Sinta", category: "Relasi", context: "Catatan hati" },
  { id: "q093", text: "Kamu tidak kekurangan hanya karena seseorang tidak memilihmu.", author: "Redaksi", category: "Relasi", context: "Catatan singkat" },
  { id: "q094", text: "Sering yang paling dibutuhkan adalah telinga yang mendengarkan tanpa menghakimi.", author: "Irkham", category: "Relasi", context: "Obrolan sore" },
  { id: "q095", text: "Berdamai berarti berhenti membiarkan luka memimpin hidupmu.", author: "Baskara", category: "Relasi", context: "Catatan hati" },
  { id: "q096", text: "Hubungan yang baik memberi ruang, bukan menghapus batas.", author: "Maxwell", category: "Relasi", context: "Catatan pribadi" },
  { id: "q097", text: "Kehadiran sederhana sering lebih berharga daripada kata-kata besar.", author: "Sinta", category: "Relasi", context: "Obrolan sore" },
  { id: "q098", text: "Jangan mengukur dirimu dari seberapa lama seseorang bertahan.", author: "Redaksi", category: "Relasi", context: "Catatan singkat" },
  { id: "q099", text: "Percaya dibangun dari tindakan kecil yang berulang.", author: "Irkham", category: "Relasi", context: "Catatan hati" },
  { id: "q100", text: "Melepaskan juga bentuk menjaga diri.", author: "Baskara", category: "Relasi", context: "Catatan pribadi" }
];

const CONTRIBUTOR_DATA = [
  { name: "Irkham", role: "Founder & Frontend Lead", focus: "Konsep & arsitektur", handle: "@irkham", accent: "#8a5a3b" },
  { name: "Baskara", role: "Frontend Developer", focus: "UI/UX & interaksi", handle: "@baskara", accent: "#6f8fa8" },
  { name: "Maxwell", role: "Architecture & Security", focus: "Struktur data & privasi", handle: "@maxwell", accent: "#7d7f8a" },
  { name: "Sinta", role: "QA Tester", focus: "Testing & feedback", handle: "@sinta", accent: "#b07a86" }
];

const LEGAL_CONTENT = {
  effectiveDate: "26 November 2026",
  nextReview: "Q1 2027",
  tentang: `<h3>Kenapa Quotes Hari Ini Ada</h3><p>Quotes Hari Ini adalah ruang kecil untuk memperlambat hari. Satu kutipan baru terbit setiap pukul 00.00 WIB, tanpa feed dan tanpa infinite scroll.</p><h3>Cara Kerja</h3><p>Kutipan dipilih secara deterministik di perangkat kamu berdasarkan tanggal WIB, sehingga kutipan untuk tanggal yang sama selalu konsisten. Tidak ada server yang menyimpan pilihan harian.</p><h3>Tim Redaksi</h3><div class="contrib-grid"></div><h3>Kontak</h3><p>Pertanyaan dan kerja sama: <b>halo@quoteshariini.id</b>.</p>`,
  tos: `<h3>Sifat Layanan</h3><p>Quotes Hari Ini disediakan <b>"sebagaimana adanya"</b> (<i>as-is</i>) dan <b>"sebagaimana tersedia"</b> (<i>as-available</i>). Kami tidak menjamin layanan akan selalu bebas gangguan.</p><h3>Lisensi Penggunaan & Atribusi</h3><p>Kamu boleh <b>membaca, menyimpan, menyalin, dan membagikan</b> kutipan maupun kartu berbagi untuk keperluan <b>pribadi atau non-komersial</b>, dengan syarat:</p><ul><li>Cantumkan atribusi ke <b>quoteshariini.id</b> saat membagikan ke publik.</li><li>Jangan mengubah makna kutipan secara menyesatkan.</li></ul><p><b>Dilarang</b>: penggunaan komersial massal tanpa izin tertulis.</p><h3>Penggunaan Wajar & Larangan</h3><p>Kamu sepakat untuk <b>tidak</b>:</p><ul><li>Melakukan <i>scraping</i> agresif atau otomatis.</li><li>Mengganggu teknis layanan.</li><li>Memanipulasi pembatasan fitur.</li></ul><h3>Keanggotaan & Perubahan Ketentuan</h3><p>Mekanisme keanggotaan berbayar akan diatur lebih lanjut saat peluncuran <b>Q1 2027</b>.</p>`,
  privacy: `<h3>Prinsip Dasar</h3><p>Kami merancang Quotes Hari Ini dengan prinsip <b>lokal dulu, server belakangan</b>.</p><h3>Data yang Tinggal di Perangkat (localStorage)</h3><ul><li><code>quotes-theme</code> — preferensi tema terang/gelap.</li><li><code>quotes-bookmarks</code> — daftar tanggal kutipan yang disimpan.</li><li><code>quotes-notes</code> — catatan margin pribadi. <b>Ini data paling sensitif.</b></li><li><code>quotes-streak</code> — jumlah hari berturut-turut dan status toleransi mingguan.</li><li><code>quotes-auth-users</code> — daftar akun lokal, termasuk paket dan status trial.</li><li><code>quotes-auth-session</code> — objek sesi autentikasi pengguna.</li><li><code>quotes-audio-piano</code>, <code>quotes-audio-noise</code>, <code>quotes-last-track</code>, <code>quotes-audio-lock</code> — preferensi soundscape.</li></ul><h3>Analitik & Telemetri</h3><p>Pada versi produksi, kami mungkin mengaktifkan <b>Plausible</b> atau <b>Umami</b>. Event agregat tanpa identitas pribadi.</p><h3>Kontrol & Penghapusan Data</h3><p>Kamu dapat menghapus seluruh data lokal kapan saja melalui pengaturan peramban. Pertanyaan privasi: <b>halo@quoteshariini.id</b>.</p>`,
  refund: `<h3>Status Saat Ini</h3><p>Per tanggal efektif dokumen ini, <b>belum ada transaksi berbayar</b> di Quotes Hari Ini.</p><h3>Kebijakan Refund (Rencana Q1 2027)</h3><ul><li><b>Jendela 7×24 jam</b> — refund penuh dalam 7 hari.</li><li><b>Perpanjangan otomatis</b> — dapat dibatalkan kapan saja.</li><li><b>Perubahan harga</b> — harga yang sudah dibayar tidak naik di tengah periode.</li></ul><h3>Hubungi Kami</h3><p>Untuk pertanyaan refund: <b>halo@quoteshariini.id</b>.</p><p class="note">Dokumen ini akan diperbarui sebelum peluncuran Q1 2027.</p>`
};