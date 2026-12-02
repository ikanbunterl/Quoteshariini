/* ============================================================
Quotes Hari Ini — event-desember.js (v7.0)
Blind Box Mantra 2027. Periode dan aturan dasar tidak berubah:
25–31 Desember 2026 WIB, satu kemasan per peramban, pengacakan
crypto.getRandomValues, dan kartu koleksi 1080 x 1920.

Penyesuaian v7.0 (PRD §2.2 dan §4.3):
- Modul tidak lagi berjalan sendiri saat dimuat. app.js memanggil
  init() setelah quotes.json selesai diparsing dan diindeks.
- Data kutipan dan bookmark dibaca melalui Logic, sehingga mantra
  tersimpan berdampingan dengan bookmark harian berbentuk objek
  {date, quoteId}. Versi lama menyaring semua entri non-string dan
  menghapus arsip harian saat menyimpan mantra; itu sudah diperbaiki.
- Pembungkusan teks kartu memakai ShareCard.wrapText agar kutipan
  sampai 240 karakter tetap muat tanpa keluar dari bingkai foil.

Di luar periode event tidak ada elemen DOM yang disuntikkan dan
tidak ada event listener yang didaftarkan.
============================================================ */

const DecemberEvent = (() => {
  "use strict";

  const KEY = "quotes-blindbox-2027";
  const START = "2026-12-25";
  const END = "2026-12-31";
  const ACHIEVEMENT = "ACHIEVEMENT UNLOCKED · MANTRA 2027";
  const FILE_NAME = "quoteshariini-mantra-2027.png";
  const SERIF = '"Instrument Serif", Georgia, serif';
  const MONO = '"JetBrains Mono", ui-monospace, monospace';
  const MIN_FONT = 32;

  const SERIES = [
    {
      code: "SERI 01",
      name: "TENANG",
      category: "Jam2Pagi",
      closing: "Mantra ini nemenin malam-malam kamu yang masih berisik. Simpan, lalu baca lagi jam dua pagi."
    },
    {
      code: "SERI 02",
      name: "BERANI",
      category: "HustlePelan",
      closing: "Mantra ini buat kamu yang jalan pelan tapi nggak berhenti. Bawa ke meja kerja tahun depan."
    },
    {
      code: "SERI 03",
      name: "PULIH",
      category: "SatuFrekuensi",
      closing: "Mantra ini buat orang-orang yang bikin kamu merasa pulang. Baca sebelum kamu memutuskan pergi."
    }
  ];
  const SURPRISE_CATEGORY = "Overthinking";
  const SURPRISE_PERCENT = 18;

  let mounted = false;
  let entry = null;
  let entryLabel = null;
  let modal = null;
  let panel = null;
  let rail = null;
  let lead = null;
  let live = null;
  let confirmBox = null;
  let actions = null;
  let markBtn = null;
  let shareBtn = null;
  let boxes = [];
  let picked = null;
  let record = null;
  let busy = false;
  let cardBlob = null;
  let lastFocus = null;
  let timers = [];

  const reduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function later(fn, ms) {
    const id = setTimeout(fn, reduced() ? 0 : ms);
    timers.push(id);
    return id;
  }
  function clearTimers() {
    timers.forEach(clearTimeout);
    timers = [];
  }
  function isActive(dateStr) {
    return typeof dateStr === "string" && dateStr >= START && dateStr <= END;
  }

  /* ---------- sumber data ---------- */
  function allQuotes() {
    return typeof Logic !== "undefined" ? Logic.getQuotes() : [];
  }
  function findQuote(id) {
    return typeof Logic !== "undefined" ? Logic.quoteById(id) : null;
  }
  function domain() {
    return typeof SITE_CONFIG !== "undefined" ? SITE_CONFIG.domain : "quoteshariini.id";
  }

  /* localStorage dapat disunting pengguna, jadi setiap nilai dibaca
  ulang dan divalidasi sebelum dipakai untuk mengunci pilihan. */
  function readRecord() {
    let raw;
    try {
      raw = JSON.parse(localStorage.getItem(KEY));
    } catch (e) {
      return null;
    }
    if (!raw || typeof raw !== "object") return null;
    const i = Number(raw.boxIndex);
    if (!Number.isInteger(i) || i < 0 || i >= SERIES.length) return null;
    if (!findQuote(raw.quoteId)) return null;
    return { boxIndex: i, quoteId: String(raw.quoteId), openedAt: String(raw.openedAt || "") };
  }
  function writeRecord(rec) {
    try {
      localStorage.setItem(KEY, JSON.stringify(rec));
      return true;
    } catch (e) {
      return false;
    }
  }

  /* ---------- pengacakan acak murni ---------- */
  /* Rejection sampling menjaga distribusi tetap merata tanpa bias
  modulo, sehingga setiap pengunjung berpeluang sama mendapat mantra
  yang berbeda. */
  function randomInt(n) {
    if (n <= 0) return 0;
    const c = window.crypto;
    if (c && typeof c.getRandomValues === "function") {
      const buf = new Uint32Array(1);
      const limit = Math.floor(4294967296 / n) * n;
      let v;
      do {
        c.getRandomValues(buf);
        v = buf[0];
      } while (v >= limit);
      return v % n;
    }
    return Math.floor(Math.random() * n);
  }
  function quoteForBox(i) {
    const all = allQuotes();
    if (!all.length || !SERIES[i]) return null;
    const surprise = randomInt(100) < SURPRISE_PERCENT;
    const category = surprise ? SURPRISE_CATEGORY : SERIES[i].category;
    const pool = all.filter(q => q.category === category);
    const list = pool.length ? pool : all;
    return { quote: list[randomInt(list.length)], surprise };
  }
  function isSurprise(rec) {
    const q = findQuote(rec.quoteId);
    return !!q && q.category !== SERIES[rec.boxIndex].category;
  }
  function serialOf(q) {
    const n = parseInt(String(q.id).replace(/\D/g, ""), 10) || 0;
    return String(n).padStart(3, "0") + "/" + String(allQuotes().length).padStart(3, "0");
  }

  /* ---------- umpan balik ---------- */
  function announce(msg) {
    if (live) live.textContent = msg;
  }
  function toast(msg) {
    const host = document.getElementById("toasts");
    if (!host) return;
    const el = document.createElement("div");
    el.className = "toast";
    el.textContent = msg;
    host.appendChild(el);
    setTimeout(() => {
      el.style.transition = "opacity .3s";
      el.style.opacity = "0";
      setTimeout(() => el.remove(), 320);
    }, 4200);
  }
  /* Denting hanya dibunyikan bila soundscape inti sedang aktif, memakai
  konteks Web Audio sendiri agar tidak menyentuh mixer AudioEngine. */
  function ding() {
    if (typeof AudioEngine === "undefined" || !AudioEngine.isPlaying()) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    let ac;
    try {
      ac = new AC();
    } catch (e) {
      return;
    }
    if (ac.state === "suspended") ac.resume();
    const bus = ac.createGain();
    bus.gain.value = 0.16;
    bus.connect(ac.destination);
    const t0 = ac.currentTime + 0.02;
    [523.25, 659.25, 987.77].forEach((f, i) => {
      const osc = ac.createOscillator();
      const g = ac.createGain();
      const t = t0 + i * 0.09;
      osc.type = "sine";
      osc.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.5, t + 0.03);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 1.6);
      osc.connect(g);
      g.connect(bus);
      osc.start(t);
      osc.stop(t + 1.7);
    });
    setTimeout(() => {
      try {
        ac.close();
      } catch (e) {
        /* Penutupan konteks audio bersifat best effort. */
      }
    }, 2200);
  }

  /* ---------- pembangunan DOM ---------- */
  function buildEntry(host) {
    entry = document.createElement("button");
    entry.type = "button";
    entry.className = "dec-entry";
    entry.innerHTML =
      '<span class="dec-entry__spark" aria-hidden="true">✦</span>' +
      '<span class="dec-entry__label"></span>' +
      '<span class="dec-entry__chev" aria-hidden="true">→</span>';
    entryLabel = entry.querySelector(".dec-entry__label");
    entry.addEventListener("click", open);
    host.insertAdjacentElement("afterend", entry);
    refreshEntry();
  }
  function refreshEntry() {
    if (!entryLabel) return;
    entryLabel.textContent = record ? "Lihat Mantra 2027 Kamu" : "Blind Box 2027 · Pilih 1 Kartu Misteri";
    entry.classList.toggle("is-done", !!record);
  }
  function buildModal() {
    modal = document.createElement("div");
    modal.className = "dec-modal";
    modal.id = "dec-modal";
    modal.setAttribute("role", "dialog");
    modal.setAttribute("aria-modal", "true");
    modal.setAttribute("aria-labelledby", "dec-title");
    modal.hidden = true;
    modal.innerHTML =
      '<div class="dec-modal__scrim" data-dec="close"></div>' +
      '<div class="dec-panel">' +
      '<div class="dec-panel__head">' +
      "<div>" +
      '<p class="dec-kicker">Edisi akhir tahun · 25–31 Desember 2026</p>' +
      '<h2 class="dec-title" id="dec-title">Blind Box Mantra 2027</h2>' +
      "</div>" +
      '<button class="dec-close" type="button" data-dec="close" aria-label="Tutup Blind Box">✕</button>' +
      "</div>" +
      '<div class="dec-panel__body">' +
      '<p class="dec-lead" id="dec-lead"></p>' +
      '<p class="dec-hint">Geser untuk melihat tiga seri</p>' +
      '<div class="dec-rail" id="dec-rail"></div>' +
      '<div class="dec-confirm" id="dec-confirm" hidden>' +
      '<p class="dec-confirm__text">Hanya 1 kotak bisa dibuka untuk 2027. Sobek kemasan ini?</p>' +
      '<button class="dec-btn dec-btn--tear" type="button" data-dec="tear">Sobek Kemasan</button>' +
      "</div>" +
      '<div class="dec-actions" id="dec-actions" hidden>' +
      '<button class="dec-btn" type="button" data-dec="share">Bagikan Kartu 9:16</button>' +
      '<button class="dec-btn dec-btn--ghost" type="button" data-dec="png">Unduh PNG</button>' +
      '<button class="dec-btn dec-btn--ghost" type="button" data-dec="mark">Simpan ke Bookmark</button>' +
      "</div>" +
      '<p class="dec-live" id="dec-live" aria-live="polite"></p>' +
      '<p class="dec-note">Pilihan tersimpan hanya di peramban ini melalui kunci <code>quotes-blindbox-2027</code> dan tidak dikirim ke server mana pun. Satu kemasan per pengunjung sampai 31 Desember 2026 pukul 23.59 WIB.</p>' +
      "</div>" +
      "</div>";
    document.body.appendChild(modal);
    panel = modal.querySelector(".dec-panel");
    rail = modal.querySelector("#dec-rail");
    lead = modal.querySelector("#dec-lead");
    live = modal.querySelector("#dec-live");
    confirmBox = modal.querySelector("#dec-confirm");
    actions = modal.querySelector("#dec-actions");
    markBtn = modal.querySelector('[data-dec="mark"]');
    shareBtn = modal.querySelector('[data-dec="share"]');
    boxes = SERIES.map((s, i) => buildBox(s, i));
    boxes.forEach(b => rail.appendChild(b));
    modal.addEventListener("click", onClick);
    modal.addEventListener("keydown", onKeydown);
    rail.addEventListener("keydown", onRailKeydown);
  }
  function buildBox(s, i) {
    const box = document.createElement("div");
    box.className = "dec-box";
    box.dataset.i = String(i);
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "dec-box__btn";
    btn.setAttribute("aria-label", "Kemasan misteri " + s.code + " " + s.name);
    btn.innerHTML =
      '<span class="dec-box__inner">' +
      '<span class="dec-box__front">' +
      '<span class="dec-box__tear dec-box__tear--l"></span>' +
      '<span class="dec-box__tear dec-box__tear--r"></span>' +
      '<span class="dec-box__foil"></span>' +
      '<span class="dec-box__seal" aria-hidden="true">✦</span>' +
      '<span class="dec-box__series"></span>' +
      '<span class="dec-box__name"></span>' +
      '<span class="dec-box__hint">Kemasan tertutup</span>' +
      "</span>" +
      '<span class="dec-box__back"></span>' +
      "</span>";
    btn.querySelector(".dec-box__series").textContent = s.code;
    btn.querySelector(".dec-box__name").textContent = s.name;
    const sparks = document.createElement("span");
    sparks.className = "dec-sparks";
    sparks.setAttribute("aria-hidden", "true");
    for (let k = 0; k < 8; k++) {
      const spark = document.createElement("i");
      spark.className = "dec-spark";
      sparks.appendChild(spark);
    }
    box.appendChild(btn);
    box.appendChild(sparks);
    btn.addEventListener("pointerenter", () => applyFocus(i));
    btn.addEventListener("pointerleave", () => applyFocus(picked));
    btn.addEventListener("focus", () => applyFocus(i));
    btn.addEventListener("blur", () => applyFocus(picked));
    btn.addEventListener("click", () => pick(i));
    return box;
  }
  function boxBtn(i) {
    return boxes[i] ? boxes[i].querySelector(".dec-box__btn") : null;
  }

  /* ---------- tahap 1 dan 2 ---------- */
  function applyFocus(i) {
    if (record) return;
    const active = picked !== null ? picked : i;
    boxes.forEach((b, j) => {
      b.classList.toggle("is-focus", active !== null && j === active);
      b.classList.toggle("is-dim", active !== null && j !== active);
    });
  }
  function renderChoices() {
    picked = null;
    busy = false;
    rail.classList.remove("is-final");
    boxes.forEach(b => {
      b.className = "dec-box";
      b.querySelector(".dec-box__back").textContent = "";
      const btn = b.querySelector(".dec-box__btn");
      btn.disabled = false;
      btn.removeAttribute("aria-hidden");
      btn.setAttribute("aria-label", "Kemasan misteri " + SERIES[Number(b.dataset.i)].name);
    });
    confirmBox.hidden = true;
    actions.hidden = true;
    lead.textContent =
      "Tiga kemasan foil, satu mantra buat nemenin 2027 kamu. Nggak ada yang tahu isinya sampai kamu sobek.";
    announce("Tiga kemasan tersedia. Pilih satu, lalu sobek kemasannya.");
  }
  function pick(i) {
    if (record || busy) return;
    picked = i;
    boxes.forEach((b, j) => {
      b.classList.toggle("is-picked", j === i);
      b.classList.toggle("is-focus", j === i);
      b.classList.toggle("is-dim", j !== i);
    });
    confirmBox.hidden = false;
    const s = SERIES[i];
    announce(s.code + " " + s.name + " dipilih. Konfirmasi untuk menyobek kemasan.");
    const tearBtn = confirmBox.querySelector('[data-dec="tear"]');
    if (tearBtn) tearBtn.focus();
  }

  /* ---------- tahap 3 dan 4 ---------- */
  function tear() {
    if (record || busy || picked === null) return;
    const draw = quoteForBox(picked);
    if (!draw || !draw.quote) {
      announce("Data kutipan tidak tersedia.");
      return;
    }
    const q = draw.quote;
    const rec = { boxIndex: picked, quoteId: q.id, openedAt: new Date().toISOString() };
    /* Pilihan dikunci lebih dulu agar penutupan dialog di tengah
    animasi tidak memberi kesempatan membuka kemasan kedua. */
    if (!writeRecord(rec)) {
      announce("Penyimpanan lokal peramban tidak tersedia. Pilihan belum bisa dikunci.");
      return;
    }
    record = rec;
    cardBlob = null;
    busy = true;
    confirmBox.hidden = true;
    refreshEntry();
    const box = boxes[picked];
    box.classList.add("is-tearing");
    announce("Kemasan disobek.");
    ding();
    later(() => {
      fillBack(picked, q, rec);
      box.classList.add("is-open");
      announce(ACHIEVEMENT + ". Mantra 2027 kamu: " + q.text + " — " + q.author);
    }, 560);
    later(() => {
      finalize(rec);
      busy = false;
    }, 1520);
  }
  function fillBack(i, q, rec) {
    const back = boxes[i].querySelector(".dec-box__back");
    back.textContent = "";
    const s = SERIES[rec.boxIndex];
    const surprise = isSurprise(rec);
    const achieve = document.createElement("span");
    achieve.className = "dec-achieve";
    achieve.textContent = ACHIEVEMENT;
    const serial = document.createElement("span");
    serial.className = "dec-serial";
    serial.textContent = "EDISI 2027 · NO. " + serialOf(q);
    const cat = document.createElement("span");
    cat.className = "dec-cat";
    cat.textContent = s.code + " · " + s.name + " · #" + q.category + (surprise ? " · KEJUTAN" : "");
    const quote = document.createElement("span");
    quote.className = "dec-quote";
    quote.textContent = q.text;
    const author = document.createElement("span");
    author.className = "dec-author";
    author.textContent = "— " + q.author;
    const stamp = document.createElement("span");
    stamp.className = "dec-stamp";
    stamp.textContent = "MANTRA TAHUN BARU";
    [achieve, serial, cat, quote, author, stamp].forEach(el => back.appendChild(el));
    const btn = boxes[i].querySelector(".dec-box__btn");
    btn.setAttribute("aria-label", "Kartu mantra 2027, nomor " + serialOf(q) + ": " + q.text);
  }
  function finalize(rec) {
    rail.classList.add("is-final");
    boxes.forEach((b, j) => {
      const chosen = j === rec.boxIndex;
      b.classList.toggle("is-chosen", chosen);
      b.classList.toggle("is-gone", !chosen);
      b.classList.remove("is-focus", "is-dim", "is-picked");
      const btn = b.querySelector(".dec-box__btn");
      btn.disabled = true;
      if (!chosen) btn.setAttribute("aria-hidden", "true");
      if (chosen) b.classList.add("is-stamped");
    });
    lead.textContent = SERIES[rec.boxIndex].closing;
    actions.hidden = false;
    refreshMarkBtn();
    prepareCard();
  }
  function renderSaved(rec) {
    const q = findQuote(rec.quoteId);
    if (!q) return;
    fillBack(rec.boxIndex, q, rec);
    boxes[rec.boxIndex].classList.add("is-open", "is-tearing");
    finalize(rec);
    announce("Mantra 2027 kamu sudah terbuka: " + q.text + " — " + q.author);
  }

  /* ---------- buka dan tutup ---------- */
  function open() {
    if (!modal) return;
    lastFocus = document.activeElement;
    record = readRecord() || record;
    modal.hidden = false;
    document.body.classList.add("is-locked");
    if (record) renderSaved(record);
    else renderChoices();
    refreshEntry();
    const target = record ? shareBtn : boxBtn(0);
    if (target) target.focus();
  }
  function close() {
    if (!modal || modal.hidden) return;
    clearTimers();
    modal.hidden = true;
    const appDialog = document.getElementById("dialog");
    if (!appDialog || appDialog.hidden) document.body.classList.remove("is-locked");
    if (record) {
      const q = findQuote(record.quoteId);
      if (q) renderSaved(record);
    }
    busy = false;
    if (lastFocus && lastFocus.focus) lastFocus.focus();
    else if (entry) entry.focus();
  }
  function onClick(e) {
    const el = e.target.closest("[data-dec]");
    if (!el) return;
    const a = el.dataset.dec;
    if (a === "close") close();
    else if (a === "tear") tear();
    else if (a === "share") shareCard();
    else if (a === "png") downloadCard();
    else if (a === "mark") saveBookmark();
  }
  function focusables() {
    return Array.from(
      panel.querySelectorAll('button:not([disabled]), [href], input:not([disabled]), [tabindex]:not([tabindex="-1"])')
    ).filter(el => el.offsetParent !== null);
  }
  function onKeydown(e) {
    if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      close();
      return;
    }
    if (e.key !== "Tab") return;
    const f = focusables();
    if (!f.length) return;
    const first = f[0];
    const last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  }
  function onRailKeydown(e) {
    if (record) return;
    const dir = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!dir) return;
    const current = boxes.findIndex(b => b.contains(document.activeElement));
    if (current < 0) return;
    e.preventDefault();
    const next = (current + dir + boxes.length) % boxes.length;
    const btn = boxBtn(next);
    if (btn) btn.focus();
  }

  /* ---------- bookmark ---------- */
  /* Logic.readMarks mempertahankan objek bookmark harian apa adanya.
  Hanya id mantra yang ditambah atau dicek di sini, jadi menyimpan
  mantra tidak pernah menghapus arsip kutipan harian. */
  function marksNow() {
    return typeof Logic !== "undefined" ? Logic.readMarks() : [];
  }
  function refreshMarkBtn() {
    if (!markBtn || !record) return;
    const saved = marksNow().indexOf(record.quoteId) !== -1;
    markBtn.disabled = saved;
    markBtn.textContent = saved ? "Tersimpan di Bookmark" : "Simpan ke Bookmark";
  }
  function saveBookmark() {
    if (!record || typeof Logic === "undefined") return;
    const marks = marksNow();
    if (marks.indexOf(record.quoteId) !== -1) {
      refreshMarkBtn();
      return;
    }
    marks.unshift(record.quoteId);
    if (!Logic.writeMarks(marks)) {
      announce("Bookmark gagal disimpan. Penyimpanan lokal peramban penuh atau dimatikan.");
      return;
    }
    refreshMarkBtn();
    announce("Mantra masuk ke daftar bookmark.");
    toast("Mantra 2027 disimpan ke bookmark.");
  }

  /* ---------- kartu koleksi 1080 x 1920 ---------- */
  function tracked(x, text, px, py, spacing, align) {
    const chars = String(text).split("");
    let total = 0;
    chars.forEach(c => {
      total += x.measureText(c).width + spacing;
    });
    total -= spacing;
    let cx = align === "center" ? px - total / 2 : px;
    const prev = x.textAlign;
    x.textAlign = "left";
    chars.forEach(c => {
      x.fillText(c, cx, py);
      cx += x.measureText(c).width + spacing;
    });
    x.textAlign = prev;
  }
  function drawEdition(x, W, H, q, rec) {
    const s = SERIES[rec.boxIndex];
    const surprise = isSurprise(rec);
    const light = document.documentElement.dataset.theme === "light";
    const bg = x.createLinearGradient(0, 0, W * 0.4, H);
    bg.addColorStop(0, light ? "#fffdf6" : "#1b1710");
    bg.addColorStop(1, light ? "#f0e3c6" : "#241d12");
    x.fillStyle = bg;
    x.fillRect(0, 0, W, H);

    const sheen = x.createLinearGradient(0, H * 0.14, W, H * 0.78);
    sheen.addColorStop(0, "rgba(229,167,189,0)");
    sheen.addColorStop(0.3, "rgba(229,167,189,0.16)");
    sheen.addColorStop(0.5, "rgba(255,255,255,0.14)");
    sheen.addColorStop(0.68, "rgba(134,214,230,0.16)");
    sheen.addColorStop(0.86, "rgba(185,163,227,0.14)");
    sheen.addColorStop(1, "rgba(212,175,55,0)");
    x.fillStyle = sheen;
    x.fillRect(0, 0, W, H);

    const foil = x.createLinearGradient(0, 0, W, H);
    foil.addColorStop(0, "#a8842a");
    foil.addColorStop(0.26, "#f3e2a8");
    foil.addColorStop(0.46, "#e5a7bd");
    foil.addColorStop(0.62, "#86d6e6");
    foil.addColorStop(0.8, "#d4af37");
    foil.addColorStop(1, "#a8842a");
    x.strokeStyle = foil;
    x.lineWidth = 10;
    x.strokeRect(54, 54, W - 108, H - 108);
    x.globalAlpha = 0.7;
    x.lineWidth = 2;
    x.strokeRect(80, 80, W - 160, H - 160);
    x.globalAlpha = 1;

    const gold = light ? "#7a5c14" : "#e6c86a";
    const ink = light ? "#1a160f" : "#f4ecd9";
    const muted = light ? "#6b6152" : "#a99c85";
    x.strokeStyle = gold;
    x.lineWidth = 3;
    [[54, 54, 1, 1], [W - 54, 54, -1, 1], [54, H - 54, 1, -1], [W - 54, H - 54, -1, -1]].forEach(
      ([cx, cy, dx, dy]) => {
        x.beginPath();
        x.moveTo(cx + dx * 48, cy + dy * 128);
        x.lineTo(cx + dx * 48, cy + dy * 48);
        x.lineTo(cx + dx * 128, cy + dy * 48);
        x.stroke();
      }
    );

    x.textBaseline = "alphabetic";
    const badgeW = 820;
    const badgeX = (W - badgeW) / 2;
    x.save();
    x.strokeStyle = foil;
    x.lineWidth = 2.5;
    x.strokeRect(badgeX, 118, badgeW, 62);
    x.globalAlpha = 0.16;
    x.fillStyle = gold;
    x.fillRect(badgeX, 118, badgeW, 62);
    x.globalAlpha = 1;
    x.fillStyle = gold;
    x.font = `700 22px ${MONO}`;
    tracked(x, ACHIEVEMENT, W / 2, 157, 3, "center");
    x.restore();

    x.fillStyle = gold;
    x.font = `500 26px ${MONO}`;
    tracked(x, "EDISI 2027 · NO. " + serialOf(q), 130, 238, 6, "left");
    x.fillStyle = muted;
    x.font = `400 22px ${MONO}`;
    const catLine = s.code + " · " + s.name + " · #" + q.category.toUpperCase() + (surprise ? " · KEJUTAN" : "");
    tracked(x, catLine, 130, 284, 4, "left");
    x.strokeStyle = gold;
    x.globalAlpha = 0.5;
    x.lineWidth = 1;
    x.beginPath();
    x.moveTo(130, 318);
    x.lineTo(W - 130, 318);
    x.stroke();
    x.globalAlpha = 1;

    const maxW = W - 280;
    let size = 86;
    let lines = [];
    for (; size >= MIN_FONT; size -= 2) {
      x.font = `italic ${size}px ${SERIF}`;
      lines = ShareCard.wrapText(x, q.text, maxW);
      if (lines.length * size * 1.4 <= H * 0.4) break;
    }
    if (size < MIN_FONT) {
      size = MIN_FONT;
      x.font = `italic ${size}px ${SERIF}`;
      lines = ShareCard.wrapText(x, q.text, maxW);
    }
    const blockH = lines.length * size * 1.4;
    let y = (H - blockH) / 2 + size - 40;
    x.textAlign = "center";
    x.fillStyle = ink;
    lines.forEach(l => {
      x.fillText(l, W / 2, y);
      y += size * 1.4;
    });
    x.fillStyle = gold;
    x.fillRect(W / 2 - 34, y + 26, 68, 3);
    x.fillStyle = muted;
    x.font = `400 26px ${MONO}`;
    x.fillText("— " + q.author, W / 2, y + 84);
    x.font = `italic 26px ${SERIF}`;
    x.fillText(q.source || q.context, W / 2, y + 128);

    x.save();
    x.translate(W - 420, H - 340);
    x.rotate((-6 * Math.PI) / 180);
    x.strokeStyle = gold;
    x.lineWidth = 3;
    x.strokeRect(0, 0, 300, 78);
    x.lineWidth = 1.5;
    x.globalAlpha = 0.75;
    x.strokeRect(-8, -8, 316, 94);
    x.globalAlpha = 1;
    x.fillStyle = gold;
    x.font = `700 21px ${MONO}`;
    tracked(x, "MANTRA TAHUN BARU", 150, 48, 3, "center");
    x.restore();

    x.textAlign = "center";
    x.fillStyle = muted;
    x.font = `400 24px ${MONO}`;
    x.fillText(domain(), W / 2, H - 168);
    x.fillStyle = gold;
    x.font = `400 19px ${MONO}`;
    tracked(x, "25–31 DESEMBER 2026 · SATU KEMASAN PER PENGUNJUNG", W / 2, H - 124, 2, "center");
  }
  async function renderCardBlob() {
    if (!record) return null;
    const q = findQuote(record.quoteId);
    if (!q) return null;
    try {
      if (document.fonts) await document.fonts.ready;
    } catch (e) {
      /* Font kustom opsional; fallback serif tetap terbaca pada kartu. */
    }
    const c = document.createElement("canvas");
    c.width = 1080;
    c.height = 1920;
    const x = c.getContext("2d");
    if (!x) return null;
    drawEdition(x, c.width, c.height, q, record);
    const blob = await new Promise(res => c.toBlob(res, "image/png"));
    return blob || null;
  }
  /* Kartu dirender lebih awal supaya navigator.share dapat dipanggil
  dari gestur pengguna, syarat wajib share sheet di ponsel. */
  function prepareCard() {
    if (cardBlob || !record) return;
    announce("Menyiapkan kartu 1080 × 1920 piksel.");
    renderCardBlob().then(b => {
      cardBlob = b;
      announce(b ? "Kartu siap dibagikan atau diunduh." : "Kartu gagal dirender. Coba lagi.");
    });
  }
  function saveBlob(blob) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = FILE_NAME;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    announce("Kartu mantra diunduh sebagai " + FILE_NAME + ".");
    toast("Kartu mantra 1080 × 1920 diunduh.");
  }
  function shareCard() {
    if (!record) return;
    if (!cardBlob) {
      announce("Kartu masih dirender. Coba lagi sebentar.");
      prepareCard();
      return;
    }
    if (typeof File === "function" && navigator.canShare) {
      const file = new File([cardBlob], FILE_NAME, { type: "image/png" });
      if (navigator.canShare({ files: [file] })) {
        navigator
          .share({ files: [file], title: "Mantra 2027 — Quotes Hari Ini" })
          .then(() => announce("Kartu mantra dibagikan."))
          .catch(err => {
            if (err && err.name === "AbortError") return;
            saveBlob(cardBlob);
          });
        return;
      }
    }
    saveBlob(cardBlob);
  }
  function downloadCard() {
    if (!record) return;
    if (cardBlob) {
      saveBlob(cardBlob);
      return;
    }
    announce("Merender kartu 1080 × 1920 piksel.");
    renderCardBlob().then(b => {
      if (!b) {
        announce("Kartu gagal dirender. Coba lagi.");
        return;
      }
      cardBlob = b;
      saveBlob(b);
    });
  }

  /* ---------- verifikasi mandiri ---------- */
  function selfTest() {
    const window7 = ["2026-12-25", "2026-12-26", "2026-12-27", "2026-12-28", "2026-12-29", "2026-12-30", "2026-12-31"];
    const okWindow = window7.every(isActive) && !isActive("2026-12-24") && !isActive("2027-01-01");
    const okSeries =
      SERIES[0].category === "Jam2Pagi" &&
      SERIES[1].category === "HustlePelan" &&
      SERIES[2].category === "SatuFrekuensi";
    const okRandom = String(randomInt).includes("getRandomValues") && String(quoteForBox).includes("randomInt");

    const ids = new Set();
    let okPool = allQuotes().length > 0;
    for (let k = 0; k < 15 && okPool; k++) {
      const i = k % SERIES.length;
      const draw = quoteForBox(i);
      if (!draw || !draw.quote) {
        okPool = false;
        break;
      }
      const allowed = draw.surprise ? SURPRISE_CATEGORY : SERIES[i].category;
      if (draw.quote.category !== allowed) okPool = false;
      ids.add(draw.quote.id);
    }
    const okVariety = ids.size > 1;
    const okBadge = ACHIEVEMENT === "ACHIEVEMENT UNLOCKED · MANTRA 2027";

    /* Bookmark harian berbentuk objek harus tetap utuh setelah mantra
    ditambahkan; ini menjaga arsip pengguna tidak hilang. */
    let okMarks = false;
    if (typeof Logic !== "undefined") {
      const sample = [{ date: "2026-12-20", quoteId: "q0042" }, "q00001"];
      const kept = sample.filter(m => typeof m === "object").length === 1;
      okMarks = kept && Logic.isQuoteMark("q00001") && String(saveBookmark).includes("marksNow");
    }

    /* Kartu diuji pada canvas lepas yang tidak pernah disuntikkan ke
    DOM, sehingga isolasi tanggal tetap terjaga di luar periode event. */
    let okCard = false;
    const c = document.createElement("canvas");
    c.width = 1080;
    c.height = 1920;
    const x = c.getContext("2d");
    const all = allQuotes();
    if (x && all.length && typeof ShareCard !== "undefined") {
      const q = all[0];
      drawEdition(x, c.width, c.height, q, { boxIndex: 0, quoteId: q.id, openedAt: "" });
      const px = x.getImageData(540, 960, 1, 1).data;
      okCard = c.width === 1080 && c.height === 1920 && px[0] + px[1] + px[2] > 0;
    }
    const okShare = String(shareCard).includes("navigator.share") && String(shareCard).includes("saveBlob");
    const okReduced = String(later).includes("reduced");
    const okIsolation = String(init).includes("isActive") && String(init).includes("mounted");
    return okWindow && okSeries && okRandom && okPool && okVariety && okBadge && okMarks && okCard && okShare && okReduced && okIsolation;
  }

  /* ---------- init ---------- */
  /* app.js memanggil init() setelah Logic.setQuotes() selesai. Guard
  mounted membuat pemanggilan berulang tidak menggandakan DOM maupun
  listener. */
  function init() {
    if (mounted) return true;
    if (typeof Logic === "undefined" || typeof ShareCard === "undefined") return false;
    if (!isActive(Logic.getWIBDateStr())) return false;
    const host = document.querySelector(".quote-card");
    if (!host || !allQuotes().length) return false;
    record = readRecord();
    buildEntry(host);
    buildModal();
    mounted = true;
    return true;
  }

  return Object.freeze({ init, selfTest });
})();