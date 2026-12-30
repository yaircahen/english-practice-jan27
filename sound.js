// Every sound in the game, synthesised with WebAudio: no files, no network. There is no sound for a wrong answer, on purpose.
// SOUND.play returns how long the sound lasts in ms (0 when nothing plays), so the English voice can wait for it.
(function (root) {
  'use strict';
  const MASTER = .5;
  let ac = null, bus = null, noiseBuf = null, primed = false;

  function makeBus(c) {
    const out = c.createGain(), comp = c.createDynamicsCompressor(), soft = c.createBiquadFilter();
    soft.type = 'lowpass'; soft.frequency.value = 5200; soft.Q.value = .4;
    comp.threshold.value = -16; comp.knee.value = 12; comp.ratio.value = 4; comp.attack.value = .004; comp.release.value = .18;
    out.gain.value = MASTER; soft.connect(comp); comp.connect(out); out.connect(c.destination);
    return soft;
  }
  function noise(c) {
    if (noiseBuf && noiseBuf.sampleRate === c.sampleRate) return noiseBuf;
    const b = c.createBuffer(1, Math.round(c.sampleRate * 1.2), c.sampleRate), d = b.getChannelData(0);
    let s = 7; for (let i = 0; i < d.length; i++) { s = (s * 16807) % 2147483647; d[i] = s / 1073741823.5 - 1; }
    return (noiseBuf = b);
  }
  // every source has a stop time, and unhooks its own chain when it ends
  function run(src, chain, t, end) {
    let n = src; chain.forEach(x => { n.connect(x); n = x; });
    src.onended = () => { try { src.disconnect(); chain.slice(0, -1).forEach(x => x.disconnect()); chain[chain.length - 1].disconnect(); } catch (e) { /* gone already */ } };
    src.start(t); src.stop(end);
  }
  function env(c, t, peak, attack, dur) {
    const g = c.createGain();
    g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(peak, t + attack);
    g.gain.exponentialRampToValueAtTime(.001, t + dur); g.gain.linearRampToValueAtTime(0, t + dur + .012);
    return g;
  }
  // o: at, f, to (glide), dur, v, a (attack), type
  function tone(k, o) {
    const c = k.c, t = k.t + (o.at || 0), osc = c.createOscillator(), g = env(c, t, o.v * k.trim, o.a || .008, o.dur);
    osc.type = o.type || 'sine'; osc.frequency.setValueAtTime(o.f, t);
    if (o.to) osc.frequency.exponentialRampToValueAtTime(o.to, t + (o.glide || o.dur));
    g.connect(k.out); run(osc, [g], t, t + o.dur + .02);
  }
  // filtered noise: f to `to`, filter type and q
  function hiss(k, o) {
    const c = k.c, t = k.t + (o.at || 0), src = c.createBufferSource(), flt = c.createBiquadFilter(), g = env(c, t, o.v * k.trim, o.a || .01, o.dur);
    src.buffer = noise(c); flt.type = o.type || 'bandpass'; flt.Q.value = o.q || 1;
    flt.frequency.setValueAtTime(o.f, t); if (o.to) flt.frequency.exponentialRampToValueAtTime(o.to, t + o.dur);
    g.connect(k.out); run(src, [flt, g], t, t + o.dur + .02);
  }
  // a marimba bar: the note and a short high partial
  const pluck = (k, at, f, dur, v) => { tone(k, { at, f, dur, v }); tone(k, { at, f: f * 3.93, dur: dur * .22, v: v * .14 }); tone(k, { at, f: f * 2, dur: dur * .5, v: v * .12 }); };
  const blip = (k, at, f, v) => tone(k, { at, f, to: f * 1.9, dur: .09, v, a: .012 });
  const bubbles = (k, at, n, gap, f, v) => { for (let i = 0; i < n; i++) blip(k, at + i * gap, f * (1 + i * .16) * (i % 2 ? 1.12 : 1), v); };
  const chord = (k, at, fs, dur, v) => fs.forEach((f, i) => tone(k, { at: at + i * .018, f, dur: dur - i * .018, v, a: .02 }));

  const PENTA = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24, 26];     // a note for each lamp of the net
  // name -> [length in ms, trim that evens out the loudness, the notes]
  const SOUNDS = {
    place: [420, .85, k => { pluck(k, 0, 392, .26, .5); pluck(k, .11, 587.3, .3, .5); blip(k, 0, 300, .12); }],
    ping: [450, 1.4, k => { tone(k, { f: 1046.5, to: 1030, dur: .3, v: .5, a: .006 }); tone(k, { f: 523.25, dur: .2, v: .14 }); tone(k, { at: .2, f: 1040, to: 1025, dur: .24, v: .13 }); tone(k, { at: .34, f: 1035, dur: .11, v: .05 }); }],
    shoal: [450, 1.38, k => { hiss(k, { f: 280, to: 1500, dur: .44, v: .75, a: .16, q: 1.4 }); bubbles(k, .08, 5, .065, 330, .22); }],
    light: [230, 1.65, (k, o) => { const n = Math.min(PENTA.length, Math.max(1, Math.round(+o.n || 1))), f = 440 * Math.pow(2, PENTA[n - 1] / 12); tone(k, { f, dur: .22, v: .48, a: .004 }); tone(k, { f: f * 2, dur: .09, v: .1 }); }],
    rise: [380, 1.2, k => { tone(k, { f: 392, to: 1046.5, glide: .3, dur: .37, v: .4, a: .04, type: 'triangle' }); tone(k, { at: .04, f: 588, to: 1570, glide: .28, dur: .3, v: .1, a: .04 }); blip(k, .25, 700, .12); }],
    reef: [680, .75, k => { [392, 493.9, 587.3, 784].forEach((f, i) => pluck(k, i * .1, f, i === 3 ? .37 : .26, .45)); }],
    surface: [1080, .72, k => { [392, 523.25, 659.25, 784, 1046.5].forEach((f, i) => pluck(k, i * .1, f, .34, .4)); chord(k, .5, [523.25, 659.25, 784, 1046.5], .56, .17); hiss(k, { f: 350, to: 1800, dur: .55, v: .2, a: .25 }); }],
    find: [1080, .75, k => { bubbles(k, 0, 6, .07, 260, .28); chord(k, .45, [523.25, 659.25, 784, 987.8], .6, .2); [1318.5, 1568, 2093].forEach((f, i) => tone(k, { at: .5 + i * .08, f, dur: .3, v: .09 })); }],
    crate: [1050, .7, k => { tone(k, { f: 150, to: 70, dur: .2, v: .7, a: .004 }); hiss(k, { f: 420, dur: .09, v: .5, type: 'lowpass', a: .002 });
      tone(k, { at: .16, f: 190, to: 330, dur: .3, v: .11, a: .06, type: 'sawtooth' }); hiss(k, { at: .16, f: 600, to: 1000, dur: .3, v: .2, q: 7, a: .08 });
      chord(k, .46, [392, 493.9, 587.3, 784], .57, .22); }],
    // the wind for a run of right answers: quiet, since the English voice speaks over it
    breeze: [1100, .8, k => { hiss(k, { f: 380, to: 900, dur: 1.05, v: .2, a: .45, q: .9 }); }],
    wind: [1900, .8, k => { hiss(k, { f: 320, to: 1100, dur: 1.6, v: .24, a: .6, q: .9 }); [784, 880, 1174.7].forEach((f, i) => tone(k, { at: .5 + i * .3, f, dur: .7, v: .07, a: .03 })); }],
    drop: [200, 1.6, k => { tone(k, { f: 190, to: 95, dur: .18, v: .65, a: .005 }); tone(k, { f: 380, to: 200, dur: .09, v: .18 }); hiss(k, { f: 500, dur: .07, v: .25, type: 'lowpass', a: .003 }); }]
  };

  function build(c, out, name, opts, at) {
    const s = SOUNDS[name];
    s[2]({ c, out, t: at, trim: s[1] }, opts || {});
    return s[0];
  }

  const SOUND = {
    mute: false,
    names: Object.keys(SOUNDS),
    unlock() {
      try {
        const AC = root.AudioContext || root.webkitAudioContext; if (!AC) return;
        if (!ac || ac.state === 'closed') { ac = new AC(); bus = makeBus(ac); primed = false; }
        if (ac.state !== 'running') { const p = ac.resume(); if (p && p.catch) p.catch(() => {}); }
        // older iOS opens the output only after a source was started inside a touch
        if (!primed) { const s = ac.createBufferSource(); s.buffer = ac.createBuffer(1, 1, 22050); s.connect(ac.destination); s.onended = () => s.disconnect(); s.start(0); primed = true; }
      } catch (e) { /* no sound is fine */ }
    },
    play(name, opts) {
      try {
        if (SOUND.mute || !ac || ac.state !== 'running' || !Object.prototype.hasOwnProperty.call(SOUNDS, name)) return 0;
        return build(ac, bus, name, opts, ac.currentTime + .01);
      } catch (e) { return 0; }
    },
    // for checking the sounds: draws one into any context, such as an OfflineAudioContext
    render(c, name, opts) { return build(c, makeBus(c), name, opts, 0); }
  };
  root.SOUND = SOUND;
  if (typeof module !== 'undefined' && module.exports) module.exports = SOUND;
})(typeof window !== 'undefined' ? window : globalThis);
