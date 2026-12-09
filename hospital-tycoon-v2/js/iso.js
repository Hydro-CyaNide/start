/* =========================================================
   仁心与 KPI — 等距院区渲染 v2
   ========================================================= */
(function (global) {
  'use strict';

  const TW = 56, TH = 36, HW = TW / 2, HH = TH / 2;
  const MAP = 10;
  const H = 32;

  const ROADS = [
    { axis: 'x', at: 2.5 }, { axis: 'x', at: 5.6 }, { axis: 'x', at: 8.5 },
    { axis: 'y', at: 2.5 }, { axis: 'y', at: 5.5 }
  ];

  const PAL = {
    outpatient:  { roof: '#FFFFFF', right: '#E9E4D6', left: '#D0C9B7', glass: '#6C9FCE', accent: '#F08A3C' },
    inpatient:   { roof: '#FFFFFF', right: '#E9E4D6', left: '#D0C9B7', glass: '#5E93C9', accent: '#F08A3C' },
    inpatient2:  { roof: '#FFFFFF', right: '#E9E4D6', left: '#D0C9B7', glass: '#6FA3D3', accent: '#F08A3C' },
    emergency:   { roof: '#FFF8F5', right: '#F0DDD6', left: '#DCC4BA', glass: '#C96A5A', accent: '#D64545' },
    medtech:     { roof: '#FAFCFE', right: '#DFE7ED', left: '#C7D1D9', glass: '#7FA7C4', accent: '#2E6FD9' },
    surgery:     { roof: '#F8FDFA', right: '#DDEDE4', left: '#C4D8CC', glass: '#6FAE93', accent: '#3FA66A' },
    icu:         { roof: '#F8FBFE', right: '#DCE7F2', left: '#C3D1E1', glass: '#6C93C4', accent: '#2E6FD9' },
    admin:       { roof: '#FDFAF0', right: '#E9E2CE', left: '#D4C9AF', glass: '#9AA86B', accent: '#C9A227' },
    research:    { roof: '#FBFBFE', right: '#E1E1EC', left: '#C9C9D8', glass: '#7C86B8', accent: '#6B7FD1' },
    maternal:    { roof: '#FFF9FC', right: '#EFDEE7', left: '#DBC4D1', glass: '#C77FA8', accent: '#C46A8C' },
    cancer:      { roof: '#FCFAFF', right: '#E4DEF0', left: '#CFC6DF', glass: '#8B7BC4', accent: '#6B7FD1' },
    rehab:       { roof: '#F9FDFB', right: '#DEEDE5', left: '#C6D9CD', glass: '#5FAFA0', accent: '#3FA66A' },
    international: { roof: '#FFFCF4', right: '#EBE1CC', left: '#D6C8AC', glass: '#C9A227', accent: '#F08A3C' },
    daycare: { roof: '#FFF8F0', right: '#F0E6D8', left: '#DCCFB8', glass: '#E0A458', accent: '#F08A3C' },
    crc: { roof: '#F8F6FF', right: '#E2DEF0', left: '#C9C3DE', glass: '#8B7BC4', accent: '#6B7FD1' },
    helipad: { roof: '#F5F7FA', right: '#DDE3EA', left: '#C5CDD8', glass: '#7A8A9E', accent: '#2E6FD9' }
  };

  const NAVY = 'rgba(27,42,65,';

  const Iso = {
    canvas: null, ctx: null, dpr: 1, cssW: 0, cssH: 0,
    scale: 1, ox: 0, oy: 0, state: null, spots: [], people: [],
    tick: 0, raf: null, onPick: null, ready: false, ro: null,

    init(canvas, state) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.state = state;
      this.spots = [];
      this.people = [];
      this.bind();
      this.resize();
      this.spawnPeople();
      if (global.ResizeObserver) {
        this.ro = new ResizeObserver(() => this.resize());
        this.ro.observe(canvas);
      }
      this.loop();
    },

    setState(s) { this.state = s; this._staticDirty = true; },

    bind() {
      const c = this.canvas;
      const pick = (ev) => {
        const r = c.getBoundingClientRect();
        if (!r.width) return;
        const x = (ev.clientX - r.left) * (this.cssW / r.width);
        const y = (ev.clientY - r.top) * (this.cssH / r.height);
        const hit = this.hit(x, y);
        if (hit && this.onPick) this.onPick(hit);
      };
      c.addEventListener('pointerdown', (e) => { c._down = { x: e.clientX, y: e.clientY }; });
      c.addEventListener('pointerup', (e) => {
        if (!c._down) return;
        const dx = e.clientX - c._down.x, dy = e.clientY - c._down.y;
        c._down = null;
        if (Math.hypot(dx, dy) < 12) pick(e);
      });
    },

    resize() {
      const c = this.canvas;
      if (!c) return;
      const r = c.getBoundingClientRect();
      if (r.width < 40 || r.height < 40) return;
      if (this.ready && Math.abs(r.width - this.cssW) < 1 && Math.abs(r.height - this.cssH) < 1) {
        this.draw(); return;
      }
      this.dpr = Math.min(2, global.devicePixelRatio || 1);
      this.cssW = r.width; this.cssH = r.height;
      c.width = Math.round(r.width * this.dpr);
      c.height = Math.round(r.height * this.dpr);
      const sceneW = (MAP + MAP) * HW;
      const sceneH = (MAP + MAP) * HH;
      const pad = 8;
      const maxH = 3.6 * H;
      const k = r.width > 520 ? 1.45 : 1.22;
      this.scale = Math.min((r.width - pad) / sceneW * k, (r.height - 120) / (sceneH + maxH + 40));
      this.ox = r.width / 2;
      const mapH = sceneH * this.scale;
      const bh = maxH * this.scale;
      this.oy = Math.max(bh + 8, (r.height - 90 - (mapH + bh)) / 2 + bh - 38);
      this.ready = true;
      this._staticDirty = true;
      this.draw();
    },

    iso(gx, gy) {
      return { x: this.ox + (gx - gy) * HW * this.scale, y: this.oy + (gx + gy) * HH * this.scale };
    },
    up(p, h) { return { x: p.x, y: p.y - h }; },

    spawnPeople() {
      this.people = [];
      for (let i = 0; i < 30; i++) this.people.push(this.newPerson());
    },
    newPerson() {
      const palette = ['#2E6FD9', '#F08A3C', '#3FA66A', '#D64545', '#8A94A6', '#C9A227', '#6B7FD1'];
      const road = ROADS[Math.floor(Math.random() * ROADS.length)];
      return {
        road, t: Math.random(), dir: Math.random() < 0.5 ? 1 : -1,
        sp: 0.0014 + Math.random() * 0.0014, ph: Math.random() * 6.28,
        c: palette[Math.floor(Math.random() * palette.length)]
      };
    },
    personPos(p) {
      const r = p.road;
      const t = p.t;
      if (r.axis === 'x') return { x: t * MAP, y: r.at };
      return { x: r.at, y: t * MAP };
    },
    updatePeople(dt) {
      const k = (dt || 16.7) / 16.7;
      this.people.forEach(p => {
        p.t += p.sp * p.dir * k;
        if (p.t > 1.02) { p.t = 1.02; p.dir = -1; }
        if (p.t < -0.02) { p.t = -0.02; p.dir = 1; }
        p.ph += 0.18 * k;
      });
    },

    hit(x, y) {
      for (let i = this.spots.length - 1; i >= 0; i--) {
        const s = this.spots[i];
        if (x >= s.x0 && x <= s.x1 && y >= s.y0 && y <= s.y1) return s;
      }
      return null;
    },

    loop() {
      const step = (ts) => {
        try {
          if (!this._last) this._last = ts;
          const dt = Math.min(64, ts - this._last) || 16.7;
          this._last = ts;
          this.tick++;
          this.updatePeople(dt);
          this.draw();
        } catch (e) { }
        this.raf = requestAnimationFrame(step);
      };
      if (!this.raf) this.raf = requestAnimationFrame(step);
      document.addEventListener('visibilitychange', () => {
        if (document.hidden) return;
        this._last = 0;
        if (!this.raf) { this.raf = requestAnimationFrame(step); }
      });
    },

    /* ---------------- 主绘制 ---------------- */
    draw() {
      const ctx = this.ctx;
      if (!ctx || !this.state) return;
      if (this._staticDirty || !this._off0) this.rebuildStatic();
      ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      ctx.clearRect(0, 0, this.cssW, this.cssH);
      if (this._off0) ctx.drawImage(this._off0, 0, 0, this.cssW, this.cssH);
      if (this._off1) ctx.drawImage(this._off1, 0, 0, this.cssW, this.cssH);
      const people = this.people.map(p => { const pos = this.personPos(p); return { d: pos.x + pos.y, p, pos }; });
      people.sort((a, b) => a.d - b.d);
      people.forEach(it => this.drawPerson(it.pos, it.p));
      [[0.4, 0.4], [1.4, 1.2], [9.5, 0.5], [0.5, 9.5], [2.6, 9.4], [5.6, 9.4], [0.6, 6.4]].forEach(t => this.drawTree(t[0], t[1]));
      if (this._off4) ctx.drawImage(this._off4, 0, 0, this.cssW, this.cssH);
    },

    rebuildStatic() {
      const mk = (key) => {
        let cv = this[key] || (this[key] = document.createElement('canvas'));
        cv.width = Math.round(this.cssW * this.dpr);
        cv.height = Math.round(this.cssH * this.dpr);
        return cv;
      };
      const c0 = mk('_off0'), c1 = mk('_off1'), c4 = mk('_off4');
      const real = this.ctx;
      const prep = (cv) => { this.ctx = cv.getContext('2d'); this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0); this.ctx.clearRect(0, 0, this.cssW, this.cssH); return this.ctx; };
      const s = this.state;
      const list = (global.HK_DATA.BUILDINGS || []).slice().sort((a, b) => (a.gx + a.gy + a.w + a.d) - (b.gx + b.gy + b.w + b.d));
      prep(c0);
      this.drawGround();
      this.drawRoads();
      prep(c1);
      this.spots = [];
      list.forEach(b => this.drawBuilding(b, !!s.buildings[b.id], 'base'));
      prep(c4);
      list.forEach(b => this.drawBuilding(b, !!s.buildings[b.id], 'top'));
      this.ctx = real;
      this._staticDirty = false;
    },

    /* ---------------- 地面 ---------------- */
    drawGround() {
      const ctx = this.ctx, s = this.scale;
      const c0 = this.iso(0, 0), c1 = this.iso(MAP, 0), c2 = this.iso(MAP, MAP), c3 = this.iso(0, MAP);
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(c0.x, c0.y); ctx.lineTo(c1.x, c1.y); ctx.lineTo(c2.x, c2.y); ctx.lineTo(c3.x, c3.y);
      ctx.closePath();
      ctx.fillStyle = '#E4DFD1';
      ctx.fill();

      // 铺装方格
      ctx.strokeStyle = 'rgba(27,42,65,.055)';
      ctx.lineWidth = 1;
      for (let i = 1; i < MAP; i++) {
        const a = this.iso(i, 0), b = this.iso(i, MAP);
        const c = this.iso(0, i), d = this.iso(MAP, i);
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(c.x, c.y); ctx.lineTo(d.x, d.y); ctx.stroke();
      }
      ctx.restore();
    },

    drawRoads() {
      const ctx = this.ctx, s = this.scale;
      ROADS.forEach(road => {
        const w = 0.72;
        let p1, p2, p3, p4;
        if (road.axis === 'x') {
          p1 = this.iso(-0.4, road.at - w / 2); p2 = this.iso(MAP + 0.4, road.at - w / 2);
          p3 = this.iso(MAP + 0.4, road.at + w / 2); p4 = this.iso(-0.4, road.at + w / 2);
        } else {
          p1 = this.iso(road.at - w / 2, -0.4); p2 = this.iso(road.at + w / 2, -0.4);
          p3 = this.iso(road.at + w / 2, MAP + 0.4); p4 = this.iso(road.at - w / 2, MAP + 0.4);
        }
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.lineTo(p3.x, p3.y); ctx.lineTo(p4.x, p4.y);
        ctx.closePath();
        ctx.fillStyle = '#D9D4C6';
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,.5)';
        ctx.lineWidth = 1 * s;
        ctx.stroke();
        ctx.restore();
      });
      // 斑马线
      ctx.save();
      ctx.strokeStyle = 'rgba(255,255,255,.75)';
      ctx.lineWidth = 1.6 * s;
      for (let i = 0; i < 4; i++) {
        const a = this.iso(4.3 + i * 0.32, 1.7), b = this.iso(4.3 + i * 0.32, 2.3);
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
      }
      ctx.restore();
    },

    /* ---------------- 建筑 ---------------- */
    drawBuilding(b, built, mode) {
      const ctx = this.ctx, s = this.scale;
      const isTop = mode === 'top', isBase = mode === 'base';
      const pal = PAL[b.id] || PAL.admin;
      const h = b.h * H * s;
      const inset = 0.08;
      const gx0 = b.gx + inset, gy0 = b.gy + inset, gw = b.w - inset * 2, gd = b.d - inset * 2;
      const A = this.iso(gx0, gy0), B = this.iso(gx0 + gw, gy0);
      const C = this.iso(gx0 + gw, gy0 + gd), D = this.iso(gx0, gy0 + gd);
      const A2 = this.up(A, h), B2 = this.up(B, h), C2 = this.up(C, h), D2 = this.up(D, h);
      const baseH = 4 * s;

      if (!built) {
        if (isTop) return;
        ctx.save();
        ctx.globalAlpha = 0.5;
        this.quad(A, B, C, D, 'rgba(244,241,234,.5)', 'rgba(27,42,65,.16)', true);
        ctx.restore();
        const cx = (A.x + C.x) / 2, cy = (A.y + C.y) / 2;
        ctx.save();
        ctx.fillStyle = 'rgba(27,42,65,.24)';
        ctx.font = '600 ' + (18 * s) + 'px "Microsoft YaHei", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('+', cx, cy + 6 * s);
        ctx.restore();
        this.spots.push({ id: b.id, built: false, b, x0: Math.min(A.x, B.x, C.x, D.x) - 5, x1: Math.max(A.x, B.x, C.x, D.x) + 5, y0: Math.min(A.y, B.y, C.y, D.y) - 5, y1: Math.max(A.y, B.y, C.y, D.y) + 5 });
        return;
      }

      if (isBase) {
        // 层1：投影 + 基座 + 入口
        ctx.save();
        ctx.fillStyle = 'rgba(27,42,65,.10)';
        ctx.beginPath();
        const off = 9 * s;
        ctx.moveTo(A.x + off, A.y + off * 0.5); ctx.lineTo(B.x + off, B.y + off * 0.5);
        ctx.lineTo(C.x + off, C.y + off * 0.5); ctx.lineTo(D.x + off, D.y + off * 0.5);
        ctx.closePath(); ctx.fill();
        ctx.restore();
        this.quad(D, C, this.up(C, baseH), this.up(D, baseH), '#C9C2B1', 'rgba(27,42,65,.12)');
        this.quad(B, C, this.up(C, baseH), this.up(B, baseH), '#D6CFBE', 'rgba(27,42,65,.12)');
        this.entrance(b, B, C, h, pal, s);
        const pad = 3;
        this.spots.push({
          id: b.id, built: true, b,
          x0: Math.min(A.x, B.x, C.x, D.x) - pad,
          x1: Math.max(A.x, B.x, C.x, D.x) + pad,
          y0: Math.min(A.y, B.y, C.y, D.y) - pad,
          y1: Math.max(A.y, B.y, C.y, D.y) + pad
        });
        return;
      }

      // 层4：完整立面（从基座起）+ 屋顶
      this.quad(this.up(D, baseH), this.up(C, baseH), C2, D2, pal.left, 'rgba(27,42,65,.12)');
      this.quad(this.up(B, baseH), this.up(C, baseH), C2, B2, pal.right, 'rgba(27,42,65,.12)');
      this.quad(A2, B2, C2, D2, pal.roof, 'rgba(27,42,65,.16)');
      this.facade(this.up(D, baseH), this.up(C, baseH), C2, D2, b, pal, true);
      this.facade(this.up(B, baseH), this.up(C, baseH), C2, B2, b, pal, false);
      this.quad(A2, B2, C2, D2, null, 'rgba(27,42,65,.22)');
      this.roofStuff(b, A2, B2, C2, D2, pal);
      const label = b.name.replace('楼', '').replace('中心', '');
      const tx = A2.x + (C2.x - A2.x) * 0.18;
      const ty = A2.y + (C2.y - A2.y) * 0.18;
      ctx.save();
      ctx.font = '600 ' + (9.5 * s) + 'px "Microsoft YaHei", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(27,42,65,.62)';
      ctx.fillText(label, tx, ty + 3 * s);
      ctx.restore();
    },

    facade(p1, p2, p3, p4, b, pal, isLeft) {
      const ctx = this.ctx, s = this.scale;
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.lineTo(p3.x, p3.y); ctx.lineTo(p4.x, p4.y);
      ctx.closePath();
      ctx.clip();

      const floors = Math.max(2, Math.round(b.h * 1.55));
      const cols = Math.max(3, Math.round((isLeft ? b.d : b.w) * 3.2));

      for (let r = 0; r < floors; r++) {
        const v0 = (r + 0.32) / floors, v1 = (r + 0.74) / floors;
        for (let c = 0; c < cols; c++) {
          const u0 = (c + 0.16) / cols, u1 = (c + 0.84) / cols;
          this.quadL(p1, p2, p4, u0, u1, v0, v1, pal.glass, null, 0.86);
        }
        if (r < floors - 1) {
          ctx.strokeStyle = 'rgba(255,255,255,.55)';
          ctx.lineWidth = Math.max(0.8, 1.2 * s);
          const a = this.lerp(p1, p2, p4, 0, (r + 0.8) / floors);
          const b2 = this.lerp(p1, p2, p4, 1, (r + 0.8) / floors);
          ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b2.x, b2.y); ctx.stroke();
        }
      }

      // 底层玻璃幕墙
      this.quadL(p1, p2, p4, 0.04, 0.96, 0.0, 0.13, 'rgba(46,111,217,.22)', null, 1);

      // 底层门厅（右面）
      if (!isLeft) {
        this.quadL(p1, p2, p4, 0.3, 0.7, 0.02, 0.18, 'rgba(255,255,255,.4)', null, 1);
        ctx.strokeStyle = 'rgba(27,42,65,.18)';
        ctx.lineWidth = 1 * s;
        const d1 = this.lerp(p1, p2, p4, 0.3, 0.02), d2 = this.lerp(p1, p2, p4, 0.3, 0.18);
        const d3 = this.lerp(p1, p2, p4, 0.7, 0.18), d4 = this.lerp(p1, p2, p4, 0.7, 0.02);
        ctx.beginPath(); ctx.moveTo(d1.x, d1.y); ctx.lineTo(d2.x, d2.y); ctx.lineTo(d3.x, d3.y); ctx.lineTo(d4.x, d4.y); ctx.stroke();
      }
      ctx.restore();
    },

    entrance(b, B, C, h, pal, s) {
      const ctx = this.ctx;
      // 门在右面 u=0.5 处
      const base = this.lerp(B, C, B, 0.5, 0);
      const doorH = Math.min(h * 0.16, 18 * s);
      const wOff = (C.x - B.x) * 0.14;
      const d0 = { x: base.x - wOff, y: base.y - wOff * 0.5 };
      const d1 = { x: base.x + wOff, y: base.y + wOff * 0.5 };
      ctx.save();
      ctx.fillStyle = 'rgba(27,42,65,.2)';
      ctx.beginPath();
      ctx.moveTo(d0.x, d0.y); ctx.lineTo(d1.x, d1.y);
      ctx.lineTo(d1.x, d1.y - doorH); ctx.lineTo(d0.x, d0.y - doorH);
      ctx.closePath(); ctx.fill();
      // 雨棚
      const ext = 7 * s;
      ctx.fillStyle = pal.accent;
      ctx.beginPath();
      ctx.moveTo(d0.x, d0.y - doorH - 2 * s);
      ctx.lineTo(d1.x, d1.y - doorH - 2 * s);
      ctx.lineTo(d1.x + ext, d1.y - doorH - 2 * s - ext * 0.5);
      ctx.lineTo(d0.x + ext, d0.y - doorH - 2 * s - ext * 0.5);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(0,0,0,.12)';
      ctx.beginPath();
      ctx.moveTo(d0.x, d0.y - doorH - 2 * s);
      ctx.lineTo(d1.x, d1.y - doorH - 2 * s);
      ctx.lineTo(d1.x, d1.y - doorH); ctx.lineTo(d0.x, d0.y - doorH);
      ctx.closePath(); ctx.fill();
      ctx.restore();
    },

    roofStuff(b, A2, B2, C2, D2, pal) {
      const ctx = this.ctx, s = this.scale;
      const cx = A2.x + (C2.x - A2.x) * 0.62;
      const cy = A2.y + (C2.y - A2.y) * 0.62;

      // 红十字（门诊、急诊、住院）
      if (b.id === 'outpatient' || b.id === 'emergency' || b.id === 'inpatient') {
        const r = 12 * s;
        ctx.save();
        ctx.fillStyle = '#fff';
        ctx.beginPath(); ctx.ellipse(cx, cy - 4 * s, r, r * 0.55, 0, 0, 6.3); ctx.fill();
        ctx.fillStyle = b.id === 'emergency' ? '#D64545' : '#2E6FD9';
        ctx.fillRect(cx - r * 0.16, cy - 4 * s - r * 0.42, r * 0.32, r * 0.84);
        ctx.fillRect(cx - r * 0.5, cy - 4 * s - r * 0.14, r, r * 0.28);
        ctx.restore();
      }

      // 直升机坪
      if (b.id === 'inpatient') {
        ctx.save();
        ctx.strokeStyle = 'rgba(255,255,255,.85)';
        ctx.lineWidth = 2 * s;
        ctx.beginPath(); ctx.ellipse(cx, cy - 4 * s, 13 * s, 7 * s, 0, 0, 6.3); ctx.stroke();
        ctx.fillStyle = 'rgba(255,255,255,.85)';
        ctx.font = '700 ' + (9 * s) + 'px Arial';
        ctx.textAlign = 'center';
        ctx.fillText('H', cx, cy - 4 * s + 3 * s);
        ctx.restore();
      }

      // 天线
      if (b.id === 'inpatient' || b.id === 'inpatient2') {
        ctx.save();
        ctx.strokeStyle = 'rgba(27,42,65,.4)';
        ctx.lineWidth = 1.2 * s;
        ctx.beginPath(); ctx.moveTo(cx + 14 * s, cy - 4 * s); ctx.lineTo(cx + 14 * s, cy - 18 * s); ctx.stroke();
        ctx.fillStyle = '#D64545';
        ctx.beginPath(); ctx.arc(cx + 14 * s, cy - 18 * s, 1.8 * s, 0, 6.3); ctx.fill();
        ctx.restore();
      }

      // 空调设备
      if (b.h > 1.5) {
        ctx.save();
        ctx.fillStyle = 'rgba(255,255,255,.8)';
        ctx.strokeStyle = 'rgba(27,42,65,.12)';
        ctx.lineWidth = 1;
        const rw = 8 * s, rh = 5 * s;
        this.box(cx + 10 * s, cy - 14 * s, rw, rh, 4 * s);
        this.box(cx - 14 * s, cy + 4 * s, rw * 0.8, rh * 0.8, 3 * s);
        ctx.restore();
      }

      // 卫星锅（科研 / 临床研究中心）
      if (b.id === 'research' || b.id === 'crc') {
        ctx.save();
        ctx.fillStyle = '#E8EDF5';
        ctx.strokeStyle = 'rgba(27,42,65,.3)';
        ctx.lineWidth = 1 * s;
        ctx.beginPath();
        ctx.ellipse(cx - 10 * s, cy - 10 * s, 5 * s, 3.4 * s, -0.5, 0, 6.3);
        ctx.fill(); ctx.stroke();
        ctx.strokeStyle = 'rgba(27,42,65,.35)';
        ctx.beginPath(); ctx.moveTo(cx - 10 * s, cy - 8 * s); ctx.lineTo(cx - 10 * s, cy - 2 * s); ctx.stroke();
        ctx.restore();
      }

      // 太阳能板（住院楼）
      if (b.id === 'inpatient' || b.id === 'inpatient2') {
        ctx.save();
        for (let i = 0; i < 3; i++) {
          const px = cx - 16 * s + i * 8 * s;
          ctx.fillStyle = 'rgba(52,84,140,.55)';
          ctx.strokeStyle = 'rgba(255,255,255,.5)';
          ctx.lineWidth = 0.8 * s;
          ctx.beginPath();
          ctx.moveTo(px, cy + 12 * s); ctx.lineTo(px + 6 * s, cy + 12 * s);
          ctx.lineTo(px + 6 * s, cy + 7 * s); ctx.lineTo(px, cy + 7 * s);
          ctx.closePath(); ctx.fill(); ctx.stroke();
        }
        ctx.restore();
      }

      // 屋顶楼梯间
      if (b.h > 1.4) {
        ctx.save();
        this.box(cx - 5 * s, cy - 20 * s, 7 * s, 4 * s, 5 * s);
        ctx.restore();
      }
    },

    box(x, y, w, h, d) {
      const ctx = this.ctx;
      ctx.beginPath();
      ctx.moveTo(x, y); ctx.lineTo(x + w, y + w * 0.5); ctx.lineTo(x + w, y + w * 0.5 + h); ctx.lineTo(x, y + h);
      ctx.closePath(); ctx.fill();
      ctx.beginPath();
      ctx.moveTo(x, y); ctx.lineTo(x - w, y + w * 0.5); ctx.lineTo(x - w, y + w * 0.5 + h); ctx.lineTo(x, y + h);
      ctx.closePath(); ctx.fillStyle = 'rgba(255,255,255,.65)'; ctx.fill();
    },

    /* ---------------- 装饰 ---------------- */
    drawTree(gx, gy) {
      const ctx = this.ctx, s = this.scale;
      const p = this.iso(gx, gy);
      ctx.save();
      ctx.fillStyle = 'rgba(27,42,65,.10)';
      ctx.beginPath(); ctx.ellipse(p.x + 5 * s, p.y + 2 * s, 9 * s, 4 * s, 0, 0, 6.3); ctx.fill();
      ctx.fillStyle = '#8B6A4A';
      ctx.fillRect(p.x - 1.4 * s, p.y - 9 * s, 2.8 * s, 10 * s);
      ctx.fillStyle = '#5E9B5A';
      ctx.beginPath(); ctx.arc(p.x, p.y - 16 * s, 9 * s, 0, 6.3); ctx.fill();
      ctx.fillStyle = '#74B36C';
      ctx.beginPath(); ctx.arc(p.x - 3 * s, p.y - 20 * s, 6.5 * s, 0, 6.3); ctx.fill();
      ctx.fillStyle = '#88C77E';
      ctx.beginPath(); ctx.arc(p.x + 2 * s, p.y - 18 * s, 4.5 * s, 0, 6.3); ctx.fill();
      ctx.restore();
    },

    drawAmbulance(gx, gy) {
      const ctx = this.ctx, s = this.scale;
      const w = 1.3, d = 0.52, h = 0.38;
      const A = this.iso(gx, gy), B = this.iso(gx + w, gy), C = this.iso(gx + w, gy + d), D = this.iso(gx, gy + d);
      const bh = h * 28 * s;
      const A2 = this.up(A, bh), B2 = this.up(B, bh), C2 = this.up(C, bh), D2 = this.up(D, bh);
      ctx.save();
      ctx.fillStyle = 'rgba(27,42,65,.12)';
      ctx.beginPath();
      ctx.ellipse((A.x + C.x) / 2 + 6 * s, (A.y + C.y) / 2 + 2 * s, 22 * s, 6 * s, 0, 0, 6.3);
      ctx.fill();
      this.quad(D, C, C2, D2, '#E9EDF2', 'rgba(27,42,65,.16)');
      this.quad(B, C, C2, B2, '#FFFFFF', 'rgba(27,42,65,.16)');
      this.quad(A2, B2, C2, D2, '#F4F6F9', 'rgba(27,42,65,.16)');
      // 前风挡（平行面 D-C）
      this.quadL(D, C, D2, 0.06, 0.4, 0.42, 0.88, '#9CC3E0', null, 1);
      // 红十字
      this.quadL(B, C, B2, 0.34, 0.45, 0.5, 0.82, '#D64545', null, 1);
      this.quadL(B, C, B2, 0.375, 0.415, 0.56, 0.76, '#FFFFFF', null, 1);
      this.quadL(B, C, B2, 0.31, 0.48, 0.62, 0.7, '#FFFFFF', null, 1);
      // 车轮
      const r1 = this.lerp(D, C, D2, 0.18, 0);
      const r2 = this.lerp(D, C, D2, 0.82, 0);
      ctx.fillStyle = '#2B3442';
      ctx.beginPath(); ctx.arc(r1.x, r1.y, 2.4 * s, 0, 6.3); ctx.fill();
      ctx.beginPath(); ctx.arc(r2.x, r2.y, 2.4 * s, 0, 6.3); ctx.fill();
      ctx.fillStyle = '#8A94A6';
      ctx.beginPath(); ctx.arc(r1.x, r1.y, 1.1 * s, 0, 6.3); ctx.fill();
      ctx.beginPath(); ctx.arc(r2.x, r2.y, 1.1 * s, 0, 6.3); ctx.fill();
      const top = this.lerp(B, C, B2, 0.84, 0.95);
      ctx.fillStyle = '#2E6FD9';
      ctx.beginPath(); ctx.arc(top.x, top.y, 1.7 * s, 0, 6.3); ctx.fill();
      ctx.restore();
    },
    personAlpha(pos) {
      const st = this.state;
      let a = 1;
      global.HK_DATA.BUILDINGS.forEach(b => {
        if (!b.fixed && !st.buildings[b.id]) return;
        const dx = Math.max(b.gx - pos.x, 0, pos.x - (b.gx + b.w));
        const dy = Math.max(b.gy - pos.y, 0, pos.y - (b.gy + b.d));
        const d = Math.sqrt(dx * dx + dy * dy);
        if (d < 0.55) a = Math.min(a, Math.max(0, d / 0.55));
      });
      return a;
    },

    drawPerson(pos, p) {
      const ctx = this.ctx, s = this.scale;
      const q = this.iso(pos.x, pos.y);
      const bob = Math.sin(p.ph) * 0.9 * s;
      const hgt = 10 * s;
      ctx.save();
      ctx.globalAlpha = this.personAlpha(pos);
      ctx.fillStyle = 'rgba(27,42,65,.12)';
      ctx.beginPath(); ctx.ellipse(q.x, q.y + 1, 3 * s, 1.6 * s, 0, 0, 6.3); ctx.fill();
      // 腿
      ctx.strokeStyle = '#4A5568';
      ctx.lineWidth = Math.max(1, 1.4 * s);
      ctx.beginPath();
      ctx.moveTo(q.x - 1.2 * s, q.y - 3 * s); ctx.lineTo(q.x - 1.2 * s, q.y);
      ctx.moveTo(q.x + 1.2 * s, q.y - 3 * s); ctx.lineTo(q.x + 1.2 * s, q.y);
      ctx.stroke();
      // 身体
      ctx.fillStyle = p.c;
      this.roundRect(q.x - 2.6 * s, q.y - hgt + bob, 5.2 * s, 6.4 * s, 1.8 * s);
      ctx.fill();
      // 头
      ctx.fillStyle = '#F1D3B9';
      ctx.beginPath(); ctx.arc(q.x, q.y - hgt - 2 * s + bob, 3 * s, 0, 6.3); ctx.fill();
      ctx.restore();
    },

    /* ---------------- 几何工具 ---------------- */
    quad(p1, p2, p3, p4, fill, stroke, dashed) {
      const ctx = this.ctx;
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.lineTo(p3.x, p3.y); ctx.lineTo(p4.x, p4.y);
      ctx.closePath();
      if (fill) { ctx.fillStyle = fill; ctx.fill(); }
      if (stroke) {
        ctx.strokeStyle = stroke; ctx.lineWidth = 1;
        if (dashed) ctx.setLineDash([4, 4]);
        ctx.stroke();
        ctx.setLineDash([]);
      }
    },

    quadL(p1, p2, p4, u0, u1, v0, v1, fill, stroke, alpha) {
      const ctx = this.ctx;
      const q1 = this.lerp(p1, p2, p4, u0, v0), q2 = this.lerp(p1, p2, p4, u1, v0);
      const q3 = this.lerp(p1, p2, p4, u1, v1), q4 = this.lerp(p1, p2, p4, u0, v1);
      ctx.save();
      if (alpha != null) ctx.globalAlpha = alpha;
      this.quad(q1, q2, q3, q4, fill, stroke);
      ctx.restore();
    },

    lerp(p1, p2, p4, u, v) {
      return {
        x: p1.x + (p2.x - p1.x) * u + (p4.x - p1.x) * v,
        y: p1.y + (p2.y - p1.y) * u + (p4.y - p1.y) * v
      };
    },

    roundRect(x, y, w, h, r) {
      const ctx = this.ctx;
      r = Math.min(r, w / 2, h / 2);
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.arcTo(x + w, y, x + w, y + h, r);
      ctx.arcTo(x + w, y + h, x, y + h, r);
      ctx.arcTo(x, y + h, x, y, r);
      ctx.arcTo(x, y, x + w, y, r);
      ctx.closePath();
    }
  };

  global.HK_ISO = Iso;
})(typeof window !== 'undefined' ? window : globalThis);
