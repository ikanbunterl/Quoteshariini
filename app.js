/* ============================================================
Quotes Hari Ini — app.js (v6.4)
Perubahan v6.4: Avatar Api Streak SVG lima tingkat beserta progres dan
pratinjau di modal Akun, bookmark dua format (tanggal harian dan ID
mantra Blind Box), pintasan keyboard desktop, hash kata sandi SHA-256,
dan pengecualian kredensial akun dari ekspor JSON.
Navigasi harian tetap ditangani #btn-prev, #btn-next, dan #btn-today.
============================================================ */

(() => {
  "use strict";

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const clamp = (n, a, b) => Math.max(a, Math.min(b, n));

  const ESC_MAP = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
  const esc = s => String(s).replace(/[&<>"']/g, c => ESC_MAP[c]);

  const CFG =
    typeof SITE_CONFIG !== "undefined"
      ? SITE_CONFIG
      : {
          domain: "quoteshariini.id",
          waitlistUrl: "#",
          archiveDays: 30,
          freeBookmarkLimit: 10,
          email: "haloquoteshariini@gmail.com"
        };

  const TIERS = typeof PRICING_DATA !== "undefined" ? PRICING_DATA : [];
  const LV = typeof LEGAL_VERSION !== "undefined" ? LEGAL_VERSION : "dev";
  const LEGAL = typeof LEGAL_CONTENT !== "undefined" ? LEGAL_CONTENT : null;
  const QUOTES = typeof QUOTES_DATA !== "undefined" ? QUOTES_DATA : [];
  const CONTRIBS = typeof CONTRIBUTOR_DATA !== "undefined" ? CONTRIBUTOR_DATA : [];

  const K = {
    theme: "quotes-theme",
    marks: "quotes-bookmarks",
    streak: "quotes-streak",
    notes: "quotes-notes",
    authSession: "quotes-auth-session",
    authUsers: "quotes-auth-users",
    audioPianoVol: "quotes-audio-piano",
    audioNoiseVol: "quotes-audio-noise",
    lastTrackId: "quotes-last-track",
    audioLock: "quotes-audio-lock"
  };

  const TAB_ID = Math.random().toString(36).slice(2);

  const LS = {
    read(k, f) {
      try {
        const v = localStorage.getItem(k);
        return v == null ? f : JSON.parse(v);
      } catch (e) {
        return f;
      }
    },
    write(k, v) {
      try {
        localStorage.setItem(k, JSON.stringify(v));
        return true;
      } catch (e) {
        return false;
      }
    }
  };

  function migrateStorage() {
    const K_OLD = {
      theme: "puisi-theme",
      marks: "puisi-bookmarks",
      streak: "puisi-streak",
      notes: "puisi-notes"
    };
    Object.keys(K_OLD).forEach(k => {
      const v = localStorage.getItem(K_OLD[k]);
      if (v != null && localStorage.getItem(K[k]) == null) localStorage.setItem(K[k], v);
      localStorage.removeItem(K_OLD[k]);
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

  function track(name, props) {
    try {
      if (window.plausible) window.plausible(name, { props });
      else if (window.umami && window.umami.track) window.umami.track(name, props);
    } catch (e) {
      /* Analitik bersifat opsional dan tidak boleh menggagalkan alur utama. */
    }
  }

  /* ---------- hash kata sandi ---------- */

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
    // shortcut: WebCrypto tidak tersedia di konteks tidak aman; ganti ke SHA-256 saat disajikan lewat HTTPS.
    let h1 = 2166136261 >>> 0;
    let h2 = 0x9e3779b9 >>> 0;
    for (let i = 0; i < bytes.length; i++) {
      h1 = Math.imul(h1 ^ bytes[i], 16777619) >>> 0;
      h2 = Math.imul(h2 + bytes[i] + i, 2246822519) >>> 0;
    }
    return "fnv:" + h1.toString(16).padStart(8, "0") + h2.toString(16).padStart(8, "0");
  }

  /* ---------- AuthService ---------- */

  const AuthService = (() => {
    const SESSION_KEY = K.authSession;
    const USERS_KEY = K.authUsers;
    const delay = ms => new Promise(r => setTimeout(r, ms));

    function getSession() {
      try {
        return JSON.parse(localStorage.getItem(SESSION_KEY)) || null;
      } catch (e) {
        return null;
      }
    }
    function setSession(s) {
      localStorage.setItem(SESSION_KEY, JSON.stringify(s));
    }
    function clearSession() {
      localStorage.removeItem(SESSION_KEY);
    }
    function getUsers() {
      try {
        return JSON.parse(localStorage.getItem(USERS_KEY)) || {};
      } catch (e) {
        return {};
      }
    }
    function saveUsers(u) {
      localStorage.setItem(USERS_KEY, JSON.stringify(u));
    }
    function findUserKey(users, session) {
      const email = (session.user.email || "").toLowerCase();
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
      const key = email.toLowerCase();
      const u = users[key];
      if (!u) throw new Error("Email tidak ditemukan.");

      const hash = await hashPassword(password);
      if (u.passwordHash) {
        if (u.passwordHash !== hash) throw new Error("Kata sandi salah.");
      } else if (typeof u.password === "string" && u.password.length) {
        // Akun lama masih menyimpan teks asli; verifikasi sekali lalu升级 ke hash.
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
      const key = email.toLowerCase();
      if (users[key]) throw new Error("Email sudah terdaftar.");
      const id = "usr_local_" + Date.now();
      users[key] = {
        id,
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
      clearSession();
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

    return {
      getSession,
      login,
      signup,
      loginWithGoogle,
      logout,
      syncLocalData,
      updateUserTier,
      markTrialUsed
    };
  })();

  /* ---------- date utils ---------- */

  const DAY = 86400000;
  const WIB = 7 * 3600000;
  const BULAN = [
    "Januari", "Februari", "Maret", "April", "Mei", "Juni",
    "Juli", "Agustus", "September", "Oktober", "November", "Desember"
  ];
  const BULAN_S = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
  const HARI = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
  const p2 = n => String(n).padStart(2, "0");

  function getWIBDateStr(ts = Date.now()) {
    return new Date(ts + WIB).toISOString().slice(0, 10);
  }
  function parseDate(s) {
    const a = s.split("-").map(Number);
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
  function formatLong(s) {
    const d = new Date(parseDate(s));
    return `${HARI[d.getUTCDay()]}, ${d.getUTCDate()} ${BULAN[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
  }
  function formatShort(s) {
    const d = new Date(parseDate(s));
    return `${d.getUTCDate()} ${BULAN_S[d.getUTCMonth()]}`;
  }
  function msToNextWIB(now = Date.now()) {
    return DAY - ((now + WIB) % DAY);
  }
  function getWIBWeekKey(dateStr) {
    const ts = parseDate(dateStr);
    const day = (new Date(ts).getUTCDay() + 6) % 7;
    return new Date(ts - day * DAY).toISOString().slice(0, 10);
  }
  function urlParams() {
    const h = location.hash.replace(/^#/, "");
    const s = location.search.replace(/^\?/, "");
    return new URLSearchParams(h + (h && s ? "&" : "") + s);
  }

  /* ---------- deterministic quote picker ---------- */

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

  const quoteCache = new Map();
  function pickQuoteForDate(dateStr) {
    if (quoteCache.has(dateStr)) return quoteCache.get(dateStr);
    if (!QUOTES.length) return null;
    const N = QUOTES.length;
    const dayIndex = Math.floor(parseDate(dateStr) / DAY);
    const epoch = Math.floor(dayIndex / N);
    const offset = ((dayIndex % N) + N) % N;
    const q = QUOTES[epochShuffle("epoch::" + epoch, N)[offset]];
    quoteCache.set(dateStr, q);
    return q;
  }

  /* ---------- random queue ---------- */

  let randomQueue = [];
  let randomIdx = 0;
  function shuffleArray(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }
  function nextRandomQuote() {
    if (randomIdx >= randomQueue.length) {
      randomQueue = shuffleArray(QUOTES);
      randomIdx = 0;
    }
    return randomQueue[randomIdx++];
  }

  /* ---------- state ---------- */

  const STREAK_DEFAULT = { lastDate: null, count: 0, best: 0, graceWeek: null, graceUsed: false };

  const state = {
    today: getWIBDateStr(),
    date: null,
    quote: null,
    mode: "date",
    bookmarks: [],
    notes: LS.read(K.notes, {}),
    streak: LS.read(K.streak, STREAK_DEFAULT),
    flamePreview: null,
    dialog: null,
    card: { blob: null, url: null, style: "kertas", ratio: "9:16", renderSeq: 0 },
    audioTrack: null,
    audioPianoVol: LS.read(K.audioPianoVol, 45),
    audioNoiseVol: LS.read(K.audioNoiseVol, 35),
    audioSleep: 0
  };

  let suppressHash = false;
  let lastFocus = null;
  let countdownTimer = null;
  let eqRaf = null;
  let flameSeq = 0;

  /* ---------- bookmark dua format ---------- */

  const isQuoteMark = v => typeof v === "string" && /^q\d{3}$/.test(v);

  /* Bookmark dibaca ulang dari localStorage sebelum setiap mutasi karena
  event-desember.js menulis ID mantra ke kunci yang sama di sesi yang sama. */
  function readMarks() {
    const raw = LS.read(K.marks, []);
    if (!Array.isArray(raw)) return [];
    return raw.filter(v => isDateStr(v) || isQuoteMark(v));
  }
  function toggleMark(list, id) {
    return list.indexOf(id) !== -1 ? list.filter(x => x !== id) : [id].concat(list);
  }
  const isSaved = d => state.bookmarks.indexOf(d) !== -1;

  /* ---------- Avatar Api Streak ---------- */

  const FLAME_TIERS = [
    { tier: 1, min: 1, max: 50, name: "Bara Awal", outer: "#f59e0b", inner: "#fde68a", glow: "#f59e0b", scale: 0.84, pulse: false, title: null },
    { tier: 2, min: 51, max: 100, name: "Api Menyala", outer: "#f97316", inner: "#fbbf24", glow: "#f97316", scale: 0.92, pulse: false, title: null },
    { tier: 3, min: 101, max: 200, name: "Api Membara", outer: "#ef4444", inner: "#fb923c", glow: "#ef4444", scale: 1, pulse: true, title: null },
    { tier: 4, min: 201, max: 365, name: "Api Biru", outer: "#38bdf8", inner: "#2563eb", glow: "#38bdf8", scale: 1.06, pulse: true, title: null },
    { tier: 5, min: 366, max: Infinity, name: "Api Plasma", outer: "#e879f9", inner: "#ffffff", glow: "#e879f9", scale: 1.12, pulse: true, title: "Penjaga Nyala" }
  ];

  function flameTier(count) {
    const n = Math.max(0, Math.floor(Number(count) || 0));
    return FLAME_TIERS.find(t => n <= t.max) || FLAME_TIERS[FLAME_TIERS.length - 1];
  }
  function flameRange(t) {
    return t.max === Infinity ? `${t.min}+ hari` : `${t.min}–${t.max} hari`;
  }
  function flameProgress(count) {
    const t = flameTier(count);
    const next = FLAME_TIERS.find(x => x.min > count) || null;
    if (!next) return { next: null, pct: 100, remaining: 0 };
    const span = next.min - t.min;
    const done = clamp(count - t.min + 1, 0, span);
    return { next, pct: Math.round((done / span) * 100), remaining: next.min - count };
  }

  function flameSVG(count, size = 18, founder = false) {
    const t = flameTier(count);
    const id = "fl" + ++flameSeq;
    const h = Math.round(size * 1.25);
    const cls = `flame flame--t${t.tier}${t.pulse ? " is-pulsing" : ""}${founder ? " flame--founder" : ""}`;
    return `<svg class="${cls}" width="${size}" height="${h}" viewBox="0 0 32 40" role="img" aria-label="Avatar api ${t.name}" style="--flame-scale:${t.scale}"><defs><linearGradient id="${id}o" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="${t.outer}"/><stop offset="1" stop-color="${t.inner}"/></linearGradient><radialGradient id="${id}g"><stop offset="0" stop-color="${t.glow}" stop-opacity=".55"/><stop offset="1" stop-color="${t.glow}" stop-opacity="0"/></radialGradient></defs><ellipse class="flame__glow" cx="16" cy="25" rx="15" ry="15" fill="url(#${id}g)"/><path class="flame__outer" d="M16 2c4.6 5.2 2.2 8.6 5.4 12.2C24.8 18 28 21.4 28 26a12 12 0 0 1-24 0c0-5.6 4-8.4 5.6-13C11 9 12.6 5.4 16 2Z" fill="url(#${id}o)"/><path class="flame__inner" d="M16 16c2.6 3 4.4 5.2 4.4 8.6a4.4 4.4 0 0 1-8.8 0c0-3.4 1.8-5.6 4.4-8.6Z" fill="${t.inner}" opacity=".92"/>${founder ? `<circle cx="16" cy="26" r="14.4" fill="none" stroke="${t.outer}" stroke-width="1.2" stroke-dasharray="3 3" opacity=".9"/>` : ""}</svg>`;
  }

  /* ---------- membership helpers ---------- */

  function checkTrialExpiry() {
    const s = AuthService.getSession();
    if (!s) return "free";
    const user = s.user;
    if (user.tier === "plus" && user.trialEndsAt && Date.now() > user.trialEndsAt) {
      AuthService.updateUserTier("free");
      toast("Masa percobaan 3 hari telah berakhir. Paket kembali ke Gratis.");
      updateAuthButton();
      return "free";
    }
    return user.tier || "free";
  }
  function getUserTier() {
    return checkTrialExpiry();
  }
  function isPaid() {
    return getUserTier() !== "free";
  }
  function hasSupporterPerks() {
    const t = getUserTier();
    return t === "supporter" || t === "patron";
  }
  function getCurrentUser() {
    const tier = getUserTier();
    const s = AuthService.getSession();
    if (!s) return null;
    return { ...s.user, tier };
  }
  function canStartTrial(user) {
    return !!(user && user.tier === "free" && !user.trialUsed);
  }
  function trialRemaining(user) {
    if (!user || user.tier !== "plus" || !user.trialEndsAt) return null;
    const ms = user.trialEndsAt - Date.now();
    if (ms <= 0) return null;
    const days = Math.floor(ms / DAY);
    const hours = Math.floor((ms % DAY) / 3600000);
    const mins = Math.floor((ms % 3600000) / 60000);
    let text;
    if (days > 0) text = `${days} hari ${hours} jam`;
    else if (hours > 0) text = `${hours} jam ${mins} menit`;
    else text = "Kurang dari 1 jam";
    return { text, warn: ms < DAY };
  }
  function startTrial() {
    const user = getCurrentUser();
    if (!user) {
      showModal("auth");
      return;
    }
    if (!canStartTrial(user)) {
      toast("Uji coba 3 hari sudah pernah dipakai.");
      return;
    }
    const ends = Date.now() + 3 * DAY;
    AuthService.markTrialUsed();
    AuthService.updateUserTier("plus", ends);
    updateAuthButton();
    if (state.dialog) paintDialog();
    toast("Uji Coba Plus 3 hari aktif.");
    track("trial_started");
  }

  /* ---------- render ---------- */

  function restartAnim(el) {
    if (!el) return;
    el.style.animation = "none";
    void el.offsetWidth;
    el.style.animation = "";
  }
  function getActiveShareDate() {
    return state.mode === "random" ? state.today : state.date;
  }

  function renderQuoteView() {
    const q = state.quote;
    if (!q) return;
    const isRandom = state.mode === "random";
    const d = isRandom ? state.today : state.date;

    $("#quote-date").textContent = formatLong(d);
    $("#quote-date").setAttribute("datetime", d);
    $("#quote-category").textContent = "#" + q.category;
    $("#quote-context").textContent = q.context;
    $("#quote-text").textContent = q.text;
    $("#quote-author").textContent = q.author;
    restartAnim($("#quote-text"));
    restartAnim($("#quote-author"));
    document.title = "Quotes Hari Ini — " + formatShort(d);

    const ri = $("#random-indicator");
    if (ri) ri.hidden = !isRandom;
    const nav = $(".quote-nav");
    if (nav) nav.hidden = isRandom;

    updateBookmarkBtn();

    const noteInput = $("#margin-note");
    const noteToggle = $("#note-toggle");
    if (noteInput) {
      if (isRandom) {
        if (noteToggle) {
          noteToggle.hidden = true;
          noteToggle.setAttribute("aria-expanded", "false");
        }
        noteInput.classList.remove("is-visible");
      } else {
        if (noteToggle) noteToggle.hidden = false;
        noteInput.value = state.notes[d] || "";
        const open = !!(state.notes[d] && state.notes[d].trim());
        noteInput.classList.toggle("is-visible", open);
        if (noteToggle) {
          noteToggle.classList.toggle("is-open", open);
          noteToggle.setAttribute("aria-expanded", String(open));
        }
      }
    }
    if (state.dialog) paintDialog();
  }

  function render(dateStr) {
    const today = getWIBDateStr();
    state.today = today;
    state.mode = "date";
    let d = isDateStr(dateStr) ? dateStr : today;
    if (parseDate(d) > parseDate(today)) d = today;

    const oldest = shiftDate(today, -(CFG.archiveDays - 1));
    if (!isPaid() && parseDate(d) < parseDate(oldest)) {
      d = oldest;
      toast(
        `Akun gratis mencakup arsip ${CFG.archiveDays} hari terakhir. Tingkatkan ke Plus untuk membuka seluruh arsip. <button class="link" data-action="open-pricing">Lihat paket</button>`
      );
    }

    state.date = d;
    state.quote = pickQuoteForDate(d);
    if (!state.quote) return;
    renderQuoteView();

    const prev = $("#btn-prev");
    const next = $("#btn-next");
    const todayBtn = $("#btn-today");
    if (prev) prev.disabled = !isPaid() && parseDate(d) <= parseDate(oldest);
    if (next) {
      next.hidden = d === today;
      next.disabled = parseDate(d) >= parseDate(today);
    }
    if (todayBtn) todayBtn.hidden = d === today;

    syncHash(d);
    if (d === today) touchStreak(today);

    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute("content", document.documentElement.dataset.theme === "dark" ? "#0e0e11" : "#f7f5f0");
    }
  }

  function enterRandomMode() {
    state.mode = "random";
    state.quote = nextRandomQuote();
    renderQuoteView();
    track("random_quote");
  }

  function syncHash(d) {
    const target = d === state.today ? "" : "#d=" + d;
    try {
      history.replaceState(null, "", location.pathname + location.search + target);
    } catch (e) {
      suppressHash = true;
      location.hash = target;
    }
  }
  function dateFromURL() {
    const d = urlParams().get("d");
    return isDateStr(d) ? d : getWIBDateStr();
  }

  /* ---------- auth header ---------- */

  function updateAuthButton() {
    const btn = $("#auth-btn");
    if (!btn) return;
    const session = AuthService.getSession();
    btn.textContent = session ? session.user.name.slice(0, 12) : "Masuk";
  }

  /* ---------- bookmark & streak ---------- */

  function updateBookmarkBtn() {
    const b = $("#btn-bookmark");
    if (!b) return;
    state.bookmarks = readMarks();
    if (state.mode === "random") {
      b.disabled = true;
      b.setAttribute("aria-pressed", "false");
      return;
    }
    b.disabled = false;
    const on = isSaved(state.date);
    b.setAttribute("aria-pressed", String(on));
    $(".act__ico", b).textContent = on ? "♥" : "♡";
    $(".act__label", b).textContent = on ? "Tersimpan" : "Simpan";
  }

  function toggleBookmark() {
    if (state.mode === "random") return;
    const d = state.date;
    const fresh = readMarks();
    const on = fresh.indexOf(d) !== -1;
    if (!on && !isPaid() && fresh.length >= CFG.freeBookmarkLimit) {
      toast(
        `Akun gratis menyimpan hingga ${CFG.freeBookmarkLimit} kutipan. <button class="link" data-action="open-pricing">Lihat paket</button>`
      );
      return;
    }
    const nextList = toggleMark(fresh, d);
    if (!LS.write(K.marks, nextList)) {
      toast("Penyimpanan lokal peramban penuh atau dimatikan. Bookmark belum tersimpan.");
      return;
    }
    state.bookmarks = nextList;
    toast(on ? "Dihapus dari koleksi." : "Kutipan disimpan ke koleksi.");
    if (!on) track("bookmark_added", { date: d });
    updateBookmarkBtn();
  }

  function computeStreak(prev, today) {
    const s = {
      lastDate: prev.lastDate || null,
      count: prev.count || 0,
      best: prev.best || 0,
      graceWeek: prev.graceWeek || null,
      graceUsed: !!prev.graceUsed
    };
    const week = getWIBWeekKey(today);
    if (s.graceWeek !== week) {
      s.graceWeek = week;
      s.graceUsed = false;
    }
    if (s.lastDate === today) return s;
    const gap = s.lastDate ? Math.round((parseDate(today) - parseDate(s.lastDate)) / DAY) : Infinity;
    let graceToast = false;
    if (gap === 1) {
      s.count += 1;
    } else if (gap === 2 && !s.graceUsed) {
      s.count += 1;
      s.graceUsed = true;
      graceToast = true;
    } else {
      s.count = 1;
    }
    s.lastDate = today;
    s.best = Math.max(s.best, s.count);
    s.graceToast = graceToast;
    return s;
  }

  function updateStreakChip(s) {
    const chip = $("#streak");
    if (!chip) return;
    const count = s.count || 0;
    const t = flameTier(count);
    chip.hidden = count < 1;
    chip.title = `${t.name} · ${count} hari berturut-turut`;
    chip.setAttribute("aria-label", `Streak ${count} hari, tingkat ${t.name}. Buka profil akun.`);
    chip.innerHTML = `${flameSVG(count, 18, getUserTier() === "patron")}<span class="streak__num">${count}</span><span class="streak__unit">hari</span>`;
  }

  function touchStreak(today) {
    const prev = LS.read(K.streak, STREAK_DEFAULT);
    if (prev.lastDate === today) {
      state.streak = prev;
      updateStreakChip(prev);
      return;
    }
    const s = computeStreak(prev, today);
    const graceToast = s.graceToast;
    delete s.graceToast;
    LS.write(K.streak, s);
    if (graceToast) toast("Jatah libur 1 hari minggu ini terpakai. Streak tetap aman.");
    if (s.count >= 2) toast(`${flameTier(s.count).name} · ${s.count} hari berturut-turut.`);
    state.streak = s;
    updateStreakChip(s);
  }

  /* ---------- countdown ---------- */

  function tickCountdown() {
    const ms = msToNextWIB();
    const h = Math.floor(ms / 3600000);
    const m = Math.floor((ms % 3600000) / 60000);
    const s = Math.floor((ms % 60000) / 1000);
    const el = $("#countdown");
    if (el) el.textContent = `quote berikutnya dalam ${p2(h)}:${p2(m)}:${p2(s)}`;

    const now = getWIBDateStr();
    if (now !== state.today) {
      const wasToday = state.date === state.today;
      state.today = now;
      if (wasToday) {
        render(now);
        toast("Quote baru sudah terbit.");
      } else {
        touchStreak(now);
      }
    }
    scheduleCountdown();
  }
  function scheduleCountdown() {
    if (countdownTimer) clearTimeout(countdownTimer);
    countdownTimer = setTimeout(tickCountdown, 1000 - (Date.now() % 1000));
  }

  /* ---------- dialog ---------- */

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
      if (e.shiftKey) {
        if (document.activeElement === first) {
          e.preventDefault();
          last.focus();
        }
      } else if (document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    c.addEventListener("keydown", c._trapHandler);
  }
  function releaseFocus(c) {
    if (c._trapHandler) {
      c.removeEventListener("keydown", c._trapHandler);
      delete c._trapHandler;
    }
  }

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
      tabs: [
        { id: "kertas", label: "Kertas" },
        { id: "malam", label: "Malam" }
      ]
    },
    audio: { title: "Soundscape", variant: "drawer", tabs: null },
    auth: { title: "Akun", variant: "modal", tabs: null }
  };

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
    trapFocus($("#dialog"));

    if (type === "info") track("legal_opened", { tab: state.dialog.tab });
    if (type === "pricing") track("pricing_opened");
  }

  function paintDialog() {
    const d = state.dialog;
    if (!d) return;
    checkTrialExpiry();
    state.bookmarks = readMarks();

    const cfg = DIALOGS[d.type];
    const tabs = $("#dialog-tabs");
    tabs.hidden = !cfg.tabs;
    if (cfg.tabs) {
      tabs.innerHTML = cfg.tabs
        .map(
          t =>
            `<button role="tab" data-action="set-tab" data-tab="${t.id}" aria-selected="${t.id === d.tab}">${t.label}</button>`
        )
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

  /* ---------- auth HTML ---------- */

  function authHTML() {
    const session = AuthService.getSession();
    return session ? profileHTML(session) : loginSignupHTML("login");
  }

  function loginSignupHTML(tab) {
    const tabsHTML = `<div class="tabs auth-tabs"><button type="button" class="${tab === "login" ? "is-active" : ""}" data-action="auth-tab" data-tab="login">Masuk</button><span class="tabs__sep">·</span><button type="button" class="${tab === "signup" ? "is-active" : ""}" data-action="auth-tab" data-tab="signup">Daftar</button></div>`;
    if (tab === "login") {
      return (
        tabsHTML +
        `<form class="auth-form" id="auth-login-form" novalidate>
          <button type="button" class="auth-google" data-action="auth-google">Lanjutkan dengan Google</button>
          <div class="auth-sep">atau</div>
          <div class="auth-field">
            <label for="auth-email">Email</label>
            <input type="email" id="auth-email" required autocomplete="email" placeholder="nama@email.com">
          </div>
          <div class="auth-field auth-field--password">
            <label for="auth-pass">Kata Sandi</label>
            <input type="password" id="auth-pass" required autocomplete="current-password">
            <button type="button" class="auth-toggle-pass" data-action="auth-show-pass">Tampilkan</button>
          </div>
          <button type="button" class="link auth-forgot" data-action="auth-forgot">Lupa kata sandi?</button>
          <button type="button" class="btn btn--block" data-action="auth-login-submit">Masuk</button>
        </form>`
      );
    }
    return (
      tabsHTML +
      `<form class="auth-form" id="auth-signup-form" novalidate>
        <button type="button" class="auth-google" data-action="auth-google">Daftar dengan Google</button>
        <div class="auth-sep">atau</div>
        <div class="auth-field">
          <label for="auth-name">Nama Panggilan</label>
          <input type="text" id="auth-name" required maxlength="24" autocomplete="name" placeholder="Nama kamu">
        </div>
        <div class="auth-field">
          <label for="auth-email2">Email</label>
          <input type="email" id="auth-email2" required autocomplete="email" placeholder="nama@email.com">
        </div>
        <div class="auth-field auth-field--password">
          <label for="auth-pass2">Kata Sandi</label>
          <input type="password" id="auth-pass2" required minlength="8" autocomplete="new-password">
          <button type="button" class="auth-toggle-pass" data-action="auth-show-pass2">Tampilkan</button>
          <div class="strength-meter" id="strength-meter" data-score="0"><span></span><span></span><span></span></div>
          <p class="strength-label" id="strength-label"></p>
        </div>
        <p class="auth-consent">Dengan mendaftar, Anda menyetujui Ketentuan Layanan dan Kebijakan Privasi. Kata sandi disimpan sebagai hash SHA-256 di peramban ini.</p>
        <button type="button" class="btn btn--block" data-action="auth-signup-submit">Buat Akun</button>
      </form>`
    );
  }

  function miniCalendarHTML() {
    const days = [];
    for (let i = CFG.archiveDays - 1; i >= 0; i--) {
      days.push(shiftDate(state.today, -i));
    }
    const cells = days
      .map(d => {
        const active = isSaved(d) || (state.notes[d] && String(state.notes[d]).trim());
        return `<div class="mini-cal__cell${active ? " mini-cal__cell--active" : ""}" title="${formatShort(d)}"></div>`;
      })
      .join("");
    return `<div class="mini-cal" aria-label="Aktivitas ${CFG.archiveDays} hari terakhir">${cells}</div>`;
  }

  function flameLadderHTML(activeCount) {
    const active = flameTier(activeCount).tier;
    return `<ol class="flame-ladder">${FLAME_TIERS.map(
      t =>
        `<li class="flame-ladder__row${t.tier === active ? " is-active" : ""}" data-tier="${t.tier}"><span class="flame-ladder__dot" style="--dot:${t.outer}"></span><span class="flame-ladder__name">${t.name}</span><span class="flame-ladder__range">${flameRange(t)}</span></li>`
    ).join("")}</ol>`;
  }

  function flameSimHTML(days, founder) {
    const t = flameTier(days);
    return `<div class="flame-sim__stage" id="flame-preview">${flameSVG(days, 46, founder)}</div>
      <div class="flame-sim__meta"><b id="flame-sim-name">${t.name}</b><span id="flame-sim-range">${flameRange(t)} · ${days} hari</span></div>`;
  }

  function profileHTML(session) {
    const user = getCurrentUser();
    const tier = user ? user.tier : "free";
    const tierLabels = { free: "Gratis", plus: "Plus", supporter: "Supporter", patron: "Founding Patron" };
    const founder = tier === "patron";

    const marks = readMarks();
    const savedCount = marks.length;
    const mantraCount = marks.filter(isQuoteMark).length;

    const streak = LS.read(K.streak, STREAK_DEFAULT);
    const count = streak.count || 0;
    const t = flameTier(count);
    const prog = flameProgress(count);
    const simDays = state.flamePreview == null ? Math.max(1, count) : state.flamePreview;

    const week = getWIBWeekKey(state.today);
    const graceText =
      streak.graceWeek === week && streak.graceUsed ? "Terpakai minggu ini" : "Tersedia (1 hari)";

    const tr = trialRemaining(user);
    const trialRow = tr
      ? `<div class="profile-row"><span>Sisa trial</span><b>${tr.text}${tr.warn ? " — kurang dari 24 jam" : ""}</b></div>`
      : "";
    const startBtn = canStartTrial(user)
      ? `<button class="btn btn--block" data-action="start-trial">Uji Coba Plus 3 Hari</button>`
      : "";

    const progressLabel = prog.next
      ? `${prog.remaining} hari lagi menuju ${prog.next.name}`
      : "Tingkat tertinggi tercapai";

    const mantraRow = mantraCount
      ? `<div class="profile-row"><span>Mantra 2027 tersimpan</span><b>${mantraCount}</b></div>`
      : "";

    return `<div class="profile-card">
      <div class="flame-hero">
        <div class="flame-hero__avatar">${flameSVG(count, 64, founder)}</div>
        <div class="flame-hero__meta">
          <p class="flame-hero__tier">${t.name}${founder ? ` <span class="founder-badge">Lencana Pendiri</span>` : ""}</p>
          <p class="flame-hero__count">${count} hari berjalan · terbaik ${streak.best || 0} hari</p>
          ${t.title && count >= 366 ? `<p class="profile-title">Gelar: ${t.title}</p>` : ""}
          <div class="flame-progress" role="img" aria-label="${progressLabel}">
            <span class="flame-progress__bar" style="width:${prog.pct}%"></span>
          </div>
          <p class="flame-hero__next">${progressLabel}</p>
        </div>
      </div>

      <div class="profile-row"><span>Nama</span><b>${esc(session.user.name)}</b></div>
      <div class="profile-row"><span>Email</span><b>${esc(session.user.email)}</b></div>
      <div class="profile-row"><span>Paket</span><span class="profile-badge">${tierLabels[tier] || "Gratis"}</span></div>
      <div class="profile-row"><span>Kutipan tersimpan</span><b>${savedCount}</b></div>
      ${mantraRow}
      <div class="profile-row"><span>Jatah libur mingguan</span><b>${graceText}</b></div>
      ${trialRow}
      ${session.syncedAt ? `<div class="profile-row"><span>Sync terakhir</span><b>${new Date(session.syncedAt).toLocaleString("id-ID")}</b></div>` : ""}

      <div class="flame-sim">
        <p class="flame-sim__label">Pratinjau tingkat api (simulasi lokal, tidak mengubah streak)</p>
        <div class="flame-sim__head">${flameSimHTML(simDays, founder)}</div>
        <input type="range" class="mixer__slider" min="1" max="500" value="${simDays}" data-action="flame-sim" aria-label="Simulasi jumlah hari streak">
        ${flameLadderHTML(simDays)}
      </div>

      <button class="btn btn--soft btn--block" data-action="auth-sync">Sinkronkan Data Lokal</button>
      <button class="btn btn--soft btn--block" data-action="export-notes-md">⬇ Export Catatan (.md)</button>
      ${startBtn}

      <div class="auth-field">
        <label for="tier-select">Paket</label>
        <select class="tier-select" id="tier-select" data-action="auth-set-tier">
          <option value="free" ${tier === "free" ? "selected" : ""}>Gratis</option>
          <option value="plus" ${tier === "plus" ? "selected" : ""}>Plus</option>
          <option value="supporter" ${tier === "supporter" ? "selected" : ""}>Supporter</option>
          <option value="patron" ${tier === "patron" ? "selected" : ""}>Founding Patron</option>
        </select>
      </div>

      <div class="profile-row"><span>Aktivitas ${CFG.archiveDays} hari</span></div>
      ${miniCalendarHTML()}
      <button class="btn btn--block" data-action="auth-logout">Keluar</button>
    </div>`;
  }

  /* Pratinjau api hanya menambal simpul terkait agar slider tetap bisa
  digeser tanpa kehilangan fokus akibat render ulang seluruh dialog. */
  function updateFlameSim(days) {
    state.flamePreview = days;
    const founder = getUserTier() === "patron";
    const stage = $("#flame-preview");
    if (stage) stage.innerHTML = flameSVG(days, 46, founder);
    const t = flameTier(days);
    const name = $("#flame-sim-name");
    if (name) name.textContent = t.name;
    const range = $("#flame-sim-range");
    if (range) range.textContent = `${flameRange(t)} · ${days} hari`;
    $$(".flame-ladder__row").forEach(row => {
      row.classList.toggle("is-active", Number(row.dataset.tier) === t.tier);
    });
  }

  /* ---------- auth actions ---------- */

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
  function setLoading(btn, loading) {
    if (!btn) return;
    btn.disabled = !!loading;
    if (loading) btn.textContent = "Memproses...";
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
    setLoading(btn, true);
    try {
      await AuthService.login(email, pass);
      updateAuthButton();
      closeDialog();
      toast("Berhasil masuk.");
    } catch (e) {
      setFieldError(form, "auth-pass", e.message);
    }
    setLoading(btn, false);
    if (btn) btn.textContent = "Masuk";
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
    setLoading(btn, true);
    try {
      await AuthService.signup(name, email, pass);
      updateAuthButton();
      closeDialog();
      toast("Akun berhasil dibuat.");
    } catch (e) {
      setFieldError(form, "auth-email2", e.message);
    }
    setLoading(btn, false);
    if (btn) btn.textContent = "Buat Akun";
  }

  async function handleGoogleAuth() {
    try {
      await AuthService.loginWithGoogle();
      updateAuthButton();
      closeDialog();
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
    if (label) label.textContent = score === 0 ? "" : score === 1 ? "Lemah" : score === 2 ? "Cukup" : "Kuat";
  }

  /* ---------- pricing ---------- */

  function pricingHTML() {
    const tier = getUserTier();
    const user = getCurrentUser();
    let note = "";
    const tr = trialRemaining(user);
    if (tr) {
      note = `<p class="note">Sisa trial Plus: ${tr.text}${tr.warn ? " — kurang dari 24 jam" : ""}</p>`;
    } else if (canStartTrial(user)) {
      note = `<p class="note">Akunmu memenuhi syarat untuk Uji Coba Plus 3 hari.</p>`;
    }

    const cards = TIERS.map(t => {
      const isCurrent = t.id === tier || (t.id === "gratis" && tier === "free");
      let cta;
      if (isCurrent) {
        cta = `<button class="btn btn--block" disabled>Sedang kamu pakai</button>`;
      } else if (t.id === "plus" && canStartTrial(user)) {
        cta = `<button class="btn btn--block" data-action="start-trial">Uji Coba Plus 3 Hari</button>`;
      } else if (t.id === "gratis") {
        cta = `<button class="btn btn--block" disabled>Paket dasar</button>`;
      } else {
        cta = `<a class="btn btn--block" href="${esc(CFG.waitlistUrl)}" target="_blank" rel="noopener" data-action="waitlist" data-tier="${t.id}">Daftar Tunggu →</a>`;
      }
      const cls = `tier${t.featured ? " tier--featured" : ""}${t.id === "patron" ? " tier--patron" : ""}`;
      return `<article class="${cls}">
        <span class="badge ${t.status === "active" ? "badge--live" : "badge--soon"}">${esc(t.badge)}</span>
        <h3 class="tier__name">${esc(t.name)}</h3>
        <p class="tier__tag">${esc(t.tagline)}</p>
        <p class="tier__price">${esc(t.priceLabel)}</p>
        ${t.monthly ? `<p class="tier__year">${esc(t.yearlyLabel)}</p>` : ""}
        <ul>${t.benefits.map(b => `<li>${esc(b)}</li>`).join("")}</ul>
        ${cta}
      </article>`;
    }).join("");

    return note + `<div class="tiers">${cards}</div>`;
  }

  /* ---------- info ---------- */

  function contributorGridHTML() {
    return CONTRIBS.map(c => {
      const name = String(c.name || "").trim();
      const initials = name
        .split(/\s+/)
        .map(w => w[0])
        .join("")
        .slice(0, 2)
        .toUpperCase();
      // Jumlah kutipan dihitung dari data aktif, bukan angka statis di data.js.
      const count = QUOTES.filter(q => String(q.author).trim() === name).length;
      const accent = c.accent || "var(--accent)";
      const handle = esc(c.handle || "");
      const url = c.url && c.url !== "#" ? String(c.url) : null;
      const handleHTML = url
        ? `<a class="contrib-handle" href="${esc(url)}" target="_blank" rel="noopener">${handle}</a>`
        : `<p class="contrib-handle">${handle}</p>`;
      return `<div class="contrib-card" style="--c-accent:${esc(accent)}">
        <div class="contrib-avatar" style="background:${esc(accent)}">${esc(initials)}</div>
        <div class="contrib-info">
          <p class="contrib-name">${esc(name)}</p>
          <p class="contrib-role">${esc(c.role || "")}</p>
          <p class="contrib-focus">${esc(c.focus || "")}</p>
          <p class="contrib-count">${count} kutipan terkurasi</p>
          ${handleHTML}
        </div>
      </div>`;
    }).join("");
  }

  function infoHTML(tab) {
    if (!LEGAL) return `<div class="prose"><p class="note">Konten legal belum tersedia.</p></div>`;
    const head = `<p class="note">Berlaku efektif: <b>${esc(LEGAL.effectiveDate)}</b> · Ditinjau ulang: <b>${esc(LEGAL.nextReview)}</b> · Versi dokumen: <b>${esc(LV)}</b> · Kontak: <b>${esc(CFG.email)}</b></p>`;
    if (tab === "tentang") {
      let html = LEGAL.tentang;
      if (CONTRIBS.length) {
        const gridHTML = `<div class="contrib-grid">${contributorGridHTML()}</div>`;
        const replaced = html.replace(/<div class="contrib-grid">\s*<\/div>/, gridHTML);
        html = replaced === html ? html + gridHTML : replaced;
      }
      return `<div class="prose prose--legal">${html}</div>
        <div class="data-tools">
          <a class="btn btn--soft" href="${esc(CFG.waitlistUrl)}" target="_blank" rel="noopener" data-action="waitlist" data-tier="komunitas">Titip kutipan</a>
          <button class="btn btn--soft" data-action="export-data">⬇ Export JSON</button>
          <label class="btn btn--soft data-tools__file">⬆ Import JSON<input type="file" accept="application/json" data-action="import-data" hidden></label>
          <button class="btn btn--soft" data-action="export-notes-md">⬇ Export Catatan (.md)</button>
        </div>`;
    }
    return `<div class="prose prose--legal">${head}${LEGAL[tab] || LEGAL.refund}</div>`;
  }

  /* Kredensial akun sengaja dikecualikan agar berkas cadangan tidak
  membawa hash kata sandi keluar dari perangkat. */
  function exportKeys() {
    return Object.values(K).filter(k => k !== K.authUsers);
  }

  function exportData() {
    const data = {};
    exportKeys().forEach(k => {
      const v = localStorage.getItem(k);
      if (v != null) data[k] = v;
    });
    data._exportedAt = new Date().toISOString();
    downloadBlob(
      new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }),
      `quoteshariini-backup-${getWIBDateStr()}.json`
    );
    toast("Data diekspor tanpa kredensial akun.");
  }

  function importData(file) {
    const reader = new FileReader();
    reader.onload = e => {
      try {
        const data = JSON.parse(e.target.result);
        Object.values(K).forEach(k => {
          if (data[k] != null) localStorage.setItem(k, data[k]);
        });
        toast("Data dipulihkan. Memuat ulang…");
        setTimeout(() => location.reload(), 800);
      } catch (err) {
        toast("File JSON tidak valid.");
      }
    };
    reader.readAsText(file);
  }

  function downloadBlob(blob, name) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function exportNotesMarkdown() {
    if (!hasSupporterPerks()) {
      toast(
        `Fitur ekspor catatan tersedia untuk Supporter dan Founding Patron. <button class="link" data-action="open-pricing">Lihat paket</button>`
      );
      return;
    }
    const entries = Object.entries(state.notes)
      .filter(([d, t]) => t && String(t).trim())
      .sort((a, b) => a[0].localeCompare(b[0]));
    if (!entries.length) {
      toast("Belum ada catatan untuk diekspor.");
      return;
    }
    let md = "# Catatan Pribadi — Quotes Hari Ini\n\n";
    entries.forEach(([d, note]) => {
      const q = pickQuoteForDate(d);
      md += `## ${formatLong(d)}\n\n`;
      if (q) md += `> "${q.text}" — ${q.author}\n\n`;
      md += String(note).trim() + "\n\n";
    });
    downloadBlob(
      new Blob([md], { type: "text/markdown;charset=utf-8" }),
      `quoteshariini-catatan-${getWIBDateStr()}.md`
    );
    toast("Catatan diekspor.");
    track("export_notes_md");
  }

  /* ---------- share card ---------- */

  function shareHTML() {
    const note = isPaid()
      ? "Watermark dimatikan untuk paket berbayar."
      : `Watermark aktif di paket Gratis — <button class="link" data-action="open-pricing">hilangkan lewat Plus</button>.`;
    return `<div class="share-ratio-group">
        <label><input type="radio" name="ratio" value="9:16" ${state.card.ratio === "9:16" ? "checked" : ""} data-action="set-ratio"> 9:16</label>
        <label><input type="radio" name="ratio" value="4:5" ${state.card.ratio === "4:5" ? "checked" : ""} data-action="set-ratio"> 4:5</label>
      </div>
      <div class="share-actions">
        <button class="btn" data-action="download-card">Unduh PNG</button>
        <button class="btn btn--soft" data-action="share-card">Bagikan</button>
      </div>
      <div class="card-preview" data-ratio="${state.card.ratio}">
        <img id="card-img" alt="Pratinjau kartu" hidden>
        <p class="empty" id="card-loading">Merender…</p>
      </div>
      <p class="share-note">${note}</p>`;
  }

  const SERIF = '"Instrument Serif", Georgia, serif';
  const MONO = '"JetBrains Mono", ui-monospace, monospace';

  function wrapText(ctx, text, maxW) {
    const words = String(text).split(" ");
    const out = [];
    let line = "";
    for (const w of words) {
      const t = line ? line + " " + w : w;
      if (ctx.measureText(t).width > maxW && line) {
        out.push(line);
        line = w;
      } else {
        line = t;
      }
    }
    out.push(line);
    return out;
  }

  function drawCardKertas(x, W, H) {
    const q = state.quote;
    const d = getActiveShareDate();
    x.fillStyle = "#f7f4ec";
    x.fillRect(0, 0, W, H);
    x.strokeStyle = "#dcd5c7";
    x.lineWidth = 1;
    x.strokeRect(80, 80, W - 160, H - 160);
    x.textAlign = "left";
    x.fillStyle = "#6f6a61";
    x.font = `400 22px ${MONO}`;
    x.fillText(`${formatLong(d).toUpperCase()} · #${q.category.toUpperCase()}`, 120, 140);

    const maxW = W - 240;
    let fontSize = 64;
    let lines = [];
    while (fontSize >= 44) {
      x.font = `italic ${fontSize}px ${SERIF}`;
      lines = wrapText(x, q.text, maxW);
      if (lines.length * fontSize * 1.4 <= H * 0.5) break;
      fontSize -= 2;
    }
    const totalH = lines.length * fontSize * 1.4;
    let yy = (H - totalH) / 2 + fontSize;
    x.fillStyle = "#1b1a17";
    x.textAlign = "center";
    lines.forEach(p => {
      x.fillText(p, W / 2, yy);
      yy += fontSize * 1.4;
    });
    const lineY = yy + 30;
    x.fillStyle = "#8a5a3b";
    x.fillRect(W / 2 - 24, lineY, 48, 3);
    x.fillStyle = "#6f6a61";
    x.font = `400 22px ${MONO}`;
    x.fillText(`— ${q.author}`, W / 2, lineY + 40);
  }

  function drawCardMalam(x, W, H) {
    const q = state.quote;
    const d = getActiveShareDate();
    const rng = mulberry32(hashStr("card::" + d));
    const grad = x.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, "#0a0e1a");
    grad.addColorStop(1, "#1a1f3a");
    x.fillStyle = grad;
    x.fillRect(0, 0, W, H);

    const bH = H * 0.22;
    for (let i = 0; i < 12; i++) {
      const bw = 60 + rng() * 80;
      const bh = 40 + rng() * bH * 0.7;
      const bx = i * (W / 12) + rng() * 20;
      x.fillStyle = "#0d1020";
      x.fillRect(bx, H - bh, bw, bh);
      x.fillStyle = "rgba(255,220,140,0.6)";
      for (let wy = H - bh + 10; wy < H - 10; wy += 18) {
        for (let wx = bx + 8; wx < bx + bw - 8; wx += 16) {
          if (rng() < 0.3) x.fillRect(wx, wy, 6, 8);
        }
      }
    }

    x.textAlign = "left";
    x.fillStyle = "rgba(236,233,227,0.65)";
    x.font = `400 22px ${MONO}`;
    x.fillText(`${formatLong(d).toUpperCase()} · #${q.category.toUpperCase()}`, 120, 140);

    const maxW = W - 240;
    let fontSize = 64;
    let lines = [];
    while (fontSize >= 44) {
      x.font = `italic ${fontSize}px ${SERIF}`;
      lines = wrapText(x, q.text, maxW);
      if (lines.length * fontSize * 1.4 <= H * 0.45) break;
      fontSize -= 2;
    }
    const totalH = lines.length * fontSize * 1.4;
    let yy = (H - totalH) / 2 + fontSize - bH * 0.3;
    x.textAlign = "center";
    x.shadowColor = "rgba(0,0,0,0.45)";
    x.shadowBlur = 8;
    x.shadowOffsetY = 2;
    x.fillStyle = "#ece9e3";
    lines.forEach(p => {
      x.fillText(p, W / 2, yy);
      yy += fontSize * 1.4;
    });
    x.shadowColor = "transparent";
    x.shadowBlur = 0;
    x.shadowOffsetY = 0;
    const lineY = yy + 30;
    x.fillStyle = "#8a5a3b";
    x.fillRect(W / 2 - 24, lineY, 48, 3);
    x.fillStyle = "rgba(236,233,227,0.65)";
    x.font = `400 22px ${MONO}`;
    x.fillText(`— ${q.author}`, W / 2, lineY + 40);
  }

  function watermark(x, W, H, color) {
    if (isPaid()) return;
    x.textAlign = "center";
    x.fillStyle = color;
    x.font = `400 19px ${MONO}`;
    x.fillText(CFG.domain, W / 2, H - 56);
  }

  async function renderCard(style) {
    const seq = ++state.card.renderSeq;
    state.card.style = style;
    try {
      if (document.fonts) await document.fonts.ready;
    } catch (e) {
      /* Font kustom bersifat opsional; fallback serif tetap terbaca. */
    }
    const W = 1080;
    const H = state.card.ratio === "4:5" ? 1350 : 1920;
    const c = document.createElement("canvas");
    c.width = W;
    c.height = H;
    const x = c.getContext("2d");
    if (!x) return;
    if (style === "kertas") {
      drawCardKertas(x, W, H);
      watermark(x, W, H, "rgba(40,35,30,0.35)");
    } else {
      drawCardMalam(x, W, H);
      watermark(x, W, H, "rgba(236,233,227,0.5)");
    }
    if (seq !== state.card.renderSeq) return;
    const blob = await new Promise(res => c.toBlob(res, "image/png"));
    if (seq !== state.card.renderSeq || !blob) return;
    if (state.card.url) URL.revokeObjectURL(state.card.url);
    state.card.blob = blob;
    state.card.url = URL.createObjectURL(blob);
    const img = $("#card-img");
    if (img) {
      img.src = state.card.url;
      img.hidden = false;
      const ld = $("#card-loading");
      if (ld) ld.remove();
    }
  }

  function downloadCard() {
    if (!state.card.url) return toast("Kartu masih dirender.");
    const d = getActiveShareDate();
    const a = document.createElement("a");
    a.href = state.card.url;
    a.download = `quoteshariini-${d}.png`;
    a.click();
    track("share_card_created", { style: state.card.style, action: "download" });
  }

  async function shareCard() {
    if (!state.card.blob) return toast("Kartu masih dirender.");
    const file = new File([state.card.blob], "quote.png", { type: "image/png" });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      try {
        await navigator.share({ files: [file], title: "Quotes Hari Ini" });
        track("share_card_created", { action: "share" });
      } catch (e) {
        /* Pembatalan share sheet bukan kesalahan yang perlu dilaporkan. */
      }
    } else {
      toast("Unduh PNG lalu unggah manual.");
      downloadCard();
    }
  }

  /* ---------- copy ---------- */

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
    const d = getActiveShareDate();
    const url =
      state.mode === "random"
        ? `${location.origin}${location.pathname}`
        : `${location.origin}${location.pathname}#d=${d}`;
    copyText(`"${q.text}"\n\n— ${q.author}\n\n${url}`, "Kutipan disalin ke papan klip.");
    track("copy_quote");
  }

  /* ---------- audio ---------- */

  function updateAudioCapsule() {
    const capsule = $("#audio-capsule");
    if (!capsule) return;
    const label = $("#audio-label");
    const dot = $("#audio-dot");
    const eq = $("#audio-eq");
    const on = typeof AudioEngine !== "undefined" && AudioEngine.isPlaying();
    capsule.classList.toggle("is-playing", on);
    capsule.setAttribute("aria-pressed", String(on));
    if (dot) dot.hidden = on;
    if (eq) eq.hidden = !on;
    if (label) label.textContent = on && state.audioTrack ? state.audioTrack.name : "Suara";
    if (on) startEq();
    else stopEq();
  }

  function startEq() {
    if (eqRaf || typeof AudioEngine === "undefined" || !AudioEngine.getLevels) return;
    const bars = $$("#audio-eq .eq__bar");
    if (!bars.length) return;
    bars.forEach(b => (b.style.animation = "none"));
    const loop = () => {
      const lv = AudioEngine.getLevels();
      bars.forEach((b, i) => {
        b.style.transform = `scaleY(${Math.max(0.25, Math.min(1, lv[i] || 0))})`;
      });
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
      LS.write(K.lastTrackId, t.id);
      claimAudioLock();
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
    const cur = state.audioTrack || AudioEngine.getCurrentTrack();
    if (!cur) return toggleAudio();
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
        const eq =
          active && playing
            ? `<div class="eq"><span class="eq__bar"></span><span class="eq__bar"></span><span class="eq__bar"></span></div>`
            : `<span class="track-item__num">${playing ? "▸" : "·"}</span>`;
        return `<button class="track-item${active ? " is-playing" : ""}" data-action="audio-play" data-id="${t.id}">
          <span class="track-item__num">${p2(t.id)}</span>
          <div class="track-item__info"><p class="track-item__name">${esc(t.name)}</p></div>
          ${eq}
        </button>`;
      })
      .join("");

    const sleepOpts = [
      { v: 0, l: "Mati" },
      { v: 15, l: "15 mnt" },
      { v: 30, l: "30 mnt" },
      { v: 25, l: "Fokus 25 mnt", bell: true }
    ];
    const sleepBtns = sleepOpts
      .map(
        o =>
          `<button class="sleep-btn${state.audioSleep === o.v ? " is-active" : ""}" data-action="audio-sleep" data-min="${o.v}" data-bell="${o.bell ? 1 : 0}">${o.l}</button>`
      )
      .join("");

    return `<div class="audio-header">
        <h3 class="audio-header__title">${playing ? "Sedang diputar" : "Pilih soundscape"}</h3>
        <div class="audio-header__controls">
          <button class="audio-btn${playing ? " is-active" : ""}" data-action="audio-toggle" aria-label="Play atau Pause">${playing ? "❚❚" : "▶"}</button>
          <button class="audio-btn" data-action="next-track" aria-label="Trek berikutnya">⏭</button>
        </div>
      </div>
      <div class="track-list">${list}</div>
      <div class="mixer">
        <div class="mixer__row">
          <span>Melodi</span>
          <input type="range" class="mixer__slider" min="0" max="100" value="${state.audioPianoVol}" data-action="audio-piano" aria-label="Volume melodi">
          <span class="mixer__value" id="piano-val">${state.audioPianoVol}%</span>
        </div>
        <div class="mixer__row">
          <span>Latar</span>
          <input type="range" class="mixer__slider" min="0" max="100" value="${state.audioNoiseVol}" data-action="audio-noise" aria-label="Volume latar">
          <span class="mixer__value" id="noise-val">${state.audioNoiseVol}%</span>
        </div>
      </div>
      <div class="sleep-timer">
        <span class="sleep-timer__label">Timer</span>
        ${sleepBtns}
      </div>`;
  }

  /* ---------- gestures ---------- */

  function attachGestures() {
    const card = $(".quote-card");
    if (card) {
      let sx = 0;
      let sy = 0;
      let st = 0;
      card.addEventListener(
        "touchstart",
        e => {
          if (e.touches.length !== 1) return;
          sx = e.touches[0].clientX;
          sy = e.touches[0].clientY;
          st = Date.now();
        },
        { passive: true }
      );
      card.addEventListener(
        "touchend",
        e => {
          if (Date.now() - st > 600) return;
          if (state.mode === "random") return;
          const dx = e.changedTouches[0].clientX - sx;
          const dy = e.changedTouches[0].clientY - sy;
          if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) {
            render(shiftDate(state.date, dx > 0 ? -1 : 1));
          }
        },
        { passive: true }
      );
    }

    const head = $(".dialog__head");
    if (head) {
      let y0 = null;
      head.addEventListener(
        "touchstart",
        e => {
          y0 = e.touches[0].clientY;
        },
        { passive: true }
      );
      head.addEventListener(
        "touchend",
        e => {
          if (y0 == null) return;
          const dy = e.changedTouches[0].clientY - y0;
          y0 = null;
          if (dy > 80 && window.innerWidth < 600) closeDialog();
        },
        { passive: true }
      );
    }
  }

  /* ---------- zen ---------- */

  function setZen(on) {
    document.body.classList.toggle("is-zen", on);
    const btn = $("[data-action='toggle-zen']");
    if (btn) {
      btn.setAttribute("aria-pressed", String(on));
      btn.classList.toggle("is-zen-active", on);
    }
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

  /* ---------- events ---------- */

  document.addEventListener("click", e => {
    const el = e.target.closest("[data-action]");
    if (!el) return;
    const a = el.dataset.action;
    const stop = () => e.preventDefault();

    switch (a) {
      case "open-info":
        stop();
        showModal("info", el.dataset.tab || "tentang");
        break;
      case "open-pricing":
        stop();
        showModal("pricing");
        break;
      case "open-share":
        stop();
        showModal("share", state.card.style);
        break;
      case "open-audio":
        stop();
        showModal("audio");
        break;
      case "open-auth":
        stop();
        showModal("auth");
        break;
      case "close":
        stop();
        closeDialog();
        break;
      case "set-tab":
        if (!state.dialog) break;
        state.dialog.tab = el.dataset.tab;
        if (state.dialog.type === "share") state.card.style = el.dataset.tab;
        paintDialog();
        break;
      case "bookmark":
        toggleBookmark();
        break;
      case "prev-day":
        if (state.mode === "date") render(shiftDate(state.date, -1));
        break;
      case "next-day":
        if (state.mode === "date") render(shiftDate(state.date, 1));
        break;
      case "today":
        stop();
        state.mode = "date";
        render(getWIBDateStr());
        break;
      case "random":
        stop();
        enterRandomMode();
        break;
      case "toggle-theme": {
        const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
        document.documentElement.dataset.theme = next;
        $("#theme-icon").textContent = next === "dark" ? "☾" : "◐";
        LS.write(K.theme, next);
        const meta = document.querySelector('meta[name="theme-color"]');
        if (meta) meta.setAttribute("content", next === "dark" ? "#0e0e11" : "#f7f5f0");
        break;
      }
      case "toggle-zen":
        setZen(!document.body.classList.contains("is-zen"));
        break;
      case "copy-plain":
        copyQuote();
        break;
      case "download-card":
        downloadCard();
        break;
      case "share-card":
        shareCard();
        break;
      case "toggle-note": {
        const n = $("#margin-note");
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
      case "audio-play":
        playTrack(parseInt(el.dataset.id, 10));
        break;
      case "next-track":
        nextTrack();
        break;
      case "audio-sleep": {
        state.audioSleep = parseInt(el.dataset.min, 10);
        const bell = el.dataset.bell === "1";
        if (typeof AudioEngine !== "undefined") {
          AudioEngine.setSleepTimer(
            state.audioSleep,
            () => {
              state.audioSleep = 0;
              updateAudioCapsule();
              if (state.dialog && state.dialog.type === "audio") paintDialog();
            },
            bell
          );
        }
        if (bell && state.audioSleep) toast("Fokus 25 menit mulai. Lonceng di akhir.");
        paintDialog();
        break;
      }
      case "set-ratio":
        state.card.ratio = el.value;
        {
          const pv = $(".card-preview");
          if (pv) pv.dataset.ratio = state.card.ratio;
        }
        renderCard(state.card.style);
        break;
      case "export-data":
        exportData();
        break;
      case "export-notes-md":
        exportNotesMarkdown();
        break;
      case "import-data":
        if (el.files && el.files[0]) importData(el.files[0]);
        break;
      case "waitlist":
        track("waitlist_click", { tier: el.dataset.tier });
        break;
      case "start-trial":
        startTrial();
        break;
      case "auth-tab": {
        const body = $("#dialog-body");
        body.innerHTML = loginSignupHTML(el.dataset.tab);
        break;
      }
      case "auth-login-submit":
        handleLogin();
        break;
      case "auth-signup-submit":
        handleSignup();
        break;
      case "auth-google":
        handleGoogleAuth();
        break;
      case "auth-show-pass": {
        const inp = $("#auth-pass");
        const show = inp.type === "password";
        inp.type = show ? "text" : "password";
        el.textContent = show ? "Sembunyikan" : "Tampilkan";
        break;
      }
      case "auth-show-pass2": {
        const inp = $("#auth-pass2");
        const show = inp.type === "password";
        inp.type = show ? "text" : "password";
        el.textContent = show ? "Sembunyikan" : "Tampilkan";
        break;
      }
      case "auth-forgot": {
        const body = $("#dialog-body");
        body.innerHTML = `<form class="auth-form" novalidate>
            <div class="auth-field">
              <label for="auth-recover-email">Email</label>
              <input type="email" id="auth-recover-email" required placeholder="nama@email.com">
            </div>
            <button type="button" class="btn btn--block" data-action="auth-recover-submit">Kirim Tautan Pemulihan</button>
            <button type="button" class="link auth-back" data-action="auth-tab" data-tab="login">← Kembali</button>
          </form>`;
        break;
      }
      case "auth-recover-submit":
        toast("Jika email terdaftar, tautan pemulihan telah dikirim.");
        break;
      case "auth-logout":
        AuthService.logout().then(() => {
          updateAuthButton();
          closeDialog();
          updateStreakChip(state.streak);
          toast("Berhasil keluar.");
        });
        break;
      case "auth-sync":
        AuthService.syncLocalData({ bookmarks: readMarks(), notes: state.notes }).then(r => {
          toast("Data tersinkron: " + new Date(r.syncedAt).toLocaleString("id-ID"));
          paintDialog();
        });
        break;
      case "auth-set-tier":
        AuthService.updateUserTier(el.value);
        toast("Paket diubah.");
        paintDialog();
        updateAuthButton();
        updateStreakChip(state.streak);
        break;
    }
  });

  document.addEventListener("input", e => {
    const el = e.target;
    if (el.id === "auth-pass2") {
      updateStrength();
      return;
    }
    const a = el.dataset ? el.dataset.action : null;
    if (a === "flame-sim") {
      updateFlameSim(clamp(parseInt(el.value, 10) || 1, 1, 500));
      return;
    }
    if (a === "audio-piano" || a === "audio-noise") {
      const v = parseInt(el.value, 10);
      state[a === "audio-piano" ? "audioPianoVol" : "audioNoiseVol"] = v;
      LS.write(a === "audio-piano" ? K.audioPianoVol : K.audioNoiseVol, v);
      const out = $(a === "audio-piano" ? "#piano-val" : "#noise-val");
      if (out) out.textContent = v + "%";
      if (typeof AudioEngine !== "undefined") {
        AudioEngine.setVolumes(state.audioPianoVol, state.audioNoiseVol);
      }
    }
  });

  document.addEventListener("change", e => {
    const el = e.target;
    if (!el.dataset) return;
    if (el.dataset.action === "import-data" && el.files && el.files[0]) importData(el.files[0]);
    if (el.dataset.action === "auth-set-tier") {
      AuthService.updateUserTier(el.value);
      toast("Paket diubah.");
      paintDialog();
      updateAuthButton();
      updateStreakChip(state.streak);
    }
    if (el.dataset.action === "set-ratio") {
      state.card.ratio = el.value;
      const pv = $(".card-preview");
      if (pv) pv.dataset.ratio = state.card.ratio;
      renderCard(state.card.style);
    }
  });

  /* Pintasan desktop: panah kiri/kanan menavigasi hari, Escape keluar dari
  mode hening. Bidang teks dan dialog yang terbuka selalu diprioritaskan. */
  document.addEventListener("keydown", e => {
    const dec = document.getElementById("dec-modal");
    const decOpen = dec && !dec.hidden;

    if (e.key === "Escape") {
      if (state.dialog) {
        closeDialog();
        return;
      }
      if (decOpen) return;
      if (document.body.classList.contains("is-zen")) {
        setZen(false);
        const btn = $("[data-action='toggle-zen']");
        if (btn) btn.focus();
      }
      return;
    }

    if (state.dialog || decOpen) return;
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
    const d = dateFromURL();
    if (d !== state.date) render(d);
  });

  window.addEventListener("storage", e => {
    if (e.key === K.marks) {
      state.bookmarks = readMarks();
      updateBookmarkBtn();
      if (state.dialog && state.dialog.type === "auth") paintDialog();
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

  /* ---------- selfTest ---------- */

  async function testAuthPersistence() {
    const origUsers = localStorage.getItem(K.authUsers);
    const origSession = localStorage.getItem(K.authSession);
    const email = "selftest@quoteshariini.id";
    try {
      const users = origUsers ? JSON.parse(origUsers) : {};
      users[email] = {
        id: "usr_selftest",
        name: "Self Test",
        email,
        passwordHash: await hashPassword("selftest123"),
        tier: "free",
        trialEndsAt: null,
        trialUsed: false
      };
      localStorage.setItem(K.authUsers, JSON.stringify(users));
      localStorage.setItem(
        K.authSession,
        JSON.stringify({
          user: { id: "usr_selftest", name: "Self Test", email, tier: "free", trialEndsAt: null, trialUsed: false },
          token: "t",
          syncedAt: new Date().toISOString()
        })
      );

      AuthService.updateUserTier("plus", Date.now() + 3 * DAY);
      const afterUsers = JSON.parse(localStorage.getItem(K.authUsers) || "{}");
      console.assert(
        afterUsers[email] && afterUsers[email].tier === "plus" && !!afterUsers[email].trialEndsAt,
        "updateUserTier tidak persist ke quotes-auth-users"
      );
      console.assert(
        afterUsers[email].passwordHash.startsWith("sha256:") || afterUsers[email].passwordHash.startsWith("fnv:"),
        "kata sandi tidak disimpan sebagai hash"
      );
      console.assert(!("password" in afterUsers[email]), "kata sandi teks asli masih tersimpan");

      localStorage.removeItem(K.authSession);
      const session = await AuthService.login(email, "selftest123");
      console.assert(
        session.user.tier === "plus" && !!session.user.trialEndsAt,
        "login tidak memuat tier/trial dari quotes-auth-users"
      );

      let rejected = false;
      try {
        await AuthService.login(email, "salah-total");
      } catch (err) {
        rejected = true;
      }
      console.assert(rejected, "login menerima kata sandi yang salah");
    } catch (e) {
      console.assert(false, "selfTest auth gagal: " + e.message);
    } finally {
      if (origUsers == null) localStorage.removeItem(K.authUsers);
      else localStorage.setItem(K.authUsers, origUsers);
      if (origSession == null) localStorage.removeItem(K.authSession);
      else localStorage.setItem(K.authSession, origSession);
    }
  }

  function testBookmarkCoexistence() {
    const orig = localStorage.getItem(K.marks);
    try {
      localStorage.setItem(K.marks, JSON.stringify(["q001"]));
      const merged = toggleMark(readMarks(), "2026-11-30");
      console.assert(
        merged.indexOf("q001") !== -1 && merged.indexOf("2026-11-30") !== -1,
        "menyimpan kutipan harian menghapus mantra Blind Box"
      );
      const removed = toggleMark(merged, "2026-11-30");
      console.assert(
        removed.indexOf("q001") !== -1 && removed.indexOf("2026-11-30") === -1,
        "menghapus kutipan harian ikut menghapus mantra"
      );
      localStorage.setItem(K.marks, JSON.stringify(["q001", "2026-11-30", null, 42, "bukan-id"]));
      console.assert(readMarks().length === 2, "readMarks tidak menyaring format tidak valid");
    } finally {
      if (orig == null) localStorage.removeItem(K.marks);
      else localStorage.setItem(K.marks, orig);
      state.bookmarks = readMarks();
    }
  }

  async function selfTest() {
    const a = epochShuffle("t", 30);
    console.assert(new Set(a).size === 30 && a.every(i => i >= 0 && i < 30), "epochShuffle bukan permutasi");
    console.assert(shiftDate("2026-03-01", -1) === "2026-02-28", "shiftDate salah");
    console.assert(getWIBDateStr(Date.UTC(2026, 10, 25, 17, 0)) === "2026-11-26", "batas WIB salah");
    console.assert(pickQuoteForDate("2026-11-25") === pickQuoteForDate("2026-11-25"), "pick tidak deterministik");

    console.assert(QUOTES.length === 300, `Jumlah kutipan harus tepat 300, sekarang ${QUOTES.length}`);
    const texts = QUOTES.map(q => q.text);
    console.assert(new Set(texts).size === texts.length, "duplikat kutipan ditemukan");
    const tooLong = QUOTES.filter(q => q.text.length > 150);
    console.assert(tooLong.length === 0, `kutipan > 150 karakter: ${tooLong.map(q => q.id).join(",")}`);

    const CATS = ["Overthinking", "Jam2Pagi", "HustlePelan", "SatuFrekuensi"];
    const perCat = CATS.map(c => QUOTES.filter(q => q.category === c).length);
    console.assert(perCat.every(n => n === 75), `kategori Gen Z harus 75 kutipan masing-masing: ${perCat.join(",")}`);
    console.assert(QUOTES.every(q => CATS.indexOf(q.category) !== -1), "masih ada kategori lama");

    const AUTHORS = ["Irkham", "Baskara", "Maxwell", "Sinta", "Redaksi"];
    const perAuthor = AUTHORS.map(n => QUOTES.filter(q => q.author === n).length);
    console.assert(perAuthor.every(n => n === 60), `penulis tidak merata (60 per penulis): ${perAuthor.join(",")}`);

    const contribCounts = CONTRIBS.map(c => QUOTES.filter(q => String(q.author).trim() === String(c.name).trim()).length);
    console.assert(CONTRIBS.length === 0 || contribCounts.every(n => n > 0), "hitungan kutipan kontributor nol");

    const MILESTONES = [[1, 1], [50, 1], [51, 2], [100, 2], [101, 3], [200, 3], [201, 4], [365, 4], [366, 5], [500, 5]];
    console.assert(MILESTONES.every(([d, t]) => flameTier(d).tier === t), "pemetaan milestone Avatar Api salah");
    console.assert(
      flameTier(1).outer === "#f59e0b" &&
        flameTier(51).outer === "#f97316" &&
        flameTier(101).outer === "#ef4444" &&
        flameTier(201).outer === "#38bdf8" &&
        flameTier(366).outer === "#e879f9",
      "palet Avatar Api tidak sesuai PRD"
    );
    console.assert(flameProgress(50).pct === 100 && flameProgress(366).next === null, "progres milestone salah");

    const tracks =
      typeof LOFI_TRACKS !== "undefined" ? LOFI_TRACKS : typeof AudioEngine !== "undefined" ? AudioEngine.tracks : [];
    console.assert(
      Array.isArray(tracks) && tracks.length === 5 && tracks.every((t, i) => t.id === i + 1),
      "LOFI_TRACKS harus memiliki ID 1 sampai 5"
    );

    console.assert(!exportKeys().includes(K.authUsers), "exportData masih menyertakan quotes-auth-users");
    console.assert(CFG.email === "haloquoteshariini@gmail.com", "kontak resmi belum diperbarui");
    console.assert(TIERS.length === 4 && TIERS.some(t => t.id === "patron"), "paket Founding Patron belum tersedia");

    if (typeof AmbientCanvas !== "undefined") {
      console.assert(
        typeof AmbientCanvas.init === "function" &&
          typeof AmbientCanvas.start === "function" &&
          typeof AmbientCanvas.stop === "function",
        "AmbientCanvas interface salah"
      );
      console.assert(!String(AmbientCanvas.init).includes("pointermove"), "paralaks kursor masih ada");
      console.assert(
        typeof AmbientCanvas.selfTest === "function" && AmbientCanvas.selfTest(),
        "ambient v6.4 gagal: bulan offscreen, bianglala, atau gondola"
      );
    } else {
      console.assert(false, "AmbientCanvas tidak ditemukan");
    }

    const base = { lastDate: "2026-11-23", count: 5, best: 5, graceWeek: null, graceUsed: false };
    const g1 = computeStreak(base, "2026-11-25");
    console.assert(g1.count === 6 && g1.graceUsed === true, "grace pertama gagal");
    const g2 = computeStreak(
      { lastDate: "2026-11-25", count: 6, best: 6, graceWeek: g1.graceWeek, graceUsed: true },
      "2026-11-27"
    );
    console.assert(g2.count === 1, "grace kedua harus reset");

    testBookmarkCoexistence();
    await testAuthPersistence();

    if (typeof DecemberEvent !== "undefined" && typeof DecemberEvent.selfTest === "function") {
      console.assert(DecemberEvent.selfTest(), "Blind Box Mantra 2027 v6.4 gagal verifikasi");
    }

    return "ok";
  }

  /* ---------- init ---------- */

  function init() {
    migrateStorage();
    if (!QUOTES.length) {
      document.body.innerHTML = `<p class="noscript">data.js gagal dimuat.</p>`;
      return;
    }

    const saved = LS.read(K.theme, matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
    document.documentElement.dataset.theme = saved;
    $("#theme-icon").textContent = saved === "dark" ? "☾" : "◐";
    $("#legal-version").textContent = LV;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", saved === "dark" ? "#0e0e11" : "#f7f5f0");

    updateAuthButton();
    checkTrialExpiry();
    state.bookmarks = readMarks();
    state.streak = LS.read(K.streak, STREAK_DEFAULT);
    updateStreakChip(state.streak);

    if (typeof AudioEngine !== "undefined") {
      AudioEngine.setVolumes(state.audioPianoVol, state.audioNoiseVol);
      const lastId = LS.read(K.lastTrackId, null);
      const t = AudioEngine.tracks.find(x => x.id === lastId);
      if (t) state.audioTrack = t;
    }

    const note = $("#margin-note");
    if (note) {
      note.addEventListener("input", () => {
        if (state.mode !== "date") return;
        state.notes[state.date] = note.value;
        LS.write(K.notes, state.notes);
      });
      note.addEventListener("blur", () => {
        if (state.mode !== "date") return;
        state.notes[state.date] = note.value.trim();
        LS.write(K.notes, state.notes);
      });
    }

    const overlay = $("#overlay");
    if (overlay) overlay.addEventListener("click", closeDialog);
    const dialog = $("#dialog");
    if (dialog) {
      dialog.addEventListener("click", e => {
        if (e.target === dialog) closeDialog();
      });
    }

    render(dateFromURL());
    tickCountdown();
    attachGestures();
    updateAudioCapsule();
    if (typeof AmbientCanvas !== "undefined") AmbientCanvas.init();
    track("quote_view", { date: state.date });
  }

  init();

  window.QuotesApp = Object.freeze({
    pickQuoteForDate,
    getWIBDateStr,
    flameTier,
    selfTest
  });
})();