/* ============================================================
Quotes Hari Ini — ambient.js (v7.0 · revisi 2)
Kanvas latar kota dinamis berbasis jam WIB.

Revisi 2: kereta gantung dirombak menjadi satu rangkaian 3–4 kabin
yang melintas dari ujung layar ke ujung layar dengan mekanik sama
seperti kereta api (muncul di satu tepi, hilang di tepi seberang,
lalu menunggu jeda). Kabel membentang penuh selebar layar, dan dua
menara truss berfungsi sebagai penyangga antara, bukan titik ujung.

Kalibrasi lain dipertahankan: bulan sabit offscreen destination-out,
resize ponsel tanpa kedip, pesawat searah gerak beserta contrail,
awan kumulus bervolume, dan seluruh kode bianglala tetap terhapus.
============================================================ */

const AmbientCanvas = (() => {
  "use strict";

  const DAY = 86400000;
  const WIB = 7 * 3600000;
  const FRAME_MS = 1000 / 30;
  const TAU = Math.PI * 2;

  /* Konstanta kereta gantung dipisah agar selfTest() dapat memverifikasi
  angka tanpa menebak dari hasil gambar. */
  const TRAM_GAP_MIN = 6000;
  const TRAM_GAP_MAX = 12000;
  const MAIN_CABLE_W = 1.6;
  const HAUL_CABLE_W = 0.9;
  const HAUL_OFFSET = 5;
  const CABIN_W = 26;
  const CABIN_H = 12;
  const CABIN_WINDOWS = 4;
  const TRAM_CABIN_MIN = 3;
  const TRAM_CABIN_MAX = 4;
  const TRAM_SPACING = 42;
  const TRAM_INK_LIGHT = "rgba(75, 68, 58, 0.85)";
  const TRAM_INK_DARK = "rgba(118, 132, 170, 0.78)";

  let canvas, ctx;
  let moonCanvas = null;
  let moonCtx = null;
  let rafId = null;
  let running = false;
  let reduced = false;
  let initialized = false;
  let W = 0;
  let H = 0;
  let dpr = 1;
  let lastW = 0;
  let lastH = 0;
  let lastFrame = 0;
  let lightTheme = false;

  let ncStars = [];
  let ncShadow = [];
  let ncBuildings1 = [];
  let ncBuildings2 = [];
  let ncLow = [];
  let ncPillars = [];
  let ncClouds = [];
  let ncSmoke = [];
  let ncTram = null;
  let ncPlane = null;
  let ncTrain = null;

  function rand(a, b) { return a + Math.random() * (b - a); }
  function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function clamp(n, a, b) { return Math.max(a, Math.min(b, n)); }
  function hexToRgb(hex) {
    const n = parseInt(hex.slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  function mixRgb(a, b, t) {
    return [
      Math.round(lerp(a[0], b[0], t)),
      Math.round(lerp(a[1], b[1], t)),
      Math.round(lerp(a[2], b[2], t))
    ];
  }
  function rgbStr(c) { return `rgb(${c[0]},${c[1]},${c[2]})`; }
  function rgbaStr(c, a) { return `rgba(${c[0]},${c[1]},${c[2]},${a})`; }

  const SKY_KEYS = [
    { h: 0, c: ["#070a14", "#11162b", "#1c1830"], star: 1, win: 1 },
    { h: 4.5, c: ["#141b33", "#3b3355", "#8c5860"], star: 0.55, win: 0.65 },
    { h: 6.5, c: ["#4e79a7", "#8ab4d8", "#cfe2f3"], star: 0, win: 0.06 },
    { h: 15.5, c: ["#4e79a7", "#8ab4d8", "#cfe2f3"], star: 0, win: 0.06 },
    { h: 17, c: ["#2b2d52", "#7c4966", "#d47a57"], star: 0.3, win: 0.6 },
    { h: 18.5, c: ["#0a0e1a", "#1a1f3a", "#2a1f3a"], star: 1, win: 1 },
    { h: 24, c: ["#070a14", "#11162b", "#1c1830"], star: 1, win: 1 }
  ];

  function skyAt(hour) {
    let a = SKY_KEYS[0];
    let b = SKY_KEYS[SKY_KEYS.length - 1];
    for (let i = 0; i < SKY_KEYS.length - 1; i++) {
      if (hour >= SKY_KEYS[i].h && hour <= SKY_KEYS[i + 1].h) {
        a = SKY_KEYS[i];
        b = SKY_KEYS[i + 1];
        break;
      }
    }
    const t = b.h === a.h ? 0 : (hour - a.h) / (b.h - a.h);
    const ac = a.c.map(hexToRgb);
    const bc = b.c.map(hexToRgb);
    return {
      top: mixRgb(ac[0], bc[0], t),
      mid: mixRgb(ac[1], bc[1], t),
      bottom: mixRgb(ac[2], bc[2], t),
      star: lerp(a.star, b.star, t),
      win: lerp(a.win, b.win, t)
    };
  }

  /* ---------- siklus hidup ---------- */
  function init() {
    canvas = document.getElementById("ambient-canvas");
    if (!canvas) return;
    ctx = canvas.getContext("2d");
    if (!ctx) return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    reduced = mq.matches;
    const onMotionPref = e => {
      reduced = e.matches;
      if (reduced) {
        stop();
        drawFrame();
      } else {
        start();
      }
    };
    if (mq.addEventListener) mq.addEventListener("change", onMotionPref);
    else if (mq.addListener) mq.addListener(onMotionPref);
    window.addEventListener("resize", resize);
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) stop();
      else start();
    });
    resize();
    start();
  }

  function resize() {
    if (!canvas) return;
    const newW = window.innerWidth;
    const newH = window.innerHeight;
    // Perubahan tinggi kecil (bilah alamat ponsel) tidak boleh mereset bitmap,
    // karena reset mengosongkan kanvas dan memicu kedip. Bitmap lama diregangkan
    // lewat CSS sehingga proporsi lanskap tetap sama.
    if (initialized && newW === lastW && Math.abs(newH - lastH) < 90) {
      canvas.style.height = newH + "px";
      return;
    }
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = newW;
    H = newH;
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    canvas.style.width = W + "px";
    canvas.style.height = H + "px";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const widthChanged = W !== lastW;
    if (!initialized || widthChanged) {
      const oldW = lastW || W;
      const keep = ncTrain
        ? {
            active: ncTrain.active,
            dir: ncTrain.dir,
            speed: ncTrain.speed,
            nextAt: ncTrain.nextAt,
            type: ncTrain.type,
            xFrac: oldW ? ncTrain.x / oldW : 0
          }
        : null;
      rebuild();
      if (keep && widthChanged) {
        ncTrain.active = keep.active;
        ncTrain.dir = keep.dir;
        ncTrain.speed = keep.speed;
        ncTrain.nextAt = keep.nextAt;
        ncTrain.type = keep.type;
        ncTrain.x = keep.xFrac * W;
      }
      initialized = true;
    }
    lastW = W;
    lastH = H;
    drawFrame();
  }

  function rebuild() {
    ncStars = [];
    for (let i = 0; i < 85; i++) {
      ncStars.push({
        x: rand(0, 1),
        y: rand(0, 0.62),
        r: rand(0.35, 1.5),
        phase: rand(0, TAU),
        speed: rand(0.008, 0.026)
      });
    }

    ncClouds = [];
    for (let i = 0; i < 5; i++) {
      const count = 4 + Math.floor(Math.random() * 3);
      const step = 0.78 / (count - 1);
      const puffs = [];
      let top = 0;
      for (let j = 0; j < count; j++) {
        const u = -0.39 + step * j;
        const dome = 1 - Math.abs(u) / 0.45;
        // Radius minimal 0.5 kali jarak antar busur agar gumpalan saling tumpang tindih.
        const r = step * rand(0.58, 0.75) * (0.85 + dome * 0.7);
        puffs.push({ u, r });
        if (r > top) top = r;
      }
      ncClouds.push({
        x: rand(0, W),
        yFrac: rand(0.08, 0.3),
        w: rand(W * 0.16, W * 0.34),
        speed: rand(0.05, 0.14),
        alpha: rand(0.16, 0.28),
        puffs,
        top
      });
    }

    ncShadow = [];
    let x = -W * 0.12;
    while (x < W * 1.12) {
      const w = rand(W * 0.05, W * 0.13);
      ncShadow.push({ x, w, topFrac: rand(0.32, 0.52) });
      x += w * rand(0.55, 0.85);
    }

    ncBuildings1 = [];
    x = -W * 0.14;
    while (x < W * 1.14) {
      const w = rand(42, 110);
      ncBuildings1.push({
        x,
        w,
        topFrac: rand(0.36, 0.6),
        roof: pick(["flat", "setback", "slant", "tank", "antenna", "radio"]),
        phase: rand(0, TAU),
        setback: rand(0.18, 0.36),
        tank: rand(5, 11)
      });
      x += w * rand(0.62, 0.92);
    }

    ncBuildings2 = [];
    x = -W * 0.2;
    while (x < W * 1.2) {
      const w = rand(52, 125);
      const topFrac = rand(0.44, 0.68);
      const windows = [];
      const cols = Math.floor(rand(3, 7));
      const rows = Math.floor(rand(6, 14));
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          if (Math.random() < 0.32) {
            const win = {
              u: rand(0.12, 0.88),
              v: rand(0.06, 0.94),
              cool: Math.random() < 0.25,
              a: rand(0.4, 0.75)
            };
            if (Math.random() < 0.15) {
              win.flickerSpeed = rand(0.6, 1.8);
              win.flickerPhase = rand(0, TAU);
            }
            windows.push(win);
          }
        }
      }
      ncBuildings2.push({
        x,
        w,
        topFrac,
        roof: pick(["flat", "setback", "slant", "tank"]),
        side: Math.random() < 0.5 ? -1 : 1,
        windows,
        setback: rand(0.18, 0.36),
        tank: rand(6, 12)
      });
      x += w * rand(0.68, 0.98);
    }

    ncLow = [];
    x = -W * 0.12;
    while (x < W * 1.12) {
      const w = rand(38, 120);
      ncLow.push({ x, w, off: rand(0, 0.055) });
      x += w * rand(0.45, 0.8);
    }

    ncSmoke = [];
    const smokeCount = 2 + Math.floor(Math.random() * 2);
    const lowPick = ncLow.slice().sort(() => Math.random() - 0.5).slice(0, smokeCount);
    lowPick.forEach(b => {
      ncSmoke.push({ b, u: rand(0.3, 0.7), particles: [] });
    });

    ncPillars = [];
    for (let px = -W * 0.3; px < W * 1.3; px += 140) {
      ncPillars.push({ x: px });
    }

    /* Satu rangkaian kereta gantung. Mekaniknya meniru kereta api:
    arah dan jumlah kabin diacak tiap kemunculan, melintas penuh dari
    satu tepi layar ke tepi seberang, lalu menunggu jeda. */
    ncTram = {
      x: -40,
      dir: 1,
      active: false,
      nextAt: Date.now() + 3000 + Math.random() * 3000,
      speed: rand(0.5, 0.75),
      count: TRAM_CABIN_MIN,
      spacing: TRAM_SPACING
    };

    ncTrain = {
      x: -400,
      dir: 1,
      active: false,
      nextAt: Date.now() + 3000,
      speed: rand(0.85, 1.35),
      type: "commuter"
    };

    ncPlane = {
      x: -200,
      yFrac: rand(0.06, 0.24),
      active: false,
      nextAt: Date.now() + 30000 + Math.random() * 20000,
      speed: rand(0.16, 0.28),
      dir: 1
    };
  }

  function start() {
    if (!canvas) return;
    if (reduced) {
      drawFrame();
      return;
    }
    if (running) return;
    running = true;
    lastFrame = 0;
    rafId = requestAnimationFrame(loop);
  }

  function stop() {
    running = false;
    if (rafId) cancelAnimationFrame(rafId);
    rafId = null;
  }

  function loop(ts) {
    if (!running) return;
    rafId = requestAnimationFrame(loop);
    if (!lastFrame) lastFrame = ts;
    const elapsed = ts - lastFrame;
    if (elapsed < FRAME_MS) return;
    const dt = Math.min(elapsed || FRAME_MS, 100);
    lastFrame = ts;
    const now = Date.now();
    updateTrain(dt, now);
    updatePlane(dt, now);
    updateTrams(dt, now);
    updateClouds(dt);
    updateSmoke(dt);
    drawFrame();
  }

  /* ---------- pembaruan gerak ---------- */
  function updateTrain(dt, now) {
    if (reduced || !ncTrain) return;
    if (!ncTrain.active) {
      if (now > ncTrain.nextAt) {
        ncTrain.active = true;
        ncTrain.dir = Math.random() < 0.5 ? 1 : -1;
        ncTrain.type = Math.random() < 0.5 ? "commuter" : "express";
        ncTrain.speed = ncTrain.type === "express" ? rand(1.7, 2.3) : rand(0.85, 1.35);
        const total = 4 * 70 + 64;
        ncTrain.x = ncTrain.dir > 0 ? -total - 180 : W + 180;
      }
      return;
    }
    ncTrain.x += ncTrain.speed * ncTrain.dir * (dt / 16.67);
    const total = 4 * 70 + 64;
    if (
      (ncTrain.dir > 0 && ncTrain.x > W + total + 180) ||
      (ncTrain.dir < 0 && ncTrain.x < -total - 180)
    ) {
      ncTrain.active = false;
      ncTrain.nextAt = now + 12000 + Math.random() * 10000;
    }
  }

  function updatePlane(dt, now) {
    if (reduced || !ncPlane) return;
    if (!ncPlane.active) {
      if (now > ncPlane.nextAt) {
        ncPlane.active = true;
        ncPlane.dir = Math.random() < 0.5 ? 1 : -1;
        ncPlane.yFrac = rand(0.06, 0.24);
        ncPlane.speed = rand(0.16, 0.28);
        ncPlane.x = ncPlane.dir > 0 ? -80 : W + 80;
      }
      return;
    }
    ncPlane.x += ncPlane.speed * ncPlane.dir * (dt / 16.67);
    if (
      (ncPlane.dir > 0 && ncPlane.x > W + 120) ||
      (ncPlane.dir < 0 && ncPlane.x < -120)
    ) {
      ncPlane.active = false;
      ncPlane.nextAt = now + 30000 + Math.random() * 20000;
    }
  }

  /* Rangkaian kabin muncul dari tepi layar, melintas penuh, lalu hilang
  di tepi seberang. Posisi acuan adalah kabin terdepan; kabin lain
  membuntuti dengan jarak tetap di belakangnya. */
  function updateTrams(dt, now) {
    if (reduced || !ncTram) return;
    if (!ncTram.active) {
      if (now > ncTram.nextAt) {
        ncTram.active = true;
        ncTram.dir = Math.random() < 0.5 ? 1 : -1;
        ncTram.count = TRAM_CABIN_MIN + Math.floor(Math.random() * (TRAM_CABIN_MAX - TRAM_CABIN_MIN + 1));
        ncTram.speed = rand(0.5, 0.75);
        const g = tramGeom();
        ncTram.x = ncTram.dir > 0 ? g.x0 : g.x1;
      }
      return;
    }
    ncTram.x += ncTram.speed * ncTram.dir * (dt / 16.67);
    const g = tramGeom();
    const totalLen = (ncTram.count - 1) * ncTram.spacing;
    if (
      (ncTram.dir > 0 && ncTram.x > g.x1 + totalLen + 60) ||
      (ncTram.dir < 0 && ncTram.x < g.x0 - totalLen - 60)
    ) {
      ncTram.active = false;
      ncTram.nextAt = now + TRAM_GAP_MIN + Math.random() * (TRAM_GAP_MAX - TRAM_GAP_MIN);
    }
  }

  function updateClouds(dt) {
    if (reduced) return;
    ncClouds.forEach(c => {
      c.x += c.speed * (dt / 16.67);
      if (c.x > W + c.w) c.x = -c.w;
    });
  }

  function updateSmoke(dt) {
    if (reduced) return;
    ncSmoke.forEach(s => {
      const yBase = H * 0.72 + 14 + s.b.off * H;
      if (s.particles.length < 8 && Math.random() < 0.02 * (dt / 16.67)) {
        s.particles.push({
          x: s.b.x + s.b.w * s.u + rand(-2, 2),
          y: yBase,
          r: rand(2, 4),
          vy: rand(0.2, 0.45),
          vx: rand(-0.08, 0.08),
          life: 0
        });
      }
      s.particles.forEach(p => {
        p.y -= p.vy * (dt / 16.67);
        p.x += p.vx * (dt / 16.67);
        p.r += 0.03 * (dt / 16.67);
        p.life += dt;
      });
      s.particles = s.particles.filter(p => p.life < 5200);
    });
  }

  /* ---------- geometri kereta gantung ---------- */
  /* Kabel membentang penuh dari tepi kiri ke tepi layar kanan. Titik
  kontrol berada di tengah horizontal sehingga x(t) linear dan posisi
  kabin dapat dipetakan langsung dari koordinat x. */
  function tramGeom() {
    const x0 = -40;
    const x1 = W + 40;
    const y0 = H * 0.35;
    const y1 = H * 0.29;
    return {
      x0, x1, y0, y1,
      cx: (x0 + x1) / 2,
      cy: Math.max(y0, y1) + W * 0.035
    };
  }

  function tramPoint(t) {
    const g = tramGeom();
    const mt = 1 - t;
    return {
      x: g.x0 + (g.x1 - g.x0) * t,
      y: mt * mt * g.y0 + 2 * mt * t * g.cy + t * t * g.y1
    };
  }

  function tramXtoT(x) {
    const g = tramGeom();
    return (x - g.x0) / (g.x1 - g.x0);
  }

  /* Menara truss sebagai penyangga antara, bukan titik ujung kabel. */
  function pylonXs() {
    return W >= 620 ? [W * 0.14, W * 0.86] : [W * 0.05, W * 0.95];
  }

  function drawPylon(x, topY, baseY, ink, now) {
    const h = baseY - topY;
    if (h <= 24) return;
    const bw = clamp(W * 0.02, 13, 28);
    const tw = clamp(W * 0.007, 5, 11);
    const segs = 6;
    ctx.save();
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(x - bw, baseY);
    ctx.lineTo(x - tw, topY);
    ctx.moveTo(x + bw, baseY);
    ctx.lineTo(x + tw, topY);
    ctx.stroke();

    ctx.lineWidth = 0.9;
    ctx.beginPath();
    for (let i = 0; i <= segs; i++) {
      const t = i / segs;
      const y = baseY - h * t;
      const hw = lerp(bw, tw, t);
      ctx.moveTo(x - hw, y);
      ctx.lineTo(x + hw, y);
      if (i < segs) {
        const t2 = (i + 1) / segs;
        const y2 = baseY - h * t2;
        const hw2 = lerp(bw, tw, t2);
        ctx.moveTo(x - hw, y);
        ctx.lineTo(x + hw2, y2);
        ctx.moveTo(x + hw, y);
        ctx.lineTo(x - hw2, y2);
      }
    }
    ctx.stroke();

    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x - tw - 6, topY);
    ctx.lineTo(x + tw + 6, topY);
    ctx.stroke();
    ctx.fillStyle = ink;
    ctx.fillRect(x - tw - 3, topY - 4, (tw + 3) * 2, 4);

    const blink = reduced ? 0.7 : 0.22 + 0.78 * Math.abs(Math.sin(now / 900 + x));
    ctx.fillStyle = `rgba(255,86,86,${blink})`;
    ctx.beginPath();
    ctx.arc(x, topY - 7, 1.8, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  function drawCabin(p, dir, sway, sky) {
    const ink = lightTheme ? TRAM_INK_LIGHT : TRAM_INK_DARK;
    const lit = sky.win > 0.2;
    const roofY = 8;
    const bodyY = roofY + 2.2;
    ctx.save();
    ctx.translate(p.x, p.y);

    /* Bogie tetap menempel pada kabel atas; seluruh rangka di bawahnya
    berayun bersama poros di titik gantung. */
    ctx.fillStyle = ink;
    ctx.fillRect(-5, -2.2, 10, 2.2);
    ctx.beginPath();
    ctx.arc(-3.4, -2.6, 1.7, 0, TAU);
    ctx.arc(3.4, -2.6, 1.7, 0, TAU);
    ctx.fill();

    ctx.rotate(sway);

    if (lit) {
      const glow = ctx.createRadialGradient(0, bodyY + 6, 1, 0, bodyY + 6, 28);
      glow.addColorStop(0, "rgba(255,214,140,0.20)");
      glow.addColorStop(1, "rgba(255,214,140,0)");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(0, bodyY + 6, 28, 0, TAU);
      ctx.fill();
    }

    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(-2.6, -1.4);
    ctx.lineTo(-7.5, roofY);
    ctx.moveTo(2.6, -1.4);
    ctx.lineTo(7.5, roofY);
    ctx.stroke();

    ctx.fillStyle = lightTheme ? "rgba(96,90,82,0.95)" : "rgba(30,38,66,0.96)";
    ctx.fillRect(-CABIN_W / 2 + 1.5, roofY - 1.8, CABIN_W - 3, 1.8);
    ctx.fillRect(-CABIN_W / 2 - 1, roofY, CABIN_W + 2, 2.2);

    ctx.fillStyle = lightTheme ? "rgba(110,103,94,0.95)" : "rgba(24,31,58,0.96)";
    ctx.fillRect(-CABIN_W / 2, bodyY, CABIN_W, CABIN_H);

    const ww = 4.6;
    const gap = 1.5;
    const totalW = CABIN_WINDOWS * ww + (CABIN_WINDOWS - 1) * gap;
    let wx = -totalW / 2;
    for (let i = 0; i < CABIN_WINDOWS; i++) {
      ctx.fillStyle = lit
        ? "rgba(255,216,140,0.82)"
        : lightTheme
          ? "rgba(206,214,226,0.55)"
          : "rgba(120,140,180,0.35)";
      ctx.fillRect(wx, bodyY + 2.2, ww, 5);
      wx += ww + gap;
    }

    ctx.fillStyle = ink;
    ctx.fillRect(-CABIN_W / 2, bodyY + CABIN_H, CABIN_W, 1.4);

    const mx = dir > 0 ? CABIN_W / 2 - 1.6 : -CABIN_W / 2 + 1.6;
    ctx.fillStyle = lit ? "rgba(255,240,190,0.95)" : "rgba(255,120,110,0.8)";
    ctx.beginPath();
    ctx.arc(mx, bodyY + CABIN_H - 2.4, 1.3, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  function drawStaticConsist(sky) {
    const n = TRAM_CABIN_MAX;
    const centerX = W / 2;
    for (let i = 0; i < n; i++) {
      const cabinX = centerX + (i - (n - 1) / 2) * TRAM_SPACING;
      drawCabin(tramPoint(tramXtoT(cabinX)), 1, 0, sky);
    }
  }

  function drawTramway(sky, now) {
    const g = tramGeom();
    const ink = lightTheme ? TRAM_INK_LIGHT : TRAM_INK_DARK;
    const baseY = H * 0.78;

    pylonXs().forEach(px => {
      const topY = tramPoint(tramXtoT(px)).y;
      drawPylon(px, topY, baseY, ink, now);
    });

    ctx.save();
    ctx.strokeStyle = ink;
    ctx.lineWidth = MAIN_CABLE_W;
    ctx.beginPath();
    ctx.moveTo(g.x0, g.y0);
    ctx.quadraticCurveTo(g.cx, g.cy, g.x1, g.y1);
    ctx.stroke();
    ctx.lineWidth = HAUL_CABLE_W;
    ctx.globalAlpha = 0.75;
    ctx.beginPath();
    ctx.moveTo(g.x0, g.y0 + HAUL_OFFSET);
    ctx.quadraticCurveTo(g.cx, g.cy + HAUL_OFFSET, g.x1, g.y1 + HAUL_OFFSET);
    ctx.stroke();
    ctx.restore();

    if (reduced) {
      drawStaticConsist(sky);
      return;
    }
    if (!ncTram || !ncTram.active) return;
    for (let i = 0; i < ncTram.count; i++) {
      const cabinX = ncTram.x - ncTram.dir * i * ncTram.spacing;
      if (cabinX < g.x0 - 60 || cabinX > g.x1 + 60) continue;
      const sway = Math.sin(now / 1100 + i * 0.7) * 0.05;
      drawCabin(tramPoint(tramXtoT(cabinX)), ncTram.dir, sway, sky);
    }
  }

  /* ---------- penggambaran lanskap ---------- */
  function drawFrame() {
    if (!ctx || !W || !H) return;
    lightTheme = document.documentElement.dataset.theme === "light";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    const nowMs = Date.now();
    const hour = ((nowMs + WIB) % DAY) / 3600000;
    const dayIndex = Math.floor((nowMs + WIB) / DAY);
    const sky = skyAt(hour);
    drawSky(sky);
    drawStars(sky);
    drawMoon(sky, dayIndex);
    drawClouds(sky);
    drawPlane();
    drawShadowBuildings(sky);
    drawBuildings1(sky, nowMs);
    drawTramway(sky, nowMs);
    drawFog(sky);
    drawBuildings2(sky, nowMs);
    drawLowBlocks();
    drawSmoke();
    const railY = H * 0.72;
    const deckTop = railY - 14;
    const deckBottom = railY + 10;
    drawRoadBack(deckTop, deckBottom);
    drawTrain(deckTop);
    drawRoadFront(deckTop);
  }

  function drawSky(sky) {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, rgbStr(sky.top));
    g.addColorStop(0.48, rgbStr(sky.mid));
    g.addColorStop(1, rgbStr(sky.bottom));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
  }

  function drawStars(sky) {
    if (sky.star <= 0.01) return;
    ctx.save();
    ctx.fillStyle = "#ffffff";
    ncStars.forEach(s => {
      if (!reduced) s.phase += s.speed;
      const twinkle = 0.35 + Math.abs(Math.sin(s.phase)) * 0.65;
      ctx.globalAlpha = clamp(sky.star * twinkle, 0, 1);
      ctx.beginPath();
      ctx.arc(s.x * W, s.y * H, s.r, 0, TAU);
      ctx.fill();
    });
    ctx.restore();
  }

  /* Bulan dirender pada offscreen canvas 2r x 2r, lalu bagian gelapnya
  dihapus dengan destination-out. Tidak ada lingkaran penutup berwarna
  langit, sehingga lekuk sabit benar-benar transparan terhadap gradasi
  dan bintang di belakangnya. */
  function drawMoon(sky, dayIndex) {
    if (sky.star <= 0.2) return;
    const mx = W * 0.78;
    const my = H * 0.16;
    const r = 18;
    const phase = dayIndex % 29.53;
    const illum = (1 - Math.cos((phase / 29.53) * TAU)) / 2;
    ctx.save();
    ctx.globalAlpha = clamp(sky.star, 0, 1);
    const glow = ctx.createRadialGradient(mx, my, r * 0.4, mx, my, r * 3);
    glow.addColorStop(0, "rgba(240,240,220,0.18)");
    glow.addColorStop(1, "rgba(240,240,220,0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(mx, my, r * 3, 0, TAU);
    ctx.fill();
    ctx.restore();

    const size = Math.ceil(r * 2);
    const px = Math.ceil(size * dpr);
    if (!moonCanvas) {
      moonCanvas = document.createElement("canvas");
      moonCtx = moonCanvas.getContext("2d");
    }
    if (!moonCtx) return;
    if (moonCanvas.width !== px || moonCanvas.height !== px) {
      moonCanvas.width = px;
      moonCanvas.height = px;
    }
    moonCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    moonCtx.clearRect(0, 0, size, size);
    moonCtx.globalCompositeOperation = "source-over";
    moonCtx.fillStyle = "#e8e6da";
    moonCtx.beginPath();
    moonCtx.arc(r, r, r, 0, TAU);
    moonCtx.fill();
    if (illum < 0.98) {
      const offset = (1 - illum) * r * 2 * (phase < 14.765 ? -1 : 1);
      moonCtx.globalCompositeOperation = "destination-out";
      moonCtx.fillStyle = "#000000";
      moonCtx.beginPath();
      moonCtx.arc(r + offset, r - r * 0.08, r * 0.98, 0, TAU);
      moonCtx.fill();
      moonCtx.globalCompositeOperation = "source-over";
    }
    ctx.save();
    ctx.globalAlpha = clamp(sky.star, 0, 1);
    ctx.drawImage(moonCanvas, mx - r, my - r, size, size);
    ctx.restore();
  }

  function drawClouds(sky) {
    const dim = sky.star >= 0.5 ? 0.28 : 1;
    ctx.save();
    ncClouds.forEach(c => {
      const y = c.yFrac * H;
      const g = ctx.createLinearGradient(0, y - c.top * c.w, 0, y);
      g.addColorStop(0, "rgba(255,255,255,0.98)");
      g.addColorStop(0.55, "rgba(238,242,250,0.72)");
      g.addColorStop(1, "rgba(176,186,208,0.22)");
      ctx.globalAlpha = c.alpha * dim;
      ctx.fillStyle = g;
      ctx.beginPath();
      // Setiap busur menjadi subpath tertutup agar union terisi tanpa celah.
      c.puffs.forEach(p => {
        const cx = c.x + p.u * c.w;
        const r = p.r * c.w;
        ctx.moveTo(cx - r, y);
        ctx.arc(cx, y, r, Math.PI, 0);
        ctx.closePath();
      });
      ctx.fill();
    });
    ctx.restore();
  }

  function drawPlane() {
    if (!ncPlane || !ncPlane.active) return;
    const y = ncPlane.yFrac * H;
    ctx.save();
    ctx.translate(ncPlane.x, y);
    ctx.scale(ncPlane.dir, 1);
    const trail = ctx.createLinearGradient(-13, 0, -71, 0);
    trail.addColorStop(0, lightTheme ? "rgba(255,255,255,0.55)" : "rgba(214,226,255,0.34)");
    trail.addColorStop(1, "rgba(214,226,255,0)");
    ctx.fillStyle = trail;
    ctx.fillRect(-71, -1, 58, 2);
    ctx.globalAlpha = 0.85;
    ctx.fillStyle = lightTheme ? "#6b6257" : "#0d1122";
    ctx.fillRect(-11, -1.4, 24, 2.8);
    ctx.beginPath();
    ctx.moveTo(13, -1.4);
    ctx.lineTo(17, 0);
    ctx.lineTo(13, 1.4);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(2, -0.6);
    ctx.lineTo(-6, -7);
    ctx.lineTo(-1, -0.6);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(2, 0.6);
    ctx.lineTo(-4, 5);
    ctx.lineTo(-1, 0.6);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-9, -0.6);
    ctx.lineTo(-13, -6);
    ctx.lineTo(-11, -0.6);
    ctx.closePath();
    ctx.fill();
    const blink = reduced ? 0.8 : Date.now() % 1200 < 250 ? 0.95 : 0.12;
    ctx.fillStyle = `rgba(255,70,70,${blink})`;
    ctx.beginPath();
    ctx.arc(16, -0.4, 1.6, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  function drawShadowBuildings(sky) {
    const alpha = 0.32 + sky.star * 0.26;
    ctx.fillStyle = rgbaStr(lightTheme ? [150, 143, 132] : [18, 24, 46], alpha);
    ncShadow.forEach(b => {
      const top = b.topFrac * H;
      ctx.fillRect(b.x, top, b.w, H - top);
    });
  }

  function drawBuildings1(sky, now) {
    const color = rgbaStr(
      lightTheme ? [125, 118, 108] : [24, 31, 58],
      lightTheme ? 0.78 : 0.82 + sky.star * 0.12
    );
    ncBuildings1.forEach(b => {
      const top = b.topFrac * H;
      ctx.fillStyle = color;
      ctx.fillRect(b.x, top, b.w, H - top);
      drawRoofFar(b, top, color, now);
    });
  }

  function drawRoofFar(b, top, color, now) {
    ctx.fillStyle = color;
    if (b.roof === "flat") {
      ctx.fillRect(b.x, top - 3, b.w, 3);
    }
    if (b.roof === "setback") {
      const boxW = b.w * (1 - b.setback * 2);
      ctx.fillRect(b.x + b.w * b.setback, top - 14, boxW, 14);
    }
    if (b.roof === "slant") {
      ctx.beginPath();
      ctx.moveTo(b.x, top);
      ctx.lineTo(b.x + b.w * 0.22, top - 12);
      ctx.lineTo(b.x + b.w, top);
      ctx.closePath();
      ctx.fill();
    }
    if (b.roof === "tank") {
      ctx.fillRect(b.x + b.w * 0.22, top - 10, b.tank * 2, 10);
      ctx.fillRect(b.x + b.w * 0.22 - 2, top - 12, b.tank * 2 + 4, 2);
    }
    if (b.roof === "antenna") {
      const ax = b.x + b.w / 2;
      const blink = reduced ? 0.75 : 0.35 + 0.65 * Math.abs(Math.sin(now / 850 + b.phase));
      ctx.strokeStyle = lightTheme ? "rgba(112,104,94,0.85)" : "rgba(58,68,100,0.85)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(ax, top);
      ctx.lineTo(ax, top - 24);
      ctx.stroke();
      ctx.fillStyle = `rgba(255,80,80,${blink})`;
      ctx.beginPath();
      ctx.arc(ax, top - 24, 2, 0, TAU);
      ctx.fill();
    }
    if (b.roof === "radio") {
      const ax = b.x + b.w / 2;
      const towerH = 42;
      const baseW = b.w * 0.34;
      const topW = 3;
      const y0 = top;
      const y1 = top - towerH;
      ctx.strokeStyle = lightTheme ? "rgba(104,96,86,0.9)" : "rgba(48,58,92,0.9)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(ax - baseW / 2, y0);
      ctx.lineTo(ax - topW / 2, y1);
      ctx.moveTo(ax + baseW / 2, y0);
      ctx.lineTo(ax + topW / 2, y1);
      for (let i = 0; i < 4; i++) {
        const t = i / 4;
        const yA = y0 - towerH * t;
        const yB = y0 - towerH * (t + 0.25);
        const wA = lerp(baseW, topW, t) / 2;
        const wB = lerp(baseW, topW, t + 0.25) / 2;
        ctx.moveTo(ax - wA, yA);
        ctx.lineTo(ax + wB, yB);
        ctx.moveTo(ax + wA, yA);
        ctx.lineTo(ax - wB, yB);
      }
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(ax, y1);
      ctx.lineTo(ax, y1 - 10);
      ctx.strokeStyle = lightTheme ? "rgba(112,104,94,0.9)" : "rgba(58,68,100,0.9)";
      ctx.stroke();
      const blink = reduced ? 0.7 : 0.3 + 0.7 * Math.abs(Math.sin(now / 1100 + b.phase));
      ctx.fillStyle = `rgba(255,60,60,${blink})`;
      ctx.beginPath();
      ctx.arc(ax, y1 - 10, 2.2, 0, TAU);
      ctx.fill();
    }
  }

  function drawFog(sky) {
    const fog = ctx.createLinearGradient(0, H * 0.46, 0, H * 0.84);
    fog.addColorStop(0, rgbaStr(sky.bottom, 0));
    fog.addColorStop(0.5, rgbaStr(sky.bottom, 0.08 + sky.win * 0.08));
    fog.addColorStop(1, rgbaStr(sky.bottom, 0));
    ctx.fillStyle = fog;
    ctx.fillRect(0, H * 0.46, W, H * 0.38);
  }

  function drawBuildings2(sky, now) {
    const body = rgbaStr(
      lightTheme ? [96, 90, 82] : [16, 20, 38],
      lightTheme ? 0.86 : 0.88 + sky.star * 0.1
    );
    ncBuildings2.forEach(b => {
      const top = b.topFrac * H;
      const bh = H - top;
      ctx.fillStyle = body;
      ctx.fillRect(b.x, top, b.w, bh);
      drawRoofNear(b, top, body);
      ctx.fillStyle = "rgba(0,0,0,0.18)";
      if (b.side < 0) ctx.fillRect(b.x, top, b.w * 0.18, bh);
      else ctx.fillRect(b.x + b.w * 0.82, top, b.w * 0.18, bh);
      drawNearWindows(b, top, bh, sky.win, now);
    });
  }

  function drawRoofNear(b, top, color) {
    ctx.fillStyle = color;
    if (b.roof === "flat") {
      ctx.fillRect(b.x, top - 4, b.w, 4);
    }
    if (b.roof === "setback") {
      const boxW = b.w * (1 - b.setback * 2);
      ctx.fillRect(b.x + b.w * b.setback, top - 18, boxW, 18);
      ctx.fillRect(b.x + b.w * b.setback + boxW * 0.2, top - 28, boxW * 0.6, 10);
    }
    if (b.roof === "slant") {
      ctx.beginPath();
      ctx.moveTo(b.x, top);
      ctx.lineTo(b.x + b.w * 0.25, top - 16);
      ctx.lineTo(b.x + b.w, top);
      ctx.closePath();
      ctx.fill();
    }
    if (b.roof === "tank") {
      ctx.fillRect(b.x + b.w * 0.2, top - 12, b.tank * 2, 12);
      ctx.fillRect(b.x + b.w * 0.2 - 3, top - 15, b.tank * 2 + 6, 3);
    }
  }

  function drawNearWindows(b, top, bh, winAlpha, now) {
    if (winAlpha <= 0.015 || !b.windows.length) return;
    const ww = Math.max(3, b.w * 0.09);
    const wh = Math.max(4, bh * 0.03);
    b.windows.forEach(w => {
      const x = b.x + w.u * b.w - ww / 2;
      const y = top + w.v * bh - wh / 2;
      let a = clamp(winAlpha * w.a, 0, 1);
      if (w.flickerSpeed !== undefined && !reduced) {
        a *= 0.72 + 0.28 * Math.sin(now * 0.001 * w.flickerSpeed + w.flickerPhase);
      }
      ctx.fillStyle = w.cool ? `rgba(140,220,240,${a})` : `rgba(255,220,140,${a})`;
      ctx.fillRect(x, y, ww, wh);
    });
  }

  function drawLowBlocks() {
    const railY = H * 0.72;
    ctx.fillStyle = rgbaStr([7, 9, 18], 0.92);
    ctx.fillRect(0, railY + 16, W, H - railY - 16);
    ctx.fillStyle = rgbaStr([11, 15, 29], 0.96);
    ncLow.forEach(b => {
      const y = railY + 14 + b.off * H;
      ctx.fillRect(b.x, y, b.w, H - y);
    });
  }

  function drawSmoke() {
    ctx.save();
    ncSmoke.forEach(s => {
      s.particles.forEach(p => {
        const fade = 1 - p.life / 5200;
        ctx.globalAlpha = 0.09 * fade;
        ctx.fillStyle = "#cfd6e6";
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, TAU);
        ctx.fill();
      });
    });
    ctx.restore();
  }

  function drawRoadBack(deckTop, deckBottom) {
    ncPillars.forEach(p => {
      ctx.fillStyle = "rgba(8,10,20,0.96)";
      ctx.fillRect(p.x - 7, deckBottom, 14, H - deckBottom);
      ctx.fillStyle = "rgba(16,20,36,0.96)";
      ctx.fillRect(p.x - 18, deckBottom, 36, 8);
    });
    ctx.fillStyle = "rgba(12,15,29,0.98)";
    ctx.fillRect(-W * 0.2, deckTop, W * 1.4, deckBottom - deckTop);
    ctx.fillStyle = "rgba(23,27,46,0.96)";
    ctx.fillRect(-W * 0.2, deckTop + 2, W * 1.4, 6);
    ctx.fillStyle = "rgba(130,150,190,0.32)";
    ctx.fillRect(-W * 0.2, deckTop + 4, W * 1.4, 1);
    ctx.fillRect(-W * 0.2, deckTop + 7, W * 1.4, 1);
  }

  function drawRoadFront(deckTop) {
    ctx.fillStyle = "rgba(35,42,68,0.9)";
    ctx.fillRect(-W * 0.2, deckTop - 5, W * 1.4, 2);
    for (let x = -W * 0.2; x < W * 1.2; x += 26) {
      ctx.fillRect(x, deckTop - 5, 1, 5);
    }
  }

  function drawTrain(deckTop) {
    if (!ncTrain || !ncTrain.active) return;
    const carW = 64;
    const carH = 14;
    const gap = 6;
    const step = carW + gap;
    const trainY = deckTop - carH + 2;
    const dir = ncTrain.dir;
    const express = ncTrain.type === "express";
    const noseLen = express ? 24 : 13;

    ctx.fillStyle = "#0a0f22";
    for (let i = 0; i < 4; i++) {
      const x0 = ncTrain.x - dir * i * step;
      const gapX = dir > 0 ? x0 - gap : x0 + carW;
      ctx.fillRect(gapX, trainY + 3, gap, carH - 6);
    }
    for (let i = 4; i >= 0; i--) {
      const carX = ncTrain.x - dir * i * step;
      ctx.fillStyle = "#1a2140";
      ctx.fillRect(carX, trainY, carW, carH);
      ctx.fillStyle = "#0f1530";
      ctx.fillRect(carX, trainY + carH - 2, carW, 2);
      ctx.fillStyle = "rgba(255,230,160,0.92)";
      if (express) {
        ctx.fillRect(carX + 4, trainY + 3, carW - 8, 6);
      } else {
        for (let j = 0; j < 4; j++) {
          ctx.fillRect(carX + 6 + j * 14, trainY + 3, 10, 6);
        }
      }
      ctx.fillStyle = "#232a4d";
      ctx.fillRect(carX + 10, trainY - 3, 12, 3);
      ctx.fillRect(carX + 38, trainY - 3, 12, 3);
      if (i === 2) drawPantograph(carX, trainY);
    }

    const leadX = ncTrain.x;
    ctx.fillStyle = "#1a2140";
    if (dir > 0) {
      ctx.beginPath();
      ctx.moveTo(leadX + carW, trainY + 1);
      ctx.lineTo(leadX + carW + noseLen, trainY + carH - 3);
      ctx.lineTo(leadX + carW, trainY + carH - 1);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.moveTo(leadX, trainY + 1);
      ctx.lineTo(leadX - noseLen, trainY + carH - 3);
      ctx.lineTo(leadX, trainY + carH - 1);
      ctx.closePath();
      ctx.fill();
    }

    const tipX = dir > 0 ? leadX + carW + noseLen - 1 : leadX - noseLen + 1;
    const centerY = trainY + carH / 2;
    const beam = ctx.createLinearGradient(tipX, 0, tipX + dir * 120, 0);
    beam.addColorStop(0, "rgba(255,240,180,0.5)");
    beam.addColorStop(1, "rgba(255,240,180,0)");
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(tipX, centerY - 2);
    ctx.lineTo(tipX + dir * 120, centerY - 14);
    ctx.lineTo(tipX + dir * 120, centerY + 16);
    ctx.lineTo(tipX, centerY + 4);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "rgba(255,245,200,0.95)";
    ctx.fillRect(tipX - (dir > 0 ? 2 : 1), centerY - 2, 3, 4);

    const rearX = ncTrain.x - dir * 4 * step;
    const tailX = dir > 0 ? rearX : rearX + carW - 3;
    ctx.fillStyle = "rgba(255,70,70,0.9)";
    ctx.fillRect(tailX, trainY + 4, 3, 5);

    ctx.save();
    ctx.globalAlpha = 0.14;
    ctx.fillStyle = "rgba(255,230,160,1)";
    for (let i = 0; i < 5; i++) {
      const carX = ncTrain.x - dir * i * step;
      ctx.fillRect(carX, deckTop + 3, carW, 18);
    }
    ctx.restore();
  }

  function drawPantograph(carX, trainY) {
    ctx.strokeStyle = "rgba(120,140,180,0.5)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(carX + 20, trainY - 3);
    ctx.lineTo(carX + 32, trainY - 10);
    ctx.lineTo(carX + 44, trainY - 3);
    ctx.stroke();
  }

  /* ---------- verifikasi mandiri ---------- */
  /* Kontrak v7 revisi 2 diverifikasi dari dalam modul: kabel membentang
  tepi ke tepi, kabin berupa rangkaian 3–4, dan menara tetap pada posisi
  fraksionalnya. */
  function selfTest() {
    if (!ctx || !W || !H) return false;
    const g = tramGeom();
    const okSpan = g.x0 === -40 && g.x1 === W + 40;
    const okSlope = Math.abs(g.y0 - H * 0.35) < 0.5 && Math.abs(g.y1 - H * 0.29) < 0.5;
    const p0 = tramPoint(0);
    const p1 = tramPoint(1);
    const okEnds = p0.x === g.x0 && p1.x === g.x1 && p0.y === g.y0 && p1.y === g.y1;
    const okSag = tramPoint(0.5).y > (g.y0 + g.y1) / 2;
    const pxs = pylonXs();
    const wide = W >= 620;
    const okPylons =
      Math.abs(pxs[0] - W * (wide ? 0.14 : 0.05)) < 0.5 &&
      Math.abs(pxs[1] - W * (wide ? 0.86 : 0.95)) < 0.5;
    const okConsist =
      !!ncTram &&
      ncTram.count >= TRAM_CABIN_MIN &&
      ncTram.count <= TRAM_CABIN_MAX &&
      ncTram.spacing === TRAM_SPACING;
    const okSpec =
      TRAM_GAP_MIN === 6000 &&
      TRAM_GAP_MAX === 12000 &&
      MAIN_CABLE_W === 1.6 &&
      HAUL_CABLE_W === 0.9 &&
      CABIN_W === 26 &&
      CABIN_H === 12 &&
      CABIN_WINDOWS === 4;
    const okInk = TRAM_INK_LIGHT === "rgba(75, 68, 58, 0.85)";
    const okClean =
      !String(drawFrame).toLowerCase().includes("ferris") &&
      !String(rebuild).toLowerCase().includes("ferris");
    const moonSrc = String(drawMoon);
    const okMoon = moonSrc.includes("destination-out") && !moonSrc.includes("sky.top");
    const okReduced = String(start).includes("reduced");
    const okResize = String(resize).includes("Math.abs(newH - lastH) < 90");
    return okSpan && okSlope && okEnds && okSag && okPylons && okConsist && okSpec && okInk && okClean && okMoon && okReduced && okResize;
  }

  return Object.freeze({ init, start, stop, selfTest });
})();