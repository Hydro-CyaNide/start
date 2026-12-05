/* 请年假 — 浮潜 */
(function () {
  'use strict';
  window.App.registerActivity('snorkel', function (app, opts) {
    var D = window.DATA;
    var t = 0, done = false, result = null;
    var WW = 2800, WH = 864;
    var px = 640, py = 320, vx = 0, vy = 0;
    var camX = 0, camY = 0;
    var breath = 100, timeLeft = 125;
    var fishes = [], targets = [], found = [], flash = 0, freeze = 0;
    var bubbleT = 0, shootT = 0, toast = null, toastT = 0;
    var drag = { on: false, ox: 0, oy: 0, dx: 0, dy: 0 };
    var shutter = { x: 1128 - (G.insetR || 0), y: 536, r: 48 };
    var particles = [], hearts = 0;

    function makeFish(f, x, y) {
      return {
        type: f, x: x, y: y, hx: x, hy: y, dir: U.chance(.5) ? 1 : -1,
        phase: U.rand(0, 10), sp: f.speed, size: f.size * U.rand(.85, 1.2),
        depth: U.rand(f.depth[0], f.depth[1]), scared: 0
      };
    }

    function init() {
      targets = U.shuffle(D.REEF_FISH.slice()).slice(0, 6);
      fishes = [];
      targets.forEach(function (f) {
        fishes.push(makeFish(f, U.rand(240, WW - 240), U.rand(210, WH - 190)));
        if (f.school) {
          for (var k = 0; k < 7; k++) fishes.push(makeFish(f, U.rand(240, WW - 240), U.rand(210, WH - 190)));
        }
      });
      // 几条气氛鱼
      var extra = D.REEF_FISH.filter(function (f) { return targets.indexOf(f) < 0; });
      for (var i = 0; i < 8; i++) {
        var f2 = U.pick(extra); if (!f2) break;
        fishes.push(makeFish(f2, U.rand(240, WW - 240), U.rand(210, WH - 190)));
      }
    }
    init();

    function screenPos(f) { return { x: f.x - camX, y: f.y - camY }; }

    function shoot(quiet) {
      if (freeze > 0) return;
      shootT = .18; flash = 1; A.sfx('camera');
      var best = null, bestScore = -1;
      fishes.forEach(function (f) {
        var p = screenPos(f);
        var d = U.dist(p.x, p.y, 640, 360);
        // 判定按鱼的实际体型放宽：大鱼的身体进圈就算拍到
        var reach = 200 + f.size * .45;
        if (d > reach) return;
        var sc = (1 - d / reach) + (f.size / 120) * .6;
        if (sc > bestScore) { bestScore = sc; best = f; }
      });
      if (!best) { if (!quiet) { toast = '没拍到什么。'; toastT = 1.6; } return; }
      var p = screenPos(best);
      var d2 = U.dist(p.x, p.y, 640, 360);
      var stars = d2 < 70 ? 3 : d2 < 140 ? 2 : 1;
      if (stars >= 3) hearts++;
      var isNew = found.indexOf(best.type.id) < 0;
      if (isNew) {
        found.push(best.type.id);
        A.sfx(isNew ? 'chime' : 'camera');
        toast = '新发现 · ' + best.type.cn + (stars >= 3 ? '　★★★' : '');
        toastT = 2.2;
        FX.burst(640, 360, 26, { colors: ['#fff6d8', '#7fe3d5'], min: 60, max: 220, lifeMax: 1, grav: 0, drag: .9 });
      } else {
        toast = best.type.cn + '　又一张';
        toastT = 1.4;
      }
      freeze = .22;
      if (found.length >= 6) setTimeout(function () { finish(); }, 900);
    }

    function finish() {
      if (done) return;
      done = true;
      var n = found.length;
      var stars = n >= 5 ? 3 : n >= 3 ? 2 : 1;
      result = {
        stars: stars, laughs: hearts,
        title: '上岸',
        line: n >= 6 ? '上岸的时候，耳朵里还是水声。你拍到了六种鱼，还有一只海龟。' : '海水很凉。你在水里待了很久，久到忘了看时间。',
        cap: '一只玳瑁从我旁边游过去，看了我一眼，又走了。'
      };
      A.sfx('bell');
    }

    return {
      get done() { return done; },
      get result() { return result; },

      update: function (dt) {
        t += dt;
        if (freeze > 0) freeze -= dt;
        if (flash > 0) flash = Math.max(0, flash - dt * 3);
        if (shootT > 0) shootT -= dt;
        if (toastT > 0) toastT -= dt;
        if (timeLeft > 0) timeLeft -= dt;
        if (timeLeft <= 0) { finish(); return; }

        // input velocity
        var ax = 0, ay = 0;
        if (drag.on) { ax = drag.dx; ay = drag.dy; }
        if (Input.key('a') || Input.key('arrowleft')) ax -= 1;
        if (Input.key('d') || Input.key('arrowright')) ax += 1;
        if (Input.key('w') || Input.key('arrowup')) ay -= 1;
        if (Input.key('s') || Input.key('arrowdown')) ay += 1;
        var sp = 320;
        vx = U.damp(vx, ax * sp, 9, dt);
        vy = U.damp(vy, ay * sp, 9, dt);
        px = U.clamp(px + vx * dt, 80, WW - 80);
        py = U.clamp(py + vy * dt, 100, WH - 100);

        // breath
        if (py < 100) { breath = Math.min(100, breath + 26 * dt); }
        else { breath = Math.max(0, breath - 3.1 * dt); }

        camX = px - 640;
        camY = py - 360;

        // bubbles
        bubbleT -= dt;
        if (bubbleT <= 0) {
          bubbleT = .32;
          particles.push({ x: px + U.rand(-14, 14), y: py - 20, r: U.rand(2, 5), a: .6, vy: U.rand(-70, -40), vx: U.rand(-8, 8) });
        }
        particles.forEach(function (b) { b.x += b.vx * dt; b.y += b.vy * dt; b.a -= dt * .35; b.r += dt * 3; });
        particles = particles.filter(function (b) { return b.a > 0; });

        // fish
        fishes.forEach(function (f) {
          f.phase += dt;
          var nd = U.dist(px, py, f.x, f.y);
          var spd = f.sp;
          if (nd < 120) { f.scared = 1; }
          if (f.scared > 0) { f.scared -= dt * .5; spd *= 2.2; }
          if (f.type.shape === 'turtle') spd *= .7;
          f.x += Math.cos(f.phase * .5 + f.hx) * spd * dt;
          f.y += Math.sin(f.phase * .8 + f.hy) * spd * .5 * dt;
          if (f.scared > 0) { f.x += (f.x - px) / nd * spd * dt; f.y += (f.y - py) / nd * spd * dt; }
          f.x = U.clamp(f.x, 100, WW - 100);
          f.y = U.clamp(f.y, 120, WH - 80);
          f.dir = Math.cos(f.phase * .5 + f.hx) >= 0 ? 1 : -1;
        });
      },

      onDown: function (x, y) {
        if (freeze > 0) return;
        if (U.dist(x, y, shutter.x, shutter.y) < shutter.r + 14) { shoot(); return; }
        drag.on = true; drag.ox = x; drag.oy = y; drag.dx = 0; drag.dy = 0; drag.kx = x; drag.ky = y;
        drag.moved = 0; drag.t0 = t;
      },
      onMove: function (x, y) {
        if (!drag.on) return;
        var dx = x - drag.ox, dy = y - drag.oy;
        drag.moved = Math.max(drag.moved || 0, Math.hypot(dx, dy));
        drag.dx = U.clamp(dx / 48, -1, 1);
        drag.dy = U.clamp(dy / 48, -1, 1);
        var m = Math.hypot(dx, dy);
        var km = Math.min(1, m / 56);
        drag.kx = drag.ox + (m > 0 ? dx / m * km * 56 : 0);
        drag.ky = drag.oy + (m > 0 ? dy / m * km * 56 : 0);
      },
      onUp: function () {
        // 轻点一下（几乎没拖动）也当作按快门
        if (drag.on && (drag.moved || 0) < 14 && (t - drag.t0) < .32) shoot(true);
        drag.on = false; drag.dx = 0; drag.dy = 0;
      },
      onKey: function (k) { if (k === ' ') shoot(); },

      render: function () {
        var c = G.ctx;
        // water base
        var wg = c.createLinearGradient(0, 0, 0, 720);
        wg.addColorStop(0, '#2fc0c4'); wg.addColorStop(1, '#0a5f6e');
        c.fillStyle = wg; c.fillRect(-600, -300, 2480, 1320);

        c.save();
        c.translate(-camX, -camY);
        // 世界上下延伸：水面以上是天空，礁盘以下是深海
        var skyG = c.createLinearGradient(0, -460, 0, 0);
        skyG.addColorStop(0, '#d8f2f2'); skyG.addColorStop(.55, '#a8e2e2'); skyG.addColorStop(1, '#7fd0d4');
        c.fillStyle = skyG; c.fillRect(-600, -520, 2480, 520);
        c.fillStyle = 'rgba(255,250,224,.55)'; c.fillRect(-600, -7, 2480, 12);
        var deepG = c.createLinearGradient(0, 864, 0, 1240);
        deepG.addColorStop(0, 'rgba(8,60,74,0)'); deepG.addColorStop(1, '#06303d');
        c.fillStyle = deepG; c.fillRect(-600, 864, 2480, 440);
        var img = IMG.snorkel;
        if (img && img.width) {
          // 背景横向平铺（镜像接缝），镜头移动到哪里都有画面
          var i0 = Math.floor(camX / 1536) - 1, i1 = Math.floor((camX + 1280) / 1536) + 1;
          for (var ii0 = i0; ii0 <= i1; ii0++) {
            var dx0 = ii0 * 1536;
            c.save();
            if (ii0 & 1) { c.translate(dx0 + 1536, 0); c.scale(-1, 1); }
            else c.translate(dx0, 0);
            c.drawImage(img, 0, 0, 1536, 864);
            c.restore();
          }
        }
        // caustics on the sand
        c.save();
        for (var i = 0; i < 26; i++) {
          var cx = (i * 113 + Math.sin(t * .3 + i) * 40) % WW;
          var cy = 600 + (i * 41) % 200;
          c.globalAlpha = .05 + .04 * Math.sin(t * .9 + i * 2);
          c.fillStyle = '#fff8d8';
          c.beginPath(); c.ellipse(cx, cy, 60 + (i % 3) * 30, 12, 0, 0, U.TAU); c.fill();
        }
        c.restore();
        // god rays
        c.save();
        c.globalCompositeOperation = 'lighter';
        for (var r = 0; r < 5; r++) {
          var rx = 200 + r * 560 + Math.sin(t * .12 + r) * 50;
          c.globalAlpha = .05 + .02 * Math.sin(t * .5 + r);
          c.fillStyle = '#dffcff';
          c.beginPath();
          c.moveTo(rx - 60, 0); c.lineTo(rx + 60, 0);
          c.lineTo(rx + 240, 864); c.lineTo(rx + 60, 864); c.closePath(); c.fill();
        }
        c.restore();

        // seaweed foreground
        c.save();
        for (var s = 0; s < 24; s++) {
          var sx = (s * 131 + 60) % WW;
          var sh = 80 + (s % 5) * 40;
          c.strokeStyle = 'rgba(20,110,100,.55)'; c.lineWidth = 4 - (s % 3);
          c.beginPath(); c.moveTo(sx, 864);
          c.quadraticCurveTo(sx + Math.sin(t * .8 + s) * 16, 864 - sh * .6, sx + Math.sin(t * .8 + s + 1) * 26, 864 - sh);
          c.stroke();
        }
        c.restore();

        // fish
        fishes.forEach(function (f) {
          var wig = Math.sin(t * 6 + f.phase * 3);
          drawReefFish(c, f, wig, t);
        });
        c.restore();

        // player bubbles
        particles.forEach(function (b) {
          c.save(); c.globalAlpha = b.a;
          c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 1.2;
          c.beginPath(); c.arc(b.x - camX, b.y - camY, b.r, 0, U.TAU); c.stroke();
          c.restore();
        });

        // first-person go pro
        var bobY = Math.sin(t * 1.6) * 4 + vy * .01;
        c.save();
        c.translate(640, 640 + bobY);
        c.fillStyle = 'rgba(18,34,38,.85)';
        G.rr(-86, -40, 172, 86, 16); c.fill();
        c.fillStyle = 'rgba(120,200,220,.65)';
        c.beginPath(); c.arc(0, -6, 30, 0, U.TAU); c.fill();
        c.fillStyle = 'rgba(10,20,24,.9)';
        c.beginPath(); c.arc(0, -6, 18, 0, U.TAU); c.fill();
        c.fillStyle = 'rgba(255,255,255,.25)';
        c.beginPath(); c.arc(-8, -14, 6, 0, U.TAU); c.fill();
        c.fillStyle = '#f2613f'; c.fillRect(-56, -18, 10, 6);
        c.restore();

        // reticle
        var ret = 118 + (freeze > 0 ? -8 : 0);
        c.save();
        c.strokeStyle = 'rgba(255,255,255,' + (freeze > 0 ? .9 : .45) + ')'; c.lineWidth = 1.4;
        c.beginPath(); c.arc(640, 360, ret, 0, U.TAU); c.stroke();
        for (var q = 0; q < 4; q++) {
          var aq = q * Math.PI / 2 + Math.PI / 4;
          c.beginPath();
          c.moveTo(640 + Math.cos(aq) * (ret + 8), 360 + Math.sin(aq) * (ret + 8));
          c.lineTo(640 + Math.cos(aq) * (ret + 24), 360 + Math.sin(aq) * (ret + 24));
          c.stroke();
        }
        c.restore();

        // 虚拟摇杆
        if (drag.on) {
          c.save();
          c.globalAlpha = .22; c.fillStyle = '#ffffff';
          c.beginPath(); c.arc(drag.ox, drag.oy, 56, 0, U.TAU); c.fill();
          c.globalAlpha = .45; c.strokeStyle = '#ffffff'; c.lineWidth = 2;
          c.beginPath(); c.arc(drag.ox, drag.oy, 56, 0, U.TAU); c.stroke();
          var kx = drag.kx === undefined ? drag.ox : drag.kx;
          var ky = drag.ky === undefined ? drag.oy : drag.ky;
          c.globalAlpha = .75; c.fillStyle = '#eaffff';
          c.beginPath(); c.arc(kx, ky, 24, 0, U.TAU); c.fill();
          c.restore();
        }

        // HUD
        G.scrimTop(.5, 170);
        G.text('浮潜', 54 + (G.insetL || 0), 104, { size: 24, color: 'rgba(255,255,255,.95)', serif: true, ls: 4, shadow: 'rgba(0,40,50,.5)' });
        G.text('SNORKELING · ' + Math.max(0, Math.ceil(timeLeft)) + 's', 56 + (G.insetL || 0), 132, { size: 12, color: 'rgba(255,255,255,.7)', ls: 3 });
        // depth
        var depth = ((py - 40) / 800 * 12).toFixed(1);
        G.text(depth + ' m', 56 + (G.insetL || 0), 172, { size: 22, color: 'rgba(255,255,255,.9)', serif: true, ls: 2 });
        // breath
        var bw = 220, bx = 56 + (G.insetL || 0), by = 190;
        c.fillStyle = 'rgba(4,30,36,.45)'; G.rr(bx, by, bw, 8, 4); c.fill();
        c.fillStyle = breath > 40 ? '#7fe3d5' : breath > 18 ? '#ffc857' : '#f2613f';
        G.rr(bx, by, bw * breath / 100, 8, 4); c.fill();
        G.text('气', bx + bw + 10, by + 8, { size: 10, color: 'rgba(255,255,255,.65)', ls: 2 });
        if (breath < 30) {
          G.text('↑ 上浮换气', 166, by + 34, { size: 12, color: breath < 15 ? '#ff9b7f' : '#ffd98a', ls: 3 });
        }

        // checklist
        var tx = 1004 - (G.insetR || 0), ty = 100;
        G.text('图鉴 ' + found.length + '/6', tx, ty, { size: 10, color: 'rgba(255,255,255,.7)', ls: 4 });
        targets.forEach(function (f, i) {
          var got = found.indexOf(f.id) >= 0;
          var y = ty + 14 + i * 30;
          c.save();
          G.rr(tx, y, 222, 26, 8);
          c.fillStyle = got ? 'rgba(46,196,182,.45)' : 'rgba(4,30,36,.4)'; c.fill();
          c.restore();
          c.fillStyle = got ? f.body : 'rgba(255,255,255,.25)';
          c.beginPath(); c.arc(tx + 16, y + 13, 5, 0, U.TAU); c.fill();
          G.text(got ? f.cn : '？？？', tx + 30, y + 18, { size: 12, color: got ? '#fff' : 'rgba(255,255,255,.4)' });
          if (got) G.text('✓', tx + 204, y + 18, { size: 12, color: '#bff5ea' });
        });

        // shutter
        c.save();
        c.beginPath(); c.arc(shutter.x, shutter.y, shutter.r, 0, U.TAU);
        c.fillStyle = 'rgba(253,246,231,.16)'; c.fill();
        c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 2.5; c.stroke();
        c.beginPath(); c.arc(shutter.x, shutter.y, shutter.r - 9, 0, U.TAU);
        c.fillStyle = 'rgba(253,246,231,.9)'; c.fill();
        c.restore();
        G.text('拍', shutter.x, shutter.y + 8, { size: 18, color: '#14343a', align: 'center', serif: true });
        G.text('空格', shutter.x, shutter.y + shutter.r + 10, { size: 9, color: 'rgba(255,255,255,.55)', align: 'center', ls: 2 });

        if (toastT > 0 && toast) {
          var a = Math.min(1, toastT * 2);
          c.save(); c.globalAlpha = a;
          c.fillStyle = 'rgba(4,30,36,.7)';
          G.rr(466, 470, 348, 40, 20); c.fill();
          G.text(toast, 640, 496, { size: 14, color: '#fff8e6', align: 'center', ls: 2 });
          c.restore();
        }

        if (flash > 0) { c.fillStyle = 'rgba(255,255,255,' + flash * .85 + ')'; c.fillRect(-600, -300, 2480, 1320); }
        if (breath < 30) {
          var g2 = c.createRadialGradient(640, 360, 240, 640, 360, 700);
          g2.addColorStop(0, 'rgba(0,20,26,0)');
          g2.addColorStop(1, 'rgba(0,20,26,' + (.35 + (30 - breath) / 30 * .35) + ')');
          c.fillStyle = g2; c.fillRect(-600, -300, 2480, 1320);
        }
        G.vignette(.42);
      }
    };

    function drawReefFish(c, f, wig, time) {
      var p = { x: f.x - camX, y: f.y - camY };
      if (p.x < -160 || p.x > 1440 || p.y < -160 || p.y > 880) return;
      var s = f.size / 58;
      var dir = f.dir;
      c.save();
      c.translate(p.x, p.y);
      c.scale(dir * s, s);
      var body = f.type.body, fin = f.type.fin;
      c.lineJoin = 'round';
      var shape = f.type.shape;
      if (shape === 'turtle') {
        c.beginPath(); c.ellipse(0, 0, 40, 30, 0, 0, U.TAU); c.fillStyle = body; c.fill();
        c.strokeStyle = 'rgba(20,52,58,.5)'; c.lineWidth = 2; c.stroke();
        c.fillStyle = fin;
        c.beginPath(); c.ellipse(-30, -26, 16, 8, -.5 + wig * .2, 0, U.TAU); c.fill();
        c.beginPath(); c.ellipse(-30, 26, 16, 8, .5 - wig * .2, 0, U.TAU); c.fill();
        c.beginPath(); c.ellipse(34, -18, 14, 7, .4, 0, U.TAU); c.fill();
        c.beginPath(); c.ellipse(34, 18, 14, 7, -.4, 0, U.TAU); c.fill();
        c.beginPath(); c.ellipse(46, 0, 10, 8, 0, 0, U.TAU); c.fillStyle = body; c.fill();
        c.beginPath(); c.arc(52, -3, 2.4, 0, U.TAU); c.fillStyle = '#12262b'; c.fill();
        // shell pattern
        c.strokeStyle = 'rgba(255,255,255,.25)'; c.lineWidth = 2;
        for (var i = 0; i < 3; i++) { c.beginPath(); c.arc(-10 + i * 14, 0, 10, 0, U.TAU); c.stroke(); }
        c.restore(); return;
      }
      if (shape === 'ray') {
        c.beginPath();
        c.moveTo(50, 0);
        c.quadraticCurveTo(10, -46, -34, -18 + wig * 6);
        c.quadraticCurveTo(-6, 0, -34, 18 + wig * 6);
        c.quadraticCurveTo(10, 46, 50, 0);
        c.fillStyle = body; c.fill();
        c.strokeStyle = 'rgba(20,52,58,.45)'; c.lineWidth = 1.6; c.stroke();
        c.beginPath(); c.moveTo(-30, 0); c.lineTo(-80, 10 + wig * 8); c.strokeStyle = body; c.lineWidth = 3; c.stroke();
        c.beginPath(); c.arc(34, -6, 2, 0, U.TAU); c.fillStyle = '#12262b'; c.fill();
        c.restore(); return;
      }
      // tail
      c.beginPath();
      c.moveTo(-28, 0);
      c.quadraticCurveTo(-44, -8 + wig * 6, -58, -20 + wig * 12);
      c.quadraticCurveTo(-46, -2, -48, 0);
      c.quadraticCurveTo(-46, 2, -58, 20 + wig * 12);
      c.quadraticCurveTo(-44, 8 + wig * 6, -28, 0);
      c.fillStyle = fin; c.fill();
      c.strokeStyle = 'rgba(20,52,58,.35)'; c.lineWidth = 1.2; c.stroke();
      // body
      var rx = shape === 'long' ? 42 : shape === 'flat' ? 28 : 36;
      var ry = shape === 'flat' ? 30 : shape === 'shark' ? 15 : shape === 'wrasse' ? 24 : 20;
      c.beginPath();
      c.moveTo(rx, 0);
      c.bezierCurveTo(rx * .62, -ry, -rx * .55, -ry, -rx, 0);
      c.bezierCurveTo(-rx * .55, ry, rx * .62, ry, rx, 0);
      c.fillStyle = body; c.fill();
      c.strokeStyle = 'rgba(20,52,58,.45)'; c.lineWidth = 1.6; c.stroke();
      // pectoral
      c.beginPath();
      c.moveTo(6, ry * .3);
      c.quadraticCurveTo(-6, ry + 12, 18, ry * .55);
      c.closePath(); c.fillStyle = fin; c.fill();
      // dorsal
      c.beginPath();
      c.moveTo(-14, -ry + 3);
      c.quadraticCurveTo(0, -ry - 16, 14, -ry + 2);
      c.closePath(); c.fillStyle = fin; c.fill();
      // stripes
      if (f.type.id === 'clown') {
        c.fillStyle = '#fdf6e7';
        c.fillRect(-14, -ry, 7, ry * 2);
        c.fillRect(10, -ry, 6, ry * 2);
      }
      if (f.type.id === 'emperor' || f.type.id === 'idol') {
        c.strokeStyle = 'rgba(255,210,60,.85)'; c.lineWidth = 4;
        c.beginPath(); c.moveTo(-10, -ry); c.quadraticCurveTo(-2, 0, -10, ry); c.stroke();
      }
      if (f.type.id === 'surgeon') {
        c.fillStyle = 'rgba(20,40,120,.35)';
        c.beginPath(); c.ellipse(0, 4, rx * .7, ry * .3, 0, 0, U.TAU); c.fill();
      }
      // eye
      c.beginPath(); c.arc(rx * .6, -ry * .2, 2.8, 0, U.TAU); c.fillStyle = '#12262b'; c.fill();
      c.beginPath(); c.arc(rx * .6 + 1, -ry * .2 - 1, .9, 0, U.TAU); c.fillStyle = '#fff'; c.fill();
      c.restore();
    }
  });
})();
