/* 请年假 — engine: canvas, input, audio, particles, assets */
(function () {
  'use strict';

  // ---------- error overlay ----------
  window.onerror = function (msg, src, line, col, err) {
    var box = document.getElementById('err');
    if (!box) {
      box = document.createElement('div');
      box.id = 'err';
      box.style.cssText = 'position:fixed;inset:auto 12px 12px 12px;z-index:9999;background:#2b0b0b;color:#ffd7d7;' +
        'font:12px/1.6 Consolas,monospace;padding:14px 18px;border-radius:12px;white-space:pre-wrap;max-height:44vh;overflow:auto';
      document.body.appendChild(box);
    }
    box.textContent += (msg + '  @' + (src || '').split('/').pop() + ':' + line + ':' + col + '\n');
    return false;
  };

  // ---------- utils ----------
  var U = window.U = {
    TAU: Math.PI * 2,
    clamp: function (v, a, b) { return v < a ? a : v > b ? b : v; },
    lerp: function (a, b, t) { return a + (b - a) * t; },
    damp: function (a, b, k, dt) { return U.lerp(a, b, 1 - Math.pow(0.001, k * dt)); },
    inv: function (a, b, v) { return (v - a) / (b - a); },
    rand: function (a, b) { if (b === undefined) { b = a || 1; a = 0; } return a + Math.random() * (b - a); },
    rint: function (a, b) { return Math.floor(a + Math.random() * (b - a + 1)); },
    pick: function (arr) { return arr[Math.floor(Math.random() * arr.length)]; },
    shuffle: function (arr) { var a = arr.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; },
    chance: function (p) { return Math.random() < p; },
    dist: function (x1, y1, x2, y2) { return Math.hypot(x2 - x1, y2 - y1); },
    easeOut: function (t) { return 1 - Math.pow(1 - t, 3); },
    easeIn: function (t) { return t * t * t; },
    easeInOut: function (t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; },
    easeBack: function (t) { var c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); },
    fmt: function (n) { return Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ','); },
    pad: function (n, w) { var s = '' + n; while (s.length < (w || 2)) s = '0' + s; return s; },
    angleTo: function (x1, y1, x2, y2) { return Math.atan2(y2 - y1, x2 - x1); },
    seeded: function (seed) {
      var s = seed >>> 0;
      return function () {
        s |= 0; s = s + 0x6D2B79F5 | 0;
        var t = Math.imul(s ^ s >>> 15, 1 | s);
        t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
        return ((t ^ t >>> 14) >>> 0) / 4294967296;
      };
    }
  };

  // ---------- graphics ----------
  var G = window.G = {
    cv: null, ctx: null, W: 1280, H: 720, dpr: 1, scale: 1, ox: 0, oy: 0,
    SANS: '"PingFang SC","Hiragino Sans GB","Microsoft YaHei","Noto Sans SC",system-ui,-apple-system,sans-serif',
    SERIF: '"Songti SC","STSong","Noto Serif SC",Georgia,"Times New Roman",serif',
    shakeAmt: 0, shakeT: 0, shakeDur: 0, time: 0,

    init: function (cv) {
      this.cv = cv; this.ctx = cv.getContext('2d');
      var self = this;
      window.addEventListener('resize', function () { self.resize(); });
      window.addEventListener('orientationchange', function () { setTimeout(function () { self.resize(); }, 260); });
      if (window.visualViewport) {
        window.visualViewport.addEventListener('resize', function () { self.resize(); });
        window.visualViewport.addEventListener('scroll', function () { self.resize(); });
      }
      document.addEventListener('fullscreenchange', function () { setTimeout(function () { self.resize(); }, 300); });
      document.addEventListener('webkitfullscreenchange', function () { setTimeout(function () { self.resize(); }, 300); });
      window.addEventListener('scroll', function () { if (window.scrollY) window.scrollTo(0, 0); }, { passive: true });
      this.resize();
    },
    vp: function () {
      var vv = window.visualViewport;
      if (vv && vv.width > 0) return { w: vv.width, h: vv.height, x: vv.offsetLeft || 0, y: vv.offsetTop || 0 };
      return { w: window.innerWidth, h: window.innerHeight, x: 0, y: 0 };
    },
    resize: function () {
      // 尺寸取“可视视口”；iOS 添加到主屏幕（standalone）时用整个窗口，避免底部留黑
      var v = this.vp();
      var standalone = (window.navigator.standalone === true) ||
        (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches);
      var w = Math.max(1, Math.round(standalone ? Math.max(window.innerWidth, v.w) : v.w));
      var h = Math.max(1, Math.round(standalone ? Math.max(window.innerHeight, v.h) : v.h));
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.cv.width = Math.floor(w * dpr); this.cv.height = Math.floor(h * dpr);
      this.cv.style.left = (standalone ? 0 : v.x) + 'px'; this.cv.style.top = (standalone ? 0 : v.y) + 'px';
      this.cv.style.width = w + 'px'; this.cv.style.height = h + 'px';
      var ui = document.getElementById('ui');
      if (ui) {
        ui.style.left = (standalone ? 0 : v.x) + 'px'; ui.style.top = (standalone ? 0 : v.y) + 'px';
        ui.style.width = w + 'px'; ui.style.height = h + 'px';
      }
      this.dpr = dpr; this.W = w; this.H = h;
      this.fontK = (w < 1100 || h < 520) ? 1.4 : 1;
      // 两套变换：UI 全屏铺满；游戏内容收进安全区（灵动岛 / 圆角 / home 条以内）
      var aspect = w / h;
      var sUI = (aspect >= 1.6) ? Math.max(w / 1280, h / 720) : Math.min(w / 1280, h / 720);
      var pl = document.getElementById('sp-l'), pr = document.getElementById('sp-r'), pb = document.getElementById('sp-b');
      this.safeL = pl ? pl.getBoundingClientRect().width : 0;
      this.safeR = pr ? pr.getBoundingClientRect().width : 0;
      this.safeB = pb ? pb.getBoundingClientRect().height : 0;
      var nm = /[?&]notch=(\d+)/.exec(location.search);
      if (nm) { this.safeL = this.safeR = parseInt(nm[1], 10) || 0; }
      var sw = Math.max(320, w - this.safeL - this.safeR);
      var sh = Math.max(240, h - this.safeB);
      var sGM = Math.max(sw / 1280, sh / 720);
      this._ui = { s: sUI, ox: (w - 1280 * sUI) / 2, oy: (h - 720 * sUI) / 2 };
      this._gm = { s: sGM, ox: this.safeL + (sw - 1280 * sGM) / 2, oy: (sh - 720 * sGM) / 2 };
      var sBG = Math.max(w / 1280, h / 720);
      this._bg = { s: sBG, ox: (w - 1280 * sBG) / 2, oy: (h - 720 * sBG) / 2 };
      this.applyMode();
      // 设计已经落在安全区内，HUD 不再额外平移
      this.insetL = 0; this.insetR = 0; this.insetB = 0;
      this.cover = aspect >= 1.6;
    },
    mode: 'ui',
    applyMode: function () {
      var m = (this.mode === 'game') ? this._gm : this._ui;
      if (!m) return;
      this.scale = m.s; this.ox = m.ox; this.oy = m.oy;
    },
    begin: function () {
      var c = this.ctx;
      c.setTransform(this.dpr * this.scale, 0, 0, this.dpr * this.scale, this.dpr * this.ox, this.dpr * this.oy);
      if (this.shakeT > 0) {
        var k = this.shakeT / this.shakeDur, a = this.shakeAmt * k * k;
        c.translate((Math.random() * 2 - 1) * a, (Math.random() * 2 - 1) * a);
      }
    },
    clear: function (col) {
      var c = this.ctx;
      c.save(); c.setTransform(1, 0, 0, 1, 0, 0);
      c.fillStyle = col || '#062b33';
      c.fillRect(0, 0, this.cv.width, this.cv.height); c.restore();
    },
    shake: function (a, d) { this.shakeAmt = a; this.shakeDur = d || .3; this.shakeT = this.shakeDur; },
    tick: function (dt) { if (this.shakeT > 0) this.shakeT -= dt; this.time += dt; },
    toWorld: function (cx, cy) {
      return { x: (cx - this.ox) / this.scale, y: (cy - this.oy) / this.scale };
    },
    rr: function (x, y, w, h, r) {
      var c = this.ctx; r = Math.min(r, w / 2, h / 2);
      c.beginPath();
      c.moveTo(x + r, y);
      c.arcTo(x + w, y, x + w, y + h, r);
      c.arcTo(x + w, y + h, x, y + h, r);
      c.arcTo(x, y + h, x, y, r);
      c.arcTo(x, y, x + w, y, r);
      c.closePath();
    },
    circle: function (x, y, r) { var c = this.ctx; c.beginPath(); c.arc(x, y, r, 0, U.TAU); },
    inRect: function (b, x, y) { return x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h; },
    button: function (x, y, w, h, label, o) {
      o = o || {};
      var c = this.ctx;
      c.save();
      G.rr(x, y, w, h, o.r || 12);
      c.fillStyle = o.bg || 'rgba(253,246,231,.94)'; c.fill();
      if (o.border !== false) { c.strokeStyle = o.border || 'rgba(20,52,58,.14)'; c.lineWidth = 1.4; c.stroke(); }
      G.text(label, x + w / 2, y + h / 2 + (o.size || 14) * .35, {
        size: o.size || 14, color: o.color || '#14343a', align: 'center', weight: o.weight || 500, ls: o.ls
      });
      c.restore();
    },
    ell: function (x, y, rx, ry, rot) { var c = this.ctx; c.beginPath(); c.ellipse(x, y, rx, ry, rot || 0, 0, U.TAU); },
    text: function (s, x, y, o) {
      o = o || {};
      var c = this.ctx; c.save();
      var size = (o.size || 16) * (this.fontK || 1), fam = o.serif ? this.SERIF : this.SANS;
      c.font = (o.weight || 400) + ' ' + size + 'px ' + fam;
      c.fillStyle = o.color || '#14343a';
      c.textAlign = o.align || 'left';
      c.textBaseline = o.base || 'alphabetic';
      c.globalAlpha = o.alpha === undefined ? 1 : o.alpha;
      try { if (o.ls) c.letterSpacing = o.ls + 'px'; } catch (e) {}
      if (o.stroke) { c.lineWidth = o.strokeW || 3; c.strokeStyle = o.stroke; c.lineJoin = 'round'; c.strokeText(s, x, y); }
      if (o.shadow) { c.shadowColor = o.shadow; c.shadowBlur = o.shadowBlur || 12; c.shadowOffsetY = o.shadowY || 2; }
      c.fillText(s, x, y);
      c.restore();
    },
    wrap: function (s, x, y, maxW, lh, o) {
      o = o || {};
      var c = this.ctx, size = (o.size || 16) * (this.fontK || 1);
      c.save(); c.font = (o.weight || 400) + ' ' + size + 'px ' + (o.serif ? this.SERIF : this.SANS);
      var lines = [], cur = '';
      for (var i = 0; i < s.length; i++) {
        var ch = s[i], test = cur + ch;
        if (ch === '\n') { lines.push(cur); cur = ''; continue; }
        if (c.measureText(test).width > maxW && cur) { lines.push(cur); cur = ch; }
        else cur = test;
      }
      if (cur) lines.push(cur);
      c.restore();
      for (var j = 0; j < lines.length; j++) this.text(lines[j], x, y + j * lh, o);
      return lines.length * lh;
    },
    imgCover: function (img, x, y, w, h, focusX, focusY) {
      if (!img || !img.width) return false;
      var c = this.ctx;
      var s = Math.max(w / img.width, h / img.height);
      var sw = w / s, sh = h / s;
      var sx = (img.width - sw) * (focusX === undefined ? .5 : focusX);
      var sy = (img.height - sh) * (focusY === undefined ? .5 : focusY);
      c.drawImage(img, sx, sy, sw, sh, x, y, w, h);
      return true;
    },
    imgCoverFill: function (img, focusX, focusY) {
      if (!img) return;
      this.imgCover(img, 0, 0, 1280, 720, focusX, focusY);
    },
    vignette: function (strength) {
      var c = this.ctx, g = c.createRadialGradient(640, 360, 220, 640, 360, 1150);
      g.addColorStop(0, 'rgba(0,0,0,0)');
      g.addColorStop(1, 'rgba(2,20,26,' + (strength || .5) + ')');
      c.fillStyle = g; c.fillRect(-600, -300, 2480, 1320);
    },
    scrimTop: function (a, h) {
      var c = this.ctx, g = c.createLinearGradient(0, 0, 0, h || 160);
      g.addColorStop(0, 'rgba(4,26,32,' + a + ')');
      g.addColorStop(1, 'rgba(4,26,32,0)');
      c.fillStyle = g; c.fillRect(-600, -300, 2480, (h || 160) + 300);
    },
    scrimBot: function (a, h) {
      var c = this.ctx, g = c.createLinearGradient(0, 720 - (h || 110), 0, 720);
      g.addColorStop(0, 'rgba(4,26,32,0)');
      g.addColorStop(1, 'rgba(4,26,32,' + a + ')');
      c.fillStyle = g; c.fillRect(-600, 720 - (h || 110), 2480, (h || 110) + 300);
    },
    grain: function (alpha) {
      // cheap moving grain: a few translucent speckles is enough at 60fps
      var c = this.ctx; c.save();
      c.globalAlpha = alpha || .03; c.fillStyle = '#ffffff';
      for (var i = 0; i < 34; i++) c.fillRect(Math.random() * 1280, Math.random() * 720, 2, 2);
      c.restore();
    }
  };

  // ---------- input ----------
  var Input = window.Input = {
    x: 0, y: 0, down: false, tapped: false, keys: {}, any: false,
    init: function () {
      var self = this;
      function pos(e) {
        var p = G.toWorld(e.clientX, e.clientY); self.x = p.x; self.y = p.y;
      }
      var cv = G.cv;
      cv.addEventListener('pointerdown', function (e) {
        e.preventDefault(); pos(e); self.down = true; self.tapped = true; self.any = true;
        if (self.onDown) self.onDown(self.x, self.y, e);
        window.A && A.init && A.init();
      }, { passive: false });
      cv.addEventListener('pointermove', function (e) {
        if (e.pointerType === 'mouse' || self.down) { pos(e); if (self.onMove) self.onMove(self.x, self.y, e); }
      });
      window.addEventListener('pointerup', function (e) {
        self.down = false;
        if (self.onUp) { var p = G.toWorld(e.clientX, e.clientY); self.onUp(p.x, p.y); }
      });
      cv.addEventListener('pointercancel', function () { self.down = false; if (self.onUp) self.onUp(self.x, self.y); });
      window.addEventListener('keydown', function (e) {
        self.keys[e.key.toLowerCase()] = true; self.any = true;
        if (self.onKey) self.onKey(e.key.toLowerCase(), e);
        if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].indexOf(e.key.toLowerCase()) >= 0) e.preventDefault();
      });
      window.addEventListener('keyup', function (e) { self.keys[e.key.toLowerCase()] = false; });
    },
    reset: function () { this.onDown = this.onMove = this.onUp = this.onKey = null; this.keys = {}; this.down = false; },
    key: function (k) { return !!this.keys[k]; }
  };

  // ---------- audio ----------
  var A = window.A = {
    ctx: null, master: null, musicBus: null, sfxBus: null, ready: false, muted: false,
    track: null, step: 0, nextT: 0, timer: null, noiseBuf: null,

    init: function () {
      if (this.ctx) { this.resume(); return; }
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      try { this.ctx = new AC(); } catch (e) { return; }
      this.master = this.ctx.createGain(); this.master.gain.value = this.muted ? 0 : .85; this.master.connect(this.ctx.destination);
      this.musicBus = this.ctx.createGain(); this.musicBus.gain.value = .17; this.musicBus.connect(this.master);
      this.sfxBus = this.ctx.createGain(); this.sfxBus.gain.value = .55; this.sfxBus.connect(this.master);
      var len = Math.floor(this.ctx.sampleRate * 1.6), buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate), d = buf.getChannelData(0);
      for (var i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      this.noiseBuf = buf;
      this.ready = true;
      this._sched = setInterval(this.schedule.bind(this), 25);
      if (this._want) { var w = this._want; this._want = null; this.music(w); }
    },
    resume: function () { if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume(); },
    setMuted: function (m) {
      this.muted = m;
      if (this.master) this.master.gain.setTargetAtTime(m ? 0 : .85, this.ctx.currentTime, .05);
    },
    tone: function (f, dur, type, vol, when, dest, slide) {
      if (!this.ready || this.ctx.state !== 'running') return;
      var c = this.ctx, t = when || c.currentTime;
      var o = c.createOscillator(), g = c.createGain();
      o.type = type || 'sine'; o.frequency.setValueAtTime(f, t);
      if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(25, slide), t + dur);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(vol === undefined ? .2 : vol, t + Math.min(.014, dur * .25));
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(dest || this.sfxBus);
      o.start(t); o.stop(t + dur + .03);
    },
    noise: function (dur, vol, ftype, freq, when, dest, q) {
      if (!this.ready || this.ctx.state !== 'running') return;
      var c = this.ctx, t = when || c.currentTime;
      var s = c.createBufferSource(); s.buffer = this.noiseBuf;
      var f = c.createBiquadFilter(); f.type = ftype || 'highpass'; f.frequency.value = freq || 1200; f.Q.value = q || 1;
      var g = c.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(vol === undefined ? .2 : vol, t + .006);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      s.connect(f); f.connect(g); g.connect(dest || this.sfxBus);
      s.start(t); s.stop(t + dur + .02);
    },
    sfx: function (name) {
      if (!this.ready || this.muted) return;
      var t = this.ctx.currentTime;
      switch (name) {
        case 'click': this.tone(700, .06, 'sine', .12); break;
        case 'pop': this.tone(880, .1, 'sine', .18, t, null, 460); break;
        case 'perfect': this.tone(1046, .18, 'triangle', .18); this.tone(1568, .22, 'sine', .12, t + .05); break;
        case 'good': this.tone(760, .12, 'sine', .14); break;
        case 'miss': this.tone(200, .16, 'sawtooth', .09, t, null, 120); break;
        case 'chime': [1046, 1318, 1568].forEach(function (f, i) { A.tone(f, .5, 'sine', .07, t + i * .07); }); break;
        case 'star': [784, 988, 1175, 1568].forEach(function (f, i) { A.tone(f, .45, 'triangle', .1, t + i * .09); }); break;
        case 'splash': this.noise(.32, .22, 'lowpass', 1800); this.tone(220, .18, 'sine', .1, t, null, 90); break;
        case 'splashBig': this.noise(.6, .3, 'bandpass', 900, t, null, .8); this.tone(150, .4, 'sine', .14, t, null, 60); break;
        case 'camera': this.noise(.05, .28, 'highpass', 2500); this.tone(1400, .05, 'square', .05, t + .02); break;
        case 'whoosh': this.noise(.35, .12, 'bandpass', 700, t, null, .6); break;
        case 'coin': this.tone(1318, .08, 'square', .07); this.tone(1760, .12, 'square', .06, t + .05); break;
        case 'tick': this.noise(.03, .1, 'highpass', 3000); break;
        case 'snap': this.noise(.12, .25, 'highpass', 1800); this.tone(120, .1, 'sawtooth', .08); break;
        case 'fire': this.noise(.5, .12, 'lowpass', 500); break;
        case 'drum': this.tone(150, .22, 'sine', .55, t, null, 48); this.noise(.06, .22, 'lowpass', 420); break;
        case 'spark': this.tone(1568, .09, 'triangle', .14); this.tone(2093, .06, 'sine', .06, t + .01); break;
        case 'bubble': this.tone(420, .09, 'sine', .07, t, null, 700); break;
        case 'bell': this.tone(880, .8, 'sine', .1); this.tone(1320, .6, 'sine', .05, t + .01); break;
      }
    },
    music: function (name) {
      if (!this.ready) { this._want = name; return; }
      if (this.track === name) return;
      this.track = name; this.step = 0; this.nextT = this.ctx.currentTime + .12;
    },
    schedule: function () {
      if (!this.ready || !this.track) return;
      var tr = TRACKS[this.track]; if (!tr) return;
      var sd = 60 / tr.bpm / 2;
      var guard = 0;
      while (this.nextT < this.ctx.currentTime + .2 && guard++ < 32) {
        try { tr.play(this.step, this.nextT, sd); } catch (e) {}
        this.step++; this.nextT += sd;
      }
    }
  };

  var SCALE = [0, 2, 4, 7, 9, 12, 14, 16];
  function nfreq(root, semi) { return root * Math.pow(2, semi / 12); }

  var TRACKS = {
    island: {
      bpm: 76, play: function (i, t, sd) {
        var bar = Math.floor(i / 8) % 4;
        var chords = [[0, 4, 7, 11], [-3, 0, 4, 7], [-7, -3, 0, 4], [-5, -1, 2, 7]];
        if (i % 8 === 0) {
          chords[bar].forEach(function (s, k) {
            A.tone(nfreq(130.81, s + 12), sd * 7.6, 'sine', .055 - k * .006, t, A.musicBus);
          });
        }
        if (i % 2 === 0 && U.chance(.5)) {
          var n = U.pick(SCALE) + (bar % 2 ? 12 : 0);
          A.tone(nfreq(523.25, n), .6, 'triangle', .045, t, A.musicBus);
        }
      }
    },
    bar: {
      bpm: 94, play: function (i, t, sd) {
        var b = i % 8;
        if (b === 0 || b === 4) A.tone(98, .22, 'sine', .12, t, A.musicBus, 60);
        if (b === 2 || b === 6) A.noise(.08, .04, 'highpass', 4200, t, A.musicBus);
        if (b === 0 || b === 3 || b === 6) {
          var root = [110, 110, 98, 87.3][Math.floor(i / 8) % 4];
          A.tone(root, .3, 'triangle', .07, t, A.musicBus);
        }
        if (i % 4 === 2) A.tone(nfreq(440, U.pick([7, 9, 12, 14])), .5, 'sine', .035, t, A.musicBus);
      }
    },
    night: {
      bpm: 62, play: function (i, t, sd) {
        if (i % 8 === 0) {
          [0, 7, 12, 16].forEach(function (s, k) { A.tone(nfreq(110, s), sd * 7.8, 'sine', .05 - k * .007, t, A.musicBus); });
        }
        if (i % 16 === 6 && U.chance(.5)) A.tone(nfreq(880, U.pick([12, 14, 16, 19])), 1.4, 'sine', .035, t, A.musicBus);
      }
    },
    bonfire: {
      bpm: 104, play: function (i, t, sd) {
        var b = i % 8, bar = Math.floor(i / 8) % 4;
        // 低音鼓：每小节第 1、3 拍
        if (b === 0 || b === 4) A.tone(96, .26, 'sine', .42, t, A.musicBus, 52);
        // 军鼓 / 沙锤
        if (b === 2 || b === 6) A.noise(.09, .15, 'bandpass', 1900, t, A.musicBus, .8);
        if (b % 2 === 1) A.noise(.035, .06, 'highpass', 5200, t, A.musicBus);
        // 贝斯线
        var roots = [65.41, 98.0, 110.0, 87.31];
        if (b === 0) A.tone(roots[bar], .55, 'triangle', .22, t, A.musicBus);
        if (b === 3) A.tone(roots[bar], .16, 'triangle', .11, t, A.musicBus);
        // 和弦垫
        var chords = [[0, 4, 7], [7, 11, 14], [-3, 0, 4], [-5, -1, 2]];
        if (b === 0) {
          chords[bar].forEach(function (s, k) {
            A.tone(nfreq(261.63, s), sd * 7.6, 'sine', .055 - k * .008, t, A.musicBus);
          });
        }
        // 旋律：C 大调五声，4 小节循环
        var MEL = [
          [0, 4], [2, 7], [3, 9], [4, 7], [6, 4],
          [8, 2], [10, 4], [11, 7], [12, 9], [14, 7],
          [16, 0], [18, 2], [19, 4], [20, 7], [22, 9], [23, 7],
          [24, 4], [26, 2], [27, 0], [28, 2], [30, 4]
        ];
        var step = i % 32;
        for (var m = 0; m < MEL.length; m++) {
          if (MEL[m][0] === step) {
            A.tone(nfreq(523.25, MEL[m][1]), .36, 'triangle', .16, t, A.musicBus);
            if (MEL[m][1] >= 7) A.tone(nfreq(523.25, MEL[m][1] + 12), .18, 'sine', .04, t, A.musicBus);
          }
        }
      }
    },
    office: {
      bpm: 54, play: function (i, t, sd) {
        if (i % 16 === 0) {
          A.tone(55, sd * 15, 'sine', .06, t, A.musicBus);
          A.tone(82.4, sd * 15, 'sine', .03, t, A.musicBus);
        }
        if (i % 16 === 8 && U.chance(.4)) A.tone(1200, .08, 'square', .012, t, A.musicBus);
      }
    }
  };

  // ---------- particles ----------
  var FX = window.FX = {
    list: [],
    clear: function () { this.list.length = 0; },
    add: function (o) {
      this.list.push({
        x: o.x, y: o.y, vx: o.vx || 0, vy: o.vy || 0, life: o.life || 1, max: o.life || 1,
        size: o.size || 3, color: o.color || '#fff', grav: o.grav || 0, drag: o.drag === undefined ? .98 : o.drag,
        shape: o.shape || 'circle', rot: o.rot || 0, vr: o.vr || 0, alpha: o.alpha === undefined ? 1 : o.alpha,
        grow: o.grow || 0
      });
    },
    burst: function (x, y, n, o) {
      o = o || {};
      for (var i = 0; i < n; i++) {
        var a = o.angle === undefined ? U.rand(0, U.TAU) : o.angle + U.rand(-(o.spread || .6), o.spread || .6);
        var sp = U.rand(o.min || 30, o.max || 200);
        this.add({
          x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
          life: U.rand(o.lifeMin || .4, o.lifeMax || 1.1), size: U.rand(o.sizeMin || 1.5, o.sizeMax || 4),
          color: o.colors ? U.pick(o.colors) : (o.color || '#ffd27a'),
          grav: o.grav === undefined ? 120 : o.grav, drag: o.drag === undefined ? .96 : o.drag,
          shape: o.shape || 'circle', grow: o.grow || 0
        });
      }
    },
    update: function (dt) {
      var l = this.list;
      for (var i = l.length - 1; i >= 0; i--) {
        var p = l[i];
        p.life -= dt;
        if (p.life <= 0) { l.splice(i, 1); continue; }
        p.vy += p.grav * dt;
        p.vx *= Math.pow(p.drag, dt * 60); p.vy *= Math.pow(p.drag, dt * 60);
        p.x += p.vx * dt; p.y += p.vy * dt;
        p.rot += p.vr * dt;
        p.size += p.grow * dt;
      }
    },
    draw: function () {
      var c = G.ctx, l = this.list;
      for (var i = 0; i < l.length; i++) {
        var p = l[i], k = U.clamp(p.life / p.max, 0, 1);
        c.save(); c.globalAlpha = k * p.alpha;
        c.translate(p.x, p.y); c.rotate(p.rot);
        c.fillStyle = p.color;
        if (p.shape === 'rect') c.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * .7);
        else if (p.shape === 'ring') { c.strokeStyle = p.color; c.lineWidth = Math.max(1, p.size * .3); c.beginPath(); c.arc(0, 0, p.size, 0, U.TAU); c.stroke(); }
        else { c.beginPath(); c.arc(0, 0, p.size, 0, U.TAU); c.fill(); }
        c.restore();
      }
    }
  };

  // ---------- assets ----------
  var IMG = window.IMG = {};
  var ASSET_LIST = [
    ['title', 'assets/s/title.jpg'], ['map', 'assets/s/map.jpg'], ['bar', 'assets/s/bg-bar.jpg'],
    ['fishing', 'assets/s/bg-fishing.jpg'], ['snorkel', 'assets/s/bg-snorkel.jpg'], ['kayak', 'assets/s/bg-kayak.jpg'],
    ['dolphin', 'assets/s/bg-dolphin.jpg'], ['bonfire', 'assets/s/bg-bonfire.jpg'], ['rest', 'assets/s/bg-rest.jpg'],
    ['island', 'assets/s/bg-island.jpg'], ['bbq', 'assets/s/bg-bbq.jpg'],
    ['office', 'assets/s/bg-office.jpg'], ['villa', 'assets/s/villa.jpg'], ['seaplane', 'assets/s/seaplane.jpg'],
    ['guest-eu', 'assets/s/guest-eu.jpg'], ['guest-jp', 'assets/s/guest-jp.jpg'], ['guest-it', 'assets/s/guest-it.jpg'],
    ['guest-br', 'assets/s/guest-br.jpg'], ['guest-gb', 'assets/s/guest-gb.jpg'], ['staff-bar', 'assets/s/staff-bar.jpg']
  ];

  window.loadAssets = function (onProgress) {
    return new Promise(function (resolve) {
      var total = ASSET_LIST.length, n = 0, done = false;
      function step() {
        n++; onProgress && onProgress(n / total);
        if (n >= total && !done) { done = true; resolve({ loaded: n, total: total }); }
      }
      ASSET_LIST.forEach(function (it) {
        var im = new Image();
        var tries = 0;
        im.onload = step;
        im.onerror = function () {
          // 首次失败很可能是缓存里存了一张坏的响应，换一个参数再试一次
          if (tries++ < 1) { im.src = it[1] + (it[1].indexOf('?') >= 0 ? '&' : '?') + 'r=' + tries; return; }
          step();
        };
        im.src = it[1];
        IMG[it[0]] = im;
      });
      setTimeout(function () { if (!done) { done = true; resolve({ loaded: n, total: total }); } }, 25000);
    });
  };
})();
