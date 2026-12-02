/* ============================================================
Quotes Hari Ini — share-card.js (v7.0)
Pecahan dari app.js: rendering kartu berbagi PNG gaya Kertas dan
Malam, penyesuaian ukuran huruf otomatis, watermark bersyarat,
unduhan, dan Web Share API. Modul ini tidak menyuntikkan DOM;
app.js membuat URL pratinjau dari blob dan melepaskannya sendiri
saat dialog ditutup.

Batas huruf minimum 32px (PRD §4.3) menggantikan 44px agar kutipan
tokoh publik sampai 240 karakter tetap muat di atas garis pemisah
dan watermark. Ruang kepala dan kaki kartu dihitung lebih dulu,
baru teks disesuaikan, sehingga teks panjang tidak pernah
menabrak penulis atau domain.
============================================================ */

const ShareCard = (() => {
  "use strict";

  const SERIF = '"Instrument Serif", Georgia, serif';
  const MONO = '"JetBrains Mono", ui-monospace, monospace';
  const W = 1080;
  const RATIOS = { "9:16": 1920, "4:5": 1350 };
  const STYLES = ["kertas", "malam"];
  const MIN_FONT = 32;
  const PAD = 120;
  const LINE = 1.38;

  const BULAN = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
  const HARI = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];

  function domainOf(opts) {
    if (opts && typeof opts.domain === "string" && opts.domain) return opts.domain;
    return typeof SITE_CONFIG !== "undefined" ? SITE_CONFIG.domain : "quoteshariini.id";
  }
  function formatLong(s) {
    const a = String(s).split("-").map(Number);
    const d = new Date(Date.UTC(a[0], a[1] - 1, a[2]));
    if (isNaN(d.getTime())) return String(s);
    return `${HARI[d.getUTCDay()]}, ${d.getUTCDate()} ${BULAN[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
  }

  /* ---------- rng deterministik ---------- */
  /* Tekstur kartu memakai seed dari id kutipan dan tanggal, jadi
  kartu yang sama selalu dirender identik saat dibagikan ulang. */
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
  function rngFor(quote, date, style) {
    return mulberry32(hashStr(style + "::" + date + "::" + quote.id));
  }

  /* ---------- pembungkusan teks ---------- */
  /* Kata yang lebih lebar dari kolom dipecah per karakter agar
  token panjang tanpa spasi tidak keluar dari kartu. */
  function wrapText(x, text, maxW) {
    const out = [];
    let line = "";
    const push = () => {
      if (line) out.push(line);
      line = "";
    };
    String(text)
      .split(/\s+/)
      .filter(Boolean)
      .forEach(word => {
        let w = word;
        while (x.measureText(w).width > maxW && w.length > 1) {
          let cut = w.length;
          while (cut > 1 && x.measureText(w.slice(0, cut)).width > maxW) cut--;
          push();
          out.push(w.slice(0, cut));
          w = w.slice(cut);
        }
        const candidate = line ? line + " " + w : w;
        if (x.measureText(candidate).width > maxW && line) {
          push();
          line = w;
        } else {
          line = candidate;
        }
      });
    push();
    return out.length ? out : [""];
  }

  function fitQuote(x, text, maxW, maxH, startSize) {
    let size = startSize;
    let lines = [];
    for (; size >= MIN_FONT; size -= 2) {
      x.font = `italic ${size}px ${SERIF}`;
      lines = wrapText(x, text, maxW);
      if (lines.length * size * LINE <= maxH) break;
    }
    if (size < MIN_FONT) {
      size = MIN_FONT;
      x.font = `italic ${size}px ${SERIF}`;
      lines = wrapText(x, text, maxW);
    }
    return { size, lines };
  }

  /* ---------- tata letak ---------- */
  function layout(x, H, quote, style) {
    const headerY = 140;
    const headerBottom = 196;
    const skylineH = style === "malam" ? H * 0.22 : 0;
    /* Malam menyisakan ruang siluet kota; Kertas menyisakan ruang
    watermark. Keduanya dicadangkan walau watermark dimatikan agar
    posisi penulis tidak bergeser antara paket gratis dan berbayar. */
    const footerReserve = style === "malam" ? skylineH + 44 : 150;
    const contentBottom = H - footerReserve;
    const sourceH = quote.source ? 34 : 0;
    const tailH = 48 + 43 + sourceH;
    const maxQuoteH = Math.max(140, contentBottom - headerBottom - tailH);
    const fit = fitQuote(x, quote.text, W - PAD * 2, maxQuoteH, H >= 1900 ? 84 : 72);
    const blockH = fit.lines.length * fit.size * LINE;
    const blockTop = headerBottom + Math.max(0, (maxQuoteH - blockH) / 2);
    const lastBaseline = blockTop + fit.size + (fit.lines.length - 1) * fit.size * LINE;
    const sepY = lastBaseline + 48;
    const authorY = sepY + 43;
    const sourceY = authorY + 34;
    return {
      headerY,
      blockTop,
      sepY,
      authorY,
      sourceY,
      watermarkY: H - 56,
      skylineH,
      size: fit.size,
      lines: fit.lines
    };
  }

  function drawHeader(x, meta, quote, date, color) {
    x.textAlign = "left";
    x.textBaseline = "alphabetic";
    x.fillStyle = color;
    x.font = `400 22px ${MONO}`;
    x.fillText(`${formatLong(date).toUpperCase()} · #${String(quote.category).toUpperCase()}`, PAD, meta.headerY);
  }

  function drawBody(x, meta, quote, ink, muted, accent) {
    x.textAlign = "center";
    x.font = `italic ${meta.size}px ${SERIF}`;
    x.fillStyle = ink;
    let y = meta.blockTop + meta.size;
    meta.lines.forEach(l => {
      x.fillText(l, W / 2, y);
      y += meta.size * LINE;
    });
    x.fillStyle = accent;
    x.fillRect(W / 2 - 26, meta.sepY, 52, 3);
    x.fillStyle = muted;
    x.font = `400 22px ${MONO}`;
    x.fillText(`— ${quote.author}`, W / 2, meta.authorY);
    if (quote.source) {
      x.font = `italic 24px ${SERIF}`;
      x.fillText(quote.source, W / 2, meta.sourceY);
    }
  }

  function drawWatermark(x, meta, domain, color, paid) {
    if (paid) return;
    x.textAlign = "center";
    x.fillStyle = color;
    x.font = `400 19px ${MONO}`;
    x.fillText(domain, W / 2, meta.watermarkY);
  }

  /* ---------- gaya Kertas ---------- */
  function drawKertas(x, H, quote, date, opts) {
    const rng = rngFor(quote, date, "kertas");
    const meta = layout(x, H, quote, "kertas");
    x.fillStyle = "#f7f4ec";
    x.fillRect(0, 0, W, H);

    const wash = x.createLinearGradient(0, 0, W, H);
    wash.addColorStop(0, "rgba(255,253,246,0.9)");
    wash.addColorStop(1, "rgba(232,223,205,0.55)");
    x.fillStyle = wash;
    x.fillRect(0, 0, W, H);

    x.fillStyle = "rgba(120,105,85,0.05)";
    for (let i = 0; i < 900; i++) {
      x.fillRect(rng() * W, rng() * H, 1 + rng(), 1 + rng());
    }

    x.strokeStyle = "#dcd5c7";
    x.lineWidth = 1;
    x.strokeRect(80, 80, W - 160, H - 160);

    x.strokeStyle = "rgba(138,90,59,0.55)";
    x.lineWidth = 2;
    [[80, 80, 1, 1], [W - 80, 80, -1, 1], [80, H - 80, 1, -1], [W - 80, H - 80, -1, -1]].forEach(([cx, cy, dx, dy]) => {
      x.beginPath();
      x.moveTo(cx + dx * 34, cy);
      x.lineTo(cx, cy);
      x.lineTo(cx, cy + dy * 34);
      x.stroke();
    });

    drawHeader(x, meta, quote, date, "#6f6a61");
    drawBody(x, meta, quote, "#1b1a17", "#6f6a61", "#8a5a3b");
    drawWatermark(x, meta, domainOf(opts), "rgba(40,35,30,0.38)", opts.paid);
    return meta;
  }

  /* ---------- gaya Malam ---------- */
  function drawMalam(x, H, quote, date, opts) {
    const rng = rngFor(quote, date, "malam");
    const meta = layout(x, H, quote, "malam");
    const grad = x.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, "#080b16");
    grad.addColorStop(0.55, "#111634");
    grad.addColorStop(1, "#1a1f3a");
    x.fillStyle = grad;
    x.fillRect(0, 0, W, H);

    x.fillStyle = "#ffffff";
    for (let i = 0; i < 90; i++) {
      x.globalAlpha = 0.16 + rng() * 0.6;
      x.beginPath();
      x.arc(rng() * W, rng() * H * 0.55, 0.6 + rng() * 1.5, 0, Math.PI * 2);
      x.fill();
    }
    x.globalAlpha = 1;

    const glow = x.createRadialGradient(W * 0.5, H - meta.skylineH, 20, W * 0.5, H - meta.skylineH, W * 0.7);
    glow.addColorStop(0, "rgba(217,160,102,0.20)");
    glow.addColorStop(1, "rgba(217,160,102,0)");
    x.fillStyle = glow;
    x.fillRect(0, H - meta.skylineH - W * 0.5, W, W * 0.5 + meta.skylineH);

    const bH = meta.skylineH;
    for (let i = 0; i < 12; i++) {
      const bw = 60 + rng() * 80;
      const bh = 46 + rng() * bH * 0.72;
      const bx = i * (W / 12) + rng() * 18;
      x.fillStyle = "#0d1020";
      x.fillRect(bx, H - bh, bw, bh);
      for (let wy = H - bh + 12; wy < H - 12; wy += 18) {
        for (let wx = bx + 8; wx < bx + bw - 8; wx += 16) {
          const r = rng();
          if (r < 0.3) {
            x.fillStyle = r < 0.07 ? "rgba(140,220,240,0.55)" : "rgba(255,220,140,0.6)";
            x.fillRect(wx, wy, 6, 8);
          }
        }
      }
    }

    drawHeader(x, meta, quote, date, "rgba(236,233,227,0.68)");
    x.save();
    x.shadowColor = "rgba(0,0,0,0.5)";
    x.shadowBlur = 10;
    x.shadowOffsetY = 2;
    drawBody(x, meta, quote, "#ece9e3", "rgba(236,233,227,0.74)", "#d9a066");
    x.restore();
    drawWatermark(x, meta, domainOf(opts), "rgba(236,233,227,0.55)", opts.paid);
    return meta;
  }

  /* ---------- API ---------- */
  async function fontsReady() {
    try {
      if (document.fonts && document.fonts.ready) await document.fonts.ready;
    } catch (e) {
      /* Font kustom opsional; fallback serif tetap terbaca pada kartu. */
    }
  }

  async function render(options) {
    const opts = options || {};
    const quote = opts.quote;
    if (!quote || typeof quote.text !== "string" || !quote.text) return null;
    const style = STYLES.indexOf(opts.style) !== -1 ? opts.style : "kertas";
    const ratio = RATIOS[opts.ratio] ? opts.ratio : "9:16";
    const H = RATIOS[ratio];
    const date = typeof opts.date === "string" ? opts.date : "";
    await fontsReady();
    const c = document.createElement("canvas");
    c.width = W;
    c.height = H;
    const x = c.getContext("2d");
    if (!x) return null;
    const meta = style === "malam"
      ? drawMalam(x, H, quote, date, { paid: !!opts.paid, domain: domainOf(opts) })
      : drawKertas(x, H, quote, date, { paid: !!opts.paid, domain: domainOf(opts) });
    const blob = await new Promise(res => c.toBlob(res, "image/png"));
    if (!blob) return null;
    return {
      blob,
      width: W,
      height: H,
      style,
      ratio,
      fontSize: meta.size,
      lines: meta.lines.length,
      watermark: !opts.paid
    };
  }

  function filenameFor(quote, date) {
    const id = String((quote && quote.id) || "quote").replace(/[^a-z0-9]/gi, "");
    const d = String(date || "").replace(/[^0-9-]/g, "");
    return `quoteshariini-${d || "hari-ini"}-${id}.png`;
  }

  /* Tautan membawa id kutipan supaya penerima melihat kalimat yang
  sama persis walau jumlah entri quotes.json sudah bertambah. */
  function linkFor(quote, date) {
    const id = String((quote && quote.id) || "");
    const base = location.origin + location.pathname;
    return `${base}#d=${encodeURIComponent(date || "")}&q=${encodeURIComponent(id)}`;
  }

  function download(blob, filename) {
    if (!blob) return false;
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename || "quoteshariini.png";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    return true;
  }

  async function share(options) {
    const opts = options || {};
    if (!opts.blob) return "unavailable";
    const quote = opts.quote || {};
    const name = filenameFor(quote, opts.date);
    const url = linkFor(quote, opts.date);
    const text = `"${quote.text}" — ${quote.author}`;
    if (typeof File === "function" && navigator.canShare && navigator.canShare({ files: [new File([opts.blob], name, { type: "image/png" })] })) {
      try {
        await navigator.share({
          files: [new File([opts.blob], name, { type: "image/png" })],
          title: "Quotes Hari Ini",
          text,
          url
        });
        return "shared";
      } catch (e) {
        if (e && e.name === "AbortError") return "cancelled";
        download(opts.blob, name);
        return "downloaded";
      }
    }
    download(opts.blob, name);
    return "downloaded";
  }

  /* ---------- verifikasi mandiri ---------- */
  async function selfTest() {
    const c = document.createElement("canvas");
    const x = c.getContext("2d");
    if (!x) return false;
    const longText = ("Jalan pelan nggak masalah, asal kamu masih tahu arah pulang dan nggak berhenti di tempat yang bikin sakit. ").repeat(3).slice(0, 238);
    const quote = { id: "q99999", text: longText, author: "Uji Panjang", category: "Overthinking", context: "Uji", source: "Sumber Uji, 2026" };
    const short = { id: "q00001", text: "Habis gelap terbitlah terang.", author: "R.A. Kartini", category: "HustlePelan", context: "Harapan", source: "Door Duisternis tot Licht, 1911" };

    let okFit = true;
    let okInk = true;
    let okTail = true;
    STYLES.forEach(style => {
      Object.keys(RATIOS).forEach(ratio => {
        const H = RATIOS[ratio];
        c.width = W;
        c.height = H;
        [quote, short].forEach(q => {
          const meta = style === "malam"
            ? drawMalam(x, H, q, "2026-12-01", { paid: false, domain: "quoteshariini.id" })
            : drawKertas(x, H, q, "2026-12-01", { paid: false, domain: "quoteshariini.id" });
          if (meta.size < MIN_FONT) okFit = false;
          const tail = q.source ? meta.sourceY : meta.authorY;
          const limit = style === "malam" ? H - meta.skylineH : H - 100;
          if (tail >= limit) okTail = false;
          const px = x.getImageData(Math.round(W / 2), Math.round(meta.sepY + 1), 1, 1).data;
          if (px[0] + px[1] + px[2] === 0) okInk = false;
        });
      });
    });

    c.width = W;
    c.height = 1920;
    x.font = `italic ${MIN_FONT}px ${SERIF}`;
    const unbroken = wrapText(x, "a".repeat(300), W - PAD * 2);
    const okBreak = unbroken.length > 1 && unbroken.every(l => x.measureText(l).width <= W - PAD * 2 + 1);

    const okLink = linkFor(quote, "2026-12-01").indexOf("#d=2026-12-01&q=q99999") !== -1;
    const okName = filenameFor(quote, "2026-12-01") === "quoteshariini-2026-12-01-q99999.png";
    const okNull = (await render({ quote: null })) === null;

    const paidCard = await render({ quote: short, date: "2026-12-01", style: "malam", ratio: "4:5", paid: true });
    const freeCard = await render({ quote: short, date: "2026-12-01", style: "kertas", ratio: "bogus", paid: false });
    const okRender =
      !!paidCard && paidCard.width === W && paidCard.height === 1350 && paidCard.watermark === false &&
      !!freeCard && freeCard.height === 1920 && freeCard.style === "kertas" && freeCard.watermark === true &&
      freeCard.fontSize >= MIN_FONT;

    return okFit && okInk && okTail && okBreak && okLink && okName && okNull && okRender;
  }

  return Object.freeze({
    STYLES,
    RATIOS,
    MIN_FONT,
    render,
    download,
    share,
    linkFor,
    filenameFor,
    wrapText,
    selfTest
  });
})();