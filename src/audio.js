// ============================================================
//  Agenda Quest — Sonido chiptune generado (WebAudio)
// ============================================================
(function () {
  const A = {};
  let ac = null, master = null;
  let volume = 0.6;
  let alarmTimer = null;

  function ctx() {
    if (!ac) {
      ac = new (window.AudioContext || window.webkitAudioContext)();
      master = ac.createGain();
      master.gain.value = volume;
      master.connect(ac.destination);
    }
    if (ac.state === 'suspended') ac.resume();
    return ac;
  }
  A.setVolume = (v) => { volume = v; if (master) master.gain.value = v; };

  function tone(freq, start, dur, type = 'square', vol = 0.15, slideTo = null) {
    const c = ctx();
    const o = c.createOscillator(), g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, c.currentTime + start);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, c.currentTime + start + dur);
    g.gain.setValueAtTime(0.0001, c.currentTime + start);
    g.gain.linearRampToValueAtTime(vol, c.currentTime + start + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + start + dur);
    o.connect(g); g.connect(master);
    o.start(c.currentTime + start); o.stop(c.currentTime + start + dur + 0.05);
  }
  function noise(start, dur, vol = 0.12, hp = 800) {
    const c = ctx();
    const len = Math.floor(c.sampleRate * dur);
    const buf = c.createBuffer(1, len, c.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const s = c.createBufferSource(); s.buffer = buf;
    const f = c.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = hp;
    const g = c.createGain(); g.gain.value = vol;
    s.connect(f); f.connect(g); g.connect(master);
    s.start(c.currentTime + start);
  }
  const N = (n) => 440 * Math.pow(2, (n - 69) / 12); // MIDI → Hz

  const SFX = {
    hit: () => { noise(0, 0.07, 0.08, 1500); tone(320, 0, 0.07, 'square', 0.05, 120); },
    crit: () => { noise(0, 0.12, 0.12, 900); tone(660, 0, 0.12, 'square', 0.07, 200); },
    coin: () => { tone(N(83), 0, 0.06, 'square', 0.06); tone(N(88), 0.06, 0.14, 'square', 0.06); },
    hurt: () => { tone(220, 0, 0.18, 'sawtooth', 0.08, 80); noise(0, 0.1, 0.06, 400); },
    complete: () => { [72, 76, 79, 84].forEach((n, i) => tone(N(n), i * 0.07, 0.16, 'square', 0.08)); },
    levelup: () => { [67, 71, 74, 79, 83, 86, 91].forEach((n, i) => tone(N(n), i * 0.07, 0.22, 'square', 0.08)); tone(N(55), 0, 0.6, 'triangle', 0.12); },
    buy: () => { tone(N(79), 0, 0.08, 'square', 0.07); tone(N(84), 0.08, 0.08, 'square', 0.07); tone(N(91), 0.16, 0.2, 'square', 0.07); },
    equip: () => { tone(N(60), 0, 0.06, 'square', 0.06); tone(N(67), 0.05, 0.1, 'square', 0.06); },
    click: () => tone(N(84), 0, 0.03, 'square', 0.03),
    boss: () => { [40, 39, 40, 39, 36].forEach((n, i) => tone(N(n), i * 0.22, 0.3, 'sawtooth', 0.1)); noise(0, 0.6, 0.05, 200); },
    victory: () => { const m = [72, 72, 72, 72, 68, 70, 72, 70, 72]; const d = [0.1, 0.1, 0.1, 0.3, 0.3, 0.3, 0.2, 0.1, 0.6]; let s = 0; m.forEach((n, i) => { tone(N(n), s, d[i], 'square', 0.09); tone(N(n - 12), s, d[i], 'triangle', 0.1); s += d[i]; }); },
    defeat: () => { [64, 63, 62, 61, 52].forEach((n, i) => tone(N(n), i * 0.25, 0.35, 'triangle', 0.12)); },
    reminder: () => { [79, 84, 88].forEach((n, i) => tone(N(n), i * 0.12, 0.3, 'triangle', 0.14)); tone(N(91), 0.36, 0.5, 'square', 0.05); },
    alarm: () => { [88, 84, 88, 84, 88, 91].forEach((n, i) => tone(N(n), i * 0.11, 0.1, 'square', 0.12)); }
  };

  A.play = function (name) { try { SFX[name] && SFX[name](); } catch (e) { /* audio no disponible */ } };
  A.startAlarm = function () {
    A.stopAlarm();
    A.play('alarm');
    alarmTimer = setInterval(() => A.play('alarm'), 1100);
  };
  A.stopAlarm = function () { if (alarmTimer) clearInterval(alarmTimer); alarmTimer = null; };
  window.AUDIO = A;
})();
