/*
 * InnerVRse sound mixer (Noisli-style).
 * 16 sounds you can layer and balance: recorded loops (CC0 / CC BY / public domain, see
 * assets/sounds/CREDITS.md) plus live-synthesised noise colours, underwater ambience and
 * a soft music pad that follows each world's chord. Loops are fetched only when switched on.
 */
(function () {
  var SOUNDS = [
    { id: 'rain', label: 'Rain', file: 'rain', icon: 'rain' },
    { id: 'thunder', label: 'Thunder', file: 'storm', icon: 'thunder' },
    { id: 'wind', label: 'Wind', file: 'wind', icon: 'wind' },
    { id: 'waves', label: 'Waves', file: 'waves', icon: 'waves' },
    { id: 'stream', label: 'Stream', file: 'stream', icon: 'drop' },
    { id: 'birds', label: 'Birds', file: 'birds', icon: 'bird' },
    { id: 'night', label: 'Night', file: 'summer-night', icon: 'moon' },
    { id: 'fire', label: 'Fireplace', file: 'fireplace', icon: 'flame' },
    { id: 'cafe', label: 'Coffee shop', file: 'coffee-shop', icon: 'cup' },
    { id: 'train', label: 'Train', file: 'train', icon: 'train' },
    { id: 'boat', label: 'Boat', file: 'boat', icon: 'boat' },
    { id: 'underwater', label: 'Underwater', synth: 'underwater', icon: 'bubbles' },
    { id: 'music', label: 'Music', synth: 'music', icon: 'note' },
    { id: 'white', label: 'White noise', synth: 'white', icon: 'noise' },
    { id: 'pink', label: 'Pink noise', synth: 'pink', icon: 'noise' },
    { id: 'brown', label: 'Brown noise', synth: 'brown', icon: 'noise' }
  ];

  function Mixer() {
    this.ctx = null; this.master = null; this.ch = {}; this.buffers = {}; this.loading = {};
    this.levels = {}; SOUNDS.forEach(function (s) { this.levels[s.id] = 0; }, this);
    this.chord = [110, 165, 220]; this.muted = false; this.volume = 0.9;
    this.onChange = null;
  }
  Mixer.SOUNDS = SOUNDS;

  Mixer.prototype.ensure = function () {
    if (!this.ctx) {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      var ctx = this.ctx = new AC();
      var comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 3;
      this.master = ctx.createGain(); this.master.gain.value = 0;
      this.master.connect(comp); comp.connect(ctx.destination);
      this.noise = { white: this.makeNoise('white'), pink: this.makeNoise('pink'), brown: this.makeNoise('brown') };
      var self = this;
      SOUNDS.forEach(function (s) { if (self.levels[s.id] > 0) self.start(s.id); });
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
    this.applyVolume(1.2);
    return true;
  };

  Mixer.prototype.makeNoise = function (type) {
    var ctx = this.ctx, len = ctx.sampleRate * 9, buf = ctx.createBuffer(2, len, ctx.sampleRate);
    for (var ch = 0; ch < 2; ch++) {
      var d = buf.getChannelData(ch), b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0, last = 0;
      for (var i = 0; i < len; i++) {
        var w = Math.random() * 2 - 1;
        if (type === 'white') d[i] = w * 0.25;
        else if (type === 'pink') {
          b0 = 0.99886 * b0 + w * 0.0555179; b1 = 0.99332 * b1 + w * 0.0750759; b2 = 0.969 * b2 + w * 0.153852;
          b3 = 0.8665 * b3 + w * 0.3104856; b4 = 0.55 * b4 + w * 0.5329522; b5 = -0.7616 * b5 - w * 0.016898;
          d[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.08; b6 = w * 0.115926;
        } else { last = (last + 0.02 * w) / 1.02; d[i] = last * 3.2; }
      }
      var f = 4096;
      for (var j = 0; j < f; j++) { var k = j / f; d[j] *= k; d[len - 1 - j] *= k; }
    }
    return buf;
  };

  Mixer.prototype.loop = function (buf, out, offset, trim) {
    var s = this.ctx.createBufferSource(); s.buffer = buf; s.loop = true;
    if (trim) { s.loopStart = 0.05; s.loopEnd = buf.duration - 0.06; }
    s.connect(out); s.start(this.ctx.currentTime, offset || 0); return s;
  };

  Mixer.prototype.load = function (file) {
    var self = this;
    if (this.buffers[file]) return Promise.resolve(this.buffers[file]);
    if (this.loading[file]) return this.loading[file];
    this.loading[file] = fetch('assets/sounds/' + file + '.mp3')
      .then(function (r) { return r.arrayBuffer(); })
      .then(function (ab) { return new Promise(function (res, rej) { self.ctx.decodeAudioData(ab, res, rej); }); })
      .then(function (b) { self.buffers[file] = b; return b; });
    return this.loading[file];
  };

  // Builds the node graph for one sound. Returns { gain, nodes, ready: Promise }.
  Mixer.prototype.build = function (s) {
    var ctx = this.ctx, g = ctx.createGain(), nodes = [], self = this;
    g.gain.value = 0; g.connect(this.master);
    var ch = { gain: g, nodes: nodes, ready: Promise.resolve() };
    function lfo(freq, depth, param) { var o = ctx.createOscillator(), og = ctx.createGain(); o.frequency.value = freq; og.gain.value = depth; o.connect(og); og.connect(param); o.start(); nodes.push(o); }
    if (s.file) {
      ch.ready = this.load(s.file).then(function (b) { if (ch.dead) return; nodes.push(self.loop(b, g, Math.random() * Math.max(0, b.duration - 2), true)); });
    } else if (s.synth === 'white' || s.synth === 'pink') {
      nodes.push(this.loop(this.noise[s.synth], g, Math.random() * 6));
    } else if (s.synth === 'brown') {
      var lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 900; lp.connect(g);
      nodes.push(this.loop(this.noise.brown, lp, Math.random() * 6));
    } else if (s.synth === 'underwater') {
      var u1 = ctx.createBiquadFilter(); u1.type = 'lowpass'; u1.frequency.value = 240; u1.Q.value = 1.5;
      var ug = ctx.createGain(); ug.gain.value = 0.9; u1.connect(ug); ug.connect(g);
      nodes.push(this.loop(this.noise.brown, u1, Math.random() * 6));
      lfo(0.06, 0.35, ug.gain); lfo(0.04, 80, u1.frequency);
      var bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 900; bp.Q.value = 3;
      var bg = ctx.createGain(); bg.gain.value = 0.03; bp.connect(bg); bg.connect(g);
      nodes.push(this.loop(this.noise.pink, bp, Math.random() * 6));
    } else if (s.synth === 'music') {
      var mlp = ctx.createBiquadFilter(); mlp.type = 'lowpass'; mlp.frequency.value = 900; mlp.Q.value = 0.3; mlp.connect(g);
      lfo(0.05, 350, mlp.frequency);
      this.chord.forEach(function (f, i) {
        [['sine', 1, 1], ['triangle', 1.004, 0.5]].forEach(function (sp) {
          var o = ctx.createOscillator(), og = ctx.createGain();
          o.type = sp[0]; o.frequency.value = f * sp[1]; og.gain.value = 0.045 * sp[2] * (i === 0 ? 1.3 : 1);
          o.connect(og); og.connect(mlp); o.start(); nodes.push(o);
          lfo(0.03 + i * 0.011, 0.025, og.gain);
        });
      });
    }
    return ch;
  };

  Mixer.prototype.start = function (id) {
    var s = SOUNDS.filter(function (x) { return x.id === id; })[0];
    if (!s || !this.ctx || this.ch[id]) return;
    var ch = this.ch[id] = this.build(s), self = this;
    ch.ready.then(function () { self.ramp(id, 1.5); if (self.onChange) self.onChange(); }, function () { delete self.ch[id]; });
  };

  Mixer.prototype.stop = function (id, fade) {
    var ch = this.ch[id]; if (!ch) return;
    delete this.ch[id]; ch.dead = true;
    var now = this.ctx.currentTime; fade = fade || 0.8;
    ch.gain.gain.cancelScheduledValues(now); ch.gain.gain.setValueAtTime(ch.gain.gain.value, now); ch.gain.gain.linearRampToValueAtTime(0, now + fade);
    setTimeout(function () { ch.nodes.forEach(function (n) { try { n.stop(); } catch (e) {} try { n.disconnect(); } catch (e) {} }); ch.gain.disconnect(); }, fade * 1000 + 300);
  };

  Mixer.prototype.ramp = function (id, t) {
    var ch = this.ch[id]; if (!ch || !this.ctx) return;
    var v = this.levels[id], now = this.ctx.currentTime;
    ch.gain.gain.cancelScheduledValues(now); ch.gain.gain.setValueAtTime(ch.gain.gain.value, now);
    ch.gain.gain.linearRampToValueAtTime(v * v * 1.3, now + (t || 0.25));
  };

  Mixer.prototype.isLoading = function (id) { var ch = this.ch[id], s = SOUNDS.filter(function (x) { return x.id === id; })[0]; return !!(ch && s && s.file && !this.buffers[s.file]); };

  Mixer.prototype.setLevel = function (id, v, t) {
    v = Math.max(0, Math.min(1, v)); this.levels[id] = v;
    if (!this.ctx) return;
    if (v > 0) { if (!this.ch[id]) this.start(id); else this.ramp(id, t); }
    else this.stop(id, t || 0.6);
  };

  Mixer.prototype.setMix = function (mix, t) { SOUNDS.forEach(function (s) { this.setLevel(s.id, mix[s.id] || 0, t || 2); }, this); };

  Mixer.prototype.setChord = function (chord) {
    var same = chord && this.chord && chord.join() === this.chord.join();
    this.chord = chord || this.chord;
    if (!same && this.ch.music && this.ctx) { this.stop('music', 2.5); this.start('music'); }
  };

  Mixer.prototype.preload = function (mix) {
    if (!this.ctx) return;
    SOUNDS.forEach(function (s) { if (s.file && mix[s.id] > 0) this.load(s.file); }, this);
  };

  Mixer.prototype.applyVolume = function (ramp) {
    if (!this.ctx) return;
    var now = this.ctx.currentTime, target = this.muted ? 0 : this.volume;
    this.master.gain.cancelScheduledValues(now); this.master.gain.setValueAtTime(this.master.gain.value, now);
    this.master.gain.linearRampToValueAtTime(target, now + (ramp || 0.4));
  };
  Mixer.prototype.setMuted = function (m) { this.muted = m; this.applyVolume(0.5); };

  Mixer.prototype.chime = function (freq, level) {
    if (!this.ctx || this.muted || this.ctx.state !== 'running') return;
    var ctx = this.ctx, t = ctx.currentTime;
    [[1, 1], [2.01, 0.25], [3.02, 0.08]].forEach(function (p) {
      var o = ctx.createOscillator(), g = ctx.createGain();
      o.frequency.value = freq * p[0];
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.06 * p[1] * (level || 1), t + 0.03);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 3.2);
      o.connect(g); g.connect(this.master); o.start(t); o.stop(t + 3.3);
    }, this);
  };
  Mixer.prototype.click = function () {
    if (!this.ctx || this.muted || this.ctx.state !== 'running') return;
    var ctx = this.ctx, t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain();
    o.frequency.setValueAtTime(880, t); o.frequency.exponentialRampToValueAtTime(1320, t + 0.05);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.035, t + 0.005); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
    o.connect(g); g.connect(this.master); o.start(t); o.stop(t + 0.15);
  };

  window.IVMixer = Mixer;
})();
