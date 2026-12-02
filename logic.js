/* ============================================================
Quotes Hari Ini — logic.js (v7.0)
Pecahan dari app.js: pembungkus localStorage, migrasi kunci lama,
generator quotes-user-seed, pengacakan kutipan per pengguna, indeks
kutipan berbasis Map, bookmark dua format, catatan margin, dan
AuthService lokal. Berkas ini tidak menyentuh DOM; app.js memanggil
setQuotes() setelah quotes.json selesai dimuat, lalu migrateBookmarks()
untuk membekukan id kutipan pada arsip lama.

Modul ini sengaja memiliki util tanggal sendiri agar tidak bergantung
pada streak.js. Kedua modul tetap murni dan bisa diuji terpisah.
============================================================ */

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

  /* ---------- pembungkus localStorage ---------- */
  /* write mengembalikan false saat kuota penuh atau penyimpanan
  dimatikan, sehingga pemanggil bisa memperingatkan pengguna alih-alih
  menghilangkan data secara diam-diam. */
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
        /* Penghapusan bersifat best effort. */
      }
    }
  };

  /* ---------- tanggal WIB ---------- */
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

  /* ---------- migrasi kunci lama ---------- */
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
    // shortcut: WebCrypto tidak tersedia di konteks tidak aman, ganti ke SHA-256 saat disajikan lewat HTTPS.
    let h1 = 2166136261 >>> 0;
    let h2 = 0x9e3779b9 >>> 0;
    for (let i = 0; i < bytes.length; i++) {
      h1 = Math.imul(h1 ^ bytes[i], 16777619) >>> 0;
      h2 = Math.imul(h2 + bytes[i] + i, 2246822519) >>> 0;
    }
    return "fnv:" + h1.toString(16).padStart(8, "0") + h2.toString(16).padStart(8, "0");
  }

  /* ---------- AuthService lokal ---------- */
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
        // Akun lama masih menyimpan teks asli; verifikasi sekali lalu naikkan ke hash.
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

  /* ---------- seed per pengguna ---------- */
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
          // Rejection sampling menjaga distribusi tetap merata tanpa bias modulo.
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
  /* Akun yang masuk memakai id pengguna agar urutan kutipan selaras
  lintas perangkat; tanpa akun, urutan terikat pada seed perangkat. */
  function activeSeed() {
    const s = AuthService.getSession();
    return s ? String(s.user.id) : deviceSeed();
  }

  /* ---------- pengacakan deterministik ---------- */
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
  /* Permutasi disimpan per epoch supaya navigasi hari tidak mengocok
  ulang ribuan entri setiap kali tombol Kemarin ditekan. */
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

  /* ---------- indeks kutipan ---------- */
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

  /* quotes.json adalah data eksternal, jadi setiap baris divalidasi
  sebelum masuk indeks. Baris cacat ditolak dan dihitung agar app.js
  bisa melaporkan, bukan menampilkannya sebagai kartu rusak. */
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

  function getQuotes() {
    return QUOTES;
  }
  function quoteById(id) {
    return byId.get(String(id)) || null;
  }
  function countOf(author) {
    return countByAuthor.get(String(author).trim()) || 0;
  }
  function authorsByType(type) {
    const bucket = authorsOfType.get(type);
    if (!bucket) return [];
    return Array.from(bucket.values()).sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
  }
  function validation() {
    return report;
  }

  function pickQuoteForDate(dateStr) {
    const n = QUOTES.length;
    if (!n || !isDateStr(dateStr)) return null;
    const dayIndex = Math.floor(parseDate(dateStr) / DAY);
    const epoch = Math.floor(dayIndex / n);
    const offset = ((dayIndex % n) + n) % n;
    return QUOTES[permFor(activeSeed(), epoch, n)[offset]] || null;
  }

  /* ---------- antrean acak ---------- */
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

  /* ---------- bookmark dua format ---------- */
  /* Mantra Blind Box tetap berupa string id. Kutipan harian berupa
  objek {date, quoteId} supaya arsip tidak bergeser saat jumlah entri
  quotes.json bertambah. */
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

  /* Bookmark dibaca ulang sebelum setiap mutasi karena event-desember.js
  menulis id mantra ke kunci yang sama pada sesi yang sama. */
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
  /* Migrasi membekukan quoteId untuk tanggal lama selagi seed aktif
  masih sama, lalu menulis hasilnya sekali ke penyimpanan. */
  function migrateBookmarks() {
    const raw = LS.read(K.marks, []);
    if (!Array.isArray(raw)) return { changed: false, migrated: 0 };
    const next = normalizeMarks(raw, QUOTES.length > 0);
    const legacy = raw.filter(v => typeof v === "string" && isDateStr(v)).length;
    const changed = JSON.stringify(raw) !== JSON.stringify(next);
    if (changed) writeMarks(next);
    return { changed, migrated: legacy };
  }

  /* ---------- catatan margin ---------- */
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

  /* ---------- ekspor ---------- */
  /* Kredensial akun dikecualikan agar berkas cadangan tidak membawa
  hash kata sandi keluar dari perangkat. */
  function exportKeys() {
    return Object.values(K).filter(k => k !== K.authUsers);
  }

  /* ---------- verifikasi mandiri ---------- */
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

  function getUsersSafe() {
    const u = LS.read(K.authUsers, {});
    return u && typeof u === "object" && !Array.isArray(u) ? u : {};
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