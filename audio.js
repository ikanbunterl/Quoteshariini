/* ============================================================
   Quotes Hari Ini — audio.js (v6.3)
   PRD v6.3: pembersihan properti trek yang tidak terpakai
   (pianoVol, noiseVol) dan baris mati n.source2 pada killBus().
   Volume melodi dan latar tetap dikendalikan mixer global.
   ============================================================ */
const LOFI_TRACKS = [
  {
    id: 1,
    name: "Rintik Beranda",
    chords: [
      [53, 57, 60, 64],
      [52, 55, 59, 62],
      [50, 53, 57, 60],
      [48, 52, 55, 59]
    ],
    tempo: 4.5,
    detune: 5,
    filterFreq: 550,
    noiseType: "brown",
    noiseFreq: 380,
    pattern: "block",
    bass: true
  },
  {
    id: 2,
    name: "Pukul 03.00",
    chords: [
      [54, 57, 61, 64],
      [50, 54, 57, 61],
      [57, 61, 64, 68],
      [52, 56, 59, 62]
    ],
    tempo: 5.5,
    detune: 4,
    filterFreq: 450,
    noiseType: "brown",
    noiseFreq: 280,
    pattern: "sparse",
    melody: true
  },
  {
    id: 3,
    name: "Gerbong Terakhir",
    chords: [
      [62, 66, 69, 73],
      [59, 62, 66, 69],
      [52, 55, 59, 62],
      [57, 61, 64, 67]
    ],
    tempo: 4.0,
    detune: 5,
    filterFreq: 580,
    noiseType: "brown",
    noiseFreq: 320,
    pattern: "syncopated",
    pulse: true
  },
  {
    id: 4,
    name: "Kopi Sudut Kafe",
    chords: [
      [60, 64, 67, 71],
      [57, 61, 64, 67],
      [62, 65, 69, 72],
      [67, 71, 74, 77]
    ],
    tempo: 3.6,
    detune: 4,
    filterFreq: 620,
    noiseType: "pink",
    noiseFreq: 500,
    pattern: "jazz",
    bass: true,
    vinyl: true,
    vinylVol: 0.03
  },
  {
    id: 5,
    name: "Hening Kamar",
    chords: [
      [48, 52, 55, 59],
      [53, 57, 60, 64]
    ],
    tempo: 6.0,
    detune: 3,
    filterFreq: 480,
    noiseType: "pink",
    noiseFreq: 220,
    pattern: "block"
  }
];

