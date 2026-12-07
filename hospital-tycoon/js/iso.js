/* =========================================================
   仁心与 KPI — 等距院区渲染
   ========================================================= */
(function (global) {
  'use strict';

  const TW = 56, TH = 28, HW = TW / 2, HH = TH / 2;
  const MAP = 10;

  const PAL = {
    outpatient: { roof: '#FFFFFF', right: '#E9E4D6', left: '#D0C9B7', glass: '#79A9D8', accent: '#F08A3C' },
    inpatient:  { roof: '#FFFFFF', right: '#E9E4D6', left: '#D0C9B7', glass: '#5E93C9', accent: '#F08A3C' },
    inpatient2: { roof: '#FFFFFF', right: '#E9E4D6', left: '#D0C9B7', glass: '#6FA3D3', accent: '#F08A3C' },
    emergency:  { roof: '#FFF8F5', right: '#F0DDD6', left: '#DCC4BA', glass: '#C96A5A', accent: '#D64545' },
    medtech:    { roof: '#FAFCFE', right: '#DFE7ED', left: '#C7D1D9', glass: '#7FA7C4', accent: '#2E6FD9' },
    surgery:    { roof: '#F8FDFA', right: '#DDEDE4', left: '#C4D8CC', glass: '#6FAE93', accent: '#3FA66A' },
    icu:        { roof: '#F8FBFE', right: '#DCE7F2', left: '#C3D1E1', glass: '#6C93C4', accent: '#2E6FD9' },
    admin:      { roof: '#FDFAF0', right: '#E9E2CE', left: '#D4C9AF', glass: '#9AA86B', accent: '#C9A227' },
    research:   { roof: '#FBFBFE', right: '#E1E1EC', left: '#C9C9D8', glass: '#7C86B8', accent: '#6B7FD1' },
    maternal:   { roof: '#FFF9FC', right: '#EFDEE7', left: '#DBC4D1', glass: '#C77FA8', accent: '#C46A8C' },
    cancer:     { roof: '#FCFAFF', right: '#E4DEF0', left: '#CFC6DF', glass: '#8B7BC4', accent: '#6B7FD1' },
    rehab:      { roof: '#F9FDFB', right: '#DEEDE5', left: '#C6D9CD', glass: '#5FAFA0', accent: '#3FA66A' },
    international: { roof: '#FFFCF4', right: '#EBE1CC', left: '#D6C8AC', glass: '#C9A227', accent: '#F08A3C' }
  };

  const Iso = {
    canvas: null, ctx: null, dpr: 1, cssW: 0, cssH: 0,
    scale: 1, ox: 0, oy: 0, state: null, spots: [], people: [], tick: 0, raf: null,
    onPick: null, hover: null,

    init(canvas, state) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.state = state;
      this.spots = [];
      this.people = [];
      this.bind();
      this.resize();
      this.spawnPeople();
      this.loop();
    },

    setState(s) { this.state = s; },

    bind() {
      const c = this.canvas;
      const pick = (ev) => {
        const r = c.getBoundingClientRect();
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
      const r = c.getBoundingClientRect();
      this.dpr = Math.min(2, global.devicePixelRatio || 1);
      this.cssW = r.width; this.cssH = r.height;
      c.width = Math.round(r.width * this.dpr);
      c.height = Math.round(r.height * this.dpr);
      const sceneW = (MAP + MAP) * HW;
      const sceneH = (MAP + MAP) * HH;
      const pad = 10;
      this.scale = Math.min((r.width - pad) / sceneW * 1.3, (r.height - 30) / (sceneH + 150));
      this.ox = r.width / 2 - 12;
      const mapH = sceneH * this.scale;
      const maxH = 3.2 * 38 * this.scale;
      this.oy = Math.max(maxH + 10, (r.height - (mapH + maxH)) / 2 + maxH);
    },

    iso(gx, gy) {
      return {
        x: this.ox + (gx - gy) * HW * this.scale,
        y: this.oy + (gx + gy) * HH * this.scale
      };
    },

    spawnPeople() {
      this.people = [];
      for (let i = 0; i < 34; i++) {
        this.people.push(this.newPerson());
      }
    },
    newPerson() {
      const palette = ['#2E6FD9', '#F08A3C', '#3FA66A', '#D64545', '#8A94A6', '#C9A227'];
      return {
        x: Math.random() * MAP, y: Math.random() * MAP,
        tx: Math.random() * MAP, ty: Math.random() * MAP,
        sp: 0.012 + Math.random() * 0.02, ph: Math.random() * 6.28,
        c: palette[Math.floor(Math.random() * palette.length)]
      };
    },

    hit(x, y) {
      for (let i = this.spots.length - 1; i >= 0; i--) {
        const s = this.spots[i];
        if (x >= s.x0 && x <= s.x1 && y >= s.y0 && y <= s.y1) return s;
      }
      return null;
    },

    loop() {
      const step = () => {
        this.tick++;
        if (this.tick % 2 === 0) { this.updatePeople(); this.draw(); }
        this.raf = requestAnimationFrame(step);
      };
      if (!this.raf) this.raf = requestAnimationFrame(step);
    },

    updatePeople() {
      this.people.forEach(p => {
        const dx = p.tx - p.x, dy = p.ty - p.y;
        const d = Math.hypot(dx, dy);
        if (d < 0.15) { p.tx = Math.random() * MAP; p.ty = Math.random() * MAP; }
        else { p.x += dx / d * p.sp; p.y += dy / d * p.sp; }
        p.ph += 0.18;
      });
    },

    draw() {
      const ctx = this.ctx;
      if (!ctx) return;
      ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      ctx.clearRect(0, 0, this.cssW, this.cssH);
      this.drawGround();
      this.drawRoads();

      const items = [];
      const s = this.state;
      if (!s) return;
      const R = global.HK_DATA;

      R.BUILDINGS.forEach(b => {
        const built = !!s.buildings[b.id];
        items.push({ depth: b.gx + b.gy + b.w + b.d, kind: 'b', b, built });
      });
      // 树
      const trees = [[0,0],[1,1],[2,2],[9,9],[0,9],[9,0],[2,9],[5,9],[9,5],[1,7]];
      trees.forEach(t => items.push({ depth: t[0] + t[1] + 0.2, kind: 't', x: t[0] + 0.5, y: t[1] + 0.5 }));

      items.sort((a, b) => a.depth - b.depth);
      this.spots = [];
      items.forEach(it => {
        if (it.kind === 'b') this.drawBuilding(it.b, it.built);
        else this.drawTree(it.x, it.y);
      });

      // 人
      const peopleSorted = this.people.slice().sort((a, b) => (a.x + a.y) - (b.x + b.y));
      peopleSorted.forEach(p => this.drawPerson(p));
    },

    drawGround() {
      const ctx = this.ctx;
      ctx.save();
      // 草地底盘
      const c0 = this.iso(0, 0), c1 = this.iso(MAP, 0), c2 = this.iso(MAP, MAP), c3 = this.iso(0, MAP);
      ctx.beginPath();
      ctx.moveTo(c0.x, c0.y); ctx.lineTo(c1.x, c1.y); ctx.lineTo(c2.x, c2.y); ctx.lineTo(c3.x, c3.y);
      ctx.closePath();
      ctx.fillStyle = '#E2DDCE';
      ctx.fill();
      ctx.strokeStyle = 'rgba(27,42,65,.08)';
      ctx.lineWidth = 1;
      ctx.stroke();

      // 方格
      ctx.strokeStyle = 'rgba(27,42,65,.065)';
      for (let i = 1; i < MAP; i++) {
        const a = this.iso(i, 0), b = this.iso(i, MAP);
        const c = this.iso(0, i), d = this.iso(MAP, i);
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(c.x, c.y); ctx.lineTo(d.x, d.y); ctx.stroke();
      }
      ctx.restore();
    },

    drawRoads() {
      const ctx = this.ctx;
      ctx.save();
      ctx.strokeStyle = '#D3CEC1';
      ctx.lineWidth = 9 * this.scale;
      ctx.lineCap = 'round';
      // 主路：沿 y=3.4 横穿
      const a = this.iso(0, 3.4), b = this.iso(12, 3.4);
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
      const c = this.iso(3.4, 0), d = this.iso(3.4, 12);
      ctx.beginPath(); ctx.moveTo(c.x, c.y); ctx.lineTo(d.x, d.y); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,.55)';
      ctx.lineWidth = 1.2 * this.scale;
      ctx.setLineDash([6 * this.scale, 8 * this.scale]);
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(c.x, c.y); ctx.lineTo(d.x, d.y); ctx.stroke();
      ctx.restore();
    },

    drawBuilding(b, built) {
      const ctx = this.ctx, pal = PAL[b.id] || PAL.admin;
      const h = b.h * 38 * this.scale;
      const A = this.iso(b.gx, b.gy), B = this.iso(b.gx + b.w, b.gy);
      const C = this.iso(b.gx + b.w, b.gy + b.d), D = this.iso(b.gx, b.gy + b.d);

      if (!built) {
        // 空地
        ctx.save();
        ctx.globalAlpha = 0.55;
        this.face(A, B, C, D, 'rgba(244,241,234,.55)', 'rgba(27,42,65,.18)', true);
        ctx.restore();
        // 加号
        const cx = (A.x + C.x) / 2, cy = (A.y + C.y) / 2;
        ctx.save();
        ctx.fillStyle = 'rgba(27,42,65,.28)';
        ctx.font = `${14 * this.scale}px "Microsoft YaHei", sans-serif`;
        ctx.textAlign = 'center';
        ctx.fillText('+', cx, cy + 4);
        ctx.restore();
        const pad = 4;
        this.spots.push({ id: b.id, built: false, b, x0: Math.min(A.x, B.x, C.x, D.x) - pad, x1: Math.max(A.x, B.x, C.x, D.x) + pad, y0: Math.min(A.y, B.y, C.y, D.y) - pad, y1: Math.max(A.y, B.y, C.y, D.y) + pad });
        return;
      }

      // 影子
      ctx.save();
      ctx.fillStyle = 'rgba(27,42,65,.10)';
      ctx.beginPath();
      ctx.moveTo(A.x + 10, A.y + 6); ctx.lineTo(B.x + 10, B.y + 6);
      ctx.lineTo(C.x + 10, C.y + 6); ctx.lineTo(D.x + 10, D.y + 6);
      ctx.closePath(); ctx.fill();
      ctx.restore();

      // 左面
      this.face(D, C, this.up(C, h), this.up(D, h), pal.left, 'rgba(27,42,65,.10)');
      // 右面
      this.face(B, C, this.up(C, h), this.up(B, h), pal.right, 'rgba(27,42,65,.10)');
      // 顶面
      this.face(this.up(A, h), this.up(B, h), this.up(C, h), this.up(D, h), pal.roof, 'rgba(27,42,65,.14)');

      // 玻璃与楼层
      this.windowsOn(D, C, this.up(C, h), this.up(D, h), b, pal, true);
      this.windowsOn(B, C, this.up(C, h), this.up(B, h), b, pal, false);

      // 屋顶设备
      const rcx = (this.up(A, h).x + this.up(C, h).x) / 2;
      const rcy = (this.up(A, h).y + this.up(C, h).y) / 2;
      ctx.save();
      ctx.fillStyle = 'rgba(255,255,255,.75)';
      roundRect(ctx, rcx - 13 * this.scale, rcy - 11 * this.scale, 15 * this.scale, 9 * this.scale, 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(46,111,217,.25)';
      roundRect(ctx, rcx + 2 * this.scale, rcy - 3 * this.scale, 11 * this.scale, 8 * this.scale, 2);
      ctx.fill();
      ctx.restore();

      // 入口雨棚
      const e0 = this.iso(b.gx + b.w * 0.5, b.gy + b.d);
      ctx.save();
      ctx.fillStyle = pal.accent;
      ctx.globalAlpha = 0.92;
      ctx.beginPath();
      ctx.moveTo(e0.x - 13 * this.scale, e0.y + 2);
      ctx.lineTo(e0.x, e0.y - 5 * this.scale);
      ctx.lineTo(e0.x + 13 * this.scale, e0.y + 2);
      ctx.lineTo(e0.x, e0.y + 7 * this.scale);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // 名称
      const top = this.up(A, h);
      if (b.h > 1.2) {
        ctx.save();
        ctx.font = `600 ${10 * this.scale}px "Microsoft YaHei", sans-serif`;
        ctx.textAlign = 'center';
        ctx.fillStyle = 'rgba(27,42,65,.62)';
        const label = b.name.replace('楼', '').replace('中心', '');
        ctx.fillText(label, (top.x + this.up(C, h).x) / 2, (top.y + this.up(C, h).y) / 2 - 4 * this.scale);
        ctx.restore();
      }

      const pad = 2;
      this.spots.push({
        id: b.id, built: true, b,
        x0: Math.min(A.x, B.x, C.x, D.x) - pad,
        x1: Math.max(A.x, B.x, C.x, D.x) + pad,
        y0: Math.min(A.y, B.y, C.y, D.y, this.up(A, h).y) - pad,
        y1: Math.max(A.y, B.y, C.y, D.y) + pad
      });
    },

    up(p, h) { return { x: p.x, y: p.y - h }; },

    face(p1, p2, p3, p4, fill, stroke, dashed) {
      const ctx = this.ctx;
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.lineTo(p3.x, p3.y); ctx.lineTo(p4.x, p4.y);
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.fill();
      if (stroke) {
        ctx.strokeStyle = stroke;
        ctx.lineWidth = 1;
        if (dashed) ctx.setLineDash([4, 4]);
        ctx.stroke();
        ctx.setLineDash([]);
      }
    },

    windowsOn(p1, p2, p3, p4, b, pal, isLeft) {
      const ctx = this.ctx;
      const fl = Math.max(3, Math.floor(b.h * 3.2));
      const cols = Math.max(3, Math.round((isLeft ? b.d : b.w) * 3));
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.lineTo(p3.x, p3.y); ctx.lineTo(p4.x, p4.y);
      ctx.closePath();
      ctx.clip();
      ctx.fillStyle = pal.glass;
      ctx.globalAlpha = 0.72;
      for (let r = 0; r < fl; r++) {
        for (let c = 0; c < cols; c++) {
          const u0 = (c + 0.28) / cols, u1 = (c + 0.72) / cols;
          const v0 = (r + 0.32) / fl, v1 = (r + 0.68) / fl;
          const q1 = lerp2(p1, p2, p4, u0, v0), q2 = lerp2(p1, p2, p4, u1, v0);
          const q3 = lerp2(p1, p2, p4, u1, v1), q4 = lerp2(p1, p2, p4, u0, v1);
          ctx.beginPath();
          ctx.moveTo(q1.x, q1.y); ctx.lineTo(q2.x, q2.y); ctx.lineTo(q3.x, q3.y); ctx.lineTo(q4.x, q4.y);
          ctx.closePath(); ctx.fill();
        }
      }
      ctx.restore();
    },

    drawTree(gx, gy) {
      const ctx = this.ctx;
      const p = this.iso(gx, gy);
      const s = this.scale;
      ctx.save();
      ctx.fillStyle = 'rgba(27,42,65,.10)';
      ctx.beginPath(); ctx.ellipse(p.x + 6 * s, p.y + 3 * s, 10 * s, 4 * s, 0, 0, 6.3); ctx.fill();
      ctx.fillStyle = '#8B6A4A';
      ctx.fillRect(p.x - 1.5 * s, p.y - 10 * s, 3 * s, 11 * s);
      ctx.fillStyle = '#6FA86A';
      ctx.beginPath(); ctx.arc(p.x, p.y - 17 * s, 11 * s, 0, 6.3); ctx.fill();
      ctx.fillStyle = '#84BD7C';
      ctx.beginPath(); ctx.arc(p.x - 4 * s, p.y - 21 * s, 7 * s, 0, 6.3); ctx.fill();
      ctx.restore();
    },

    drawPerson(p) {
      const ctx = this.ctx;
      const s = this.scale;
      const q = this.iso(p.x, p.y);
      const bob = Math.sin(p.ph) * 1.2 * s;
      ctx.save();
      ctx.fillStyle = 'rgba(27,42,65,.10)';
      ctx.beginPath(); ctx.ellipse(q.x, q.y + 1, 3.2 * s, 1.6 * s, 0, 0, 6.3); ctx.fill();
      ctx.fillStyle = p.c;
      roundRect(ctx, q.x - 2.2 * s, q.y - 8 * s + bob, 4.4 * s, 8 * s, 1.6 * s);
      ctx.fill();
      ctx.fillStyle = '#F0D2B8';
      ctx.beginPath(); ctx.arc(q.x, q.y - 10 * s + bob, 2.6 * s, 0, 6.3); ctx.fill();
      ctx.restore();
    }
  };

  function lerp2(p1, p2, p4, u, v) {
    return {
      x: p1.x + (p2.x - p1.x) * u + (p4.x - p1.x) * v,
      y: p1.y + (p2.y - p1.y) * u + (p4.y - p1.y) * v
    };
  }
  function roundRect(ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  global.HK_ISO = Iso;
})(typeof window !== 'undefined' ? window : globalThis);
