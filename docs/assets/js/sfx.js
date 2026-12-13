/* Sound effects synthesised with the Web Audio API. No audio files are loaded. */
(function (root) {
  'use strict';
  let ctx = null, master = null;
  let muted = false;
  try { muted = root.localStorage.getItem('karar.mute') === '1'; } catch (e) { muted = false; }

  function ac() {
    if (!ctx) {
      const AC = root.AudioContext || root.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.5;
      master.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  ['keydown', 'pointerdown', 'touchstart'].forEach(function (ev) {
    root.addEventListener(ev, function () { ac(); }, { passive: true });
  });

  function tone(f, t0, dur, type, g, f2) {
    const o = ctx.createOscillator();
    const v = ctx.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(f, t0);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, t0 + dur);
    v.gain.setValueAtTime(0.0001, t0);
    v.gain.exponentialRampToValueAtTime(g, t0 + 0.012);
    v.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(v);
    v.connect(master);
    o.start(t0);
    o.stop(t0 + dur + 0.03);
  }

  function noise(t0, dur, g, type, f, f2) {
    const len = Math.ceil(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const flt = ctx.createBiquadFilter();
    flt.type = type || 'lowpass';
    flt.frequency.setValueAtTime(f || 1000, t0);
    if (f2) flt.frequency.exponentialRampToValueAtTime(f2, t0 + dur);
    const v = ctx.createGain();
    v.gain.setValueAtTime(g, t0);
    v.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(flt);
    flt.connect(v);
    v.connect(master);
    src.start(t0);
    src.stop(t0 + dur);
  }

  const SOUNDS = {
    pop: function (t) { tone(520, t, 0.11, 'sine', 0.22, 900); tone(1320, t + 0.03, 0.06, 'triangle', 0.06); },
    tick: function (t) { tone(1700, t, 0.035, 'square', 0.045); },
    buzz: function (t) { tone(220, t, 0.55, 'sawtooth', 0.13, 170); tone(110, t, 0.55, 'square', 0.07, 90); },
    chime: function (t) { tone(880, t, 0.4, 'sine', 0.18); tone(1318, t + 0.09, 0.5, 'sine', 0.14); },
    wrong: function (t) { tone(330, t, 0.28, 'triangle', 0.16, 210); },
    stamp: function (t) { noise(t, 0.14, 0.5, 'lowpass', 1100, 120); tone(95, t, 0.2, 'sine', 0.45, 50); },
    whoosh: function (t) { noise(t, 0.5, 0.2, 'bandpass', 260, 2600); },
    peg: function (t) { tone(2300, t, 0.014, 'square', 0.035); },
    coin: function (t) { tone(988, t, 0.08, 'square', 0.06); tone(1319, t + 0.08, 0.22, 'square', 0.06); },
    fanfare: function (t) {
      [523, 659, 784].forEach(function (f, i) { tone(f, t + i * 0.12, 0.16, 'triangle', 0.16); });
      tone(1047, t + 0.36, 0.7, 'triangle', 0.18);
      tone(523, t + 0.36, 0.7, 'sine', 0.08);
      tone(659, t + 0.36, 0.7, 'sine', 0.06);
    },
    alarm: function (t) { for (let i = 0; i < 4; i++) tone(i % 2 ? 660 : 880, t + i * 0.26, 0.24, 'square', 0.07); },
    roll: function (t) { for (let i = 0; i < 10; i++) noise(t + i * 0.06, 0.05, 0.12 + i * 0.012, 'bandpass', 900); }
  };

  function play(name) {
    if (muted || !SOUNDS[name]) return;
    const c = ac();
    if (!c) return;
    try { SOUNDS[name](c.currentTime + 0.01); } catch (e) { /* audio unavailable */ }
  }
  function toggle() {
    muted = !muted;
    try { root.localStorage.setItem('karar.mute', muted ? '1' : '0'); } catch (e) { /* storage unavailable */ }
    if (!muted) play('chime');
    return muted;
  }

  root.KARAR_SFX = { play: play, toggle: toggle, muted: function () { return muted; } };
})(window);
