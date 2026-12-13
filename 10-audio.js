/* ===== توك توك زعبولا — صوت + كلام ===== */
(function (TK) {
  'use strict';

  TK.Audio = {
    ctx: null,
    started: false,
    enabled: true,
    init: function () {
      if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        this.ctx = new AC();
        this.master = this.ctx.createGain();
        this.master.gain.value = 0.55;
        this.master.connect(this.ctx.destination);
      } catch (e) { this.ctx = null; }
    },
    startEngine: function () {
      if (!this.ctx || this.eng) return;
      const ctx = this.ctx;
      const g = ctx.createGain();
      g.gain.value = 0;
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 620;
      const o1 = ctx.createOscillator();
      o1.type = 'sawtooth';
      o1.frequency.value = 58;
      const o2 = ctx.createOscillator();
      o2.type = 'square';
      o2.frequency.value = 91;
      const g2 = ctx.createGain();
      g2.gain.value = 0.35;
      const trem = ctx.createOscillator();
      trem.type = 'sine';
      trem.frequency.value = 13;
      const tg = ctx.createGain();
      tg.gain.value = 0.35;
      trem.connect(tg);
      tg.connect(g.gain);
      o1.connect(lp); o2.connect(g2); g2.connect(lp);
      lp.connect(g); g.connect(this.master);
      o1.start(); o2.start(); trem.start();
      this.eng = { o1: o1, o2: o2, g: g, lp: lp, trem: trem, tg: tg };
    },
    setEngine: function (speedNorm, throttle, on) {
      if (!this.eng) return;
      const t = this.ctx.currentTime;
      const f = 52 + speedNorm * 62 + throttle * 16;
      this.eng.o1.frequency.setTargetAtTime(f, t, 0.08);
      this.eng.o2.frequency.setTargetAtTime(f * 1.51, t, 0.08);
      this.eng.lp.frequency.setTargetAtTime(420 + speedNorm * 900, t, 0.1);
      this.eng.trem.frequency.setTargetAtTime(9 + speedNorm * 16 + throttle * 5, t, 0.1);
      const vol = (on ? 0.1 : 0) + speedNorm * 0.1 + throttle * 0.05;
      this.eng.g.gain.setTargetAtTime(vol, t, 0.12);
    },
    stopEngine: function () {
      if (!this.eng) return;
      try {
        this.eng.g.gain.setTargetAtTime(0, this.ctx.currentTime, 0.1);
        const e = this.eng;
        setTimeout(function () { try { e.o1.stop(); e.o2.stop(); e.trem.stop(); } catch (x) { } }, 300);
      } catch (e) { }
      this.eng = null;
    },
    startPump: function () {
      if (!this.ctx || this.pump) return;
      const ctx = this.ctx;
      const len = 2 * ctx.sampleRate;
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * 0.6;
      const src = ctx.createBufferSource();
      src.buffer = buf; src.loop = true;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass'; bp.frequency.value = 520; bp.Q.value = 0.8;
      const g = ctx.createGain(); g.gain.value = 0.0;
      src.connect(bp); bp.connect(g); g.connect(this.master);
      src.start();
      g.gain.setTargetAtTime(0.055, ctx.currentTime, 0.25);
      this.pump = { src: src, gain: g };
    },
    stopPump: function () {
      if (!this.pump || !this.ctx) return;
      const p = this.pump; this.pump = null;
      try {
        p.gain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.12);
        setTimeout(function () { try { p.src.stop(); } catch (e) { } }, 400);
      } catch (e) { }
    },
    blip: function (freq, dur, type) {
      if (!this.ctx || !this.enabled) return;
      const ctx = this.ctx;
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = type || 'sine';
      o.frequency.value = freq || 660;
      g.gain.value = 0.0001;
      o.connect(g); g.connect(this.master);
      const t = ctx.currentTime;
      g.gain.exponentialRampToValueAtTime(0.18, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + (dur || 0.18));
      o.start(t); o.stop(t + (dur || 0.2) + 0.02);
    },
    cash: function () {
      this.blip(880, 0.1, 'triangle');
      setTimeout(() => this.blip(1320, 0.14, 'triangle'), 90);
    },
    crank: function () {
      if (!this.ctx || !this.enabled) return;
      const ctx = this.ctx;
      const b = ctx.createBuffer(1, 4410, 44100);
      const d = b.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
      const s = ctx.createBufferSource();
      s.buffer = b;
      const g = ctx.createGain();
      g.gain.value = 0.25;
      const f = ctx.createBiquadFilter();
      f.type = 'bandpass'; f.frequency.value = 900;
      s.connect(f); f.connect(g); g.connect(this.master);
      s.start();
    }
  };

  /* ---------- كلام مصري ---------- */
  TK.Voice = {
    ready: false,
    arVoice: null,
    supported: typeof window !== 'undefined' && 'speechSynthesis' in window,
    init: function () {
      if (!this.supported) return;
      const self = this;
      const pick = function () {
        const vs = window.speechSynthesis.getVoices() || [];
        let best = null;
        for (let i = 0; i < vs.length; i++) {
          const v = vs[i];
          const l = (v.lang || '').toLowerCase();
          if (l.indexOf('ar') === 0) {
            if (l.indexOf('eg') > -1 || (v.name || '').toLowerCase().indexOf('egypt') > -1) { best = v; break; }
            if (!best) best = v;
          }
        }
        self.arVoice = best;
        self.ready = true;
      };
      pick();
      try { window.speechSynthesis.onvoiceschanged = pick; } catch (e) { }
    },
    say: function (text, onEnd) {
      if (!this.supported || !this.arVoice || !TK.Audio.enabled) { if (onEnd) setTimeout(onEnd, 900); return false; }
      try {
        window.speechSynthesis.cancel();
        const u = new SpeechSynthesisUtterance(text);
        u.voice = this.arVoice;
        u.lang = this.arVoice.lang || 'ar-EG';
        u.rate = 1.0;
        u.pitch = 0.95;
        if (onEnd) u.onend = onEnd;
        window.speechSynthesis.speak(u);
        return true;
      } catch (e) { if (onEnd) setTimeout(onEnd, 900); return false; }
    },
    stop: function () { try { window.speechSynthesis.cancel(); } catch (e) { } }
  };
})(window.TK);
