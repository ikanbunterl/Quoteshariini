/* ============================================================
Quotes Hari Ini — ambient.js (v6.1)
PRD v6.1: tanpa paralaks dan bgImage, langit dinamis WIB,
lapisan gedung + kabut, jalan layang detail, kereta detail,
resize Android stabil, loop 30 FPS delta-time.
============================================================ */
const AmbientCanvas = (() => {
  const DAY = 86400000;
  const WIB = 7 * 3600000;
  const FRAME_MS = 1000 / 30;

  let canvas, ctx;
  let rafId = null;
  let running = false;
  let reduced = false;
  let initialized = false;

  let W = 0;
  let H = 0;
  let dpr = 1;
  let lastW = 0;
  let lastFrame = 0;

  let ncStars = [];
  let ncShadow = [];
  let ncBuildings1 = [];
  let ncBuildings2 = [];
  let ncLow = [];
  let ncPillars = [];

  let ncTrain = {
    x: -400,
    dir: 1,
    active: false,
    nextAt: Date.now() + 3000,
    speed: 2.2
  };

  function rand(a, b) {
    return a + Math.random() * (b - a);
  }

  function pick(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function clamp(n, a, b) {
    return Math.max(a, Math.min(b, n));
  }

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

  function rgbStr(c) {
    return `rgb(${c[0]},${c[1]},${c[2]})`;
  }

  function rgbaStr(c, a) {
    return `rgba(${c[0]},${c[1]},${c[2]},${a})`;
  }

  const SKY_KEYS = [
    { h: 0,    c: ["#070a14", "#11162b", "#1c1830"], star: 1,    win: 1 },
    { h: 4.5,  c: ["#141b33", "#3b3355", "#8c5860"], star: 0.55, win: 0.65 },
    { h: 6.5,  c: ["#4e79a7", "#8ab4d8", "#cfe2f3"], star: 0,    win: 0.06 },
    { h: 15.5, c: ["#4e79a7", "#8ab4d8", "#cfe2f3"], star: 0,    win: 0.06 },
    { h: 17,   c: ["#2b2d52", "#7c4966", "#d47a57"], star: 0.3,  win: 0.6 },
    { h: 18.5, c: ["#0a0e1a", "#1a1f3a", "#2a1f3a"], star: 1,    win: 1 },
    { h: 24,   c: ["#070a14", "#11162b", "#1c1830"], star: 1,    win: 1 }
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

  function init() {
    canvas = document.getElementById("ambient-canvas");
    if (!canvas) return;

    ctx = canvas.getContext("2d");

    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    reduced = mq.matches;

    const onMotionPref = (e) => {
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

    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth;
    H = window.innerHeight;

    canvas.width = W * dpr;
    canvas.height = H * dpr;
    canvas.style.width = W + "px";
    canvas.style.height = H + "px";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const widthChanged = W !== lastW;

    if (!initialized || widthChanged) {
      const oldW = lastW || W;
      const keep = {
        active: ncTrain.active,
        dir: ncTrain.dir,
        speed: ncTrain.speed,
        nextAt: ncTrain.nextAt,
        xFrac: oldW ? ncTrain.x / oldW : 0
      };

      rebuild();

      if (initialized && widthChanged) {
        ncTrain.active = keep.active;
        ncTrain.dir = keep.dir;
        ncTrain.speed = keep.speed;
        ncTrain.nextAt = keep.nextAt;
        ncTrain.x = keep.xFrac * W;
      }

      initialized = true;
      lastW = W;
    }

    if (reduced) drawFrame();
  }

  function rebuild() {
    ncStars = [];
    for (let i = 0; i < 85; i++) {
      ncStars.push({
        x: rand(0, 1),
        y: rand(0, 0.62),
        r: rand(0.35, 1.5),
        phase: rand(0, Math.PI * 2),
        speed: rand(0.008, 0.026)
      });
    }

    ncShadow = [];
    let x = -W * 0.12;
    while (x < W * 1.12) {
      const w = rand(W * 0.05, W * 0.13);
      ncShadow.push({
        x,
        w,
        topFrac: rand(0.32, 0.52)
      });
      x += w * rand(0.55, 0.85);
    }

    ncBuildings1 = [];
    x = -W * 0.14;
    while (x < W * 1.14) {
      const w = rand(42, 110);
      ncBuildings1.push({
        x,
        w,
        topFrac: rand(0.36, 0.60),
        roof: pick(["flat", "setback", "slant", "tank", "antenna"]),
        phase: rand(0, Math.PI * 2),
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
            windows.push({
              u: rand(0.12, 0.88),
              v: rand(0.06, 0.94),
              cool: Math.random() < 0.25,
              a: rand(0.4, 0.75)
            });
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
      ncLow.push({
        x,
        w,
        off: rand(0, 0.055)
      });
      x += w * rand(0.45, 0.8);
    }

    ncPillars = [];
    for (let px = -W * 0.3; px < W * 1.3; px += 140) {
      ncPillars.push({ x: px });
    }

    ncTrain = {
      x: -400,
      dir: 1,
      active: false,
      nextAt: Date.now() + 3000,
      speed: 2.2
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

    updateTrain(dt);
    drawFrame();
  }

  function updateTrain(dt) {
    if (reduced) return;

    const now = Date.now();

    if (!ncTrain.active) {
      if (now > ncTrain.nextAt) {
        ncTrain.active = true;
        ncTrain.dir = Math.random() < 0.5 ? 1 : -1;
        ncTrain.speed = rand(1.8, 3.0);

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
      ncTrain.nextAt = now + 8000 + Math.random() * 9000;
    }
  }

  function drawFrame() {
    if (!ctx || !W || !H) return;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);

    const hour = ((Date.now() + WIB) % DAY) / 3600000;
    const sky = skyAt(hour);
    const now = Date.now();

    drawSky(sky);
    drawStars(sky);
    drawShadowBuildings(sky);
    drawBuildings1(sky, now);
    drawFog(sky);
    drawBuildings2(sky, now);
    drawLowBlocks(sky);

    const railY = H * 0.72;
    const deckTop = railY - 14;
    const deckBottom = railY + 10;

    drawRoadBack(railY, deckTop, deckBottom);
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

    ncStars.forEach((s) => {
      if (!reduced) s.phase += s.speed;
      const twinkle = 0.35 + Math.abs(Math.sin(s.phase)) * 0.65;
      ctx.globalAlpha = clamp(sky.star * twinkle, 0, 1);
      ctx.beginPath();
      ctx.arc(s.x * W, s.y * H, s.r, 0, Math.PI * 2);
      ctx.fill();
    });

    ctx.restore();
  }

  function drawShadowBuildings(sky) {
    const alpha = 0.32 + sky.star * 0.26;
    ctx.fillStyle = rgbaStr([18, 24, 46], alpha);

    ncShadow.forEach((b) => {
      const top = b.topFrac * H;
      ctx.fillRect(b.x, top, b.w, H - top);
    });
  }

  function drawBuildings1(sky, now) {
    const color = rgbaStr([24, 31, 58], 0.82 + sky.star * 0.12);

    ncBuildings1.forEach((b) => {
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

      ctx.strokeStyle = "rgba(58,68,100,0.85)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(ax, top);
      ctx.lineTo(ax, top - 24);
      ctx.stroke();

      ctx.fillStyle = `rgba(255,80,80,${blink})`;
      ctx.beginPath();
      ctx.arc(ax, top - 24, 2, 0, Math.PI * 2);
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
    const body = rgbaStr([16, 20, 38], 0.88 + sky.star * 0.1);

    ncBuildings2.forEach((b) => {
      const top = b.topFrac * H;
      const bh = H - top;

      ctx.fillStyle = body;
      ctx.fillRect(b.x, top, b.w, bh);

      drawRoofNear(b, top, body, now);

      ctx.fillStyle = "rgba(0,0,0,0.18)";
      if (b.side < 0) ctx.fillRect(b.x, top, b.w * 0.18, bh);
      else ctx.fillRect(b.x + b.w * 0.82, top, b.w * 0.18, bh);

      drawNearWindows(b, top, bh, sky.win);
    });
  }

  function drawRoofNear(b, top, color, now) {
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

  function drawNearWindows(b, top, bh, winAlpha) {
    if (winAlpha <= 0.015 || !b.windows.length) return;

    const ww = Math.max(3, b.w * 0.09);
    const wh = Math.max(4, bh * 0.03);

    b.windows.forEach((w) => {
      const x = b.x + w.u * b.w - ww / 2;
      const y = top + w.v * bh - wh / 2;
      const a = clamp(winAlpha * w.a, 0, 1);

      ctx.fillStyle = w.cool
        ? `rgba(140,220,240,${a})`
        : `rgba(255,220,140,${a})`;

      ctx.fillRect(x, y, ww, wh);
    });
  }

  function drawLowBlocks(sky) {
    const railY = H * 0.72;

    ctx.fillStyle = rgbaStr([7, 9, 18], 0.92);
    ctx.fillRect(0, railY + 16, W, H - railY - 16);

    ctx.fillStyle = rgbaStr([11, 15, 29], 0.96);

    ncLow.forEach((b) => {
      const y = railY + 14 + b.off * H;
      ctx.fillRect(b.x, y, b.w, H - y);
    });
  }

  function drawRoadBack(railY, deckTop, deckBottom) {
    ncPillars.forEach((p) => {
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
    if (!ncTrain.active) return;

    const carW = 64;
    const carH = 14;
    const gap = 6;
    const step = carW + gap;
    const trainY = deckTop - carH + 2;
    const dir = ncTrain.dir;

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
      for (let j = 0; j < 4; j++) {
        ctx.fillRect(carX + 6 + j * 14, trainY + 3, 10, 6);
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
      ctx.moveTo(leadX + carW, trainY + 2);
      ctx.lineTo(leadX + carW + 13, trainY + carH - 4);
      ctx.lineTo(leadX + carW, trainY + carH - 1);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.moveTo(leadX, trainY + 2);
      ctx.lineTo(leadX - 13, trainY + carH - 4);
      ctx.lineTo(leadX, trainY + carH - 1);
      ctx.closePath();
      ctx.fill();
    }

    const tipX = dir > 0 ? leadX + carW + 12 : leadX - 12;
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

  return { init, start, stop };
})();