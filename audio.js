// Quotes Hari Ini — audio.js
// Mesin sintesis lo-fi Web Audio API dengan ruang reverb prosedural, saturasi tape, dan delay stereo.

const LOFI_TRACKS = [
  {
    id: 1,
    name: "Rintik Beranda",
    mood: "Rhodes hangat & rintik hujan teras",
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
    mood: "Pad larut malam, angin & celesta",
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
    mood: "Piano felt lembut & ketukan rel kereta",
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
    mood: "Akor jazz hangat, bass petik & vinyl",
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
    mood: "Drone meditatif & resonansi mangkuk",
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

  const LEAD_TRIM = 0.44;
  const BASS_TRIM = 0.56;
  const TEXTURE_TRIM = 0.92;

  let ctx = null;
  let master = null;
  let compressor = null;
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

  // Buffer prosedural untuk noise, tekstur, dan ruang reverb
  function noiseBuffer(ac, type) {
    const len = Math.floor(ac.sampleRate * 3);
    const buf = ac.createBuffer(1, len, ac.sampleRate);
    const d = buf.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0, last = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      if (type === "brown") {
        last = (last + 0.02 * white) / 1.02;
        d[i] = last * 3.1;
      } else {
        b0 = 0.997 * b0 + white * 0.029;
        b1 = 0.985 * b1 + white * 0.032;
        b2 = 0.950 * b2 + white * 0.048;
        d[i] = (b0 + b1 + b2 + white * 0.06) * 0.9;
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
        d[i] = white * (Math.random() < 0.08 ? 1 : 0.06);
      } else {
        last = (last + 0.02 * white) / 1.02;
        d[i] = last * 3;
      }
    }
    return buf;
  }

  // Impulse response ruang kayu hangat (lowpass lembut agar tidak metalik).
  function impulseBuffer(ac, seconds = 2.0, decay = 2.7) {
    const len = Math.max(1, Math.floor(ac.sampleRate * seconds));
    const buf = ac.createBuffer(1, len, ac.sampleRate);
    const d = buf.getChannelData(0);
    let lp = 0;
    for (let i = 0; i < len; i++) {
      const env = Math.pow(1 - i / len, decay);
      const raw = (Math.random() * 2 - 1) * env;
      lp = lp * 0.68 + raw * 0.32;
      d[i] = lp * 1.4;
    }
    return buf;
  }

  function makeTapeCurve() {
    const n = 256;
    const curve = new Float32Array(n);
    const drive = 1.45;
    const norm = Math.tanh(drive);
    for (let i = 0; i < n; i++) {
      const x = (i * 2) / (n - 1) - 1;
      curve[i] = Math.tanh(x * drive) / norm;
    }
    return curve;
  }

  const TAPE_CURVE = makeTapeCurve();

  function makeBuffers(ac) {
    return {
      brown: noiseBuffer(ac, "brown"),
      pink: noiseBuffer(ac, "pink"),
      vinyl: burstBuffer(ac, 0.025, true),
      pulse: burstBuffer(ac, 0.3, false),
      splash: burstBuffer(ac, 0.12, true),
      reverb: impulseBuffer(ac)
    };
  }

  // Arsitektur sub-bus: seluruh sinyal melodi dan latar melewati GainNode
  // masing-masing agar slider 0% membungkam sumber beserta gema reverb-nya.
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

    bus.piano.connect(bus.melody);
    bus.lead.connect(bus.melody);
    bus.bass.connect(bus.melody);
    bus.bed.connect(bus.noise);
    bus.texture.connect(bus.noise);

    // Send ruang reverb dan tape echo untuk kedalaman lo-fi
    const melodyRev = ac.createConvolver();
    melodyRev.buffer = buf.reverb;
    const melodyRevGain = ac.createGain();
    melodyRevGain.gain.value = 0.28;
    bus.piano.connect(melodyRev);
    bus.lead.connect(melodyRev);
    melodyRev.connect(melodyRevGain);
    melodyRevGain.connect(bus.melody);

    const delay = ac.createDelay(1.0);
    delay.delayTime.value = 0.375;
    const delayLp = ac.createBiquadFilter();
    delayLp.type = "lowpass";
    delayLp.frequency.value = 1250;
    const delayFb = ac.createGain();
    delayFb.gain.value = 0.22;
    const delayWet = ac.createGain();
    delayWet.gain.value = 0.24;
    bus.lead.connect(delay);
    bus.piano.connect(delay);
    delay.connect(delayLp);
    delayLp.connect(delayFb);
    delayFb.connect(delay);
    delayLp.connect(delayWet);
    delayWet.connect(bus.melody);

    const texRev = ac.createConvolver();
    texRev.buffer = buf.reverb;
    const texRevGain = ac.createGain();
    texRevGain.gain.value = 0.2;
    bus.texture.connect(texRev);
    texRev.connect(texRevGain);
    texRevGain.connect(bus.noise);

    // Saturasi tape hangat dan filter pengontrol kecerahan akhir
    const tape = ac.createWaveShaper();
    tape.curve = TAPE_CURVE;
    tape.oversample = "2x";
    const warmLp = ac.createBiquadFilter();
    warmLp.type = "lowpass";
    warmLp.frequency.value = 3600;
    warmLp.Q.value = 0.5;

    bus.melody.connect(tape);
    tape.connect(warmLp);
    warmLp.connect(dest);
    bus.noise.connect(dest);

    bus.fxParts = [melodyRev, melodyRevGain, delay, delayLp, delayFb, delayWet, texRev, texRevGain, tape, warmLp];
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
        // Param already detached.
      }
    });
    bus.timers.forEach(clearTimeout);
    bus.timers = [];
    setTimeout(() => {
      bus.nodes.forEach(n => {
        try { if (n.source) n.source.stop(); } catch (e) {}
        (n.parts || []).forEach(p => { try { p.disconnect(); } catch (e) {} });
      });
      (bus.fxParts || []).forEach(p => { try { p.disconnect(); } catch (e) {} });
      [bus.melody, bus.noise, bus.piano, bus.lead, bus.bass, bus.bed, bus.texture].forEach(g => {
        try { g.disconnect(); } catch (e) {}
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

  // Lapisan latar & tekstur
  function startBed(bus, p) {
    const ac = bus.ctx;
    const src = ac.createBufferSource();
    src.buffer = bus.buffers[p.noiseType] || bus.buffers.brown;
    src.loop = true;
    const filter = ac.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = p.noiseFreq;
    const bedGain = ac.createGain();
    bedGain.gain.value = p.rain ? 0.55 : 0.72;
    src.connect(filter);
    filter.connect(bedGain);
    bedGain.connect(bus.bed);
    src.start();
    bus.nodes.push({ source: src, parts: [filter, bedGain] });

    if (p.wind) lfo(bus, filter.frequency, p.wind.rate, p.wind.depth);

    // Lapisan hujan menerus di atas noise dasar agar rintik terasa menyatu
    if (p.rain) {
      const wash = ac.createBufferSource();
      wash.buffer = bus.buffers.pink;
      wash.loop = true;
      const bp = ac.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.value = 1450;
      bp.Q.value = 0.7;
      const wg = ac.createGain();
      wg.gain.value = 0.2;
      wash.connect(bp);
      bp.connect(wg);
      wg.connect(bus.bed);
      wash.start();
      lfo(bus, bp.frequency, 0.09, 280);
      bus.nodes.push({ source: wash, parts: [bp, wg] });
    }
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
    bp.Q.value = rand(5.5, 9.5);
    const pan = ac.createStereoPanner();
    pan.pan.value = rand(-0.85, 0.85);
    const g = ac.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(rand(0.035, 0.095), t + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, t + rand(0.08, 0.13));
    src.connect(bp);
    bp.connect(pan);
    pan.connect(g);
    g.connect(bus.texture);
    src.start(t);
    src.stop(t + 0.16);
    bus.nodes.push({ source: src, parts: [bp, pan, g] });
  }

  function startRain(bus, p) {
    const tick = () => {
      rainDrop(bus, bus.ctx.currentTime + 0.02);
      later(bus, tick, rand(p.rain.min, p.rain.max));
    };
    tick();
  }

  function railClack(bus, t) {
    [0, 0.16].forEach((off, i) => {
      const ac = bus.ctx;
      const src = ac.createBufferSource();
      src.buffer = bus.buffers.pulse;
      const bp = ac.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.value = i ? 148 : 112;
      bp.Q.value = 6.5;
      const g = ac.createGain();
      g.gain.setValueAtTime(0.0001, t + off);
      g.gain.linearRampToValueAtTime(i ? 0.09 : 0.13, t + off + 0.006);
      g.gain.exponentialRampToValueAtTime(0.0001, t + off + 0.24);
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
    hp.frequency.value = rand(1600, 2600);
    const pan = ac.createStereoPanner();
    pan.pan.value = rand(-0.6, 0.6);
    const g = ac.createGain();
    g.gain.value = gain * rand(0.6, 1.15);
    src.connect(hp);
    hp.connect(pan);
    pan.connect(g);
    g.connect(bus.texture);
    src.start(t);
    bus.nodes.push({ source: src, parts: [hp, pan, g] });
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
    [[1, 0.055], [2.015, 0.028], [2.99, 0.014], [4.03, 0.007]].forEach(([ratio, vel]) => {
      const osc = ac.createOscillator();
      const g = ac.createGain();
      osc.type = "sine";
      osc.frequency.value = base * ratio;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(vel, t + 0.06);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 4.4);
      osc.connect(g);
      g.connect(bus.texture);
      osc.start(t);
      osc.stop(t + 4.5);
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

  // Sintesis nada dengan envelope filter dinamis untuk warna akustik yang lebih hangat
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
      const baseF = opts.filterFreq ?? 800;
      const filter = ac.createBiquadFilter();
      filter.type = "lowpass";
      filter.Q.value = opts.q ?? 0.7;
      filter.frequency.setValueAtTime(Math.min(5500, baseF * 2.1), time);
      filter.frequency.exponentialRampToValueAtTime(Math.max(140, baseF * 0.78), time + Math.min(dur * 0.7, 0.9));
      filter.connect(noteGain);
      head = filter;
      parts.push(filter);
    }

    [opts.type1 ?? "sine", opts.type2 ?? "triangle"].forEach((type, i) => {
      const osc = ac.createOscillator();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, time);
      const drift = rand(-2.5, 2.5);
      osc.detune.setValueAtTime((i ? detune : -detune) + drift, time);
      osc.detune.linearRampToValueAtTime((i ? detune : -detune) + drift + rand(-3, 3), time + dur);
      osc.connect(head);
      osc.start(time);
      osc.stop(time + dur + 0.12);
      bus.nodes.push({ source: osc });
    });

    if (opts.partial) {
      const osc = ac.createOscillator();
      const g = ac.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq * opts.partial.ratio, time);
      g.gain.setValueAtTime(0.0001, time);
      g.gain.linearRampToValueAtTime(vel * opts.partial.amount, time + Math.min(attack, 0.018));
      g.gain.exponentialRampToValueAtTime(0.0001, time + dur * 0.5);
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

  // Karakter musikal tiap trek
  function voiceElectric(bus, p, step, time) {
    const chord = p.chords[step % p.chords.length];
    chord.forEach((n, i) => {
      playNote(bus, midiToFreq(n), time + i * 0.032 + rand(-0.006, 0.006), p.tempo * 0.96, {
        attack: p.attack,
        velocity: 0.048,
        detune: p.detune,
        filterFreq: p.filterFreq,
        type1: "sine",
        type2: "triangle",
        partial: p.bell,
        pan: (i - 1.5) * 0.18
      });
    });
    if (p.bass) {
      playNote(bus, midiToFreq(chord[0] - 24), time, p.tempo * 0.75, {
        attack: 0.18, velocity: 0.085, detune: 2, filterFreq: 320,
        destination: bus.bass, type1: "sine", type2: "sine", pan: 0
      });
      playNote(bus, midiToFreq(chord[0] - 17), time + p.tempo * 0.68, p.tempo * 0.35, {
        attack: 0.08, velocity: 0.052, detune: 2, filterFreq: 280,
        destination: bus.bass, type1: "sine", type2: "sine", pan: 0
      });
    }
  }

  function voicePad(bus, p, step, time) {
    const chord = p.chords[step % p.chords.length];
    chord.forEach((n, i) => {
      playNote(bus, midiToFreq(n), time + i * 0.35, p.tempo * 1.25, {
        attack: p.attack, velocity: i === 0 || i === 3 ? 0.038 : 0.025, detune: p.detune,
        filterFreq: p.filterFreq, type1: "sine", type2: "triangle", pan: (i - 1.5) * 0.25
      });
    });
    if (Math.random() < p.celesta.chance) {
      const deg = p.celesta.scale[Math.floor(Math.random() * p.celesta.scale.length)];
      const top = chord[0] + 24 + deg;
      playNote(bus, midiToFreq(top), time + p.tempo * rand(0.35, 0.8), p.tempo * 0.55, {
        attack: 0.008, velocity: 0.042, detune: 2, filterFreq: 2400,
        destination: bus.lead, type1: "sine", type2: "sine",
        partial: { ratio: 3, amount: 0.24 }
      });
    }
  }

  function voiceStaccato(bus, p, step, time) {
    const chord = p.chords[step % p.chords.length];
    const dur = p.tempo;
    chord.forEach((n, i) => {
      const accent = i % 2 === 0;
      playNote(bus, midiToFreq(n), time + i * (dur * 0.14), accent ? dur * 0.42 : dur * 0.58, {
        attack: p.attack, velocity: accent ? 0.052 : 0.036, detune: p.detune,
        filterFreq: p.filterFreq, type1: "triangle", type2: "sine", pan: (i - 1.5) * 0.2
      });
    });
    playNote(bus, midiToFreq(chord[0] - 24), time, dur * 0.9, {
      attack: 0.06, velocity: 0.07, detune: 2, filterFreq: 280,
      destination: bus.bass, type1: "sine", type2: "sine", pan: 0
    });
  }

  function voiceJazz(bus, p, step, time) {
    const chord = p.chords[step % p.chords.length];
    const dur = p.tempo;
    chord.forEach((n, i) => {
      playNote(bus, midiToFreq(n), time + i * 0.018, dur * 0.48, {
        attack: 0.035, velocity: 0.036, detune: p.detune,
        filterFreq: p.filterFreq, type1: "triangle", type2: "sine", pan: -0.18 + i * 0.1
      });
    });
    [chord[1], chord[chord.length - 1] + 2].forEach((n, i) => {
      playNote(bus, midiToFreq(n), time + dur * 0.58 + i * 0.02, dur * 0.36, {
        attack: 0.03, velocity: 0.032, detune: p.detune,
        filterFreq: p.filterFreq * 1.15, type1: "triangle", type2: "sine", pan: 0.15
      });
    });
    const next = p.chords[(step + 1) % p.chords.length][0];
    const root = chord[0] - 24;
    [[root, 0], [root + 7, 0.34], [next - 25, 0.68]].forEach(([n, at]) => {
      playNote(bus, midiToFreq(n), time + dur * at, dur * 0.32, {
        attack: 0.016, velocity: 0.09, detune: 2, filterFreq: 310,
        destination: bus.bass, type1: "triangle", type2: "sine", pan: 0
      });
    });
  }

  function voiceDrone(bus, p, step, time) {
    const chord = p.chords[step % p.chords.length];
    const root = chord[0];
    [root, root + 7, root + 12, root + 19].forEach((n, i) => {
      playNote(bus, midiToFreq(n), time + i * 0.45, p.tempo * 2.2, {
        attack: p.attack, velocity: i === 3 ? 0.022 : 0.042, detune: p.detune,
        type1: "sine", type2: "sine",
        filterNode: bus.droneFilter, pan: (i - 1.5) * 0.25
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

  function init() {
    if (ctx) return true;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    compressor = ctx.createDynamicsCompressor();
    compressor.threshold.value = -16;
    compressor.knee.value = 12;
    compressor.ratio.value = 3;
    compressor.attack.value = 0.01;
    compressor.release.value = 0.25;
    master = ctx.createGain();
    master.gain.value = 0;
    analyser = ctx.createAnalyser();
    analyser.fftSize = 64;
    freqData = new Uint8Array(analyser.frequencyBinCount);
    compressor.connect(master);
    master.connect(analyser);
    analyser.connect(ctx.destination);
    buffers = makeBuffers(ctx);
    return true;
  }

  function loadTrack(p) {
    if (activeBus) killBus(activeBus, 1.5);
    const bus = createBus(ctx, buffers, compressor, ++sessionId);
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
      // Optional browser integration.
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
    master.gain.linearRampToValueAtTime(0.88, ctx.currentTime + 1.2);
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
      try { onStopCallback(); } catch (e) {}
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
