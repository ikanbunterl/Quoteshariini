/* ============================================================
Quotes Hari Ini — app.js (v7.0 · revisi 3)
Pengendali antarmuka. Data kutipan, legal, streak, kartu berbagi,
dan AuthService hidup di modul mandiri sesuai PRD §3.

Alur pemuatan (§3.1): skeleton tampil lebih dulu, quotes.json di-fetch,
Logic.setQuotes membangun indeks Map, bookmark lama dimigrasikan, baru
kartu utama dirender dan DecemberEvent.init() dipanggil.

Revisi 3: klaim kontributor pembaca dicabut. Blok komunitas dihapus dari
contributorExtraHTML(), dan tombol Titip kutipan dihapus dari infoHTML().
Kutipan tokoh publik tetap ada karena sumbernya nyata.
============================================================ */

(() => {
  "use strict";

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
  const ESC_MAP = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
  const esc = s => String(s).replace(/[&<>"']/g, c => ESC_MAP[c]);
  const p2 = n => String(n).padStart(2, "0");

  const HAS_QUOTE_UI = !!document.getElementById("quote-content");
  const HAS_LOGIC = typeof Logic !== "undefined";

  const CFG = typeof SITE_CONFIG !== "undefined" ? SITE_CONFIG : {
    domain: "quoteshariini.id",
    waitlistUrl: "#",
    email: "haloquoteshariini@gmail.com",
    archiveDays: 30,
    freeBookmarkLimit: 10,
    categories: ["Overthinking", "Jam2Pagi", "HustlePelan", "SatuFrekuensi"]
  };
  const TIERS = typeof PRICING_DATA !== "undefined" ? PRICING_DATA : [];
  const CONTRIBS = typeof CONTRIBUTOR_DATA !== "undefined" ? CONTRIBUTOR_DATA : [];
  const LV = typeof LEGAL_VERSION !== "undefined" ? LEGAL_VERSION : "dev";
  const LEGAL = typeof LEGAL_CONTENT !== "undefined" ? LEGAL_CONTENT : null;
  const SE = typeof StreakEngine !== "undefined" ? StreakEngine : null;

  const K = HAS_LOGIC ? Logic.K : {};
  const LS = HAS_LOGIC ? Logic.LS : { read: (k, f) => f, write: () => false, remove: () => {} };
  const DAY = 86400000;
  const WIB = 7 * 3600000;
  const TAB_ID = Math.random().toString(36).slice(2);

  const BULAN = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
  const BULAN_S = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
  const HARI = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];

  const getWIBDateStr = (ts = Date.now()) => new Date(ts + WIB).toISOString().slice(0, 10);
  function parseDate(s) {
    const a = String(s).split("-").map(Number);
    return Date.UTC(a[0], a[1] - 1, a[2]);
  }
  function shiftDate(s, n) {
    return new Date(parseDate(s) + n * DAY).toISOString().slice(0, 10);
  }
  function isDateStr(s) {
    return HAS_LOGIC ? Logic.isDateStr(s) : typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s);
  }
  function formatLong(s) {
    const d = new Date(parseDate(s));
    if (isNaN(d.getTime())) return String(s);
    return `${HARI[d.getUTCDay()]}, ${d.getUTCDate()} ${BULAN[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
  }
  function formatShort(s) {
    const d = new Date(parseDate(s));
    return `${d.getUTCDate()} ${BULAN_S[d.getUTCMonth()]}`;
  }
  const msToNextWIB = (now = Date.now()) => DAY - ((now + WIB) % DAY);

  function urlParams() {
    const h = location.hash.replace(/^#/, "");
    const s = location.search.replace(/^\?/, "");
    return new URLSearchParams(h + (h && s ? "&" : "") + s);
  }

  function track(name, props) {
    try {
      if (window.plausible) window.plausible(name, { props });
      else if (window.umami && window.umami.track) window.umami.track(name, props);
    } catch (e) {
      /* Analitik opsional dan tidak boleh menggagalkan alur utama. */
    }
  }

  /* ---------- state ---------- */
  const state = {
    ready: false,
    today: getWIBDateStr(),
    date: null,
    quote: null,
    mode: "date",
    randomCat: "all",
    bookmarks: [],
    streak: LS.read(K.streak, SE ? SE.DEFAULT_STREAK : { count: 0 }),
    flamePreview: null,
    dialog: null,
    card: { blob: null, url: null, style: "kertas", ratio: "9:16", seq: 0 },
    audioTrack: null,
    audioPianoVol: LS.read(K.audioPianoVol, 45),
    audioNoiseVol: LS.read(K.audioNoiseVol, 35),
    audioSleep: 0
  };

  let suppressHash = false;
  let lastFocus = null;
  let countdownTimer = null;
  let eqRaf = null;
  let avatarSeq = 0;

  /* ---------- keanggotaan ---------- */
  const Auth = HAS_LOGIC ? Logic.AuthService : null;

  function checkTrialExpiry() {
    if (!Auth) return "free";
    const s = Auth.getSession();
    if (!s) return "free";
    if (s.user.tier === "plus" && s.user.trialEndsAt && Date.now() > s.user.trialEndsAt) {
      Auth.updateUserTier("free");
      toast("Masa percobaan 3 hari sudah berakhir. Paket kembali ke Gratis.");
      updateAuthButton();
      return "free";
    }
    return s.user.tier || "free";
  }
  const getUserTier = () => checkTrialExpiry();
  const isPaid = () => getUserTier() !== "free";
  const isFounder = () => getUserTier() === "patron";
  const hasSupporterPerks = () => ["supporter", "patron"].includes(getUserTier());
  function getCurrentUser() {
    if (!Auth) return null;
    const tier = getUserTier();
    const s = Auth.getSession();
    return s ? { ...s.user, tier } : null;
  }
  const canStartTrial = u => !!(u && u.tier === "free" && !u.trialUsed);
  function trialRemaining(u) {
    if (!u || u.tier !== "plus" || !u.trialEndsAt) return null;
    const ms = u.trialEndsAt - Date.now();
    if (ms <= 0) return null;
    const days = Math.floor(ms / DAY);
    const hours = Math.floor((ms % DAY) / 3600000);
    const mins = Math.floor((ms % 3600000) / 60000);
    const text = days > 0 ? `${days} hari ${hours} jam` : hours > 0 ? `${hours} jam ${mins} menit` : "Kurang dari 1 jam";
    return { text, warn: ms < DAY };
  }
  function startTrial() {
    const user = getCurrentUser();
    if (!user) return showModal("auth");
    if (!canStartTrial(user)) return toast("Uji coba 3 hari sudah pernah dipakai.");
    Auth.markTrialUsed();
    Auth.updateUserTier("plus", Date.now() + 3 * DAY);
    updateAuthButton();
    paintStreak();
    if (state.dialog) paintDialog();
    toast("Uji coba Plus 3 hari aktif.");
    track("trial_started");
  }

  /* ---------- toast ---------- */
  function toast(html, ms = 4200) {
    const host = $("#toasts");
    if (!host) return;
    const el = document.createElement("div");
    el.className = "toast";
    el.innerHTML = html;
    host.appendChild(el);
    setTimeout(() => {
      el.style.transition = "opacity .3s";
      el.style.opacity = "0";
      setTimeout(() => el.remove(), 320);
    }, ms);
  }

  /* ---------- status pemuatan ---------- */
  function showContent() {
    const sk = $("#quote-skeleton");
    const er = $("#quote-error");
    const ct = $("#quote-content");
    if (sk) sk.hidden = true;
    if (er) er.hidden = true;
    if (ct) ct.hidden = false;
    const card = $(".quote-card");
    if (card) card.setAttribute("aria-busy", "false");
  }
  function showLoadError(err) {
    const sk = $("#quote-skeleton");
    const er = $("#quote-error");
    const ct = $("#quote-content");
    if (sk) sk.hidden = true;
    if (ct) ct.hidden = true;
    if (er) {
      er.hidden = false;
      if (!er.querySelector(".quote-error__detail")) {
        const p = document.createElement("p");
        p.className = "quote-error__body quote-error__detail";
        er.insertBefore(p, er.querySelector("[data-action='reload-page']"));
      }
      const detail = er.querySelector(".quote-error__detail");
      if (detail) detail.textContent = "Catatan teknis: " + (err && err.message ? err.message : "tidak diketahui");
    }
    const card = $(".quote-card");
    if (card) card.setAttribute("aria-busy", "false");
  }

  /* ---------- render kutipan ---------- */
  function restartAnim(el) {
    if (!el) return;
    el.style.animation = "none";
    void el.offsetWidth;
    el.style.animation = "";
  }
  const getActiveShareDate = () => (state.mode === "random" ? state.today : state.date);

  function renderQuoteView() {
    const q = state.quote;
    if (!q || !HAS_QUOTE_UI) return;
    const isRandom = state.mode === "random";
    const d = isRandom ? state.today : state.date;

    $("#quote-date").textContent = formatLong(d);
    $("#quote-date").setAttribute("datetime", d);
    $("#quote-category").textContent = "#" + q.category;
    $("#quote-context").textContent = q.context || "";
    $("#quote-text").textContent = q.text;
    $("#quote-author").textContent = q.author;
    const src = $("#quote-source");
    if (src) {
      src.textContent = q.source || "";
      src.hidden = !q.source;
    }
    restartAnim($("#quote-text"));
    restartAnim($("#quote-author"));
    document.title = "Quotes Hari Ini · " + formatShort(d);

    const ri = $("#random-indicator");
    if (ri) ri.hidden = !isRandom;
    const nav = $(".quote-nav");
    if (nav) nav.hidden = isRandom;
    syncFilterChips();
    updateBookmarkBtn();

    const noteInput = $("#margin-note");
    const noteToggle = $("#note-toggle");
    if (noteInput && noteToggle) {
      if (isRandom) {
        noteToggle.hidden = true;
        noteToggle.setAttribute("aria-expanded", "false");
        noteInput.classList.remove("is-visible");
      } else {
        noteToggle.hidden = false;
        const val = Logic.getNote(d);
        noteInput.value = val;
        const open = !!val.trim();
        noteInput.classList.toggle("is-visible", open);
        noteToggle.classList.toggle("is-open", open);
        noteToggle.setAttribute("aria-expanded", String(open));
      }
    }
    if (state.dialog) paintDialog();
  }

  function updateNav() {
    const today = state.today;
    const oldest = shiftDate(today, -(CFG.archiveDays - 1));
    const d = state.date;
    const prev = $("#btn-prev");
    const next = $("#btn-next");
    const todayBtn = $("#btn-today");
    if (prev) prev.disabled = !isPaid() && parseDate(d) <= parseDate(oldest);
    if (next) {
      next.hidden = d === today;
      next.disabled = parseDate(d) >= parseDate(today);
    }
    if (todayBtn) todayBtn.hidden = d === today;
  }

  function syncHash() {
    if (!state.ready) return;
    const d = state.date;
    const parts = [];
    if (d !== state.today) parts.push("d=" + d);
    const natural = Logic.pickQuoteForDate(d);
    if (state.quote && (!natural || natural.id !== state.quote.id)) parts.push("q=" + state.quote.id);
    const target = parts.length ? "#" + parts.join("&") : "";
    try {
      history.replaceState(null, "", location.pathname + location.search + target);
    } catch (e) {
      suppressHash = true;
      location.hash = target;
    }
  }

  function render(dateStr, pinnedId) {
    if (!state.ready) return;
    const today = getWIBDateStr();
    state.today = today;
    state.mode = "date";
    let d = isDateStr(dateStr) ? dateStr : today;
    if (parseDate(d) > parseDate(today)) d = today;
    const oldest = shiftDate(today, -(CFG.archiveDays - 1));
    if (!isPaid() && parseDate(d) < parseDate(oldest)) {
      d = oldest;
      toast(`Akun gratis mencakup arsip ${CFG.archiveDays} hari terakhir. <button class="link" data-action="open-pricing">Lihat paket</button>`);
    }
    state.date = d;
    const pinned = pinnedId ? Logic.quoteById(pinnedId) : null;
    state.quote = pinned || Logic.pickQuoteForDate(d);
    if (!state.quote) return;
    renderQuoteView();
    updateNav();
    syncHash();
    if (d === today) touchStreak(today);
    paintThemeMeta();
  }

  function routeFromURL() {
    const p = urlParams();
    const q = p.get("q");
    const d = p.get("d");
    render(isDateStr(d) ? d : getWIBDateStr(), Logic.isQuoteMark(q) ? q : null);
  }

  function showQuoteById(id) {
    const q = Logic.quoteById(id);
    if (!q) return toast("Kutipan tidak ditemukan di koleksi.");
    closeDialog();
    state.mode = "date";
    state.date = state.today;
    state.quote = q;
    renderQuoteView();
    updateNav();
    syncHash();
    const card = $(".quote-card");
    if (card) card.scrollIntoView({ behavior: "smooth", block: "center" });
    track("signature_opened", { id });
  }

  /* ---------- mode acak ---------- */
  function syncFilterChips() {
    $$("#random-filters .filter-chip").forEach(b => {
      const on = b.dataset.cat === state.randomCat;
      b.classList.toggle("is-active", on);
      b.setAttribute("aria-pressed", String(on));
    });
  }
  function enterRandom(cat) {
    if (!state.ready) return;
    state.mode = "random";
    state.randomCat = cat || state.randomCat || "all";
    state.quote = Logic.nextRandom(state.randomCat);
    if (!state.quote) return;
    renderQuoteView();
    track("random_quote", { category: state.randomCat });
  }

  /* ---------- bookmark ---------- */
  function updateBookmarkBtn() {
    const b = $("#btn-bookmark");
    if (!b || !HAS_LOGIC) return;
    state.bookmarks = Logic.readMarks();
    if (state.mode === "random") {
      b.disabled = true;
      b.setAttribute("aria-pressed", "false");
      return;
    }
    b.disabled = false;
    const on = Logic.hasMark(state.date);
    b.setAttribute("aria-pressed", String(on));
    $(".act__ico", b).textContent = on ? "♥" : "♡";
    $(".act__label", b).textContent = on ? "Tersimpan" : "Simpan";
  }
  function toggleBookmark() {
    if (state.mode === "random" || !state.quote) return;
    const d = state.date;
    const fresh = Logic.readMarks();
    const on = fresh.some(m => typeof m === "object" && m.date === d);
    if (!on && !isPaid() && fresh.length >= CFG.freeBookmarkLimit) {
      toast(`Akun gratis menyimpan hingga ${CFG.freeBookmarkLimit} kutipan. <button class="link" data-action="open-pricing">Lihat paket</button>`);
      return;
    }
    const next = Logic.toggleMark(fresh, { date: d, quoteId: state.quote.id });
    if (!Logic.writeMarks(next)) {
      toast("Penyimpanan lokal penuh atau dimatikan. Bookmark belum tersimpan.");
      return;
    }
    state.bookmarks = next;
    toast(on ? "Dihapus dari koleksi." : "Kutipan disimpan ke koleksi.");
    if (!on) track("bookmark_added", { date: d, id: state.quote.id });
    updateBookmarkBtn();
  }

  /* ---------- streak ---------- */
  function paintStreak() {
    if (!SE) return;
    SE.paintChip($("#streak"), state.streak.count || 0, isFounder());
  }
  function touchStreak(today) {
    if (!SE) return;
    const prev = LS.read(K.streak, SE.DEFAULT_STREAK);
    if (prev.lastDate === today) {
      state.streak = prev;
      paintStreak();
      return;
    }
    const s = SE.computeStreak(prev, today);
    const graceToast = s.graceToast;
    delete s.graceToast;
    if (!LS.write(K.streak, s)) toast("Streak tidak bisa disimpan. Penyimpanan lokal penuh.");
    state.streak = s;
    paintStreak();
    SE.igniteChip($("#streak"));
    if (graceToast) toast("Jatah libur 1 hari minggu ini terpakai. Streak tetap aman.");
    if (s.count >= 2) toast(`${SE.flameTier(s.count).name} · ${s.count} hari berturut-turut.`);
  }

  /* ---------- countdown ---------- */
  function tickCountdown() {
    const ms = msToNextWIB();
    const el = $("#countdown");
    if (el) {
      el.textContent = `quote berikutnya dalam ${p2(Math.floor(ms / 3600000))}:${p2(Math.floor((ms % 3600000) / 60000))}:${p2(Math.floor((ms % 60000) / 1000))}`;
    }
    const now = getWIBDateStr();
    if (now !== state.today) {
      const wasToday = state.date === state.today;
      state.today = now;
      if (state.ready && wasToday && state.mode === "date") {
        render(now);
        toast("Quote baru sudah terbit.");
      } else {
        touchStreak(now);
      }
    }
    if (countdownTimer) clearTimeout(countdownTimer);
    countdownTimer = setTimeout(tickCountdown, 1000 - (Date.now() % 1000));
  }

  /* ---------- dialog ---------- */
  const DIALOGS = {
    info: {
      title: "Tentang & Legal",
      variant: "modal",
      tabs: [
        { id: "tentang", label: "Tentang" },
        { id: "tos", label: "Ketentuan" },
        { id: "privacy", label: "Privasi" },
        { id: "refund", label: "Pengembalian Dana" }
      ]
    },
    pricing: { title: "Paket", variant: "modal", tabs: null },
    share: {
      title: "Bagikan Kutipan",
      variant: "modal",
      tabs: [{ id: "kertas", label: "Kertas" }, { id: "malam", label: "Malam" }]
    },
    audio: { title: "Soundscape", variant: "drawer", tabs: null },
    auth: { title: "Akun", variant: "modal", tabs: null }
  };

  function trapFocus(c) {
    const f = $$(
      'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
      c
    ).filter(el => el.offsetParent !== null);
    if (!f.length) return;
    const first = f[0];
    const last = f[f.length - 1];
    c._trapHandler = e => {
      if (e.key !== "Tab") return;
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    c.addEventListener("keydown", c._trapHandler);
  }
  function releaseFocus(c) {
    if (c && c._trapHandler) {
      c.removeEventListener("keydown", c._trapHandler);
      delete c._trapHandler;
    }
  }

  function showModal(type, tab) {
    const cfg = DIALOGS[type];
    if (!cfg) return;
    if (!state.dialog) lastFocus = document.activeElement;
    state.dialog = { type, tab: tab || (cfg.tabs ? cfg.tabs[0].id : null) };
    if (type === "share") state.card.style = state.dialog.tab;
    if (type === "auth") state.flamePreview = null;
    $("#dialog").classList.toggle("dialog--drawer", cfg.variant === "drawer");
    $("#dialog-title").textContent = cfg.title;
    $("#overlay").hidden = false;
    $("#dialog").hidden = false;
    document.body.classList.add("is-locked");
    paintDialog();
    const closeBtn = $("#dialog").querySelector("[data-action='close']");
    if (closeBtn) closeBtn.focus();
    releaseFocus($("#dialog"));
    trapFocus($("#dialog"));
    if (type === "info") track("legal_opened", { tab: state.dialog.tab });
    if (type === "pricing") track("pricing_opened");
  }

  function paintDialog() {
    const d = state.dialog;
    if (!d) return;
    checkTrialExpiry();
    if (HAS_LOGIC) state.bookmarks = Logic.readMarks();
    const cfg = DIALOGS[d.type];
    const tabs = $("#dialog-tabs");
    tabs.hidden = !cfg.tabs;
    if (cfg.tabs) {
      tabs.innerHTML = cfg.tabs
        .map(t => `<button role="tab" data-action="set-tab" data-tab="${t.id}" aria-selected="${t.id === d.tab}">${t.label}</button>`)
        .join("");
    }
    const body = $("#dialog-body");
    if (d.type === "info") body.innerHTML = infoHTML(d.tab);
    if (d.type === "pricing") body.innerHTML = pricingHTML();
    if (d.type === "share") {
      body.innerHTML = shareHTML();
      renderCard(state.card.style);
    }
    if (d.type === "audio") body.innerHTML = audioHTML();
    if (d.type === "auth") body.innerHTML = authHTML();
  }

  function closeDialog() {
    if (!state.dialog) return;
    state.dialog = null;
    $("#dialog").hidden = true;
    $("#overlay").hidden = true;
    const dec = document.getElementById("dec-modal");
    if (!dec || dec.hidden) document.body.classList.remove("is-locked");
    releaseFocus($("#dialog"));
    if (state.card.url) {
      URL.revokeObjectURL(state.card.url);
      state.card.url = null;
    }
    state.card.blob = null;
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }

  /* ---------- kontributor ---------- */
  function lighten(hex, amt) {
    const n = parseInt(String(hex).slice(1), 16);
    if (isNaN(n)) return hex;
    const r = clamp(((n >> 16) & 255) + amt, 0, 255);
    const g = clamp(((n >> 8) & 255) + amt, 0, 255);
    const b = clamp((n & 255) + amt, 0, 255);
    return "#" + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
  }
  function avatarSVG(c) {
    const name = String(c.name || "").trim();
    if (c.avatarUrl) {
      return `<img class="contrib-avatar contrib-avatar--img" src="${esc(c.avatarUrl)}" alt="Foto ${esc(name)}" width="44" height="44" loading="lazy">`;
    }
    const a = c.accent || "#8a5a3b";
    const lt = lighten(a, 96);
    const id = "av" + ++avatarSeq;
    const shapes = {
      orbit:
        `<ellipse cx="22" cy="22" rx="15" ry="7" fill="none" stroke="${lt}" stroke-width="1.4" opacity=".85"/>` +
        `<ellipse cx="22" cy="22" rx="7" ry="15" fill="none" stroke="${lt}" stroke-width="1.4" opacity=".55"/>` +
        `<circle cx="22" cy="22" r="3.4" fill="${lt}"/>`,
      waves:
        [14, 22, 30]
          .map((y, i) => `<path d="M5 ${y}q4.25 -5.5 8.5 0t8.5 0t8.5 0t8.5 0" fill="none" stroke="${lt}" stroke-width="1.5" opacity="${0.9 - i * 0.22}"/>`)
          .join(""),
      grid:
        [13, 22, 31]
          .map((y, r) => [13, 22, 31].map((x, col) => `<circle cx="${x}" cy="${y}" r="${1.6 + ((r + col) % 3) * 0.9}" fill="${lt}" opacity=".9"/>`).join(""))
          .join("") + `<path d="M9 35L35 9" stroke="${lt}" stroke-width="1.1" opacity=".5"/>`,
      petals:
        [0, 45, 90, 135]
          .map(deg => `<ellipse cx="22" cy="22" rx="4.2" ry="12" fill="none" stroke="${lt}" stroke-width="1.3" opacity=".7" transform="rotate(${deg} 22 22)"/>`)
          .join("") + `<circle cx="22" cy="22" r="2.6" fill="${lt}"/>`,
      spark:
        `<path d="M22 7l3.6 10.4L36 22l-10.4 4.6L22 37l-3.6-10.4L8 22l10.4-4.6Z" fill="${lt}" opacity=".92"/>` +
        `<circle cx="22" cy="22" r="15" fill="none" stroke="${lt}" stroke-width="1" opacity=".45"/>`
    };
    const body = shapes[c.avatarPattern] || shapes.orbit;
    return (
      `<svg class="contrib-avatar" width="44" height="44" viewBox="0 0 44 44" role="img" aria-label="Avatar ${esc(name)}">` +
      `<defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1">` +
      `<stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${lighten(a, 40)}"/>` +
      `</linearGradient></defs>` +
      `<circle cx="22" cy="22" r="22" fill="url(#${id})"/>${body}</svg>`
    );
  }

  function handleHTML(c) {
    const handle = esc(c.handle || "");
    const url = c.url && c.url !== "#" ? String(c.url) : null;
    return url
      ? `<a class="contrib-handle" href="${esc(url)}" target="_blank" rel="noopener">${handle}</a>`
      : `<p class="contrib-handle">${handle}</p>`;
  }

  function contribCardHTML(c, badge) {
    const name = String(c.name || "").trim();
    const count = HAS_LOGIC ? Logic.countOf(name) : 0;
    const sig = c.signatureQuoteId && HAS_LOGIC ? Logic.quoteById(c.signatureQuoteId) : null;
    return (
      `<article class="contrib-card" style="--c-accent:${esc(c.accent || "#8a5a3b")}">` +
      `<div class="contrib-card__top">${avatarSVG(c)}` +
      `<div class="contrib-info">` +
      `<p class="contrib-name">${esc(name)}${badge ? ` <span class="contrib-badge">${esc(badge)}</span>` : ""}</p>` +
      `<p class="contrib-role">${esc(c.role || "")}</p>` +
      `<p class="contrib-focus">${esc(c.focus || "")}</p>` +
      `<p class="contrib-count">${count} kutipan terkurasi</p>` +
      handleHTML(c) +
      `</div></div>` +
      (sig
        ? `<button class="contrib-signature" type="button" data-action="show-quote" data-id="${esc(sig.id)}">` +
          `<span class="contrib-signature__label">Kutipan pilihan</span>` +
          `<span class="contrib-signature__text">${esc(sig.text)}</span>` +
          `</button>`
        : "") +
      `</article>`
    );
  }

  function contributorGridHTML() {
    return CONTRIBS.filter(c => c.contributorType === "core")
      .map(c => contribCardHTML(c, "Core Team"))
      .join("");
  }

function anotherQuotesHTML() {
  const figureQuotes = Logic.getQuotes().filter(q => q.contributorType === "public_figure");
  if (!figureQuotes.length) return "";
  const items = figureQuotes
    .map(q => {
      const source = q.source
        ? `<span class="another-quote__source">${esc(q.source)}</span>`
        : "";
      return (
        `<li><button type="button" class="another-quote" data-action="show-quote" data-id="${esc(q.id)}">` +
        `<span class="another-quote__text">${esc(q.text)}</span>` +
        `<span class="another-quote__author">${esc(q.author)}</span>` +
        source +
        `</button></li>`
      );
    })
    .join("");
  return (
    `<div class="contrib-extra__block"><h4>Another Quotes</h4>` +
    `<p class="contrib-extra__note">Kutipan tokoh dan pemikir pilihan. Ketuk salah satu untuk membukanya di layar utama.</p>` +
    `<ul class="another-quotes">${items}</ul></div>`
  );
}

function contributorExtraHTML() {
  if (!HAS_LOGIC) return "";
  const team = CONTRIBS.filter(c => c.contributorType !== "core");
  return `<div class="contrib-extra">${team.map(c => contribCardHTML(c, "Tim Internal")).join("")}${anotherQuotesHTML()}</div>`;
}

  function infoHTML(tab) {
    if (!LEGAL) return `<div class="prose"><p class="note">Konten legal belum tersedia.</p></div>`;
    const head = `<p class="note">Berlaku efektif: <b>${esc(LEGAL.effectiveDate)}</b> · Ditinjau ulang: <b>${esc(LEGAL.nextReview)}</b> · Versi dokumen: <b>${esc(LV)}</b> · Kontak: <b>${esc(CFG.email)}</b></p>`;
    if (tab === "tentang") {
      let html = LEGAL.tentang;
      html = html.replace('<div class="contrib-grid"></div>', `<div class="contrib-grid">${contributorGridHTML()}</div>`);
      html = html.replace('<div class="contrib-extra"></div>', contributorExtraHTML());
      return (
        `<div class="prose prose--legal">${html}</div>` +
        `<div class="data-tools">` +
        `<button class="btn btn--soft" type="button" data-action="export-data">Export JSON</button>` +
        `<label class="btn btn--soft data-tools__file">Import JSON<input type="file" accept="application/json" data-action="import-data" hidden></label>` +
        `<button class="btn btn--soft" type="button" data-action="export-notes-md">Export Catatan (.md)</button>` +
        `</div>`
      );
    }
    return `<div class="prose prose--legal">${head}${LEGAL[tab] || LEGAL.refund}</div>`;
  }

  /* ---------- paket ---------- */
  function pricingHTML() {
    const tier = getUserTier();
    const user = getCurrentUser();
    let note = "";
    const tr = trialRemaining(user);
    if (tr) note = `<p class="note">Sisa trial Plus: ${tr.text}${tr.warn ? ", kurang dari 24 jam" : ""}</p>`;
    else if (canStartTrial(user)) note = `<p class="note">Akunmu memenuhi syarat untuk uji coba Plus 3 hari.</p>`;

    const cards = TIERS.map(t => {
      const isCurrent = t.id === tier || (t.id === "gratis" && tier === "free");
      let cta;
      if (isCurrent) cta = `<button class="btn btn--block" disabled>Sedang kamu pakai</button>`;
      else if (t.id === "plus" && canStartTrial(user)) cta = `<button class="btn btn--block" data-action="start-trial">Uji Coba Plus 3 Hari</button>`;
      else if (t.id === "gratis") cta = `<button class="btn btn--block" disabled>Paket dasar</button>`;
      else cta = `<a class="btn btn--block" href="${esc(CFG.waitlistUrl)}" target="_blank" rel="noopener" data-action="waitlist" data-tier="${t.id}">Daftar Tunggu</a>`;
      const cls = `tier${t.featured ? " tier--featured" : ""}${t.id === "patron" ? " tier--patron" : ""}`;
      return (
        `<article class="${cls}">` +
        `<span class="badge ${t.status === "active" ? "badge--live" : "badge--soon"}">${esc(t.badge)}</span>` +
        `<h3 class="tier__name">${esc(t.name)}</h3>` +
        `<p class="tier__tag">${esc(t.tagline)}</p>` +
        `<p class="tier__price">${esc(t.priceLabel)}</p>` +
        (t.monthly ? `<p class="tier__year">${esc(t.yearlyLabel)}</p>` : "") +
        `<ul>${t.benefits.map(b => `<li>${esc(b)}</li>`).join("")}</ul>${cta}</article>`
      );
    }).join("");
    return note + `<div class="tiers">${cards}</div>`;
  }

  /* ---------- akun ---------- */
  function authHTML() {
    if (!Auth) return `<p class="empty">Modul akun belum termuat.</p>`;
    const session = Auth.getSession();
    return session ? profileHTML(session) : loginSignupHTML("login");
  }

  function loginSignupHTML(tab) {
    const tabsHTML =
      `<div class="tabs auth-tabs">` +
      `<button type="button" class="${tab === "login" ? "is-active" : ""}" data-action="auth-tab" data-tab="login">Masuk</button>` +
      `<span class="tabs__sep">·</span>` +
      `<button type="button" class="${tab === "signup" ? "is-active" : ""}" data-action="auth-tab" data-tab="signup">Daftar</button></div>`;
    if (tab === "login") {
      return (
        tabsHTML +
        `<form class="auth-form" id="auth-login-form" novalidate>` +
        `<button type="button" class="auth-google" data-action="auth-google">Lanjutkan dengan Google</button>` +
        `<div class="auth-sep">atau</div>` +
        `<div class="auth-field"><label for="auth-email">Email</label><input type="email" id="auth-email" required autocomplete="email" placeholder="nama@email.com"></div>` +
        `<div class="auth-field auth-field--password"><label for="auth-pass">Kata Sandi</label><input type="password" id="auth-pass" required autocomplete="current-password"><button type="button" class="auth-toggle-pass" data-action="auth-show-pass">Tampilkan</button></div>` +
        `<button type="button" class="link auth-forgot" data-action="auth-forgot">Lupa kata sandi?</button>` +
        `<button type="button" class="btn btn--block" data-action="auth-login-submit">Masuk</button></form>`
      );
    }
    return (
      tabsHTML +
      `<form class="auth-form" id="auth-signup-form" novalidate>` +
      `<button type="button" class="auth-google" data-action="auth-google">Daftar dengan Google</button>` +
      `<div class="auth-sep">atau</div>` +
      `<div class="auth-field"><label for="auth-name">Nama Panggilan</label><input type="text" id="auth-name" required maxlength="24" autocomplete="name" placeholder="Nama kamu"></div>` +
      `<div class="auth-field"><label for="auth-email2">Email</label><input type="email" id="auth-email2" required autocomplete="email" placeholder="nama@email.com"></div>` +
      `<div class="auth-field auth-field--password"><label for="auth-pass2">Kata Sandi</label><input type="password" id="auth-pass2" required minlength="8" autocomplete="new-password"><button type="button" class="auth-toggle-pass" data-action="auth-show-pass2">Tampilkan</button>` +
      `<div class="strength-meter" id="strength-meter" data-score="0"><span></span><span></span><span></span></div><p class="strength-label" id="strength-label"></p></div>` +
      `<p class="auth-consent">Dengan mendaftar, kamu menyetujui Ketentuan Layanan dan Kebijakan Privasi. Kata sandi disimpan sebagai hash SHA-256 di peramban ini.</p>` +
      `<button type="button" class="btn btn--block" data-action="auth-signup-submit">Buat Akun</button></form>`
    );
  }

  function savedListHTML() {
    const marks = Logic.readMarks();
    if (!marks.length) return `<p class="empty">Belum ada kutipan tersimpan.</p>`;
    const rows = marks.slice(0, 40).map(m => {
      if (typeof m === "string") {
        const q = Logic.quoteById(m);
        if (!q) return "";
        return `<li><button type="button" class="saved-item" data-action="show-quote" data-id="${esc(q.id)}"><b>Mantra 2027</b><span>${esc(q.text.slice(0, 68))}${q.text.length > 68 ? "…" : ""}</span></button></li>`;
      }
      const q = Logic.quoteById(m.quoteId) || Logic.pickQuoteForDate(m.date);
      if (!q) return "";
      return `<li><button type="button" class="saved-item" data-action="open-date" data-date="${esc(m.date)}"><b>${esc(formatShort(m.date))}</b><span>${esc(q.text.slice(0, 68))}${q.text.length > 68 ? "…" : ""}</span></button></li>`;
    }).join("");
    return `<ul class="saved-list">${rows}</ul>`;
  }

  function miniCalendarHTML() {
    const cells = [];
    for (let i = CFG.archiveDays - 1; i >= 0; i--) {
      const d = shiftDate(state.today, -i);
      const active = Logic.hasMark(d) || Logic.getNote(d).trim();
      cells.push(`<div class="mini-cal__cell${active ? " mini-cal__cell--active" : ""}" title="${formatShort(d)}"></div>`);
    }
    return `<div class="mini-cal" aria-label="Aktivitas ${CFG.archiveDays} hari terakhir">${cells.join("")}</div>`;
  }

  function flameLadderHTML(activeCount) {
    const active = SE.flameTier(activeCount).tier;
    return `<ol class="flame-ladder">${SE.FLAME_TIERS.map(
      t =>
        `<li class="flame-ladder__row${t.tier === active ? " is-active" : ""}" data-tier="${t.tier}">` +
        `<span class="flame-ladder__dot" style="--dot:${t.outer}"></span>` +
        `<span class="flame-ladder__name">${t.name}</span>` +
        `<span class="flame-ladder__range">${SE.flameRange(t)}</span></li>`
    ).join("")}</ol>`;
  }
  function flameSimHTML(days, founder) {
    const t = SE.flameTier(days);
    return (
      `<div class="flame-sim__stage" id="flame-preview">${SE.flameSVG(days, 46, founder)}</div>` +
      `<div class="flame-sim__meta"><b id="flame-sim-name">${t.name}</b><span id="flame-sim-range">${SE.flameRange(t)} · ${days} hari</span></div>`
    );
  }

  function profileHTML(session) {
    const user = getCurrentUser();
    const tier = user ? user.tier : "free";
    const labels = { free: "Gratis", plus: "Plus", supporter: "Supporter", patron: "Founding Patron" };
    const founder = tier === "patron";
    const marks = Logic.readMarks();
    const mantraCount = marks.filter(m => typeof m === "string").length;
    const streak = LS.read(K.streak, SE.DEFAULT_STREAK);
    const count = streak.count || 0;
    const t = SE.flameTier(count);
    const prog = SE.flameProgress(count);
    const simDays = state.flamePreview == null ? Math.max(1, count) : state.flamePreview;
    const graceText = streak.graceWeek === SE.weekKeyOf(state.today) && streak.graceUsed ? "Terpakai minggu ini" : "Tersedia (1 hari)";
    const tr = trialRemaining(user);
    const progressLabel = prog.next ? `${prog.remaining} hari lagi menuju ${prog.next.name}` : "Tingkat tertinggi tercapai";

    return (
      `<div class="profile-card">` +
      `<div class="flame-hero"><div class="flame-hero__avatar">${SE.flameSVG(count, 64, founder)}</div>` +
      `<div class="flame-hero__meta">` +
      `<p class="flame-hero__tier">${t.name}${founder ? ` <span class="founder-badge">Lencana Pendiri</span>` : ""}</p>` +
      `<p class="flame-hero__count">${count} hari berjalan · terbaik ${streak.best || 0} hari</p>` +
      (t.title && count >= 366 ? `<p class="profile-title">Gelar: ${t.title}</p>` : "") +
      `<div class="flame-progress" role="img" aria-label="${progressLabel}"><span class="flame-progress__bar" style="width:${prog.pct}%"></span></div>` +
      `<p class="flame-hero__next">${progressLabel}</p></div></div>` +
      SE.weekTrailHTML(streak, state.today) +
      SE.milestonesHTML(count, streak.best || 0) +
      `<div class="profile-row"><span>Nama</span><b>${esc(session.user.name)}</b></div>` +
      `<div class="profile-row"><span>Email</span><b>${esc(session.user.email)}</b></div>` +
      `<div class="profile-row"><span>Paket</span><span class="profile-badge">${labels[tier] || "Gratis"}</span></div>` +
      `<div class="profile-row"><span>Kutipan tersimpan</span><b>${marks.length}</b></div>` +
      (mantraCount ? `<div class="profile-row"><span>Mantra 2027 tersimpan</span><b>${mantraCount}</b></div>` : "") +
      `<div class="profile-row"><span>Jatah libur mingguan</span><b>${graceText}</b></div>` +
      (tr ? `<div class="profile-row"><span>Sisa trial</span><b>${tr.text}${tr.warn ? ", kurang dari 24 jam" : ""}</b></div>` : "") +
      (session.syncedAt ? `<div class="profile-row"><span>Sinkron terakhir</span><b>${new Date(session.syncedAt).toLocaleString("id-ID")}</b></div>` : "") +
      `<div class="flame-sim"><p class="flame-sim__label">Pratinjau tingkat api (simulasi lokal, tidak mengubah streak)</p>` +
      `<div class="flame-sim__head">${flameSimHTML(simDays, founder)}</div>` +
      `<input type="range" class="mixer__slider" min="1" max="500" value="${simDays}" data-action="flame-sim" aria-label="Simulasi jumlah hari streak">` +
      flameLadderHTML(simDays) + `</div>` +
      `<div class="profile-row"><span>Koleksi tersimpan</span></div>` +
      savedListHTML() +
      `<button class="btn btn--soft btn--block" data-action="auth-sync">Sinkronkan Data Lokal</button>` +
      `<button class="btn btn--soft btn--block" data-action="export-notes-md">Export Catatan (.md)</button>` +
      (canStartTrial(user) ? `<button class="btn btn--block" data-action="start-trial">Uji Coba Plus 3 Hari</button>` : "") +
      `<div class="auth-field"><label for="tier-select">Paket</label>` +
      `<select class="tier-select" id="tier-select" data-action="auth-set-tier">` +
      ["free", "plus", "supporter", "patron"]
        .map(v => `<option value="${v}" ${tier === v ? "selected" : ""}>${labels[v]}</option>`)
        .join("") +
      `</select></div>` +
      `<div class="profile-row"><span>Aktivitas ${CFG.archiveDays} hari</span></div>` +
      miniCalendarHTML() +
      `<button class="btn btn--block" data-action="auth-logout">Keluar</button></div>`
    );
  }

  function updateFlameSim(days) {
    state.flamePreview = days;
    const founder = isFounder();
    const stage = $("#flame-preview");
    if (stage) stage.innerHTML = SE.flameSVG(days, 46, founder);
    const t = SE.flameTier(days);
    const name = $("#flame-sim-name");
    if (name) name.textContent = t.name;
    const range = $("#flame-sim-range");
    if (range) range.textContent = `${SE.flameRange(t)} · ${days} hari`;
    $$(".flame-ladder__row").forEach(row => row.classList.toggle("is-active", Number(row.dataset.tier) === t.tier));
  }

  function updateAuthButton() {
    const btn = $("#auth-btn");
    if (!btn || !Auth) return;
    const s = Auth.getSession();
    btn.textContent = s ? String(s.user.name).slice(0, 12) : "Masuk";
  }

  function setFieldError(formEl, inputId, msg) {
    const input = formEl.querySelector("#" + inputId);
    if (!input) return;
    input.classList.add("is-invalid");
    let err = input.parentElement.querySelector(".auth-error");
    if (!err) {
      err = document.createElement("p");
      err.className = "auth-error";
      err.setAttribute("role", "alert");
      input.parentElement.appendChild(err);
    }
    err.textContent = msg;
  }
  function clearFieldErrors(formEl) {
    $$(".auth-error", formEl).forEach(e => e.remove());
    $$(".is-invalid", formEl).forEach(e => e.classList.remove("is-invalid"));
  }
  function setLoading(btn, loading, label) {
    if (!btn) return;
    btn.disabled = !!loading;
    btn.textContent = loading ? "Memproses…" : label;
  }
  const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  async function handleLogin() {
    const form = $("#auth-login-form");
    if (!form) return;
    clearFieldErrors(form);
    const email = $("#auth-email").value.trim();
    const pass = $("#auth-pass").value;
    if (!email) return setFieldError(form, "auth-email", "Email wajib diisi.");
    if (!EMAIL_RE.test(email)) return setFieldError(form, "auth-email", "Format email tidak valid.");
    if (!pass) return setFieldError(form, "auth-pass", "Kata sandi wajib diisi.");
    const btn = form.querySelector("[data-action='auth-login-submit']");
    setLoading(btn, true, "Masuk");
    try {
      await Auth.login(email, pass);
      updateAuthButton();
      paintStreak();
      closeDialog();
      if (state.ready) render(state.date, state.quote ? state.quote.id : null);
      toast("Berhasil masuk. Urutan kutipanmu kini mengikuti akun.");
    } catch (e) {
      setFieldError(form, "auth-pass", e.message);
    }
    setLoading(btn, false, "Masuk");
  }

  async function handleSignup() {
    const form = $("#auth-signup-form");
    if (!form) return;
    clearFieldErrors(form);
    const name = $("#auth-name").value.trim();
    const email = $("#auth-email2").value.trim();
    const pass = $("#auth-pass2").value;
    if (!name) return setFieldError(form, "auth-name", "Nama wajib diisi.");
    if (!email) return setFieldError(form, "auth-email2", "Email wajib diisi.");
    if (!EMAIL_RE.test(email)) return setFieldError(form, "auth-email2", "Format email tidak valid.");
    if (pass.length < 8) return setFieldError(form, "auth-pass2", "Kata sandi minimal 8 karakter.");
    const btn = form.querySelector("[data-action='auth-signup-submit']");
    setLoading(btn, true, "Buat Akun");
    try {
      await Auth.signup(name, email, pass);
      updateAuthButton();
      paintStreak();
      closeDialog();
      if (state.ready) render(state.date, state.quote ? state.quote.id : null);
      toast("Akun berhasil dibuat.");
    } catch (e) {
      setFieldError(form, "auth-email2", e.message);
    }
    setLoading(btn, false, "Buat Akun");
  }

  async function handleGoogleAuth() {
    try {
      await Auth.loginWithGoogle();
      updateAuthButton();
      paintStreak();
      closeDialog();
      if (state.ready) render(state.date, state.quote ? state.quote.id : null);
      toast("Berhasil masuk dengan Google.");
    } catch (e) {
      toast("Gagal masuk dengan Google.");
    }
  }

  function updateStrength() {
    const pass = $("#auth-pass2");
    if (!pass) return;
    const v = pass.value;
    let score = 0;
    if (v.length >= 8) score++;
    if (/[A-Z]/.test(v) && /[a-z]/.test(v)) score++;
    if (/\d/.test(v) || /[^A-Za-z0-9]/.test(v)) score++;
    const meter = $("#strength-meter");
    const label = $("#strength-label");
    if (meter) meter.dataset.score = String(score);
    if (label) label.textContent = ["", "Lemah", "Cukup", "Kuat"][score];
  }

  /* ---------- ekspor & impor ---------- */
  function downloadBlob(blob, name) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  function exportData() {
    const data = {};
    Logic.exportKeys().forEach(k => {
      const v = localStorage.getItem(k);
      if (v != null) data[k] = v;
    });
    data._exportedAt = new Date().toISOString();
    downloadBlob(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }), `quoteshariini-backup-${getWIBDateStr()}.json`);
    toast("Data diekspor tanpa kredensial akun.");
  }
  function importData(file) {
    const reader = new FileReader();
    reader.onload = e => {
      let data;
      try {
        data = JSON.parse(e.target.result);
      } catch (err) {
        toast("File JSON tidak valid.");
        return;
      }
      if (!data || typeof data !== "object" || Array.isArray(data)) return toast("Struktur berkas cadangan tidak dikenali.");
      const allowed = Logic.exportKeys();
      let restored = 0;
      allowed.forEach(k => {
        if (typeof data[k] === "string") {
          try {
            JSON.parse(data[k]);
            localStorage.setItem(k, data[k]);
            restored++;
          } catch (err) {
            /* Nilai bukan JSON valid; lewati agar data lama tidak rusak. */
          }
        }
      });
      if (!restored) return toast("Tidak ada data yang bisa dipulihkan dari berkas ini.");
      toast("Data dipulihkan. Memuat ulang…");
      setTimeout(() => location.reload(), 800);
    };
    reader.readAsText(file);
  }
  function exportNotesMarkdown() {
    if (!hasSupporterPerks()) {
      toast(`Ekspor catatan tersedia untuk Supporter dan Founding Patron. <button class="link" data-action="open-pricing">Lihat paket</button>`);
      return;
    }
    const entries = Object.entries(Logic.readNotes())
      .filter(([d, t]) => isDateStr(d) && t && String(t).trim())
      .sort((a, b) => a[0].localeCompare(b[0]));
    if (!entries.length) return toast("Belum ada catatan untuk diekspor.");
    let md = "# Catatan Pribadi · Quotes Hari Ini\n\n";
    entries.forEach(([d, note]) => {
      const mark = Logic.readMarks().find(m => typeof m === "object" && m.date === d);
      const q = (mark && Logic.quoteById(mark.quoteId)) || Logic.pickQuoteForDate(d);
      md += `## ${formatLong(d)}\n\n`;
      if (q) md += `> "${q.text}" (${q.author})\n\n`;
      md += String(note).trim() + "\n\n";
    });
    downloadBlob(new Blob([md], { type: "text/markdown;charset=utf-8" }), `quoteshariini-catatan-${getWIBDateStr()}.md`);
    toast("Catatan diekspor.");
    track("export_notes_md");
  }

  /* ---------- kartu berbagi ---------- */
  function shareHTML() {
    const note = isPaid()
      ? "Watermark dimatikan untuk paket berbayar."
      : `Watermark aktif di paket Gratis. <button class="link" data-action="open-pricing">Hilangkan lewat Plus</button>`;
    return (
      `<div class="share-ratio-group">` +
      `<label><input type="radio" name="ratio" value="9:16" ${state.card.ratio === "9:16" ? "checked" : ""} data-action="set-ratio"> 9:16</label>` +
      `<label><input type="radio" name="ratio" value="4:5" ${state.card.ratio === "4:5" ? "checked" : ""} data-action="set-ratio"> 4:5</label></div>` +
      `<div class="share-actions"><button class="btn" data-action="download-card">Unduh PNG</button>` +
      `<button class="btn btn--soft" data-action="share-card">Bagikan</button></div>` +
      `<div class="card-preview" data-ratio="${state.card.ratio}"><img id="card-img" alt="Pratinjau kartu" hidden><p class="empty" id="card-loading">Merender…</p></div>` +
      `<p class="share-note">${note}</p>`
    );
  }

  async function renderCard(style) {
    if (!state.quote || typeof ShareCard === "undefined") return;
    const seq = ++state.card.seq;
    state.card.style = style;
    const result = await ShareCard.render({
      quote: state.quote,
      date: getActiveShareDate(),
      style,
      ratio: state.card.ratio,
      paid: isPaid(),
      domain: CFG.domain
    });
    if (seq !== state.card.seq) return;
    if (!result) {
      const ld = $("#card-loading");
      if (ld) ld.textContent = "Kartu gagal dirender. Coba ganti gaya atau muat ulang.";
      return;
    }
    if (state.card.url) URL.revokeObjectURL(state.card.url);
    state.card.blob = result.blob;
    state.card.url = URL.createObjectURL(result.blob);
    const img = $("#card-img");
    if (img) {
      img.src = state.card.url;
      img.hidden = false;
      const ld = $("#card-loading");
      if (ld) ld.remove();
    }
  }

  function downloadCard() {
    if (!state.card.blob) return toast("Kartu masih dirender.");
    ShareCard.download(state.card.blob, ShareCard.filenameFor(state.quote, getActiveShareDate()));
    track("share_card_created", { style: state.card.style, action: "download" });
  }
  async function shareCardAction() {
    if (!state.card.blob) return toast("Kartu masih dirender.");
    const res = await ShareCard.share({
      blob: state.card.blob,
      quote: state.quote,
      date: getActiveShareDate(),
      domain: CFG.domain
    });
    if (res === "shared") {
      toast("Kartu dibagikan.");
      track("share_card_created", { action: "share" });
    } else if (res === "downloaded") {
      toast("Share sheet tidak tersedia. PNG diunduh sebagai gantinya.");
      track("share_card_created", { action: "download" });
    }
  }

  async function copyText(text, msg) {
    try {
      await navigator.clipboard.writeText(text);
      toast(msg);
    } catch (e) {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand("copy");
        toast(msg);
      } catch (e2) {
        toast("Gagal menyalin.");
      }
      ta.remove();
    }
  }
  function copyQuote() {
    const q = state.quote;
    if (!q) return;
    const url = ShareCard.linkFor(q, getActiveShareDate());
    copyText(`"${q.text}"\n\n(${q.author})\n\n${url}`, "Kutipan dan tautannya disalin.");
    track("copy_quote");
  }

  /* ---------- audio ---------- */
  function updateAudioCapsule() {
    const capsule = $("#audio-capsule");
    if (!capsule) return;
    const on = typeof AudioEngine !== "undefined" && AudioEngine.isPlaying();
    capsule.classList.toggle("is-playing", on);
    const play = $(".audio-capsule__play", capsule);
    if (play) play.setAttribute("aria-pressed", String(on));
    const dot = $("#audio-dot");
    const eq = $("#audio-eq");
    const label = $("#audio-label");
    if (dot) dot.hidden = on;
    if (eq) eq.hidden = !on;
    if (label) label.textContent = on && state.audioTrack ? state.audioTrack.name : "Suara";
    if (typeof AmbientCanvas !== "undefined" && AmbientCanvas.setMood) {
      AmbientCanvas.setMood({ rain: !!(on && state.audioTrack && state.audioTrack.rain) });
    }
    if (on) startEq();
    else stopEq();
  }
  function startEq() {
    if (eqRaf || typeof AudioEngine === "undefined") return;
    const bars = $$("#audio-eq .eq__bar");
    if (!bars.length) return;
    bars.forEach(b => (b.style.animation = "none"));
    const loop = () => {
      const lv = AudioEngine.getLevels();
      bars.forEach((b, i) => (b.style.transform = `scaleY(${clamp(lv[i] || 0, 0.25, 1)})`));
      eqRaf = requestAnimationFrame(loop);
    };
    loop();
  }
  function stopEq() {
    if (eqRaf) cancelAnimationFrame(eqRaf);
    eqRaf = null;
    $$("#audio-eq .eq__bar").forEach(b => {
      b.style.animation = "";
      b.style.transform = "";
    });
  }
  function claimAudioLock() {
    try {
      localStorage.setItem(K.audioLock, `${Date.now()}:${TAB_ID}`);
    } catch (e) {
      /* Kunci antar-tab bersifat best effort. */
    }
  }
  function toggleAudio() {
    if (typeof AudioEngine === "undefined") return;
    if (AudioEngine.isPlaying()) {
      AudioEngine.pause();
    } else {
      const t = state.audioTrack || AudioEngine.tracks[0];
      state.audioTrack = AudioEngine.play(t.id);
      if (state.audioTrack) {
        LS.write(K.lastTrackId, state.audioTrack.id);
        claimAudioLock();
      } else {
        toast("Peramban ini tidak mendukung Web Audio.");
      }
    }
    updateAudioCapsule();
  }
  function playTrack(id) {
    if (typeof AudioEngine === "undefined") return;
    const t = AudioEngine.tracks.find(x => x.id === id);
    if (!t) return;
    state.audioTrack = AudioEngine.play(t.id);
    LS.write(K.lastTrackId, t.id);
    claimAudioLock();
    updateAudioCapsule();
    if (state.dialog && state.dialog.type === "audio") paintDialog();
  }
  function nextTrack() {
    if (typeof AudioEngine === "undefined") return;
    if (!AudioEngine.getCurrentTrack()) return toggleAudio();
    const t = AudioEngine.nextTrack();
    if (t) {
      state.audioTrack = t;
      LS.write(K.lastTrackId, t.id);
      claimAudioLock();
      updateAudioCapsule();
    }
    if (state.dialog && state.dialog.type === "audio") paintDialog();
  }
  function audioHTML() {
    if (typeof AudioEngine === "undefined") return `<p class="empty">Audio engine tidak tersedia.</p>`;
    const current = AudioEngine.getCurrentTrack();
    const playing = AudioEngine.isPlaying();
    const list = AudioEngine.tracks
      .map(t => {
        const active = current && current.id === t.id;
        const tail =
          active && playing
            ? `<div class="eq"><span class="eq__bar"></span><span class="eq__bar"></span><span class="eq__bar"></span></div>`
            : `<span class="track-item__num">${playing ? "▸" : "·"}</span>`;
        return (
          `<button class="track-item${active ? " is-playing" : ""}" data-action="audio-play" data-id="${t.id}">` +
          `<span class="track-item__num">${p2(t.id)}</span>` +
          `<div class="track-item__info"><p class="track-item__name">${esc(t.name)}</p>${t.mood ? `<p class="track-item__mood">${esc(t.mood)}</p>` : ""}</div>${tail}</button>`
        );
      })
      .join("");
    const opts = [
      { v: 0, l: "Mati" },
      { v: 15, l: "15 mnt" },
      { v: 30, l: "30 mnt" },
      { v: 25, l: "Fokus 25 mnt", bell: true }
    ];
    const sleepBtns = opts
      .map(o => `<button class="sleep-btn${state.audioSleep === o.v ? " is-active" : ""}" data-action="audio-sleep" data-min="${o.v}" data-bell="${o.bell ? 1 : 0}">${o.l}</button>`)
      .join("");
    return (
      `<div class="audio-header"><h3 class="audio-header__title">${playing ? "Sedang diputar" : "Pilih soundscape"}</h3>` +
      `<div class="audio-header__controls">` +
      `<button class="audio-btn${playing ? " is-active" : ""}" data-action="audio-toggle" aria-label="Putar atau jeda">${playing ? "❚❚" : "▶"}</button>` +
      `<button class="audio-btn" data-action="next-track" aria-label="Trek berikutnya">⏭</button></div></div>` +
      `<div class="track-list">${list}</div>` +
      `<div class="mixer">` +
      `<div class="mixer__row"><span>Melodi</span><input type="range" class="mixer__slider" min="0" max="100" value="${state.audioPianoVol}" data-action="audio-piano" aria-label="Volume melodi"><span class="mixer__value" id="piano-val">${state.audioPianoVol}%</span></div>` +
      `<div class="mixer__row"><span>Latar</span><input type="range" class="mixer__slider" min="0" max="100" value="${state.audioNoiseVol}" data-action="audio-noise" aria-label="Volume latar"><span class="mixer__value" id="noise-val">${state.audioNoiseVol}%</span></div></div>` +
      `<div class="sleep-timer"><span class="sleep-timer__label">Timer</span>${sleepBtns}</div>`
    );
  }

  /* ---------- tema & zen ---------- */
  function paintThemeMeta() {
    const dark = document.documentElement.dataset.theme === "dark";
    const icon = $("#theme-icon");
    if (icon) icon.textContent = dark ? "☾" : "◐";
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", dark ? "#0c0d12" : "#f6f2ea");
  }
  function setZen(on) {
    document.body.classList.toggle("is-zen", on);
    const btn = $("[data-action='toggle-zen']");
    if (btn) {
      btn.setAttribute("aria-pressed", String(on));
      btn.classList.toggle("is-zen-active", on);
    }
  }

  /* ---------- gestur ---------- */
  function attachGestures() {
    const card = $(".quote-card");
    if (card) {
      let sx = 0;
      let sy = 0;
      let st = 0;
      card.addEventListener("touchstart", e => {
        if (e.touches.length !== 1) return;
        sx = e.touches[0].clientX;
        sy = e.touches[0].clientY;
        st = Date.now();
      }, { passive: true });
      card.addEventListener("touchend", e => {
        if (Date.now() - st > 600 || state.mode !== "date" || !state.ready) return;
        const dx = e.changedTouches[0].clientX - sx;
        const dy = e.changedTouches[0].clientY - sy;
        if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) render(shiftDate(state.date, dx > 0 ? -1 : 1));
      }, { passive: true });
    }
    const head = $(".dialog__head");
    if (head) {
      let y0 = null;
      head.addEventListener("touchstart", e => { y0 = e.touches[0].clientY; }, { passive: true });
      head.addEventListener("touchend", e => {
        if (y0 == null) return;
        const dy = e.changedTouches[0].clientY - y0;
        y0 = null;
        if (dy > 80 && window.innerWidth < 600) closeDialog();
      }, { passive: true });
    }
  }

  /* ---------- event ---------- */
  document.addEventListener("click", e => {
    const el = e.target.closest("[data-action]");
    if (!el) return;
    const a = el.dataset.action;
    const stop = () => e.preventDefault();
    switch (a) {
      case "reload-page": location.reload(); break;
      case "open-info": stop(); showModal("info", el.dataset.tab || "tentang"); break;
      case "open-pricing": stop(); showModal("pricing"); break;
      case "open-share": stop(); showModal("share", state.card.style); break;
      case "open-audio": stop(); showModal("audio"); break;
      case "open-auth": stop(); showModal("auth"); break;
      case "close": stop(); closeDialog(); break;
      case "set-tab":
        if (!state.dialog) break;
        state.dialog.tab = el.dataset.tab;
        if (state.dialog.type === "share") state.card.style = el.dataset.tab;
        paintDialog();
        break;
      case "show-quote": stop(); showQuoteById(el.dataset.id); break;
      case "open-date": stop(); closeDialog(); render(el.dataset.date); break;
      case "bookmark": toggleBookmark(); break;
      case "prev-day": if (state.mode === "date") render(shiftDate(state.date, -1)); break;
      case "next-day": if (state.mode === "date") render(shiftDate(state.date, 1)); break;
      case "today": stop(); render(getWIBDateStr()); break;
      case "random": stop(); enterRandom(state.randomCat); break;
      case "random-filter": stop(); enterRandom(el.dataset.cat); break;
      case "toggle-theme": {
        const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
        document.documentElement.dataset.theme = next;
        LS.write(K.theme, next);
        paintThemeMeta();
        break;
      }
      case "toggle-zen": setZen(!document.body.classList.contains("is-zen")); break;
      case "copy-plain": copyQuote(); break;
      case "download-card": downloadCard(); break;
      case "share-card": shareCardAction(); break;
      case "toggle-note": {
        const n = $("#margin-note");
        if (!n) break;
        const open = n.classList.toggle("is-visible");
        el.classList.toggle("is-open", open);
        el.setAttribute("aria-expanded", String(open));
        if (open) n.focus();
        break;
      }
      case "toggle-audio":
      case "audio-toggle":
        toggleAudio();
        if (state.dialog) paintDialog();
        break;
      case "audio-play": playTrack(parseInt(el.dataset.id, 10)); break;
      case "next-track": nextTrack(); break;
      case "audio-sleep": {
        state.audioSleep = parseInt(el.dataset.min, 10);
        const bell = el.dataset.bell === "1";
        if (typeof AudioEngine !== "undefined") {
          AudioEngine.setSleepTimer(state.audioSleep, () => {
            state.audioSleep = 0;
            updateAudioCapsule();
            if (state.dialog && state.dialog.type === "audio") paintDialog();
          }, bell);
        }
        if (bell && state.audioSleep) toast("Fokus 25 menit mulai. Lonceng berbunyi di akhir.");
        paintDialog();
        break;
      }
      case "export-data": exportData(); break;
      case "export-notes-md": exportNotesMarkdown(); break;
      case "waitlist": track("waitlist_click", { tier: el.dataset.tier }); break;
      case "start-trial": startTrial(); break;
      case "auth-tab": $("#dialog-body").innerHTML = loginSignupHTML(el.dataset.tab); break;
      case "auth-login-submit": handleLogin(); break;
      case "auth-signup-submit": handleSignup(); break;
      case "auth-google": handleGoogleAuth(); break;
      case "auth-show-pass":
      case "auth-show-pass2": {
        const inp = $(a === "auth-show-pass" ? "#auth-pass" : "#auth-pass2");
        if (!inp) break;
        const show = inp.type === "password";
        inp.type = show ? "text" : "password";
        el.textContent = show ? "Sembunyikan" : "Tampilkan";
        break;
      }
      case "auth-forgot":
        $("#dialog-body").innerHTML =
          `<form class="auth-form" novalidate>` +
          `<div class="auth-field"><label for="auth-recover-email">Email</label><input type="email" id="auth-recover-email" required placeholder="nama@email.com"></div>` +
          `<button type="button" class="btn btn--block" data-action="auth-recover-submit">Kirim Tautan Pemulihan</button>` +
          `<button type="button" class="link auth-back" data-action="auth-tab" data-tab="login">Kembali</button></form>`;
        break;
      case "auth-recover-submit": toast("Jika email terdaftar, tautan pemulihan sudah dikirim."); break;
      case "auth-logout":
        Auth.logout().then(() => {
          updateAuthButton();
          closeDialog();
          paintStreak();
          if (state.ready) render(state.date);
          toast("Berhasil keluar. Urutan kutipan kembali ke seed perangkat.");
        });
        break;
      case "auth-sync":
        Auth.syncLocalData({ bookmarks: Logic.readMarks(), notes: Logic.readNotes() }).then(r => {
          toast("Data tersinkron: " + new Date(r.syncedAt).toLocaleString("id-ID"));
          paintDialog();
        });
        break;
    }
  });

  document.addEventListener("input", e => {
    const el = e.target;
    if (el.id === "auth-pass2") return updateStrength();
    const a = el.dataset ? el.dataset.action : null;
    if (a === "flame-sim") return updateFlameSim(clamp(parseInt(el.value, 10) || 1, 1, 500));
    if (a === "audio-piano" || a === "audio-noise") {
      const v = parseInt(el.value, 10);
      state[a === "audio-piano" ? "audioPianoVol" : "audioNoiseVol"] = v;
      LS.write(a === "audio-piano" ? K.audioPianoVol : K.audioNoiseVol, v);
      const out = $(a === "audio-piano" ? "#piano-val" : "#noise-val");
      if (out) out.textContent = v + "%";
      if (typeof AudioEngine !== "undefined") AudioEngine.setVolumes(state.audioPianoVol, state.audioNoiseVol);
    }
  });

  document.addEventListener("change", e => {
    const el = e.target;
    if (!el.dataset) return;
    const a = el.dataset.action;
    if (a === "import-data" && el.files && el.files[0]) importData(el.files[0]);
    if (a === "auth-set-tier") {
      Auth.updateUserTier(el.value);
      toast("Paket diubah.");
      paintDialog();
      updateAuthButton();
      paintStreak();
      if (state.ready) updateNav();
    }
    if (a === "set-ratio") {
      state.card.ratio = el.value;
      const pv = $(".card-preview");
      if (pv) pv.dataset.ratio = state.card.ratio;
      renderCard(state.card.style);
    }
  });

  document.addEventListener("keydown", e => {
    const dec = document.getElementById("dec-modal");
    const decOpen = dec && !dec.hidden;
    if (e.key === "Escape") {
      if (state.dialog) return closeDialog();
      if (decOpen) return;
      if (document.body.classList.contains("is-zen")) {
        setZen(false);
        const btn = $("[data-action='toggle-zen']");
        if (btn) btn.focus();
      }
      return;
    }
    if (state.dialog || decOpen || !state.ready) return;
    if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
    const t = e.target;
    if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.tagName === "SELECT" || t.isContentEditable)) return;
    if (state.mode !== "date") return;
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      render(shiftDate(state.date, -1));
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      render(shiftDate(state.date, 1));
    }
  });

  window.addEventListener("hashchange", () => {
    if (suppressHash) {
      suppressHash = false;
      return;
    }
    if (state.ready) routeFromURL();
  });

  window.addEventListener("storage", e => {
    if (!HAS_LOGIC) return;
    if (e.key === K.marks) {
      state.bookmarks = Logic.readMarks();
      updateBookmarkBtn();
      if (state.dialog && state.dialog.type === "auth") paintDialog();
      return;
    }
    if (e.key === K.seed && state.ready) {
      render(state.date);
      return;
    }
    if (e.key !== K.audioLock || !e.newValue) return;
    if (e.newValue.split(":")[1] === TAB_ID) return;
    if (typeof AudioEngine !== "undefined" && AudioEngine.isPlaying()) {
      AudioEngine.pause();
      updateAudioCapsule();
      toast("Audio dipindah ke tab lain.");
    }
  });

  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) tickCountdown();
  });

  /* ---------- verifikasi mandiri ---------- */
  async function selfTest() {
    const fail = [];
    const check = (name, ok) => {
      console.assert(ok, "selfTest gagal: " + name);
      if (!ok) fail.push(name);
    };

    check("modul inti termuat", HAS_LOGIC && SE && typeof ShareCard !== "undefined" && typeof AudioEngine !== "undefined" && typeof AmbientCanvas !== "undefined" && typeof DecemberEvent !== "undefined");
    check("config dan legal termuat", TIERS.length === 4 && !!LEGAL && CFG.email === "haloquoteshariini@gmail.com");

    const quotes = Logic.getQuotes();
    const report = Logic.validation();
    check("quotes.json termuat", quotes.length > 0);
    check("tidak ada baris ditolak", report.rejected === 0);
    check("id unik", new Set(quotes.map(q => q.id)).size === quotes.length);
    check("teks unik", new Set(quotes.map(q => q.text)).size === quotes.length);
    check("maks 240 karakter", quotes.every(q => q.text.length <= 240));
    check("kategori valid", quotes.every(q => CFG.categories.indexOf(q.category) !== -1));
    check("regex id 5 digit", Logic.isQuoteMark("q00001") && !Logic.isQuoteMark("q01") && !Logic.isQuoteMark("q000001"));
    check("kontributor punya kutipan", CONTRIBS.every(c => Logic.countOf(c.name) > 0));
    check("signature quote tersedia", CONTRIBS.filter(c => c.signatureQuoteId).every(c => !!Logic.quoteById(c.signatureQuoteId)));
    check("tokoh publik bersumber", Logic.authorsByType("public_figure").every(f => {
      const q = Logic.quoteById(f.sampleId);
      return q && !!q.source;
    }));
    check("tidak ada kontributor pembaca", Logic.authorsByType("community").length === 0);

    check("logic (seed, bookmark, catatan, auth)", await Logic.selfTest());
    check("streak", SE.selfTest());
    check("kartu berbagi", await ShareCard.selfTest());
    check("audio", await AudioEngine.selfTest());
    check("ambient", AmbientCanvas.selfTest());
    check("blind box", DecemberEvent.selfTest());

    const q0 = quotes[0];
    check("tautan berbagi membawa q", ShareCard.linkFor(q0, "2026-12-01").includes("&q=" + q0.id));
    check("deep link resolve", Logic.quoteById(q0.id) === q0);
    check("ekspor tanpa kredensial", !Logic.exportKeys().includes(K.authUsers) && Logic.exportKeys().includes(K.seed));
    check("mount UI lengkap", !HAS_QUOTE_UI || (!!$("#quote-skeleton") && !!$("#quote-error") && !!$("#quote-content") && !!$("#random-filters") && !!$("#quote-source")));
    check("filter acak berbeda hasil", Logic.nextRandom("Jam2Pagi").category === "Jam2Pagi");

    if (fail.length) return fail;
    return "ok";
  }

  /* ---------- init ---------- */
  async function loadQuotes() {
    try {
      const res = await fetch("quotes.json", { cache: "no-cache" });
      if (!res.ok) throw new Error("HTTP " + res.status);
      const data = await res.json();
      const report = Logic.setQuotes(data);
      if (!report.accepted) throw new Error("Tidak ada kutipan valid di quotes.json.");
      Logic.migrateBookmarks();
      state.bookmarks = Logic.readMarks();
      state.ready = true;
      showContent();
      routeFromURL();
      DecemberEvent.init();
      if (report.rejected) toast(`${report.rejected} baris kutipan dilewati karena tidak lolos validasi.`);
      track("quote_view", { date: state.date });
    } catch (err) {
      showLoadError(err);
    }
  }

  function init() {
    if (!HAS_LOGIC) {
      showLoadError(new Error("core.js tidak termuat."));
      return;
    }
    Logic.migrateStorage();
    const saved = LS.read(K.theme, matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
    document.documentElement.dataset.theme = saved === "dark" ? "dark" : "light";
    paintThemeMeta();
    const lv = $("#legal-version");
    if (lv) lv.textContent = LV;

    updateAuthButton();
    checkTrialExpiry();
    state.bookmarks = Logic.readMarks();
    state.streak = LS.read(K.streak, SE ? SE.DEFAULT_STREAK : { count: 0 });
    paintStreak();

    if (typeof AudioEngine !== "undefined") {
      AudioEngine.setVolumes(state.audioPianoVol, state.audioNoiseVol);
      const lastId = LS.read(K.lastTrackId, null);
      const t = AudioEngine.tracks.find(x => x.id === lastId);
      if (t) state.audioTrack = t;
    }

    const note = $("#margin-note");
    if (note) {
      note.addEventListener("input", () => {
        if (state.mode !== "date" || !state.date) return;
        if (!Logic.setNote(state.date, note.value)) toast("Catatan tidak tersimpan. Penyimpanan lokal penuh.");
      });
      note.addEventListener("blur", () => {
        if (state.mode !== "date" || !state.date) return;
        Logic.setNote(state.date, note.value.trim());
        note.value = Logic.getNote(state.date);
      });
    }

    const overlay = $("#overlay");
    if (overlay) overlay.addEventListener("click", closeDialog);
    const dialog = $("#dialog");
    if (dialog) dialog.addEventListener("click", e => { if (e.target === dialog) closeDialog(); });

    attachGestures();
    updateAudioCapsule();
    if (typeof AmbientCanvas !== "undefined") AmbientCanvas.init();
    tickCountdown();
    if (HAS_QUOTE_UI) loadQuotes();
  }

  init();

  window.QuotesApp = Object.freeze({
    pickQuoteForDate: d => (HAS_LOGIC ? Logic.pickQuoteForDate(d) : null),
    getWIBDateStr,
    flameTier: n => (SE ? SE.flameTier(n) : null),
    selfTest
  });
})();