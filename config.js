/* ============================================================
Quotes Hari Ini — config.js (v7.0)
Pecahan dari data.js: hanya konstanta konfigurasi situs, paket
keanggotaan, dan profil kontributor. Kutipan pindah ke quotes.json,
naskah legal pindah ke legal.js. Berkas ini dimuat paling awal
sehingga modul lain dapat membaca konstanta tanpa urutan bergantung.
============================================================ */

const SITE_CONFIG = {
  domain: "quoteshariini.id",
  waitlistUrl: "https://tally.so/r/quoteshariini",
  email: "haloquoteshariini@gmail.com",
  archiveDays: 30,
  freeBookmarkLimit: 10,
  /* Satu sumber kategori untuk filter acak, validasi, dan selfTest. */
  categories: ["Overthinking", "Jam2Pagi", "HustlePelan", "SatuFrekuensi"]
};

const PRICING_DATA = [
  {
    id: "gratis",
    name: "Gratis",
    tagline: "Akses harian dasar",
    monthly: 0,
    priceLabel: "Rp 0",
    yearlyLabel: "selamanya",
    status: "active",
    badge: "Paket saat ini",
    benefits: [
      "1 kutipan baru setiap hari",
      "Arsip 30 hari terakhir",
      "Simpan hingga 10 kutipan",
      "Kartu berbagi dengan watermark",
      "Avatar Api Streak tingkat Bara Awal"
    ]
  },
  {
    id: "plus",
    name: "Plus",
    tagline: "Arsip penuh dan sinkronisasi",
    monthly: 19000,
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
  },
  {
    id: "patron",
    name: "Founding Patron",
    tagline: "Sekali bayar · akses awal pendiri",
    monthly: 0,
    priceLabel: "Rp 199.000 / $10 USD",
    yearlyLabel: "sekali bayar",
    status: "soon",
    badge: "Segera hadir · Q1 2027",
    benefits: [
      "Semua manfaat paket Supporter",
      "Lencana api eksklusif pendiri di Avatar Streak",
      "Pencantuman khusus di dinding kontributor",
      "Akses awal seumur hidup tanpa langganan bulanan"
    ]
  }
];

/* Profil kontributor tetap. Nama harus sama persis dengan nilai author
di quotes.json agar indeks Map per penulis cocok. Kontributor pembaca
dan tokoh publik tidak ditulis di sini; app.js menyarinya langsung dari
quotes.json berdasarkan contributorType.

avatarPattern menentukan pola SVG geometris yang digambar app.js saat
avatarUrl kosong. signatureQuoteId wajib menunjuk id yang ada di
quotes.json; kartu kontributor menampilkannya dan klik membuka kutipan
tersebut di layar utama. */
const CONTRIBUTOR_DATA = [
  {
    name: "Irkham",
    role: "Founder & Frontend Lead",
    focus: "Konsep & arsitektur",
    handle: "@irkham",
    url: "https://github.com/ikanbunterl",
    accent: "#8a5a3b",
    contributorType: "core",
    avatarUrl: "",
    avatarPattern: "orbit",
    signatureQuoteId: "q001"
  },
  {
    name: "Baskara",
    role: "Frontend Developer",
    focus: "UI/UX & interaksi",
    handle: "@baskara",
    url: "",
    accent: "#6f8fa8",
    contributorType: "core",
    avatarUrl: "",
    avatarPattern: "waves",
    signatureQuoteId: "q002"
  },
  {
    name: "Maxwell",
    role: "Architecture & Security",
    focus: "Struktur data & privasi",
    handle: "@maxwell",
    url: "",
    accent: "#7d7f8a",
    contributorType: "core",
    avatarUrl: "",
    avatarPattern: "grid",
    signatureQuoteId: "q003"
  },
  {
    name: "Sinta",
    role: "QA Tester",
    focus: "Testing & feedback",
    handle: "@sinta",
    url: "",
    accent: "#b07a86",
    contributorType: "core",
    avatarUrl: "",
    avatarPattern: "petals",
    signatureQuoteId: "q004"
  },
  {
    name: "Tim Quotes Hari Ini",
    role: "Pengembang & Kurator",
    focus: "Kurasi kutipan & pengembangan situs",
    handle: "@quoteshariini",
    url: "https://www.instagram.com/haloquoteshariini/",
    accent: "#d4af37",
    contributorType: "editorial",
    avatarUrl: "",
    avatarPattern: "spark",
    signatureQuoteId: null
  }
];