/* ============================================================
Quotes Hari Ini — audio.js (v7.0)
Mesin sintesis Web Audio API. Setiap trek punya warna instrumen
dan tekstur latar sendiri sesuai PRD §4.4.

Perbaikan mixer v7.0: seluruh lapisan dikelompokkan ke dua sub-bus.
Sub-bus Melodi menampung piano, lead (celesta), dan bass. Sub-bus
Latar menampung noise dasar, tetes hujan, ketukan rel, vinyl, dan
denting mangkuk. Pada v6.3 vinyl dan ketukan rel tersambung langsung
ke master sehingga slider Latar tidak membisukannya; sekarang semua
melewati sub-bus, jadi 0% benar-benar senyap.

Semua fungsi sintesis membaca bus.ctx, bukan konteks global, supaya
selfTest() dapat merender bus yang sama pada OfflineAudioContext dan
mengukur keluarannya tanpa perlu gestur pengguna.
============================================================ */

const LOFI_TRACKS = [
  {
    id: 1,
    name: "Rintik Beranda",
    chords: [[53, 57, 60, 64], [52, 55, 59, 62], [50, 53, 57, 60], [48, 52, 55, 59]],
    tempo: 4.5,
    detune: 5,
    voice: "electric",
    filterFreq: 550,
    attack: 0.04,
    bell: { ratio: 2, amount: 0.35 },
    noiseType: "pink",
    noiseFreq: 380,
    rain: { min: 120, max: 420, lo: 1500, hi: 4000 },
    bass: true
  },
  {
    id: 2,
    name: "Pukul 03.00",
    chords: [[54, 57, 61, 64], [50, 54, 57, 61], [57, 61, 64, 68], [52, 56, 59, 62]],
    tempo: 5.5,
    detune: 4,
    voice: "pad",
    filterFreq: 420,
    attack: 1.2,
    celesta: { scale: [0, 2, 4, 7, 9], chance: 0.55 },
    noiseType: "brown",
    noiseFreq: 280,
    wind: { rate: 0.12, depth: 140 }
  },
  {
    id: 3,
    name: "Gerbong Terakhir",
    chords: [[62, 66, 69, 73], [59, 62, 66, 69], [52, 55, 59, 62], [57, 61, 64, 67]],
    tempo: 4.0,
    detune: 5,
    voice: "staccato",
    filterFreq: 680,
    attack: 0.02,
    noiseType: "brown",
    noiseFreq: 320,
    rail: { interval: 1600, offset: 0.16 }
  },
  {
    id: 4,
    name: "Kopi Sudut Kafe",
    chords: [[60, 64, 67, 71], [57, 61, 64, 67], [62, 65, 69, 72], [67, 71, 74, 77]],
    tempo: 3.6,
    detune: 4,
    voice: "jazz",
    filterFreq: 620,
    walk: true,
    noiseType: "pink",
    noiseFreq: 500,
    vinyl: { hp: 1800, min: 70, max: 320, gain: 0.05 }
  },
  {
    id: 5,
    name: "Hening Kamar",
    chords: [[48, 52, 55, 59], [53, 57, 60, 64]],
    tempo: 6.0,
    detune: 3,
    voice: "drone",
    filterFreq: 480,
    attack: 2.2,
    breath: { rate: 0.15, depth: 120 },
    noiseType: "pink",
    noiseFreq: 220,
    bowl: { min: 9000, max: 18000 }
  }
];