const AudioEngine = (() => {
  let ctx = null;
  let masterGain = null;
  let analyser = null;
  let freqData = null;
  let currentTrack = null;
  let currentStep = 0;
  let playing = false;
  let pianoVol = 0.45;
  let noiseVol = 0.35;
  let sleepTimer = null;
  let nextNoteTime = 0;
  let sessionId = 0;
  let activeBus = null;
  let onStopCallback = null;
  let vinylBuffer = null;
  let pulseBuffer = null;
  let schedulerTimer = null;

  const noiseBuffers = {};
  const midiToFreq = m => 440 * Math.pow(2, (m - 69) / 12);
  const rand = (min, max) => min + Math.random() * (max - min);

  function init() {
    if (ctx) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    ctx = new AC();
    masterGain = ctx.createGain();
    masterGain.gain.value = 0;
    analyser = ctx.createAnalyser();
    analyser.fftSize = 64;
    freqData = new Uint8Array(analyser.frequencyBinCount);
    masterGain.connect(analyser);
    analyser.connect(ctx.destination);
    vinylBuffer = createVinylBuffer();
    pulseBuffer = createPulseBuffer();
    ["brown", "pink"].forEach(t => {
      noiseBuffers[t] = createNoiseBuffer(t);
    });
  }

  function createNoiseBuffer(type) {
    const bufferSize = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      if (type === "brown") {
        data[i] = (lastOut + 0.02 * white) / 1.02;
        lastOut = data[i];
        data[i] *= 3.0;
      } else if (type === "pink") {
        data[i] = (lastOut + 0.05 * white) / 1.05;
        lastOut = data[i];
        data[i] *= 2.5;
      }
    }
    return buffer;
  }

  function createVinylBuffer() {
    const dur = 0.025;
    const buffer = ctx.createBuffer(1, ctx.sampleRate * dur, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) {
      data[i] = (Math.random() * 2 - 1) * (Math.random() < 0.1 ? 1 : 0.1);
    }
    return buffer;
  }

  function createPulseBuffer() {
    const dur = 0.3;
    const buffer = ctx.createBuffer(1, ctx.sampleRate * dur, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < data.length; i++) {
      const white = Math.random() * 2 - 1;
      data[i] = (lastOut + 0.02 * white) / 1.02;
      lastOut = data[i];
      data[i] *= 3.0;
    }
    return buffer;
  }

  function createBus() {
    const bus = {
      id: ++sessionId,
      pianoGain: ctx.createGain(),
      noiseGain: ctx.createGain(),
      melodyGain: ctx.createGain(),
      bassGain: ctx.createGain(),
      nodes: [],
      timers: [],
      alive: true
    };
    bus.pianoGain.gain.value = pianoVol;
    bus.noiseGain.gain.value = noiseVol;
    bus.melodyGain.gain.value = 0.18;
    bus.bassGain.gain.value = 0.22;
    [
      bus.pianoGain,
      bus.noiseGain,
      bus.melodyGain,
      bus.bassGain
    ].forEach(g => g.connect(masterGain));
    return bus;
  }

  function killBus(bus, fadeSec = 1.5) {
    if (!bus || !bus.alive) return;
    bus.alive = false;
    const now = ctx.currentTime;
    [
      bus.pianoGain,
      bus.noiseGain,
      bus.melodyGain,
      bus.bassGain
    ].forEach(g => {
      try {
        g.gain.cancelScheduledValues(now);
        g.gain.setValueAtTime(g.gain.value, now);
        g.gain.linearRampToValueAtTime(0, now + fadeSec);
      } catch (e) {}
    });
    bus.timers.forEach(t => clearTimeout(t));
    setTimeout(() => {
      bus.nodes.forEach(n => {
        try { if (n.source) n.source.stop(); } catch (e) {}
        try { if (n.filter) n.filter.disconnect(); } catch (e) {}
      });
      try { bus.pianoGain.disconnect(); } catch (e) {}
      try { bus.noiseGain.disconnect(); } catch (e) {}
      try { bus.melodyGain.disconnect(); } catch (e) {}
      try { bus.bassGain.disconnect(); } catch (e) {}
    }, fadeSec * 1000 + 100);
  }

  function startAmbientNoise(bus, track) {
    const buffer = noiseBuffers[track.noiseType] || noiseBuffers.brown;
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = track.noiseFreq;
    src.connect(filter);
    filter.connect(bus.noiseGain);
    src.start();
    bus.nodes.push({ source: src, filter });
  }

  function startVinylCrackle(bus, gain = 0.08) {
    const schedule = () => {
      if (!bus.alive || bus.id !== sessionId) return;
      const now = ctx.currentTime;
      const src = ctx.createBufferSource();
      src.buffer = vinylBuffer;
      const g = ctx.createGain();
      g.gain.value = gain;
      const hp = ctx.createBiquadFilter();
      hp.type = "highpass";
      hp.frequency.value = 1500;
      src.connect(hp);
      hp.connect(g);
      g.connect(masterGain);
      src.start(now);
      bus.timers.push(setTimeout(schedule, rand(80, 400)));
    };
    schedule();
  }

  function startPulse(bus, track) {
    const interval = track.tempo * 500;
    const pulse = () => {
      if (!bus.alive || bus.id !== sessionId) return;
      const now = ctx.currentTime;
      const src = ctx.createBufferSource();
      src.buffer = pulseBuffer;
      const filter = ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.value = 120;
      filter.Q.value = 8;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0, now);
      g.gain.linearRampToValueAtTime(0.15, now + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.25);
      src.connect(filter);
      filter.connect(g);
      g.connect(masterGain);
      src.start(now);
      src.stop(now + 0.3);
      bus.timers.push(setTimeout(pulse, interval));
    };
    pulse();
  }

  function playNote(bus, freq, time, duration, opts = {}) {
    const attack = opts.attack ?? 0.8;
    const vel = opts.velocity ?? 0.05;
    const detune = opts.detune ?? 0;
    const type1 = opts.type1 ?? "sine";
    const type2 = opts.type2 ?? "triangle";
    const dest = opts.destination ?? bus.pianoGain;
    const filterFreq = opts.filterFreq ?? 800;
    const pan = opts.pan ?? rand(-0.35, 0.35);

    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const noteGain = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    const panNode = ctx.createStereoPanner();
    panNode.pan.setValueAtTime(pan, time);

    osc1.type = type1;
    osc2.type = type2;
    osc1.frequency.setValueAtTime(freq, time);
    osc2.frequency.setValueAtTime(freq, time);
    osc1.detune.setValueAtTime(-detune + rand(-1, 1), time);
    osc2.detune.setValueAtTime(detune + rand(-1, 1), time);

    filter.type = "lowpass";
    filter.frequency.setValueAtTime(filterFreq, time);

    noteGain.gain.setValueAtTime(0.0001, time);
    noteGain.gain.linearRampToValueAtTime(vel, time + attack);
    noteGain.gain.exponentialRampToValueAtTime(0.0001, time + duration);

    osc1.connect(filter);
    osc2.connect(filter);
    filter.connect(noteGain);
    noteGain.connect(panNode);
    panNode.connect(dest);

    osc1.start(time);
    osc2.start(time);
    osc1.stop(time + duration + 0.1);
    osc2.stop(time + duration + 0.1);

    if (!opts.noSubPad && dest === bus.pianoGain) {
      const subOsc = ctx.createOscillator();
      const subGain = ctx.createGain();
      subOsc.type = "sine";
      subOsc.frequency.setValueAtTime(freq / 2, time);
      subGain.gain.setValueAtTime(0.0001, time);
      subGain.gain.linearRampToValueAtTime(vel * 0.4, time + attack * 1.2);
      subGain.gain.exponentialRampToValueAtTime(0.0001, time + duration);
      subOsc.connect(subGain);
      subGain.connect(panNode);
      subOsc.start(time);
      subOsc.stop(time + duration + 0.1);
    }
  }

  function playBlockChord(bus, track, step, time) {
    const chord = track.chords[step % track.chords.length];
    const dur = track.tempo;
    chord.forEach((note, idx) => {
      playNote(bus, midiToFreq(note), time + idx * 0.03, dur, {
        detune: track.detune,
        filterFreq: track.filterFreq
      });
    });
  }

  function playSyncopated(bus, track, step, time) {
    const chord = track.chords[step % track.chords.length];
    const dur = track.tempo;
    chord.forEach((note, idx) => {
      const isAccent = idx % 2 === 0;
      playNote(bus, midiToFreq(note), time + idx * 0.04, isAccent ? dur * 0.4 : dur, {
        detune: track.detune,
        filterFreq: track.filterFreq,
        attack: 0.1,
        velocity: isAccent ? 0.06 : 0.035,
        type1: "triangle",
        type2: "sine"
      });
    });
  }

  function playSparse(bus, track, step, time) {
    const chord = track.chords[step % track.chords.length];
    const picks = [chord[0], chord[chord.length - 1]];
    picks.forEach((note, idx) => {
      playNote(bus, midiToFreq(note), time + idx * 0.8, track.tempo * 1.2, {
        detune: track.detune,
        filterFreq: track.filterFreq,
        attack: 1.2,
        velocity: 0.04,
        type1: "sine",
        type2: "triangle"
      });
    });
  }

  function playJazz(bus, track, step, time) {
    const chord = track.chords[step % track.chords.length];
    const root = chord[0];
    const seventh = chord[chord.length - 1];
    const third = chord[1];
    const dur = track.tempo;

    playNote(bus, midiToFreq(root), time, dur * 0.5, {
      detune: track.detune,
      filterFreq: track.filterFreq,
      attack: 0.05,
      velocity: 0.05,
      type1: "triangle",
      type2: "sine"
    });
    playNote(bus, midiToFreq(third), time + dur * 0.55, dur * 0.4, {
      detune: track.detune,
      filterFreq: track.filterFreq,
      attack: 0.05,
      velocity: 0.04,
      type1: "triangle",
      type2: "sine"
    });
    playNote(bus, midiToFreq(seventh), time + dur * 0.55, dur * 0.4, {
      detune: track.detune,
      filterFreq: track.filterFreq,
      attack: 0.05,
      velocity: 0.04,
      type1: "triangle",
      type2: "sine"
    });
  }

  function playBass(bus, track, step, time) {
    const chord = track.chords[step % track.chords.length];
    const root = chord[0] - 24;
    playNote(bus, midiToFreq(root), time, track.tempo * 1.1, {
      detune: 2,
      filterFreq: 300,
      attack: 0.3,
      velocity: 0.08,
      destination: bus.bassGain,
      type1: "sine",
      type2: "sine",
      noSubPad: true
    });
  }

  function playMelody(bus, track, step, time) {
    if (Math.random() < 0.4) return;
    const chord = track.chords[step % track.chords.length];
    const top = chord[chord.length - 1] + 12;
    const offset = track.tempo * (0.5 + Math.random() * 0.3);
    playNote(bus, midiToFreq(top), time + offset, track.tempo * 0.6, {
      detune: 3,
      filterFreq: 1200,
      attack: 0.1,
      velocity: 0.035,
      destination: bus.melodyGain,
      type1: "triangle",
      type2: "sine"
    });
  }

  function playChordPattern(bus, track, step, time) {
    switch (track.pattern) {
      case "syncopated":
        playSyncopated(bus, track, step, time);
        break;
      case "sparse":
        playSparse(bus, track, step, time);
        break;
      case "jazz":
        playJazz(bus, track, step, time);
        break;
      case "block":
      default:
        playBlockChord(bus, track, step, time);
    }
    if (track.bass) playBass(bus, track, step, time);
    if (track.melody) playMelody(bus, track, step, time);
  }

  function loadTrack(track) {
    if (activeBus) killBus(activeBus, 1.5);
    const bus = createBus();
    activeBus = bus;
    startAmbientNoise(bus, track);
    if (track.vinyl) startVinylCrackle(bus, track.vinylVol ?? 0.08);
    if (track.pulse) startPulse(bus, track);
    currentTrack = track;
    currentStep = 0;
    updateMediaSession(track);
  }

  function updateMediaSession(track) {
    if (!("mediaSession" in navigator)) return;
    try {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: track.name,
        artist: "Quotes Hari Ini",
        album: "Soundscape"
      });
      navigator.mediaSession.setActionHandler("play", () => {
        if (!playing) play(track.id);
      });
      navigator.mediaSession.setActionHandler("pause", pause);
      navigator.mediaSession.setActionHandler("nexttrack", () => {
        nextTrack();
      });
    } catch (e) {}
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
    init();
    if (ctx.state === "suspended") ctx.resume();
    const track = LOFI_TRACKS.find(t => t.id === trackId) || LOFI_TRACKS[0];
    loadTrack(track);
    masterGain.gain.cancelScheduledValues(ctx.currentTime);
    masterGain.gain.setValueAtTime(masterGain.gain.value, ctx.currentTime);
    masterGain.gain.linearRampToValueAtTime(0.85, ctx.currentTime + 1.2);
    playing = true;
    nextNoteTime = ctx.currentTime + 0.05;
    if (schedulerTimer) clearTimeout(schedulerTimer);
    scheduler();
    return track;
  }

  function pause() {
    if (!ctx || !playing) return;
    masterGain.gain.cancelScheduledValues(ctx.currentTime);
    masterGain.gain.setValueAtTime(masterGain.gain.value, ctx.currentTime);
    masterGain.gain.linearRampToValueAtTime(0, ctx.currentTime + 1.2);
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
      try {
        onStopCallback();
      } catch (e) {}
    }
  }

  function setVolumes(p, n) {
    pianoVol = p / 100;
    noiseVol = n / 100;
    if (activeBus && activeBus.alive) {
      activeBus.pianoGain.gain.value = pianoVol;
      activeBus.noiseGain.gain.value = noiseVol;
    }
  }

  function getCurrentTrack() {
    return currentTrack;
  }

  function isPlaying() {
    return playing;
  }

  function nextTrack() {
    if (!currentTrack) return null;
    const idx = LOFI_TRACKS.findIndex(t => t.id === currentTrack.id);
    const next = LOFI_TRACKS[(idx + 1) % LOFI_TRACKS.length];
    return play(next.id);
  }

  function playBell() {
    if (!ctx) return;
    if (ctx.state === "suspended") ctx.resume();
    const now = ctx.currentTime;
    const freqs = [523.25, 659.25, 783.99];
    freqs.forEach((f, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = "sine";
      osc.frequency.value = f;
      g.gain.setValueAtTime(0, now + i * 0.15);
      g.gain.linearRampToValueAtTime(0.18, now + i * 0.15 + 0.05);
      g.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.15 + 2.5);
      osc.connect(g);
      g.connect(masterGain);
      osc.start(now + i * 0.15);
      osc.stop(now + i * 0.15 + 2.6);
    });
  }

  function setSleepTimer(minutes, onStop, bell = false) {
    if (sleepTimer) {
      clearTimeout(sleepTimer);
      sleepTimer = null;
    }
    onStopCallback = typeof onStop === "function" ? onStop : null;
    if (minutes === 0) return;
    sleepTimer = setTimeout(() => {
      if (bell) playBell();
      if (playing) {
        masterGain.gain.cancelScheduledValues(ctx.currentTime);
        masterGain.gain.linearRampToValueAtTime(0, ctx.currentTime + 30);
        setTimeout(() => {
          stop();
        }, 31000);
      }
    }, minutes * 60 * 1000);
  }

  function getLevels() {
    if (!analyser || !freqData || !playing) return [0.3, 0.3, 0.3];
    analyser.getByteFrequencyData(freqData);
    const bins = freqData.length;
    const third = Math.floor(bins / 3);
    let low = 0;
    let mid = 0;
    let high = 0;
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

  return {
    play,
    pause,
    stop,
    setVolumes,
    getCurrentTrack,
    isPlaying,
    setSleepTimer,
    nextTrack,
    getLevels,
    tracks: LOFI_TRACKS
  };
})();