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
  // Perspektif (q001 - q030)
  { id: "q001", text: "Ada hal-hal yang memang lebih utuh kalau disimpan sendiri, bukan karena pahit, tapi karena tidak semua orang perlu tahu.", author: "Irkham", category: "Perspektif", context: "Catatan sore" },
  { id: "q002", text: "Beberapa kehilangan tidak benar-benar sembuh; kita hanya terbiasa berjalan sambil membawanya.", author: "Baskara", category: "Perspektif", context: "Refleksi akhir pekan" },
  { id: "q003", text: "Jangan terlalu keras menghakimi dirimu yang kemarin. Waktu itu, ia cuma punya bekal seadanya.", author: "Sinta", category: "Perspektif", context: "Catatan harian" },
  { id: "q004", text: "Kita sering sibuk mengejar garis akhir sampai lupa bahwa hari ini juga bagian dari hidup.", author: "Redaksi", category: "Perspektif", context: "Kopi pagi" },
  { id: "q005", text: "Tidak ada piala untuk hidup yang paling terlihat sibuk. Pelan-pelan saja.", author: "Maxwell", category: "Perspektif", context: "Jeda siang" },
  { id: "q006", text: "Isi kepala sering kali cuma gema ketakutan, bukan ramalan masa depan.", author: "Irkham", category: "Perspektif", context: "Catatan pinggir" },
  { id: "q007", text: "Hari yang berantakan cuma satu halaman, bukan keseluruhan buku.", author: "Sinta", category: "Perspektif", context: "Sore hari" },
  { id: "q008", text: "Menoleh ke belakang sesekali itu wajar, asal kakimu tetap melangkah ke depan.", author: "Redaksi", category: "Perspektif", context: "Di perjalanan pulang" },
  { id: "q009", text: "Tenang bukan berarti masalahnya hilang, melainkan kamu berhenti panik saat menatapnya.", author: "Baskara", category: "Perspektif", context: "Refleksi singkat" },
  { id: "q010", text: "Kejadiannya memang sudah lewat, tapi makna yang kamu tempelkan padanya masih bisa diganti.", author: "Maxwell", category: "Perspektif", context: "Catatan sore" },
  { id: "q011", text: "Berhenti sebentar bukan berarti menyerah; kadang kita cuma butuh mengambil napas sebelum jalan lagi.", author: "Irkham", category: "Perspektif", context: "Jeda sore" },
  { id: "q012", text: "Tangan kita terlalu kecil untuk menggenggam semua kemungkinan. Lepas sebagian.", author: "Baskara", category: "Perspektif", context: "Catatan harian" },
  { id: "q013", text: "Mengaku sedang tidak baik-baik saja butuh nyali yang jauh lebih besar daripada pura-pura tegar.", author: "Sinta", category: "Perspektif", context: "Obrolan sore" },
  { id: "q014", text: "Salah langkah itu biasa. Yang melelahkan adalah terus-menerus menyalahkan diri sendiri setelahnya.", author: "Redaksi", category: "Perspektif", context: "Catatan meja" },
  { id: "q015", text: "Rasa cemas pandai sekali menyamar menjadi logika.", author: "Maxwell", category: "Perspektif", context: "Catatan pagi" },
  { id: "q016", text: "Kamu tidak berutang penjelasan kepada siapa pun atas keputusanmu untuk mundur.", author: "Irkham", category: "Perspektif", context: "Catatan singkat" },
  { id: "q017", text: "Cara orang menilaimu sering kali hanyalah cermin dari kacamata yang mereka pakai.", author: "Redaksi", category: "Perspektif", context: "Refleksi sore" },
  { id: "q018", text: "Duduk diam menikmati secangkir teh hangat tanpa melakukan apa-apa juga bentuk merawat diri.", author: "Sinta", category: "Perspektif", context: "Minggu pagi" },
  { id: "q019", text: "Yang datang terlambat sering kali justru tiba di saat kita sudah cukup siap menerimanya.", author: "Baskara", category: "Perspektif", context: "Hujan sore" },
  { id: "q020", text: "Ada pertanyaan yang memang tidak diciptakan untuk dijawab hari ini, cukup dijalani.", author: "Irkham", category: "Perspektif", context: "Catatan malam" },
  { id: "q021", text: "Kadang kita cuma sedang sedih, tanpa alasan puitis di baliknya. Dan itu wajar.", author: "Sinta", category: "Perspektif", context: "Catatan singkat" },
  { id: "q022", text: "Kamu baru bisa melihat peta dengan jelas setelah turun dari keramaian.", author: "Maxwell", category: "Perspektif", context: "Refleksi sore" },
  { id: "q023", text: "Mundur dua langkah sering kali satu-satunya cara agar kita bisa melihat gambar secara utuh.", author: "Irkham", category: "Perspektif", context: "Obrolan sore" },
  { id: "q024", text: "Saat dunia terasa terlalu bising, pulanglah ke hal-hal kecil yang familier.", author: "Redaksi", category: "Perspektif", context: "Catatan pagi" },
  { id: "q025", text: "Tumbuh dewasa berarti berani mengecewakan ekspektasi orang yang hanya mengenal versi lamamu.", author: "Maxwell", category: "Perspektif", context: "Catatan harian" },
  { id: "q026", text: "Kita sering khawatir tentang hal-hal yang lima tahun lagi bahkan tidak akan kita ingat.", author: "Baskara", category: "Perspektif", context: "Di perjalanan pulang" },
  { id: "q027", text: "Tidak semua pintu yang tertutup perlu didobrak. Barangkali di baliknya memang bukan ruanganmu.", author: "Sinta", category: "Perspektif", context: "Catatan sore" },
  { id: "q028", text: "Kebaikan yang paling tulus biasanya tidak pernah sempat diceritakan ke mana-mana.", author: "Irkham", category: "Perspektif", context: "Catatan pinggir" },
  { id: "q029", text: "Belajarlah membedakan antara firasat dan ketakutan yang dibesar-besarkan.", author: "Maxwell", category: "Perspektif", context: "Kopi pagi" },
  { id: "q030", text: "Hidup terasa jauh lebih ringan begitu kita berhenti merasa harus punya opini tentang segalanya.", author: "Redaksi", category: "Perspektif", context: "Refleksi akhir pekan" },

  // Malam (q031 - q060)
  { id: "q031", text: "Malam tidak menuntutmu menyelesaikan apa-apa. Cukup pejamkan mata.", author: "Baskara", category: "Malam", context: "Catatan larut malam" },
  { id: "q032", text: "Besok belum tiba; jangan pinjam cemasnya untuk merusak malam ini.", author: "Maxwell", category: "Malam", context: "Sebelum tidur" },
  { id: "q033", text: "Jam dua pagi memang waktu favorit bagi ingatan-ingatan yang seharusnya sudah dikubur.", author: "Sinta", category: "Malam", context: "Jam 2 pagi" },
  { id: "q034", text: "Tarik napas pelan. Dunia tidak akan runtuh kalau sisa pekerjaanmu ditunda sampai besok pagi.", author: "Redaksi", category: "Malam", context: "Catatan malam" },
  { id: "q035", text: "Segelap apa pun malamnya, pagi tidak pernah ingkar janji.", author: "Irkham", category: "Malam", context: "Menjelang pagi" },
  { id: "q036", text: "Lampu kamar sudah dimatikan, giliran isi kepalamu yang perlu diistirahatkan.", author: "Sinta", category: "Malam", context: "Sebelum tidur" },
  { id: "q037", text: "Kalau malam ini terasa berat, kecilkan targetmu: cukup bernapas dan lewati sampai pagi.", author: "Maxwell", category: "Malam", context: "Jam sepi" },
  { id: "q038", text: "Pikiran yang berisik di tengah malam jarang sekali membawa solusi yang jernih.", author: "Irkham", category: "Malam", context: "Catatan malam" },
  { id: "q039", text: "Tumpahkan isi kepalamu ke kertas sebelum tidur; pikiran biasanya lebih tenang setelah punya tempat singgah.", author: "Redaksi", category: "Malam", context: "Catatan meja" },
  { id: "q040", text: "Gelisah larut malam sering kali cuma tanda bahwa tubuhmu sudah kelelahan tapi lupa cara berhenti.", author: "Baskara", category: "Malam", context: "Catatan larut malam" },
  { id: "q041", text: "Taruh dulu semua urusan hari ini di luar pintu kamar. Besok pagi baru pungut lagi yang perlu.", author: "Sinta", category: "Malam", context: "Sebelum tidur" },
  { id: "q042", text: "Di balik jendela-jendela yang gelap di luar sana, selalu ada orang lain yang juga sedang susah tidur.", author: "Baskara", category: "Malam", context: "Jam sepi" },
  { id: "q043", text: "Tidur bukan tanda kamu lari dari kenyataan, melainkan cara menyiapkan tenaga untuk menghadapinya.", author: "Redaksi", category: "Malam", context: "Catatan malam" },
  { id: "q044", text: "Biarkan yang berantakan tetap berantakan malam ini. Pagi selalu punya cara untuk merapikannya.", author: "Irkham", category: "Malam", context: "Menjelang pagi" },
  { id: "q045", text: "Saat pikiran mulai melantur jauh, sentuh bantal di sebelahmu dan sadari bahwa detik ini kamu baik-baik saja.", author: "Sinta", category: "Malam", context: "Sebelum memejamkan mata" },
  { id: "q046", text: "Tidak ada masalah besar yang berhasil dipecahkan hanya dengan menatap langit-langit kamar sampai subuh.", author: "Maxwell", category: "Malam", context: "Catatan larut malam" },
  { id: "q047", text: "Ketakutan di malam hari selalu terlihat dua kali lebih besar daripada ukuran aslinya.", author: "Irkham", category: "Malam", context: "Catatan malam" },
  { id: "q048", text: "Berhentilah memutar ulang percakapan yang sudah selesai. Kamu tidak bisa mengedit skenario kemarin.", author: "Maxwell", category: "Malam", context: "Refleksi malam" },
  { id: "q049", text: "Malam diciptakan sebagai jeda, bukan ruang sidang untuk mengadili kesalahanmu seharian.", author: "Baskara", category: "Malam", context: "Catatan malam" },
  { id: "q050", text: "Kamu sudah bertahan melewati hari ini. Itu saja sudah cukup.", author: "Sinta", category: "Malam", context: "Sebelum tidur" },
  { id: "q051", text: "Jalanan di luar sudah sepi; tidak ada alasan bagi pikiranmu untuk terus berlari.", author: "Redaksi", category: "Malam", context: "Catatan larut malam" },
  { id: "q052", text: "Sunyi malam bukan untuk ditakuti, ia cuma ruang kosong agar kamu bisa mendengar dirimu sendiri.", author: "Baskara", category: "Malam", context: "Jam sepi" },
  { id: "q053", text: "Simpan dulu pertanyaannya. Jawaban yang waras biasanya baru muncul setelah kopi pagi.", author: "Maxwell", category: "Malam", context: "Menjelang pagi" },
  { id: "q054", text: "Ada hal-hal yang memang terasa terlalu berat jika dipikirkan sendirian di bawah lampu temaram.", author: "Irkham", category: "Malam", context: "Catatan malam" },
  { id: "q055", text: "Jika kantuk belum juga datang, jangan dipaksa. Temani saja dirimu dengan sabar.", author: "Sinta", category: "Malam", context: "Sebelum tidur" },
  { id: "q056", text: "Hujan tengah malam selalu punya cara yang aneh untuk membuat kenangan lama terdengar lebih jujur.", author: "Baskara", category: "Malam", context: "Hujan malam" },
  { id: "q057", text: "Matikan layar ponselmu. Cahaya biru itu hanya memperpanjang hari yang seharusnya sudah tutup buku.", author: "Maxwell", category: "Malam", context: "Sebelum tidur" },
  { id: "q058", text: "Di jam-jam sepi seperti ini, kejujuran paling mentah biasanya muncul tanpa diundang.", author: "Irkham", category: "Malam", context: "Jam 2 pagi" },
  { id: "q059", text: "Jangan mengambil keputusan besar saat lelah, lapar, atau lewat tengah malam.", author: "Redaksi", category: "Malam", context: "Catatan pinggir" },
  { id: "q060", text: "Semoga lelahmu hari ini luruh bersama dinginnya udara menjelang subuh.", author: "Sinta", category: "Malam", context: "Jelang subuh" },

  // Kerja (q061 - q090)
  { id: "q061", text: "Sibuk seharian belum tentu berarti maju; pastikan kamu tidak cuma berlari di tempat.", author: "Maxwell", category: "Kerja", context: "Catatan kerja" },
  { id: "q062", text: "Istirahat bukan hadiah setelah semua selesai, melainkan syarat agar kamu sanggup menyelesaikannya.", author: "Redaksi", category: "Kerja", context: "Jeda siang" },
  { id: "q063", text: "Kalau menunggu suasana hati membaik, pekerjaan itu tidak akan pernah tersentuh. Mulai lima menit saja dulu.", author: "Irkham", category: "Kerja", context: "Pagi hari" },
  { id: "q064", text: "Draf pertama memang ditakdirkan berantakan. Tugasmu cuma membuatnya ada dulu, baru dirapikan.", author: "Maxwell", category: "Kerja", context: "Catatan proyek" },
  { id: "q065", text: "Konsisten bukan berarti tidak pernah absen, tapi selalu tahu jalan pulang setelah sempat berantakan.", author: "Baskara", category: "Kerja", context: "Catatan kerja" },
  { id: "q066", text: "Rencana yang terlihat biasa saja tapi dikerjakan selalu menang melawan ide brilian yang cuma disimpan di kepala.", author: "Sinta", category: "Kerja", context: "Catatan pagi" },
  { id: "q067", text: "Fokus itu sederhana: berani mengatakan 'nanti dulu' pada seribu hal lain yang menggoda.", author: "Irkham", category: "Kerja", context: "Jeda siang" },
  { id: "q068", text: "Ketika kepala mulai buntu di depan layar, memaksanya terus bekerja hanya akan menghasilkan kesalahan baru.", author: "Redaksi", category: "Kerja", context: "Catatan sore" },
  { id: "q069", text: "Jangan sampai ambisi membuatmu lupa bagaimana rasanya menikmati akhir pekan tanpa rasa bersalah.", author: "Sinta", category: "Kerja", context: "Jumat sore" },
  { id: "q070", text: "Pencapaian yang dibayar dengan kesehatanmu sendiri harganya terlalu mahal.", author: "Baskara", category: "Kerja", context: "Refleksi kerja" },
  { id: "q071", text: "Harga dirimu tidak ditentukan oleh seberapa panjang daftar tugas yang berhasil kamu centang hari ini.", author: "Sinta", category: "Kerja", context: "Catatan sore" },
  { id: "q072", text: "Bangkit dari hari yang buruk tidak perlu pidato panjang. Cuci muka, seduh kopi, mulai lagi dari yang paling mudah.", author: "Maxwell", category: "Kerja", context: "Pagi hari" },
  { id: "q073", text: "Ragu itu wajar datang bertamu, tapi jangan serahkan kursi kemudi kepadanya.", author: "Irkham", category: "Kerja", context: "Catatan singkat" },
  { id: "q074", text: "Semangat itu angin-anginan; kebiasaan baiklah yang membuatmu tetap jalan saat malas melanda.", author: "Maxwell", category: "Kerja", context: "Meja kerja" },
  { id: "q075", text: "Mengulang dari awal bukan berarti kamu kembali ke titik nol. Kali ini kamu mulai dengan pengalaman.", author: "Baskara", category: "Kerja", context: "Catatan proyek" },
  { id: "q076", text: "Rasa percaya diri jarang muncul sebelum kamu melompat; biasanya ia menyusul di tengah jalan.", author: "Redaksi", category: "Kerja", context: "Catatan pagi" },
  { id: "q077", text: "Cepat tapi salah arah hanya akan membawamu tersesat lebih jauh.", author: "Irkham", category: "Kerja", context: "Jeda siang" },
  { id: "q078", text: "Menutup laptop tepat waktu juga bagian dari profesionalisme.", author: "Maxwell", category: "Kerja", context: "Pukul lima sore" },
  { id: "q079", text: "Tersandung satu kali bukan alasan untuk berhenti berjalan, cuma tanda bahwa jalan di depan butuh kehati-hatian.", author: "Baskara", category: "Kerja", context: "Catatan kerja" },
  { id: "q080", text: "Setiap orang punya zona waktunya masing-masing. Kamu tidak tertinggal dari siapa pun.", author: "Sinta", category: "Kerja", context: "Catatan sore" },
  { id: "q081", text: "Bereskan satu hal di depan mata sebelum tanganmu gatal membuka tab baru.", author: "Maxwell", category: "Kerja", context: "Meja kerja" },
  { id: "q082", text: "Perfeksionisme sering kali hanyalah rasa takut gagal yang berdandan rapi.", author: "Irkham", category: "Kerja", context: "Catatan proyek" },
  { id: "q083", text: "Jangan bandingkan babak awalmu dengan babak puncak orang lain.", author: "Redaksi", category: "Kerja", context: "Jeda siang" },
  { id: "q084", text: "Jeda singkat di tengah siang bisa menyelamatkanmu dari kelelahan panjang di penghujung minggu.", author: "Sinta", category: "Kerja", context: "Istirahat siang" },
  { id: "q085", text: "Bekerjalah dengan sungguh-sungguh, tapi ingat bahwa kamu bekerja untuk hidup, bukan sebaliknya.", author: "Redaksi", category: "Kerja", context: "Refleksi kerja" },
  { id: "q086", text: "Keahlian tidak tumbuh dalam semalam; ia lahir dari pengulangan yang membosankan.", author: "Irkham", category: "Kerja", context: "Catatan kerja" },
  { id: "q087", text: "Kalau semua hal dianggap mendesak, artinya tidak ada satu pun yang benar-benar prioritas.", author: "Maxwell", category: "Kerja", context: "Pagi hari" },
  { id: "q088", text: "Catatan kecil yang berantakan jauh lebih berguna daripada ingatan yang terlalu percaya diri.", author: "Sinta", category: "Kerja", context: "Meja kerja" },
  { id: "q089", text: "Jangan takut terlihat bodoh saat bertanya; jauh lebih repot kalau tersesat karena gengsi.", author: "Baskara", category: "Kerja", context: "Obrolan rekan" },
  { id: "q090", text: "Hari Jumat sore ada untuk mengingatkan bahwa meja kerja bukanlah seluruh duniamu.", author: "Redaksi", category: "Kerja", context: "Akhir pekan" },

  // Relasi (q091 - q120)
  { id: "q091", text: "Rindu itu tamu yang tidak sopan; datang seenaknya, lalu betah berlama-lama tanpa diajak bicara.", author: "Baskara", category: "Relasi", context: "Catatan hati" },
  { id: "q092", text: "Rumah pada akhirnya bukan soal alamat, melainkan dengan siapa kamu bisa melepas topeng tanpa takut dihakimi.", author: "Sinta", category: "Relasi", context: "Obrolan sore" },
  { id: "q093", text: "Kadang dua orang berpisah bukan karena benci, melainkan karena tumbuh menjadi manusia yang tujuannya tak lagi searah.", author: "Redaksi", category: "Relasi", context: "Catatan pribadi" },
  { id: "q094", text: "Mencintai seseorang seharusnya membuatmu merasa pulang, bukan membuatmu terus-menerus merasa kurang.", author: "Irkham", category: "Relasi", context: "Catatan hati" },
  { id: "q095", text: "Banyak orang singgah hanya untuk berteduh sebentar, tapi kita sering telanjur menyiapkan meja makan.", author: "Baskara", category: "Relasi", context: "Obrolan sore" },
  { id: "q096", text: "Tidak semua kisah harus berakhir di pelaminan untuk dianggap berhasil. Sebagian hadir cukup untuk mendewasakan.", author: "Maxwell", category: "Relasi", context: "Catatan pribadi" },
  { id: "q097", text: "Perasaan yang tepat tidak akan membuatmu menebak-nebak posisi dirimu setiap hari.", author: "Sinta", category: "Relasi", context: "Catatan hati" },
  { id: "q098", text: "Kangen itu manusiawi, tapi ia bukan alasan yang cukup kuat untuk kembali ke luka yang sama.", author: "Irkham", category: "Relasi", context: "Catatan singkat" },
  { id: "q099", text: "Jangan membangun rumah di hati seseorang yang bahkan tidak pernah berniat membukakan pintu.", author: "Baskara", category: "Relasi", context: "Catatan pribadi" },
  { id: "q100", text: "Kenangan indah memang manis untuk diingat, asal tidak dijadikan alasan untuk berhenti melangkah.", author: "Redaksi", category: "Relasi", context: "Obrolan sore" },
  { id: "q101", text: "Melepas seseorang berarti berhenti menyakiti diri sendiri dengan skenario 'seandainya' yang tidak pernah terjadi.", author: "Maxwell", category: "Relasi", context: "Catatan hati" },
  { id: "q102", text: "Kata maaf mudah diucapkan lewat pesan singkat; perubahan sikaplah yang butuh waktu untuk dibuktikan.", author: "Irkham", category: "Relasi", context: "Catatan pribadi" },
  { id: "q103", text: "Melupakan memang butuh waktu, yang penting kakimu tidak lagi berbalik arah ke pintu yang sama.", author: "Sinta", category: "Relasi", context: "Catatan singkat" },
  { id: "q104", text: "Menunggu seseorang yang sudah jelas pergi hanya akan membuatmu melewatkan orang-orang baik yang datang.", author: "Redaksi", category: "Relasi", context: "Catatan hati" },
  { id: "q105", text: "Terus-menerus mengintip kabarnya sama saja dengan mengorek luka yang baru saja mulai mengering.", author: "Maxwell", category: "Relasi", context: "Catatan pribadi" },
  { id: "q106", text: "Perpisahan yang jujur jauh lebih terhormat daripada bertahan hanya karena takut kesepian.", author: "Irkham", category: "Relasi", context: "Obrolan sore" },
  { id: "q107", text: "Rasa sakit setelah kehilangan adalah bukti bahwa kemarin kamu pernah mencintai dengan sungguh-sungguh.", author: "Baskara", category: "Relasi", context: "Catatan hati" },
  { id: "q108", text: "Ditolak atau ditinggalkan tidak mengurangi nilaimu sedikit pun; kalian cuma tidak cocok.", author: "Maxwell", category: "Relasi", context: "Catatan singkat" },
  { id: "q109", text: "Di tengah hari yang berat, didengarkan tanpa dipotong nasihat adalah bentuk kasih sayang paling mewah.", author: "Sinta", category: "Relasi", context: "Obrolan warung kopi" },
  { id: "q110", text: "Berdamai dengan masa lalu bukan berarti membenarkan lukanya, tapi berhenti membiarkannya menyetir hari ini.", author: "Redaksi", category: "Relasi", context: "Catatan hati" },
  { id: "q111", text: "Kedekatan yang sehat tetap menyisakan ruang agar masing-masing bisa bernapas sebagai individu.", author: "Irkham", category: "Relasi", context: "Catatan pribadi" },
  { id: "q112", text: "Perhatian kecil yang konsisten selalu lebih hangat daripada janji manis yang hanya muncul saat butuh.", author: "Sinta", category: "Relasi", context: "Obrolan sore" },
  { id: "q113", text: "Jangan mengukur kelayakan dirimu dari seberapa lama seseorang sanggup bertahan di sisimu.", author: "Baskara", category: "Relasi", context: "Catatan singkat" },
  { id: "q114", text: "Kepercayaan tumbuh pelan-pelan dari hal-hal kecil yang ditepati, tapi bisa runtuh dalam satu kebohongan.", author: "Irkham", category: "Relasi", context: "Catatan hati" },
  { id: "q115", text: "Pergi meninggalkan yang tidak menghargaimu bukanlah kekalahan, melainkan bentuk menghormati diri sendiri.", author: "Redaksi", category: "Relasi", context: "Catatan pribadi" },
  { id: "q116", text: "Ada orang-orang yang lebih indah dikenang dari jauh daripada dipaksakan untuk kembali dekat.", author: "Baskara", category: "Relasi", context: "Hujan sore" },
  { id: "q117", text: "Komunikasi yang baik bukan soal siapa yang paling pandai berdebat, tapi siapa yang mau mengerti.", author: "Sinta", category: "Relasi", context: "Obrolan sore" },
  { id: "q118", text: "Kesepian yang paling sunyi justru sering terasa saat duduk bersebelahan dengan orang yang tidak lagi sejalan.", author: "Baskara", category: "Relasi", context: "Catatan malam" },
  { id: "q119", text: "Mencintai juga berarti berani menerima kenyataan bahwa ia bukan milik kita selamanya.", author: "Irkham", category: "Relasi", context: "Catatan hati" },
  { id: "q120", text: "Pada akhirnya, kita hanya ingin bersama seseorang yang membuat hari biasa terasa layak dirayakan.", author: "Sinta", category: "Relasi", context: "Akhir pekan" }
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