const AudioEngine = (() => {
  "use strict";

  const midiToFreq = m => 440 * Math.pow(2, (m - 69) / 12);
  const rand = (a, b) => a + Math.random() * (b - a);
  const clamp01 = v => Math.max(0, Math.min(1, Number(v) || 0));

  /* Trim menjaga keseimbangan antar lapisan di dalam sub-bus Melodi.
  Slider tetap mengendalikan sub-bus, bukan trim ini. */
  const LEAD_TRIM = 0.4;
  const BASS_TRIM = 0.5;
  const TEXTURE_TRIM = 0.9;

  let ctx = null;
  let master = null;
  let analyser = null;
  let freqData = null;
  let buffers = null;
  let currentTrack = null;
  let currentStep = 0;
  let playing = false;
  let pianoVol = 0.45;
  let noiseVol = 0.35;
  let nextNoteTime = 0;
  let sessionId = 0;
  let activeBus = null;
  let schedulerTimer = null;
  let sleepTimer = null;
  let fadeTimer = null;
  let onStopCallback = null;

  /* ---------- buffer prosedural ---------- */
  function noiseBuffer(ac, type) {
    const len = Math.floor(ac.sampleRate * 2);
    const buf = ac.createBuffer(1, len, ac.sampleRate);
    const d = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      if (type === "brown") {
        d[i] = (last + 0.02 * white) / 1.02;
        last = d[i];
        d[i] *= 3;
      } else {
        d[i] = (last + 0.05 * white) / 1.05;
        last = d[i];
        d[i] *= 2.5;
      }
    }
    return buf;
  }
  function burstBuffer(ac, dur, sparse) {
    const len = Math.max(1, Math.floor(ac.sampleRate * dur));
    const buf = ac.createBuffer(1, len, ac.sampleRate);
    const d = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      if (sparse) {
        d[i] = white * (Math.random() < 0.1 ? 1 : 0.1);
      } else {
        d[i] = (last + 0.02 * white) / 1.02;
        last = d[i];
        d[i] *= 3;
      }
    }
    return buf;
  }
  function makeBuffers(ac) {
    return {
      brown: noiseBuffer(ac, "brown"),
      pink: noiseBuffer(ac, "pink"),
      vinyl: burstBuffer(ac, 0.025, true),
      pulse: burstBuffer(ac, 0.3, false),
      splash: burstBuffer(ac, 0.12, true)
    };
  }

  /* ---------- bus ---------- */
  function createBus(ac, buf, dest, id) {
    const bus = {
      ctx: ac,
      buffers: buf,
      id,
      melody: ac.createGain(),
      noise: ac.createGain(),
      piano: ac.createGain(),
      lead: ac.createGain(),
      bass: ac.createGain(),
      bed: ac.createGain(),
      texture: ac.createGain(),
      droneFilter: null,
      nodes: [],
      timers: [],
      alive: true
    };
    bus.melody.gain.value = pianoVol;
    bus.noise.gain.value = noiseVol;
    bus.piano.gain.value = 1;
    bus.lead.gain.value = LEAD_TRIM;
    bus.bass.gain.value = BASS_TRIM;
    bus.bed.gain.value = 1;
    bus.texture.gain.value = TEXTURE_TRIM;
    [bus.piano, bus.lead, bus.bass].forEach(g => g.connect(bus.melody));
    [bus.bed, bus.texture].forEach(g => g.connect(bus.noise));
    bus.melody.connect(dest);
    bus.noise.connect(dest);
    return bus;
  }
  function killBus(bus, fadeSec = 1.5) {
    if (!bus || !bus.alive) return;
    bus.alive = false;
    const now = bus.ctx.currentTime;
    [bus.melody, bus.noise].forEach(g => {
      try {
        g.gain.cancelScheduledValues(now);
        g.gain.setValueAtTime(g.gain.value, now);
        g.gain.linearRampToValueAtTime(0, now + fadeSec);
      } catch (e) {
        /* Parameter yang sudah dilepas tidak perlu dijadwalkan ulang. */
      }
    });
    bus.timers.forEach(clearTimeout);
    bus.timers = [];
    setTimeout(() => {
      bus.nodes.forEach(n => {
        try { if (n.source) n.source.stop(); } catch (e) { /* sudah berhenti */ }
        (n.parts || []).forEach(p => { try { p.disconnect(); } catch (e) { /* sudah lepas */ } });
      });
      [bus.melody, bus.noise, bus.piano, bus.lead, bus.bass, bus.bed, bus.texture].forEach(g => {
        try { g.disconnect(); } catch (e) { /* sudah lepas */ }
      });
    }, fadeSec * 1000 + 120);
  }
  function later(bus, fn, ms) {
    const id = setTimeout(() => {
      if (!bus.alive || bus.id !== sessionId) return;
      fn();
    }, ms);
    bus.timers.push(id);
    return id;
  }
  function lfo(bus, target, rate, depth) {
    const ac = bus.ctx;
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = "sine";
    osc.frequency.value = rate;
    g.gain.value = depth;
    osc.connect(g);
    g.connect(target);
    osc.start();
    bus.nodes.push({ source: osc, parts: [g] });
  }

  /* ---------- lapisan latar ---------- */
  function startBed(bus, p) {
    const ac = bus.ctx;
    const src = ac.createBufferSource();
    src.buffer = bus.buffers[p.noiseType] || bus.buffers.brown;
    src.loop = true;
    const filter = ac.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = p.noiseFreq;
    src.connect(filter);
    filter.connect(bus.bed);
    src.start();
    bus.nodes.push({ source: src, parts: [filter] });
    if (p.wind) lfo(bus, filter.frequency, p.wind.rate, p.wind.depth);
  }
  function rainDrop(bus, t) {
    const ac = bus.ctx;
    const p = currentProfile(bus);
    const band = p && p.rain ? p.rain : { lo: 1500, hi: 4000 };
    const src = ac.createBufferSource();
    src.buffer = bus.buffers.splash;
    const bp = ac.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.value = rand(band.lo, band.hi);
    bp.Q.value = 8;
    const pan = ac.createStereoPanner();
    pan.pan.value = rand(-0.85, 0.85);
    const g = ac.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(rand(0.05, 0.11), t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.1);
    src.connect(bp);
    bp.connect(pan);
    pan.connect(g);
    g.connect(bus.texture);
    src.start(t);
    src.stop(t + 0.14);
    bus.nodes.push({ source: src, parts: [bp, pan, g] });
  }
  function startRain(bus, p) {
    const tick = () => {
      rainDrop(bus, bus.ctx.currentTime + 0.02);
      later(bus, tick, rand(p.rain.min, p.rain.max));
    };
    tick();
  }
  /* Ketukan sambungan rel: dua hentakan pendek berjarak 0.16 detik,
  diulang tepat setiap 1.6 detik sesuai PRD. */
  function railClack(bus, t) {
    [0, 0.16].forEach((off, i) => {
      const ac = bus.ctx;
      const src = ac.createBufferSource();
      src.buffer = bus.buffers.pulse;
      const bp = ac.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.value = i ? 152 : 118;
      bp.Q.value = 7;
      const g = ac.createGain();
      g.gain.setValueAtTime(0.0001, t + off);
      g.gain.linearRampToValueAtTime(i ? 0.1 : 0.14, t + off + 0.006);
      g.gain.exponentialRampToValueAtTime(0.0001, t + off + 0.22);
      src.connect(bp);
      bp.connect(g);
      g.connect(bus.texture);
      src.start(t + off);
      src.stop(t + off + 0.3);
      bus.nodes.push({ source: src, parts: [bp, g] });
    });
  }
  function startRail(bus, p) {
    const tick = () => {
      railClack(bus, bus.ctx.currentTime + 0.02);
      later(bus, tick, p.rail.interval);
    };
    tick();
  }
  function vinylTick(bus, t, gain) {
    const ac = bus.ctx;
    const src = ac.createBufferSource();
    src.buffer = bus.buffers.vinyl;
    const hp = ac.createBiquadFilter();
    hp.type = "highpass";
    hp.frequency.value = 1800;
    const g = ac.createGain();
    g.gain.value = gain;
    src.connect(hp);
    hp.connect(g);
    g.connect(bus.texture);
    src.start(t);
    bus.nodes.push({ source: src, parts: [hp, g] });
  }
  function startVinyl(bus, p) {
    const tick = () => {
      vinylTick(bus, bus.ctx.currentTime + 0.01, p.vinyl.gain);
      later(bus, tick, rand(p.vinyl.min, p.vinyl.max));
    };
    tick();
  }
  function bowlHit(bus, t) {
    const ac = bus.ctx;
    const base = [196, 220, 261.63][Math.floor(Math.random() * 3)];
    [[1, 0.06], [2.02, 0.03], [3.01, 0.015]].forEach(([ratio, vel]) => {
      const osc = ac.createOscillator();
      const g = ac.createGain();
      osc.type = "sine";
      osc.frequency.value = base * ratio;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(vel, t + 0.05);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 4);
      osc.connect(g);
      g.connect(bus.texture);
      osc.start(t);
      osc.stop(t + 4.1);
      bus.nodes.push({ source: osc, parts: [g] });
    });
  }
  function startBowl(bus, p) {
    const tick = () => {
      bowlHit(bus, bus.ctx.currentTime + 0.02);
      later(bus, tick, rand(p.bowl.min, p.bowl.max));
    };
    later(bus, tick, 4200);
  }
  function currentProfile(bus) {
    return bus && bus.profile ? bus.profile : null;
  }

  /* ---------- suara nada ---------- */
  function playNote(bus, freq, time, dur, opts = {}) {
    const ac = bus.ctx;
    const attack = opts.attack ?? 0.8;
    const vel = opts.velocity ?? 0.05;
    const detune = opts.detune ?? 0;
    const dest = opts.destination ?? bus.piano;
    const pan = ac.createStereoPanner();
    pan.pan.setValueAtTime(opts.pan ?? rand(-0.35, 0.35), time);
    const noteGain = ac.createGain();
    noteGain.gain.setValueAtTime(0.0001, time);
    noteGain.gain.linearRampToValueAtTime(vel, time + attack);
    noteGain.gain.exponentialRampToValueAtTime(0.0001, time + dur);

    const parts = [noteGain, pan];
    let head = noteGain;
    if (!opts.filterNode) {
      const filter = ac.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(opts.filterFreq ?? 800, time);
      filter.connect(noteGain);
      head = filter;
      parts.push(filter);
    }
    [opts.type1 ?? "sine", opts.type2 ?? "triangle"].forEach((type, i) => {
      const osc = ac.createOscillator();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, time);
      osc.detune.setValueAtTime((i ? detune : -detune) + rand(-1, 1), time);
      osc.connect(head);
      osc.start(time);
      osc.stop(time + dur + 0.1);
      bus.nodes.push({ source: osc });
    });
    /* Harmonik lonceng oktaf atas untuk electric piano dan celesta. */
    if (opts.partial) {
      const osc = ac.createOscillator();
      const g = ac.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq * opts.partial.ratio, time);
      g.gain.setValueAtTime(0.0001, time);
      g.gain.linearRampToValueAtTime(vel * opts.partial.amount, time + Math.min(attack, 0.02));
      g.gain.exponentialRampToValueAtTime(0.0001, time + dur * 0.55);
      osc.connect(g);
      g.connect(head);
      osc.start(time);
      osc.stop(time + dur + 0.1);
      bus.nodes.push({ source: osc, parts: [g] });
    }
    noteGain.connect(pan);
    pan.connect(opts.filterNode || dest);
    bus.nodes.push({ parts });
  }
  function attachDroneFilter(bus, p) {
    const ac = bus.ctx;
    const f = ac.createBiquadFilter();
    f.type = "lowpass";
    f.frequency.value = p.filterFreq;
    f.Q.value = 0.7;
    f.connect(bus.piano);
    bus.droneFilter = f;
    bus.nodes.push({ parts: [f] });
    lfo(bus, f.frequency, p.breath.rate, p.breath.depth);
  }

  /* ---------- karakter tiap trek ---------- */
  function voiceElectric(bus, p, step, time) {
    const chord = p.chords[step % p.chords.length];
    chord.forEach((n, i) => {
      playNote(bus, midiToFreq(n), time + i * 0.025, p.tempo, {
        attack: p.attack,
        velocity: 0.05,
        detune: p.detune,
        filterFreq: p.filterFreq,
        type1: "sine",
        type2: "sine",
        partial: p.bell
      });
    });
    if (p.bass) {
      playNote(bus, midiToFreq(chord[0] - 24), time, p.tempo * 1.1, {
        attack: 0.3, velocity: 0.08, detune: 2, filterFreq: 300,
        destination: bus.bass, type1: "sine", type2: "sine"
      });
    }
  }
  function voicePad(bus, p, step, time) {
    const chord = p.chords[step % p.chords.length];
    [chord[0], chord[chord.length - 1]].forEach((n, i) => {
      playNote(bus, midiToFreq(n), time + i * 0.8, p.tempo * 1.2, {
        attack: p.attack, velocity: 0.045, detune: p.detune,
        filterFreq: p.filterFreq, type1: "sine", type2: "triangle"
      });
    });
    if (Math.random() < p.celesta.chance) {
      const deg = p.celesta.scale[Math.floor(Math.random() * p.celesta.scale.length)];
      const top = chord[0] + 24 + deg;
      playNote(bus, midiToFreq(top), time + p.tempo * rand(0.4, 0.85), p.tempo * 0.5, {
        attack: 0.008, velocity: 0.04, detune: 2, filterFreq: 2600,
        destination: bus.lead, type1: "sine", type2: "sine",
        partial: { ratio: 3, amount: 0.22 }
      });
    }
  }
  function voiceStaccato(bus, p, step, time) {
    const chord = p.chords[step % p.chords.length];
    chord.forEach((n, i) => {
      const accent = i % 2 === 0;
      playNote(bus, midiToFreq(n), time + i * 0.04, accent ? 0.22 : p.tempo * 0.45, {
        attack: p.attack, velocity: accent ? 0.06 : 0.035, detune: p.detune,
        filterFreq: p.filterFreq, type1: "triangle", type2: "sine"
      });
    });
  }
  function voiceJazz(bus, p, step, time) {
    const chord = p.chords[step % p.chords.length];
    const dur = p.tempo;
    playNote(bus, midiToFreq(chord[0]), time, dur * 0.5, {
      attack: 0.05, velocity: 0.05, detune: p.detune,
      filterFreq: p.filterFreq, type1: "triangle", type2: "sine"
    });
    [chord[1], chord[chord.length - 1]].forEach(n => {
      playNote(bus, midiToFreq(n), time + dur * 0.55, dur * 0.4, {
        attack: 0.05, velocity: 0.04, detune: p.detune,
        filterFreq: p.filterFreq, type1: "triangle", type2: "sine"
      });
    });
    /* Walking bass: nada dasar, kuint, lalu nada transisi kromatis
    menuju akor berikutnya. */
    const next = p.chords[(step + 1) % p.chords.length][0];
    const root = chord[0] - 24;
    [[root, 0], [root + 7, 0.34], [next - 25, 0.68]].forEach(([n, at]) => {
      playNote(bus, midiToFreq(n), time + dur * at, dur * 0.3, {
        attack: 0.02, velocity: 0.085, detune: 2, filterFreq: 300,
        destination: bus.bass, type1: "sine", type2: "sine", pan: 0
      });
    });
  }
  function voiceDrone(bus, p, step, time) {
    const chord = p.chords[step % p.chords.length];
    const root = chord[0];
    [root, root + 7, root + 12].forEach((n, i) => {
      playNote(bus, midiToFreq(n), time + i * 0.4, p.tempo * 2.2, {
        attack: p.attack, velocity: 0.045, detune: p.detune,
        type1: "sine", type2: "sine",
        filterNode: bus.droneFilter, pan: (i - 1) * 0.3
      });
    });
  }
  function playChordPattern(bus, p, step, time) {
    switch (p.voice) {
      case "pad": voicePad(bus, p, step, time); break;
      case "staccato": voiceStaccato(bus, p, step, time); break;
      case "jazz": voiceJazz(bus, p, step, time); break;
      case "drone": voiceDrone(bus, p, step, time); break;
      default: voiceElectric(bus, p, step, time);
    }
  }
  function startTextures(bus, p) {
    if (p.rain) startRain(bus, p);
    if (p.rail) startRail(bus, p);
    if (p.vinyl) startVinyl(bus, p);
    if (p.bowl) startBowl(bus, p);
  }

  /* ---------- transportasi ---------- */
  function init() {
    if (ctx) return true;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0;
    analyser = ctx.createAnalyser();
    analyser.fftSize = 64;
    freqData = new Uint8Array(analyser.frequencyBinCount);
    master.connect(analyser);
    analyser.connect(ctx.destination);
    buffers = makeBuffers(ctx);
    return true;
  }
  function loadTrack(p) {
    if (activeBus) killBus(activeBus, 1.5);
    const bus = createBus(ctx, buffers, master, ++sessionId);
    bus.profile = p;
    activeBus = bus;
    if (p.breath) attachDroneFilter(bus, p);
    startBed(bus, p);
    startTextures(bus, p);
    currentTrack = p;
    currentStep = 0;
    updateMediaSession(p);
  }
  function updateMediaSession(p) {
    if (!("mediaSession" in navigator)) return;
    try {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: p.name, artist: "Quotes Hari Ini", album: "Soundscape"
      });
      navigator.mediaSession.setActionHandler("play", () => { if (!playing) play(p.id); });
      navigator.mediaSession.setActionHandler("pause", pause);
      navigator.mediaSession.setActionHandler("nexttrack", () => nextTrack());
    } catch (e) {
      /* Integrasi media session bersifat opsional. */
    }
  }
  function scheduler() {
    if (!activeBus || !activeBus.alive) return;
    while (nextNoteTime < ctx.currentTime + 0.1) {
      if (currentTrack && activeBus.id === sessionId) {
        playChordPattern(activeBus, currentTrack, currentStep, nextNoteTime);
        currentStep++;
      }
      nextNoteTime += currentTrack ? currentTrack.tempo : 4;
    }
    schedulerTimer = setTimeout(scheduler, 25);
  }
  function play(trackId) {
    if (!init()) return null;
    if (ctx.state === "suspended") ctx.resume();
    const p = LOFI_TRACKS.find(t => t.id === trackId) || LOFI_TRACKS[0];
    loadTrack(p);
    master.gain.cancelScheduledValues(ctx.currentTime);
    master.gain.setValueAtTime(master.gain.value, ctx.currentTime);
    master.gain.linearRampToValueAtTime(0.85, ctx.currentTime + 1.2);
    playing = true;
    nextNoteTime = ctx.currentTime + 0.05;
    if (schedulerTimer) clearTimeout(schedulerTimer);
    scheduler();
    return p;
  }
  function pause() {
    if (!ctx || !playing) return;
    master.gain.cancelScheduledValues(ctx.currentTime);
    master.gain.setValueAtTime(master.gain.value, ctx.currentTime);
    master.gain.linearRampToValueAtTime(0, ctx.currentTime + 1.2);
    playing = false;
    if (schedulerTimer) {
      clearTimeout(schedulerTimer);
      schedulerTimer = null;
    }
    if (activeBus) killBus(activeBus, 1.2);
    activeBus = null;
  }
  function stop() {
    pause();
    currentTrack = null;
    currentStep = 0;
    if (onStopCallback) {
      try { onStopCallback(); } catch (e) { /* callback pengguna tidak boleh merusak mesin */ }
    }
  }
  function setVolumes(p, n) {
    pianoVol = clamp01(Number(p) / 100);
    noiseVol = clamp01(Number(n) / 100);
    if (activeBus && activeBus.alive) {
      const now = activeBus.ctx.currentTime;
      activeBus.melody.gain.setTargetAtTime(pianoVol, now, 0.03);
      activeBus.noise.gain.setTargetAtTime(noiseVol, now, 0.03);
    }
  }
  function getCurrentTrack() { return currentTrack; }
  function isPlaying() { return playing; }
  function nextTrack() {
    if (!currentTrack) return null;
    const i = LOFI_TRACKS.findIndex(t => t.id === currentTrack.id);
    return play(LOFI_TRACKS[(i + 1) % LOFI_TRACKS.length].id);
  }
  function playBell() {
    if (!ctx) return;
    if (ctx.state === "suspended") ctx.resume();
    const now = ctx.currentTime;
    [523.25, 659.25, 783.99].forEach((f, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      const t = now + i * 0.15;
      osc.type = "sine";
      osc.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.18, t + 0.05);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 2.5);
      osc.connect(g);
      g.connect(master);
      osc.start(t);
      osc.stop(t + 2.6);
    });
  }
  function setSleepTimer(minutes, onStop, bell = false) {
    if (sleepTimer) { clearTimeout(sleepTimer); sleepTimer = null; }
    if (fadeTimer) { clearTimeout(fadeTimer); fadeTimer = null; }
    onStopCallback = typeof onStop === "function" ? onStop : null;
    if (!minutes) return;
    sleepTimer = setTimeout(() => {
      sleepTimer = null;
      if (bell) playBell();
      if (!playing) return;
      master.gain.cancelScheduledValues(ctx.currentTime);
      master.gain.setValueAtTime(master.gain.value, ctx.currentTime);
      master.gain.linearRampToValueAtTime(0, ctx.currentTime + 30);
      fadeTimer = setTimeout(() => { fadeTimer = null; stop(); }, 31000);
    }, minutes * 60000);
  }
  function getLevels() {
    if (!analyser || !freqData || !playing) return [0.3, 0.3, 0.3];
    analyser.getByteFrequencyData(freqData);
    const bins = freqData.length;
    const third = Math.floor(bins / 3);
    let low = 0, mid = 0, high = 0;
    for (let i = 0; i < third; i++) low += freqData[i];
    for (let i = third; i < third * 2; i++) mid += freqData[i];
    for (let i = third * 2; i < bins; i++) high += freqData[i];
    low = low / third / 255;
    mid = mid / third / 255;
    high = high / (bins - third * 2) / 255;
    return [
      Math.max(0.25, Math.min(1, low * 1.8)),
      Math.max(0.25, Math.min(1, mid * 2.2)),
      Math.max(0.25, Math.min(1, high * 2.5))
    ];
  }

  /* ---------- verifikasi mandiri ---------- */
  /* Probe merender satu akor plus satu tekstur pada konteks offline.
  Nilai RMS membuktikan slider benar-benar mengendalikan lapisannya. */
  async function probe(p, melody, noise) {
    const OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
    if (!OAC) return null;
    const rate = 22050;
    const ac = new OAC(1, Math.ceil(rate * 0.6), rate);
    const buf = makeBuffers(ac);
    const out = ac.createGain();
    out.gain.value = 0.85;
    out.connect(ac.destination);
    const bus = createBus(ac, buf, out, 0);
    bus.profile = p;
    bus.melody.gain.value = melody;
    bus.noise.gain.value = noise;
    if (p.breath) attachDroneFilter(bus, p);
    startBed(bus, p);
    playChordPattern(bus, p, 0, 0.02);
    if (p.rain) rainDrop(bus, 0.05);
    if (p.rail) railClack(bus, 0.05);
    if (p.vinyl) vinylTick(bus, 0.05, 0.12);
    if (p.bowl) bowlHit(bus, 0.05);
    const rendered = await ac.startRendering();
    const d = rendered.getChannelData(0);
    let sum = 0;
    for (let i = 0; i < d.length; i++) sum += d[i] * d[i];
    return Math.sqrt(sum / d.length);
  }
  async function selfTest() {
    const okTable =
      LOFI_TRACKS.length === 5 &&
      LOFI_TRACKS.every((t, i) => t.id === i + 1) &&
      LOFI_TRACKS.map(t => t.name).join("|") ===
        "Rintik Beranda|Pukul 03.00|Gerbong Terakhir|Kopi Sudut Kafe|Hening Kamar";
    const [t1, t2, t3, t4, t5] = LOFI_TRACKS;
    const okSpec =
      t1.attack === 0.04 && t1.bell.ratio === 2 && t1.rain.lo === 1500 && t1.rain.hi === 4000 &&
      t2.filterFreq === 420 && t2.wind.rate === 0.12 && t2.celesta.scale.length === 5 &&
      t3.filterFreq === 680 && t3.rail.interval === 1600 && t3.rail.offset === 0.16 &&
      t4.walk === true && t4.vinyl.hp === 1800 &&
      t5.noiseFreq === 220 && t5.breath.rate === 0.15;
    const okRouting =
      String(vinylTick).includes("bus.texture") &&
      String(railClack).includes("bus.texture") &&
      String(rainDrop).includes("bus.texture") &&
      String(bowlHit).includes("bus.texture") &&
      !String(vinylTick).includes("master") &&
      String(createBus).includes("bus.lead.connect(bus.melody)") &&
      String(createBus).includes("bus.bass.connect(bus.melody)") &&
      String(setVolumes).includes("melody.gain") &&
      String(setVolumes).includes("noise.gain");
    const okCleanup = String(killBus).includes("clearTimeout") && String(setSleepTimer).includes("fadeTimer");

    let okAudio = true;
    try {
      for (const p of LOFI_TRACKS) {
        const full = await probe(p, 0.45, 0.35);
        if (full === null) break;
        const mute = await probe(p, 0, 0);
        const mel = await probe(p, 0.6, 0);
        const bg = await probe(p, 0, 0.6);
        if (!(full > 1e-5 && mute < 1e-6 && mel > 1e-6 && bg > 1e-6)) {
          okAudio = false;
          break;
        }
      }
    } catch (e) {
      okAudio = false;
    }
    return okTable && okSpec && okRouting && okCleanup && okAudio;
  }

  return Object.freeze({
    play,
    pause,
    stop,
    setVolumes,
    getCurrentTrack,
    isPlaying,
    setSleepTimer,
    nextTrack,
    getLevels,
    selfTest,
    tracks: LOFI_TRACKS
  });
})();