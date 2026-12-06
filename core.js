// Quotes Hari Ini — core.js
// Konfigurasi situs, naskah legal, mesin streak, dan logika penyimpanan/indeks kutipan.

// Config
const SITE_CONFIG = {
  domain: "quoteshariini.id",
  waitlistUrl: "https://tally.so/r/quoteshariini",
  email: "haloquoteshariini@gmail.com",
  archiveDays: 30,
  freeBookmarkLimit: 10,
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

// Nama harus cocok persis dengan field author di quotes.json agar indeks Map cocok.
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

// Legal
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

// StreakEngine
const StreakEngine = (() => {
  "use strict";

  const DAY = 86400000;
  const LOG_LIMIT = 28;
  const MILESTONES = [7, 14, 30, 51, 101, 201, 366];
  const DAY_LABELS = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"];

  const FLAME_TIERS = [
    { tier: 1, min: 1, max: 50, name: "Bara Awal", outer: "#f59e0b", inner: "#fde68a", glow: "#f59e0b", scale: 0.84, pulse: false, title: null },
    { tier: 2, min: 51, max: 100, name: "Api Menyala", outer: "#f97316", inner: "#fbbf24", glow: "#f97316", scale: 0.92, pulse: false, title: null },
    { tier: 3, min: 101, max: 200, name: "Api Membara", outer: "#ef4444", inner: "#fb923c", glow: "#ef4444", scale: 1, pulse: true, title: null },
    { tier: 4, min: 201, max: 365, name: "Api Biru", outer: "#38bdf8", inner: "#2563eb", glow: "#38bdf8", scale: 1.06, pulse: true, title: null },
    { tier: 5, min: 366, max: Infinity, name: "Api Plasma", outer: "#e879f9", inner: "#ffffff", glow: "#e879f9", scale: 1.12, pulse: true, title: "Penjaga Nyala" }
  ];

  const DEFAULT_STREAK = {
    lastDate: null,
    count: 0,
    best: 0,
    graceWeek: null,
    graceUsed: false,
    log: [],
    graceLog: []
  };

  let seq = 0;

  function parseDay(s) {
    const a = String(s).split("-").map(Number);
    return Date.UTC(a[0], a[1] - 1, a[2]);
  }
  function shiftDay(s, n) {
    return new Date(parseDay(s) + n * DAY).toISOString().slice(0, 10);
  }
  function isDateStr(s) {
    if (typeof s !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
    const a = s.split("-").map(Number);
    const d = new Date(Date.UTC(a[0], a[1] - 1, a[2]));
    return d.getUTCFullYear() === a[0] && d.getUTCMonth() === a[1] - 1 && d.getUTCDate() === a[2];
  }
  function weekKeyOf(dateStr) {
    const ts = parseDay(dateStr);
    const dow = (new Date(ts).getUTCDay() + 6) % 7;
    return new Date(ts - dow * DAY).toISOString().slice(0, 10);
  }

  function flameTier(count) {
    const n = Math.max(0, Math.floor(Number(count) || 0));
    return FLAME_TIERS.find(t => n <= t.max) || FLAME_TIERS[FLAME_TIERS.length - 1];
  }
  function flameRange(t) {
    return t.max === Infinity ? `${t.min}+ hari` : `${t.min}–${t.max} hari`;
  }
  function flameProgress(count) {
    const n = Math.max(0, Math.floor(Number(count) || 0));
    const t = flameTier(n);
    const next = FLAME_TIERS.find(x => x.min > n) || null;
    if (!next) return { next: null, pct: 100, remaining: 0 };
    const span = next.min - t.min;
    const done = Math.max(0, Math.min(span, n - t.min + 1));
    return { next, pct: Math.round((done / span) * 100), remaining: next.min - n };
  }

  function flameBody(t, id, founder) {
    const wisp =
      t.tier >= 2
        ? `<path class="flame__wisp" d="M23.5 12.5c1.9 2.4 3.2 4 3.2 6.7 0 1.7-.7 3.2-1.9 4.2.4-2.1-.2-4.1-1.4-6.2-.6-1-.5-2.9.1-4.7Z" fill="${t.inner}" opacity=".55"/>`
        : "";
    const embers =
      t.tier >= 3
        ? `<g class="flame__embers">` +
          `<circle cx="9.5" cy="30" r="1" fill="${t.inner}"/>` +
          `<circle cx="22.5" cy="29" r=".9" fill="${t.inner}"/>` +
          `<circle cx="16" cy="33.5" r=".8" fill="${t.glow}"/>` +
          `</g>`
        : "";
    return (
      `<defs><linearGradient id="${id}o" x1="0" y1="1" x2="0" y2="0">` +
      `<stop offset="0" stop-color="${t.outer}"/>` +
      `<stop offset=".55" stop-color="${t.outer}"/>` +
      `<stop offset="1" stop-color="${t.inner}"/>` +
      `</linearGradient><radialGradient id="${id}g">` +
      `<stop offset="0" stop-color="${t.glow}" stop-opacity=".6"/>` +
      `<stop offset="1" stop-color="${t.glow}" stop-opacity="0"/>` +
      `</radialGradient></defs>` +
      `<ellipse class="flame__glow" cx="16" cy="25" rx="15" ry="15" fill="url(#${id}g)"/>` +
      `<path class="flame__outer" d="M16 2c4.6 5.2 2.2 8.6 5.4 12.2C24.8 18 28 21.4 28 26a12 12 0 0 1-24 0c0-5.6 4-8.4 5.6-13C11 9 12.6 5.4 16 2Z" fill="url(#${id}o)"/>` +
      wisp +
      `<path class="flame__inner" d="M16 15c2.8 3.2 4.8 5.6 4.8 9.2a4.8 4.8 0 0 1-9.6 0c0-3.6 2-6 4.8-9.2Z" fill="${t.inner}" opacity=".95"/>` +
      `<ellipse class="flame__core" cx="16" cy="27" rx="2.2" ry="3.1" fill="#ffffff" opacity=".32"/>` +
      embers +
      (founder ? `<circle cx="16" cy="26" r="14.4" fill="none" stroke="${t.outer}" stroke-width="1.2" stroke-dasharray="3 3" opacity=".9"/>` : "")
    );
  }
  function flameClasses(t, founder) {
    return `flame flame--t${t.tier}${t.pulse ? " is-pulsing" : ""}${founder ? " flame--founder" : ""}`;
  }
  function flameSVG(count, size = 18, founder = false) {
    const t = flameTier(count);
    const id = "sf" + ++seq;
    const h = Math.round(size * 1.25);
    return `<svg class="${flameClasses(t, founder)}" width="${size}" height="${h}" viewBox="0 0 32 40" role="img" aria-label="Avatar api ${t.name}" style="--flame-scale:${t.scale}">${flameBody(t, id, founder)}</svg>`;
  }
  function flameRingSVG(count, size = 24, founder = false) {
    const t = flameTier(count);
    const prog = flameProgress(count);
    const id = "sr" + ++seq;
    const r = 19;
    const C = 2 * Math.PI * r;
    const offset = (C * (1 - prog.pct / 100)).toFixed(2);
    const label = prog.next
      ? `${t.name}, ${prog.pct}% menuju ${prog.next.name}`
      : `${t.name}, tingkat tertinggi`;
    const angle = ((prog.pct / 100) * 360 - 90) * (Math.PI / 180);
    const tipX = (22 + r * Math.cos(angle)).toFixed(2);
    const tipY = (22 + r * Math.sin(angle)).toFixed(2);
    const tip =
      prog.pct > 0 && prog.next
        ? `<circle class="streak-ring__halo" cx="${tipX}" cy="${tipY}" r="5" fill="${t.outer}" opacity=".22"/>` +
          `<circle class="streak-ring__tip" cx="${tipX}" cy="${tipY}" r="2.4" fill="${t.inner}"/>`
        : "";
    return (
      `<svg class="streak-ring" width="${size}" height="${size}" viewBox="0 0 44 44" role="img" aria-label="${label}">` +
      `<circle class="streak-ring__track" cx="22" cy="22" r="${r}" fill="none" stroke="var(--line)" stroke-width="2.5"/>` +
      `<circle class="streak-ring__bar" cx="22" cy="22" r="${r}" fill="none" stroke="${t.outer}" stroke-width="2.5" stroke-linecap="round" stroke-dasharray="${C.toFixed(2)}" stroke-dashoffset="${offset}" transform="rotate(-90 22 22)"/>` +
      tip +
      `<svg class="${flameClasses(t, founder)}" x="12" y="10" width="20" height="25" viewBox="0 0 32 40" overflow="visible" style="--flame-scale:1">${flameBody(t, id, founder)}</svg>` +
      `</svg>`
    );
  }

  function paintChip(el, count, founder = false) {
    if (!el) return;
    const n = Math.max(0, Math.floor(Number(count) || 0));
    const t = flameTier(n);
    el.hidden = n < 1;
    el.title = `${t.name} · ${n} hari berturut-turut`;
    el.setAttribute("aria-label", `Streak ${n} hari, tingkat ${t.name}. Buka profil akun.`);
    el.style.borderColor = t.outer;
    el.innerHTML =
      flameRingSVG(n, 24, founder) +
      `<span class="streak__num">${n}</span><span class="streak__unit">hari</span>`;
  }
  function igniteChip(el) {
    if (!el) return;
    el.classList.remove("is-ignited");
    void el.offsetWidth;
    el.classList.add("is-ignited");
    clearTimeout(el._igniteTimer);
    el._igniteTimer = setTimeout(() => el.classList.remove("is-ignited"), 1200);
  }

  function cleanLog(v) {
    return Array.isArray(v) ? v.filter(isDateStr).slice(-LOG_LIMIT) : [];
  }
  function computeStreak(prev, today) {
    const p = prev && typeof prev === "object" ? prev : DEFAULT_STREAK;
    const s = {
      lastDate: isDateStr(p.lastDate) ? p.lastDate : null,
      count: Math.max(0, Math.floor(Number(p.count) || 0)),
      best: Math.max(0, Math.floor(Number(p.best) || 0)),
      graceWeek: isDateStr(p.graceWeek) ? p.graceWeek : null,
      graceUsed: !!p.graceUsed,
      log: cleanLog(p.log),
      graceLog: cleanLog(p.graceLog)
    };
    const week = weekKeyOf(today);
    if (s.graceWeek !== week) {
      s.graceWeek = week;
      s.graceUsed = false;
    }
    if (s.lastDate === today) return s;
    const gap = s.lastDate ? Math.round((parseDay(today) - parseDay(s.lastDate)) / DAY) : Infinity;
    let graceToast = false;
    if (gap === 1) {
      s.count += 1;
    } else if (gap === 2 && !s.graceUsed) {
      s.count += 1;
      s.graceUsed = true;
      graceToast = true;
      s.graceLog.push(shiftDay(today, -1));
    } else {
      s.count = 1;
    }
    s.lastDate = today;
    s.best = Math.max(s.best, s.count);
    s.log.push(today);
    s.log = s.log.slice(-LOG_LIMIT);
    s.graceLog = s.graceLog.slice(-LOG_LIMIT);
    s.graceToast = graceToast;
    return s;
  }

  function weekTrail(streak, today) {
    const s = streak && typeof streak === "object" ? streak : DEFAULT_STREAK;
    const log = cleanLog(s.log);
    const graceLog = cleanLog(s.graceLog);
    const monday = weekKeyOf(today);
    const out = [];
    for (let i = 0; i < 7; i++) {
      const date = shiftDay(monday, i);
      out.push({
        date,
        label: DAY_LABELS[i],
        active: log.indexOf(date) !== -1 || s.lastDate === date,
        grace: graceLog.indexOf(date) !== -1,
        today: date === today,
        future: parseDay(date) > parseDay(today)
      });
    }
    return out;
  }
  function weekTrailHTML(streak, today) {
    const trail = weekTrail(streak, today);
    const activeCount = trail.filter(d => d.active).length;
    const cells = trail
      .map(d => {
        const cls =
          "week-trail__day" +
          (d.active ? " is-active" : "") +
          (d.grace ? " is-grace" : "") +
          (d.today ? " is-today" : "") +
          (d.future ? " is-future" : "");
        const state = d.grace ? "perisai jeda terpakai" : d.active ? "aktif" : d.future ? "belum datang" : "lewat";
        return `<span class="${cls}" title="${d.label} ${d.date} · ${state}" aria-hidden="true"><span class="week-trail__dot"></span><span class="week-trail__label">${d.label}</span></span>`;
      })
      .join("");
    return `<div class="week-trail" role="img" aria-label="Jejak minggu ini: ${activeCount} dari 7 hari aktif">${cells}</div>`;
  }
  function badgesFor(count) {
    const n = Math.max(0, Math.floor(Number(count) || 0));
    return MILESTONES.filter(m => n >= m);
  }
  function milestonesHTML(count, best) {
    const reached = Math.max(Number(count) || 0, Number(best) || 0);
    const items = MILESTONES.map(m => {
      const earned = reached >= m;
      const color = flameTier(m).outer;
      return `<li class="streak-badge${earned ? " is-earned" : ""}" style="--badge:${color}"><span class="streak-badge__dot" aria-hidden="true"></span>${m} hari</li>`;
    }).join("");
    return `<ul class="streak-badges" aria-label="Lencana pencapaian streak">${items}</ul>`;
  }

  function selfTest() {
    const tiersOk = [[1, 1], [50, 1], [51, 2], [100, 2], [101, 3], [200, 3], [201, 4], [365, 4], [366, 5], [500, 5]]
      .every(([d, t]) => flameTier(d).tier === t);
    const paletteOk =
      flameTier(1).outer === "#f59e0b" &&
      flameTier(51).outer === "#f97316" &&
      flameTier(101).outer === "#ef4444" &&
      flameTier(201).outer === "#38bdf8" &&
      flameTier(366).outer === "#e879f9";
    const progOk =
      flameProgress(50).pct === 100 &&
      flameProgress(366).next === null &&
      flameProgress(10).pct < flameProgress(40).pct;
    const ring = flameRingSVG(120, 24, false);
    const ringOk =
      ring.includes("stroke-dasharray") &&
      ring.includes("stroke-dashoffset") &&
      ring.includes("rotate(-90 22 22)");
    const idOk = flameSVG(10) !== flameSVG(10);
    const base = { lastDate: "2026-11-23", count: 5, best: 5, graceWeek: null, graceUsed: false };
    const g1 = computeStreak(base, "2026-11-25");
    const graceOk = g1.count === 6 && g1.graceUsed === true && g1.graceLog.indexOf("2026-11-24") !== -1;
    const g2 = computeStreak(g1, "2026-11-27");
    const resetOk = g2.count === 1;
    const sameOk = computeStreak(g1, "2026-11-25").count === 6;
    const weekOk = weekKeyOf("2026-12-01") === "2026-11-30";
    const trail = weekTrail(g1, "2026-11-25");
    const trailOk =
      trail.length === 7 &&
      trail[0].label === "Sen" &&
      trail[2].date === "2026-11-25" &&
      trail[2].today === true &&
      trail[1].grace === true;
    let run = DEFAULT_STREAK;
    for (let i = 0; i < 40; i++) run = computeStreak(run, shiftDay("2026-01-01", i));
    const boundOk = run.log.length <= LOG_LIMIT && run.count === 40 && run.best === 40;
    const badgeOk = badgesFor(6).length === 0 && badgesFor(30).length === 3 && milestonesHTML(30, 0).includes("is-earned");
    const legacyOk = computeStreak({ lastDate: "2026-11-24", count: 3, best: 3 }, "2026-11-25").count === 4;
    return tiersOk && paletteOk && progOk && ringOk && idOk && graceOk && resetOk && sameOk && weekOk && trailOk && boundOk && badgeOk && legacyOk;
  }

  return Object.freeze({
    FLAME_TIERS,
    MILESTONES,
    DEFAULT_STREAK,
    flameTier,
    flameRange,
    flameProgress,
    flameSVG,
    flameRingSVG,
    paintChip,
    igniteChip,
    computeStreak,
    weekKeyOf,
    shiftDay,
    weekTrail,
    weekTrailHTML,
    badgesFor,
    milestonesHTML,
    selfTest
  });
})();

// Logic
const Logic = (() => {
  "use strict";

  const K = Object.freeze({
    theme: "quotes-theme",
    seed: "quotes-user-seed",
    marks: "quotes-bookmarks",
    streak: "quotes-streak",
    notes: "quotes-notes",
    authSession: "quotes-auth-session",
    authUsers: "quotes-auth-users",
    audioPianoVol: "quotes-audio-piano",
    audioNoiseVol: "quotes-audio-noise",
    lastTrackId: "quotes-last-track",
    audioLock: "quotes-audio-lock"
  });

  // Return false on quota/storage failure so callers can notify the user.
  const LS = {
    read(k, fallback) {
      try {
        const v = localStorage.getItem(k);
        return v == null ? fallback : JSON.parse(v);
      } catch (e) {
        return fallback;
      }
    },
    write(k, v) {
      try {
        localStorage.setItem(k, JSON.stringify(v));
        return true;
      } catch (e) {
        return false;
      }
    },
    remove(k) {
      try {
        localStorage.removeItem(k);
      } catch (e) {
        // Best-effort cleanup.
      }
    }
  };

  const DAY = 86400000;
  const WIB = 7 * 3600000;
  function getWIBDateStr(ts = Date.now()) {
    return new Date(ts + WIB).toISOString().slice(0, 10);
  }
  function parseDate(s) {
    const a = String(s).split("-").map(Number);
    return Date.UTC(a[0], a[1] - 1, a[2]);
  }
  function shiftDate(s, n) {
    return new Date(parseDate(s) + n * DAY).toISOString().slice(0, 10);
  }
  function isDateStr(s) {
    if (typeof s !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
    const a = s.split("-").map(Number);
    const d = new Date(Date.UTC(a[0], a[1] - 1, a[2]));
    return d.getUTCFullYear() === a[0] && d.getUTCMonth() === a[1] - 1 && d.getUTCDate() === a[2];
  }

  function migrateStorage() {
    const OLD = {
      theme: "puisi-theme",
      marks: "puisi-bookmarks",
      streak: "puisi-streak",
      notes: "puisi-notes"
    };
    Object.keys(OLD).forEach(key => {
      const v = localStorage.getItem(OLD[key]);
      if (v != null && localStorage.getItem(K[key]) == null) localStorage.setItem(K[key], v);
      localStorage.removeItem(OLD[key]);
    });
    [
      "quotes-mood",
      "quotes-reactions",
      "quotes-highlights",
      "quotes-audio-sync",
      "quotes-swipe-hint",
      "quotes-premium",
      "puisi-premium",
      "puisi-visual",
      "puisi-highlights"
    ].forEach(k => localStorage.removeItem(k));

    const TRACK_MAP = { 6: 2, 11: 3, 13: 4, 7: 5 };
    const raw = localStorage.getItem(K.lastTrackId);
    if (raw != null) {
      let val;
      try {
        val = JSON.parse(raw);
      } catch (e) {
        val = parseInt(raw, 10);
      }
      if (TRACK_MAP[val]) LS.write(K.lastTrackId, TRACK_MAP[val]);
    }
  }

  function toHex(buffer) {
    return Array.from(new Uint8Array(buffer))
      .map(b => b.toString(16).padStart(2, "0"))
      .join("");
  }
  async function hashPassword(password) {
    const bytes = new TextEncoder().encode("quoteshariini::" + String(password));
    if (window.crypto && window.crypto.subtle && window.crypto.subtle.digest) {
      const digest = await window.crypto.subtle.digest("SHA-256", bytes);
      return "sha256:" + toHex(digest);
    }
    // shortcut: WebCrypto unavailable on insecure context; switch to SHA-256 under HTTPS.
    let h1 = 2166136261 >>> 0;
    let h2 = 0x9e3779b9 >>> 0;
    for (let i = 0; i < bytes.length; i++) {
      h1 = Math.imul(h1 ^ bytes[i], 16777619) >>> 0;
      h2 = Math.imul(h2 + bytes[i] + i, 2246822519) >>> 0;
    }
    return "fnv:" + h1.toString(16).padStart(8, "0") + h2.toString(16).padStart(8, "0");
  }

  const AuthService = (() => {
    const delay = ms => new Promise(r => setTimeout(r, ms));

    function getSession() {
      const s = LS.read(K.authSession, null);
      return s && s.user && typeof s.user.id === "string" ? s : null;
    }
    function setSession(s) {
      LS.write(K.authSession, s);
    }
    function getUsers() {
      const u = LS.read(K.authUsers, {});
      return u && typeof u === "object" && !Array.isArray(u) ? u : {};
    }
    function saveUsers(u) {
      LS.write(K.authUsers, u);
    }
    function findUserKey(users, session) {
      const email = String(session.user.email || "").toLowerCase();
      if (users[email]) return email;
      return Object.keys(users).find(k => users[k].id === session.user.id) || null;
    }
    function sessionOf(u) {
      return {
        user: {
          id: u.id,
          name: u.name,
          email: u.email,
          tier: u.tier || "free",
          trialEndsAt: u.trialEndsAt || null,
          trialUsed: !!u.trialUsed
        },
        token: "static_dev_token",
        syncedAt: new Date().toISOString()
      };
    }
    async function login(email, password) {
      await delay(400);
      const users = getUsers();
      const key = String(email).toLowerCase();
      const u = users[key];
      if (!u) throw new Error("Email tidak ditemukan.");
      const hash = await hashPassword(password);
      if (u.passwordHash) {
        if (u.passwordHash !== hash) throw new Error("Kata sandi salah.");
      } else if (typeof u.password === "string" && u.password.length) {
        if (u.password !== password) throw new Error("Kata sandi salah.");
        u.passwordHash = hash;
        delete u.password;
        saveUsers(users);
      } else {
        throw new Error("Akun ini masuk lewat Google. Gunakan tombol Google.");
      }
      const session = sessionOf(u);
      setSession(session);
      return session;
    }
    async function signup(name, email, password) {
      await delay(400);
      const users = getUsers();
      const key = String(email).toLowerCase();
      if (users[key]) throw new Error("Email sudah terdaftar.");
      users[key] = {
        id: "usr_local_" + Date.now(),
        name,
        email,
        passwordHash: await hashPassword(password),
        tier: "free",
        trialEndsAt: null,
        trialUsed: false
      };
      saveUsers(users);
      const session = sessionOf(users[key]);
      setSession(session);
      return session;
    }
    async function loginWithGoogle() {
      await delay(400);
      const users = getUsers();
      const email = "google@contoh.id";
      const key = email.toLowerCase();
      if (!users[key]) {
        users[key] = {
          id: "usr_google_" + Date.now(),
          name: "Pengguna Google",
          email,
          passwordHash: null,
          tier: "free",
          trialEndsAt: null,
          trialUsed: false
        };
        saveUsers(users);
      }
      const session = sessionOf(users[key]);
      setSession(session);
      return session;
    }
    async function logout() {
      await delay(100);
      LS.remove(K.authSession);
    }
    async function syncLocalData({ bookmarks, notes }) {
      await delay(400);
      const session = getSession();
      if (!session) throw new Error("Belum masuk.");
      session.syncedAt = new Date().toISOString();
      setSession(session);
      return { bookmarks, notes, syncedAt: session.syncedAt };
    }
    function updateUserTier(tier, trialEndsAt = null) {
      const s = getSession();
      if (!s) return;
      s.user.tier = tier;
      if (trialEndsAt) s.user.trialEndsAt = trialEndsAt;
      else delete s.user.trialEndsAt;
      setSession(s);
      const users = getUsers();
      const key = findUserKey(users, s);
      if (key) {
        users[key].tier = tier;
        if (trialEndsAt) users[key].trialEndsAt = trialEndsAt;
        else delete users[key].trialEndsAt;
        saveUsers(users);
      }
    }
    function markTrialUsed() {
      const s = getSession();
      if (!s) return;
      s.user.trialUsed = true;
      setSession(s);
      const users = getUsers();
      const key = findUserKey(users, s);
      if (key) {
        users[key].trialUsed = true;
        saveUsers(users);
      }
    }
    return Object.freeze({
      getSession,
      login,
      signup,
      loginWithGoogle,
      logout,
      syncLocalData,
      updateUserTier,
      markTrialUsed
    });
  })();

  const SEED_RE = /^[a-z0-9]{16}$/;
  const ALPHABET = "abcdefghijklmnopqrstuvwxyz0123456789";
  function randomSeed() {
    const c = window.crypto;
    let out = "";
    if (c && typeof c.getRandomValues === "function") {
      const buf = new Uint8Array(32);
      while (out.length < 16) {
        c.getRandomValues(buf);
        for (let i = 0; i < buf.length && out.length < 16; i++) {
          if (buf[i] < 252) out += ALPHABET[buf[i] % 36];
        }
      }
      return out;
    }
    while (out.length < 16) out += ALPHABET[Math.floor(Math.random() * 36)];
    return out;
  }
  function deviceSeed() {
    const stored = LS.read(K.seed, null);
    if (typeof stored === "string" && SEED_RE.test(stored)) return stored;
    const fresh = randomSeed();
    LS.write(K.seed, fresh);
    return fresh;
  }
  function activeSeed() {
    const s = AuthService.getSession();
    return s ? String(s.user.id) : deviceSeed();
  }

  function hashStr(str) {
    let h = 2166136261 >>> 0;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }
  function mulberry32(a) {
    return () => {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function epochShuffle(seed, n) {
    const rnd = mulberry32(hashStr(seed));
    const arr = Array.from({ length: n }, (_, i) => i);
    for (let i = n - 1; i > 0; i--) {
      const j = Math.floor(rnd() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }
  const permCache = new Map();
  const PERM_CACHE_MAX = 12;
  function permFor(seed, epoch, n) {
    const key = seed + "::" + epoch + "::" + n;
    if (permCache.has(key)) return permCache.get(key);
    const perm = epochShuffle("user::" + seed + "::epoch::" + epoch, n);
    if (permCache.size >= PERM_CACHE_MAX) permCache.delete(permCache.keys().next().value);
    permCache.set(key, perm);
    return perm;
  }

  const TYPES = ["core", "editorial", "community", "public_figure"];
  const ID_RE = /^q\d{3,5}$/;
  const MAX_TEXT = 240;
  let QUOTES = [];
  let byId = new Map();
  let countByAuthor = new Map();
  let authorsOfType = new Map();
  let report = { total: 0, accepted: 0, rejected: 0, reasons: {} };

  function categories() {
    return typeof SITE_CONFIG !== "undefined" && Array.isArray(SITE_CONFIG.categories)
      ? SITE_CONFIG.categories
      : ["Overthinking", "Jam2Pagi", "HustlePelan", "SatuFrekuensi"];
  }

  function setQuotes(list) {
    const cats = categories();
    const reasons = { bentuk: 0, id: 0, duplikatId: 0, teks: 0, duplikatTeks: 0, penulis: 0, kategori: 0, tipe: 0 };
    const seenId = new Set();
    const seenText = new Set();
    const accepted = [];
    const total = Array.isArray(list) ? list.length : 0;

    (Array.isArray(list) ? list : []).forEach(q => {
      if (!q || typeof q !== "object") return void reasons.bentuk++;
      const id = String(q.id || "");
      const text = typeof q.text === "string" ? q.text.trim() : "";
      const author = typeof q.author === "string" ? q.author.trim() : "";
      if (!ID_RE.test(id)) return void reasons.id++;
      if (seenId.has(id)) return void reasons.duplikatId++;
      if (!text || text.length > MAX_TEXT) return void reasons.teks++;
      if (seenText.has(text)) return void reasons.duplikatTeks++;
      if (!author) return void reasons.penulis++;
      if (cats.indexOf(q.category) === -1) return void reasons.kategori++;
      if (TYPES.indexOf(q.contributorType) === -1) return void reasons.tipe++;

      seenId.add(id);
      seenText.add(text);
      accepted.push({
        id,
        text,
        author,
        category: q.category,
        context: typeof q.context === "string" ? q.context : "",
        source: typeof q.source === "string" ? q.source : "",
        contributorType: q.contributorType
      });
    });

    QUOTES = accepted;
    byId = new Map();
    countByAuthor = new Map();
    authorsOfType = new Map(TYPES.map(t => [t, new Map()]));
    accepted.forEach(q => {
      byId.set(q.id, q);
      countByAuthor.set(q.author, (countByAuthor.get(q.author) || 0) + 1);
      const bucket = authorsOfType.get(q.contributorType);
      const row = bucket.get(q.author) || { name: q.author, count: 0, sampleId: q.id };
      row.count += 1;
      bucket.set(q.author, row);
    });

    const rejected = Object.values(reasons).reduce((a, b) => a + b, 0);
    report = { total, accepted: accepted.length, rejected, reasons };
    permCache.clear();
    return report;
  }

  function getQuotes() { return QUOTES; }
  function quoteById(id) { return byId.get(String(id)) || null; }
  function countOf(author) { return countByAuthor.get(String(author).trim()) || 0; }
  function authorsByType(type) {
    const bucket = authorsOfType.get(type);
    if (!bucket) return [];
    return Array.from(bucket.values()).sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
  }
  function validation() { return report; }

  function pickQuoteForDate(dateStr) {
    const n = QUOTES.length;
    if (!n || !isDateStr(dateStr)) return null;
    const dayIndex = Math.floor(parseDate(dateStr) / DAY);
    const epoch = Math.floor(dayIndex / n);
    const offset = ((dayIndex % n) + n) % n;
    return QUOTES[permFor(activeSeed(), epoch, n)[offset]] || null;
  }

  let randomQueue = [];
  let randomIdx = 0;
  let randomCat = "all";
  function nextRandom(category = "all") {
    const cat = category || "all";
    if (cat !== randomCat) {
      randomCat = cat;
      randomQueue = [];
      randomIdx = 0;
    }
    if (randomIdx >= randomQueue.length) {
      const pool = cat === "all" ? QUOTES : QUOTES.filter(q => q.category === cat);
      const a = (pool.length ? pool : QUOTES).slice();
      for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
      }
      randomQueue = a;
      randomIdx = 0;
    }
    return randomQueue[randomIdx++] || null;
  }

  const isQuoteMark = v => typeof v === "string" && ID_RE.test(v);

  function normalizeMarks(raw, resolve) {
    const out = [];
    const seenDate = new Set();
    const seenId = new Set();
    (Array.isArray(raw) ? raw : []).forEach(v => {
      if (typeof v === "string") {
        if (isQuoteMark(v)) {
          if (!seenId.has(v)) {
            seenId.add(v);
            out.push(v);
          }
        } else if (isDateStr(v) && !seenDate.has(v)) {
          seenDate.add(v);
          const hit = resolve ? pickQuoteForDate(v) : null;
          out.push({ date: v, quoteId: hit ? hit.id : null });
        }
        return;
      }
      if (v && typeof v === "object" && isDateStr(v.date) && !seenDate.has(v.date)) {
        seenDate.add(v.date);
        let qid = isQuoteMark(v.quoteId) ? v.quoteId : null;
        if (!qid && resolve) {
          const hit = pickQuoteForDate(v.date);
          qid = hit ? hit.id : null;
        }
        out.push({ date: v.date, quoteId: qid });
      }
    });
    return out;
  }

  function readMarks() {
    return normalizeMarks(LS.read(K.marks, []), QUOTES.length > 0);
  }
  function writeMarks(list) {
    return LS.write(K.marks, list);
  }
  function hasMark(date) {
    return readMarks().some(m => typeof m === "object" && m.date === date);
  }
  function toggleMark(list, entry) {
    const arr = Array.isArray(list) ? list.slice() : [];
    if (typeof entry === "string") {
      return arr.indexOf(entry) !== -1 ? arr.filter(x => x !== entry) : [entry].concat(arr);
    }
    if (!entry || !isDateStr(entry.date)) return arr;
    const i = arr.findIndex(m => typeof m === "object" && m.date === entry.date);
    if (i !== -1) {
      arr.splice(i, 1);
      return arr;
    }
    return [{ date: entry.date, quoteId: isQuoteMark(entry.quoteId) ? entry.quoteId : null }].concat(arr);
  }
  function migrateBookmarks() {
    const raw = LS.read(K.marks, []);
    if (!Array.isArray(raw)) return { changed: false, migrated: 0 };
    const next = normalizeMarks(raw, QUOTES.length > 0);
    const legacy = raw.filter(v => typeof v === "string" && isDateStr(v)).length;
    const changed = JSON.stringify(raw) !== JSON.stringify(next);
    if (changed) writeMarks(next);
    return { changed, migrated: legacy };
  }

  function readNotes() {
    const n = LS.read(K.notes, {});
    return n && typeof n === "object" && !Array.isArray(n) ? n : {};
  }
  function getNote(date) {
    const v = readNotes()[date];
    return typeof v === "string" ? v : "";
  }
  function setNote(date, text) {
    if (!isDateStr(date)) return false;
    const notes = readNotes();
    const clean = String(text || "").trim();
    if (clean) notes[date] = clean;
    else delete notes[date];
    return LS.write(K.notes, notes);
  }

  function exportKeys() {
    return Object.values(K).filter(k => k !== K.authUsers);
  }

  function getUsersSafe() {
    const u = LS.read(K.authUsers, {});
    return u && typeof u === "object" && !Array.isArray(u) ? u : {};
  }

  async function selfTest() {
    const orig = {
      marks: localStorage.getItem(K.marks),
      notes: localStorage.getItem(K.notes),
      seed: localStorage.getItem(K.seed),
      users: localStorage.getItem(K.authUsers),
      session: localStorage.getItem(K.authSession)
    };
    const restore = () => {
      Object.keys(orig).forEach(k => {
        const key = K[k === "users" ? "authUsers" : k === "session" ? "authSession" : k];
        if (orig[k] == null) localStorage.removeItem(key);
        else localStorage.setItem(key, orig[k]);
      });
    };

    try {
      const perm = epochShuffle("t", 30);
      const okPerm = new Set(perm).size === 30 && perm.every(i => i >= 0 && i < 30);
      const okDate =
        shiftDate("2026-03-01", -1) === "2026-02-28" &&
        getWIBDateStr(Date.UTC(2026, 10, 25, 17, 0)) === "2026-11-26" &&
        isDateStr("2026-02-30") === false;

      let okSeed = SEED_RE.test(deviceSeed());
      let okUser = true;
      if (QUOTES.length > 1) {
        localStorage.removeItem(K.authSession);
        LS.write(K.seed, "aaaaaaaaaaaaaaaa");
        const a = pickQuoteForDate("2026-11-25");
        const a2 = pickQuoteForDate("2026-11-25");
        LS.write(K.seed, "bbbbbbbbbbbbbbbb");
        const b = pickQuoteForDate("2026-11-25");
        okUser = !!a && !!b && a.id === a2.id && a.id !== b.id;
        okSeed = okSeed && SEED_RE.test(randomSeed());
      }

      localStorage.setItem(K.marks, JSON.stringify(["q001", "2026-11-30", null, 42, "bukan-id", "q00001"]));
      const marks = readMarks();
      const okFilter = marks.length === 4 && marks.filter(m => typeof m === "string").length === 2;
      const daily = marks.find(m => typeof m === "object");
      const okMigrate = !!daily && daily.date === "2026-11-30" && (QUOTES.length === 0 || isQuoteMark(daily.quoteId));
      const added = toggleMark(marks, { date: "2026-12-01", quoteId: "q0042" });
      const removed = toggleMark(added, { date: "2026-12-01", quoteId: "q0042" });
      const okCoexist =
        added.some(m => typeof m === "object" && m.date === "2026-12-01") &&
        added.indexOf("q001") !== -1 &&
        removed.indexOf("q001") !== -1 &&
        !removed.some(m => typeof m === "object" && m.date === "2026-12-01");
      const okFiveDigit = isQuoteMark("q00001") && !isQuoteMark("q01") && !isQuoteMark("q000001");

      const okNotes = setNote("2026-12-01", "  uji catatan  ") && getNote("2026-12-01") === "uji catatan" && setNote("2026-12-01", "   ") && getNote("2026-12-01") === "";

      const hash = await hashPassword("selftest123");
      const okHash = hash.startsWith("sha256:") || hash.startsWith("fnv:");

      let okAuth = true;
      const email = "selftest@quoteshariini.id";
      const users = getUsersSafe();
      users[email] = {
        id: "usr_selftest",
        name: "Self Test",
        email,
        passwordHash: hash,
        tier: "free",
        trialEndsAt: null,
        trialUsed: false
      };
      localStorage.setItem(K.authUsers, JSON.stringify(users));
      AuthService.updateUserTier("plus", Date.now() + 3 * DAY);
      const after = getUsersSafe()[email];
      okAuth = !!after && after.tier === "plus" && !!after.trialEndsAt && !("password" in after);
      localStorage.removeItem(K.authSession);
      const session = await AuthService.login(email, "selftest123");
      okAuth = okAuth && session.user.tier === "plus" && !!session.user.trialEndsAt;
      let rejectedLogin = false;
      try {
        await AuthService.login(email, "salah-total");
      } catch (e) {
        rejectedLogin = true;
      }
      okAuth = okAuth && rejectedLogin;

      const okExport = !exportKeys().includes(K.authUsers) && exportKeys().includes(K.seed);
      const okIndex = QUOTES.length === 0 || (quoteById(QUOTES[0].id) === QUOTES[0] && countOf(QUOTES[0].author) > 0);

      return okPerm && okDate && okSeed && okUser && okFilter && okMigrate && okCoexist && okFiveDigit && okNotes && okHash && okAuth && okExport && okIndex;
    } catch (e) {
      return false;
    } finally {
      restore();
    }
  }

  return Object.freeze({
    K,
    LS,
    DAY,
    WIB,
    getWIBDateStr,
    parseDate,
    shiftDate,
    isDateStr,
    migrateStorage,
    hashPassword,
    AuthService,
    deviceSeed,
    activeSeed,
    hashStr,
    mulberry32,
    epochShuffle,
    setQuotes,
    getQuotes,
    quoteById,
    countOf,
    authorsByType,
    validation,
    pickQuoteForDate,
    nextRandom,
    isQuoteMark,
    readMarks,
    writeMarks,
    hasMark,
    toggleMark,
    migrateBookmarks,
    readNotes,
    getNote,
    setNote,
    exportKeys,
    selfTest
  });
})();
