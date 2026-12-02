/* ============================================================
Quotes Hari Ini — streak.js (v7.0 · revisi 5)
Pecahan dari app.js: perhitungan streak harian, jatah libur
mingguan, tabel FLAME_TIERS, cincin progres, dan generator SVG
api. Modul ini murni dan dimuat sebelum logic.js, jadi tidak
boleh membaca localStorage atau menyentuh modul lain. app.js
memanggil paintChip() dan igniteChip() untuk memperbarui header.

Riwayat kunjungan dibatasi 28 entri agar jejak mingguan tetap
bisa digambar tanpa menumbuhkan localStorage tanpa batas. State
lama tanpa riwayat tetap terbaca; hari perisai yang tidak tercatat
hanya tampil lewat status mingguan, bukan ditebak.

Revisi 5: flameBody diperkaya dengan wisp samping (tier 2+), bara
melayang (tier 3+), dan inti terang. flameRingSVG menambah titik
cahaya di ujung cincin progres agar perjalanan menuju tingkat
berikutnya terasa hidup.
============================================================ */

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

  /* ---------- tanggal (internal, bebas dependensi) ---------- */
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
  /* Minggu WIB dimulai hari Senin, sama dengan aturan v6. */
  function weekKeyOf(dateStr) {
    const ts = parseDay(dateStr);
    const dow = (new Date(ts).getUTCDay() + 6) % 7;
    return new Date(ts - dow * DAY).toISOString().slice(0, 10);
  }

  /* ---------- tingkat api ---------- */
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

  /* ---------- generator SVG ---------- */
  /* Badan api dipakai bersama oleh flameSVG (profil) dan flameRingSVG
  (header) supaya geometri hanya punya satu sumber. Revisi 5 menambah
  wisp, bara, dan inti terang sebagai reward visual di tier tinggi. */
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
  /* Cincin progres: stroke-dashoffset memendek seiring persentase
  menuju tingkat berikutnya. Titik cahaya menandai ujung progres. */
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

  /* ---------- chip header ---------- */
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
  /* Kelas nyala harian dilepas otomatis setelah 1,2 detik. Timer
  disimpan pada elemen agar kunjungan berulang tidak menumpuk. */
  function igniteChip(el) {
    if (!el) return;
    el.classList.remove("is-ignited");
    void el.offsetWidth;
    el.classList.add("is-ignited");
    clearTimeout(el._igniteTimer);
    el._igniteTimer = setTimeout(() => el.classList.remove("is-ignited"), 1200);
  }

  /* ---------- perhitungan streak ---------- */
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

  /* ---------- jejak mingguan & lencana ---------- */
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

  /* ---------- verifikasi mandiri ---------- */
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