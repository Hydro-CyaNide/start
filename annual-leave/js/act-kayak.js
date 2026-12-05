/* 请年假 — 皮划艇 */
(function () {
  'use strict';
  window.App.registerActivity('kayak', function (app, opts) {
    var t = 0, done = false, result = null;
    var kx = 0, ky = 0, heading = -Math.PI / 2, speed = 0;
    var maxSpeed = 250;
    var held = 0, lastPaddle = 0, paddleT = 0, streak = 0;
    var gates = [], nextGate = 0, passed = 0, perfects = 0, combo = 0, flow = 0, flowT = 0;
    var wake = [], ripples = [], splashes = [];
    var strokeAnim = 0, strokeSide = 1, timeLeft = 80;
    var cam = { x: 0, y: 0 };
    var flashT = 0, startT = 0, finishAnim = -1;

    // 赛道：从岛的浅滩出发，绕到沙洲
    (function build() {
      var x = 0, y = 0, a = -Math.PI / 2;
      for (var i = 0; i < 16; i++) {
        a = -Math.PI / 2 + Math.sin(i * .82 + .4) * .95;
        var d = 420 + (i % 3) * 30;
        x += Math.cos(a) * d; y += Math.sin(a) * d;
        gates.push({ x: x, y: y, hit: false, a: a });
      }
    })();

    var patches = (function () {
      var rnd = U.seeded(11), out = [];
      // 出发点的浅滩与珊瑚
      for (var s = 0; s < 7; s++) {
        out.push({ x: (rnd() - .5) * 1100, y: 120 + rnd() * 700, r: 90 + rnd() * 190, a: .07 + rnd() * .09, col: rnd() < .5 ? '247,230,196' : '255,160,120', flat: .5 + rnd() * .3, rot: rnd() * Math.PI });
      }
      // 沿航道铺浅滩与珊瑚
      gates.forEach(function (g, i) {
        out.push({ x: g.x + (rnd() - .5) * 360, y: g.y + (rnd() - .5) * 360, r: 180 + rnd() * 260, a: .08 + rnd() * .08, col: rnd() < .5 ? '247,230,196' : '255,255,255', flat: .5 + rnd() * .3, rot: rnd() * Math.PI });
        out.push({ x: g.x + (rnd() - .5) * 300, y: g.y + (rnd() - .5) * 300, r: 60 + rnd() * 90, a: .13 + rnd() * .1, col: rnd() < .5 ? '255,150,110' : '120,210,190', flat: .6 + rnd() * .3, rot: rnd() * Math.PI });
      });
      for (var i = 0; i < 26; i++) {
        out.push({
          x: (rnd() - .5) * 7000, y: (rnd() - .5) * 7000,
          r: 140 + rnd() * 460, a: .05 + rnd() * .08,
          col: rnd() < .5 ? '247,230,196' : (rnd() < .5 ? '255,176,140' : '255,255,255'),
          flat: .45 + rnd() * .4, rot: rnd() * Math.PI
        });
      }
      return out;
    })();

    function drawIsland(wx, wy, r, palms) {
      var c = G.ctx, sx = wx - cam.x, sy = wy - cam.y;
      if (sx < -400 || sx > 1680 || sy < -400 || sy > 1120) return;
      var g = c.createRadialGradient(sx, sy, r * .2, sx, sy, r * 1.55);
      g.addColorStop(0, 'rgba(196,244,228,.6)'); g.addColorStop(1, 'rgba(196,244,228,0)');
      c.fillStyle = g; c.beginPath(); c.ellipse(sx, sy, r * 1.55, r * 1.05, 0, 0, U.TAU); c.fill();
      c.fillStyle = '#f7e6c4'; c.beginPath(); c.ellipse(sx, sy, r, r * .62, 0, 0, U.TAU); c.fill();
      c.fillStyle = '#efd4a6'; c.beginPath(); c.ellipse(sx, sy + r * .12, r * .7, r * .38, 0, 0, U.TAU); c.fill();
      c.fillStyle = '#2f9e6f';
      for (var i = 0; i < 8; i++) {
        var a = i / 8 * U.TAU, rr = r * (.2 + ((i * 37) % 10) / 42);
        c.beginPath(); c.arc(sx + Math.cos(a) * rr * .6, sy + Math.sin(a) * rr * .34, r * .17, 0, U.TAU); c.fill();
      }
      c.fillStyle = '#1f7a58';
      for (var j = 0; j < 5; j++) {
        var a2 = j / 5 * U.TAU + 1;
        c.beginPath(); c.arc(sx + Math.cos(a2) * r * .35, sy + Math.sin(a2) * r * .2, r * .12, 0, U.TAU); c.fill();
      }
      if (palms) {
        for (var p = 0; p < 3; p++) {
          var px = sx + (-.22 + p * .22) * r, py = sy + (-.04 + (p % 2) * .1) * r;
          c.save();
          c.strokeStyle = '#7a5230'; c.lineWidth = 4; c.lineCap = 'round';
          c.beginPath(); c.moveTo(px, py); c.quadraticCurveTo(px - 4, py - r * .25, px + 4, py - r * .42); c.stroke();
          c.fillStyle = '#2f9e6f';
          for (var k = 0; k < 5; k++) {
            var ang = -Math.PI / 2 + (k - 2) * .55;
            c.beginPath();
            c.ellipse(px + 4 + Math.cos(ang) * r * .15, py - r * .42 + Math.sin(ang) * r * .1, r * .17, r * .045, ang, 0, U.TAU);
            c.fill();
          }
          c.restore();
        }
      }
    }

    function paddle(side) {
      if (finishAnim >= 0) return;
      var alt = side !== lastPaddle;
      var imp = alt ? 108 : 68;
      speed = Math.min(maxSpeed * 1.25, speed + imp);
      heading += side * .1;
      strokeAnim = 1; strokeSide = side;
      lastPaddle = side;
      if (alt) {
        perfects++; streak++;
        flashT = Math.max(flashT, .55);
        A.sfx('good');
      } else {
        streak = 0; A.sfx('splash');
      }
      splashes.push({ x: kx - Math.cos(heading) * 40 + Math.cos(heading + Math.PI / 2) * side * 22, y: ky - Math.sin(heading) * 40 + Math.sin(heading + Math.PI / 2) * side * 22, t: 0, s: side });
      if (streak > 0 && streak % 8 === 0) {
        flow = 2.4; A.sfx('chime');
      }
    }

    function finish() {
      if (done) return;
      done = true;
      var stars = passed >= 14 ? 3 : passed >= 10 ? 2 : 1;
      result = {
        stars: stars, laughs: Math.min(4, Math.floor(perfects / 6)),
        title: '靠岸',
        line: passed >= 14 ? '沙洲的沙子细得像面粉。你把桨横在船上，躺了一会儿。' : '划到一半就累了。但海一直推着你往前走。',
        cap: '划到沙洲的时候，整片海只有我一个人。'
      };
      A.sfx('bell');
    }

    return {
      get done() { return done; },
      get result() { return result; },

      enter: function () { startT = 0; },

      update: function (dt) {
        t += dt; startT += dt;
        if (finishAnim >= 0) {
          finishAnim += dt;
          if (finishAnim > 1.2) finish();
          return;
        }
        if (flashT > 0) flashT -= dt * 2.4;
        if (flowT > 0) flowT -= dt;
        if (flow > 0) { flow -= dt; if (flow < 0) flow = 0; }
        if (strokeAnim > 0) strokeAnim = Math.max(0, strokeAnim - dt * 4);

        // 左/右划：按住转向前进，交替划桨加速
        var leftHeld = held < 0 || Input.key('a') || Input.key('arrowleft');
        var rightHeld = held > 0 || Input.key('d') || Input.key('arrowright');
        if (leftHeld !== rightHeld) {
          var side = leftHeld ? -1 : 1;
          heading += side * 1.15 * dt;
          speed = Math.min(maxSpeed * 1.25, speed + 58 * dt);
          paddleT -= dt;
          if (paddleT <= 0) { paddle(side); paddleT = .34; }
        } else {
          paddleT = 0;
        }

        // 轻微辅助：船头慢慢对准下一个浮标
        var g = gates[Math.min(nextGate, gates.length - 1)];
        var target = Math.atan2(g.y - ky, g.x - kx);
        var diff = ((target - heading + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
        heading += diff * Math.min(1, dt * .55);

        speed = Math.max(0, speed - dt * (16 + speed * .3));
        kx += Math.cos(heading) * speed * dt;
        ky += Math.sin(heading) * speed * dt;

        cam.x = kx - 640; cam.y = ky - 470;

        // gate pass
        if (nextGate < gates.length) {
          var gg = gates[nextGate];
          if (U.dist(kx, ky, gg.x, gg.y) < 96) {
            gg.hit = true; passed++; nextGate++;
            A.sfx('coin'); G.shake(3, .2);
            speed = Math.min(maxSpeed * 1.3, speed + 40);
            for (var i = 0; i < 16; i++) {
              FX.add({ x: 640, y: 470, vx: U.rand(-160, 160), vy: U.rand(-160, 160), life: U.rand(.4, .9), size: U.rand(1.5, 3), color: U.pick(['#ffd98a', '#fff6d8', '#7fe3d5']), grav: 0, drag: .92 });
            }
            if (nextGate >= gates.length) finishAnim = 0;
          }
        }

        // wake
        if (speed > 30) {
          wake.push({ x: kx, y: ky, t: 0, s: speed });
        }
        wake.forEach(function (w) { w.t += dt; });
        wake = wake.filter(function (w) { return w.t < 2.2; });
        splashes.forEach(function (s) { s.t += dt; });
        splashes = splashes.filter(function (s) { return s.t < .6; });

        // ripples
        if (Math.random() < dt * 6) {
          ripples.push({ x: kx + U.rand(-160, 160), y: ky + U.rand(-120, 200), r: U.rand(4, 14), t: 0 });
        }
        ripples.forEach(function (r) { r.t += dt; r.r += dt * 16; });
        ripples = ripples.filter(function (r) { return r.t < 2.4; });

        if (timeLeft > 0) timeLeft -= dt;
        if (timeLeft <= 0) finish();
      },

      onDown: function (x) {
        var side = x < 640 ? -1 : 1;
        held = side;
        paddle(side);
      },
      onUp: function () { held = 0; },
      onKey: function (k) {
        if (k === 'a' || k === 'arrowleft') paddle(-1);
        if (k === 'd' || k === 'arrowright') paddle(1);
      },

      render: function () {
        var c = G.ctx;
        // water base
        var wg = c.createLinearGradient(0, 0, 0, 720);
        wg.addColorStop(0, '#45d4c6'); wg.addColorStop(.5, '#22b6ae'); wg.addColorStop(1, '#118a97');
        c.fillStyle = wg; c.fillRect(-600, -300, 2480, 1320);

        // world-anchored shallow patches (parallax 1:1)
        patches.forEach(function (p) {
          var sx = p.x - cam.x, sy = p.y - cam.y;
          if (sx < -p.r - 100 || sx > 1380 + p.r || sy < -p.r - 100 || sy > 820 + p.r) return;
          var g = c.createRadialGradient(sx, sy, 0, sx, sy, p.r);
          g.addColorStop(0, 'rgba(' + p.col + ',' + p.a + ')');
          g.addColorStop(1, 'rgba(' + p.col + ',0)');
          c.fillStyle = g;
          c.beginPath(); c.ellipse(sx, sy, p.r, p.r * (p.flat || .7), p.rot, 0, U.TAU); c.fill();
        });

        // caustic ripple lines (slow parallax)
        c.save();
        c.globalAlpha = .13;
        c.strokeStyle = '#ffffff'; c.lineWidth = 1.6;
        for (var i = 0; i < 12; i++) {
          var yy = ((i * 97 + t * 8) % 900) - 90;
          c.beginPath();
          for (var xx = 0; xx <= 1280; xx += 40) {
            var wy = yy + Math.sin((xx + cam.x * .4) * .012 + i) * 10;
            if (xx === 0) c.moveTo(xx, wy); else c.lineTo(xx, wy);
          }
          c.stroke();
        }
        c.restore();

        // starting island + finish sandbank
        drawIsland(0, 250, 150, true);
        if (gates.length) drawIsland(gates[gates.length - 1].x, gates[gates.length - 1].y + 90, 150, false);

        // ripples
        ripples.forEach(function (r) {
          var a = 1 - r.t / 2.4;
          c.strokeStyle = 'rgba(255,255,255,' + a * .32 + ')'; c.lineWidth = 1.6;
          c.beginPath(); c.arc(r.x - cam.x, r.y - cam.y, r.r, 0, U.TAU); c.stroke();
        });

        // wake trail
        if (wake.length > 1) {
          c.save();
          for (var i = 1; i < wake.length; i++) {
            var w0 = wake[i - 1], w1 = wake[i];
            var a0 = 1 - w1.t / 2.2;
            c.strokeStyle = 'rgba(255,255,255,' + a0 * .35 + ')';
            c.lineWidth = 2 + a0 * 10;
            c.lineCap = 'round';
            c.beginPath();
            c.moveTo(w0.x - cam.x, w0.y - cam.y);
            c.lineTo(w1.x - cam.x, w1.y - cam.y);
            c.stroke();
            // side foam
            var px2 = Math.cos(heading + Math.PI / 2), py2 = Math.sin(heading + Math.PI / 2);
            c.strokeStyle = 'rgba(255,255,255,' + a0 * .22 + ')'; c.lineWidth = 1.5;
            c.beginPath();
            c.moveTo(w1.x - cam.x + px2 * (8 + a0 * 18), w1.y - cam.y + py2 * (8 + a0 * 18));
            c.lineTo(w0.x - cam.x + px2 * (8 + a0 * 24), w0.y - cam.y + py2 * (8 + a0 * 24));
            c.stroke();
            c.beginPath();
            c.moveTo(w1.x - cam.x - px2 * (8 + a0 * 18), w1.y - cam.y - py2 * (8 + a0 * 18));
            c.lineTo(w0.x - cam.x - px2 * (8 + a0 * 24), w0.y - cam.y - py2 * (8 + a0 * 24));
            c.stroke();
          }
          c.restore();
        }

        // gates
        gates.forEach(function (g, i) {
          if (g.hit) return;
          var sx = g.x - cam.x, sy = g.y - cam.y;
          if (sx < -200 || sx > 1480 || sy < -300 || sy > 900) return;
          var isNext = i === nextGate;
          c.save();
          c.globalAlpha = isNext ? 1 : .35;
          // ring
          c.strokeStyle = isNext ? 'rgba(255,214,120,.95)' : 'rgba(255,255,255,.5)';
          c.lineWidth = isNext ? 5 : 3;
          c.beginPath(); c.ellipse(sx, sy, 78, 46, 0, 0, U.TAU); c.stroke();
          c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 1.5;
          c.beginPath(); c.ellipse(sx, sy, 62, 34, 0, 0, U.TAU); c.stroke();
          if (isNext) {
            c.fillStyle = 'rgba(255,214,120,.14)';
            c.beginPath(); c.ellipse(sx, sy, 78, 46, 0, 0, U.TAU); c.fill();
            G.text(String(i + 1), sx, sy + 6, { size: 16, color: '#fff3cf', align: 'center', serif: true });
          }
          c.restore();
        });

        // splashes
        splashes.forEach(function (s) {
          var a = 1 - s.t / .6;
          c.save(); c.globalAlpha = a * .8;
          for (var i = 0; i < 5; i++) {
            c.fillStyle = '#ffffff';
            c.beginPath();
            c.arc(s.x - cam.x + U.rand(-10, 10) * (1 + s.t * 3), s.y - cam.y + U.rand(-10, 10) * (1 + s.t * 3) - s.t * 20, 2.5 * a, 0, U.TAU);
            c.fill();
          }
          c.restore();
        });

        // kayak
        var sxk = kx - cam.x, syk = ky - cam.y;
        c.save();
        c.translate(sxk, syk); c.rotate(heading + Math.PI / 2);
        // hull shadow
        c.save(); c.globalAlpha = .22; c.fillStyle = '#04262b';
        c.beginPath(); c.ellipse(0, 6, 20, 62, 0, 0, U.TAU); c.fill(); c.restore();
        // hull
        c.beginPath();
        c.moveTo(0, -70);
        c.quadraticCurveTo(22, -20, 20, 30);
        c.quadraticCurveTo(18, 58, 0, 64);
        c.quadraticCurveTo(-18, 58, -20, 30);
        c.quadraticCurveTo(-22, -20, 0, -70);
        c.fillStyle = '#f2b23e'; c.fill();
        c.strokeStyle = 'rgba(20,52,58,.45)'; c.lineWidth = 2; c.stroke();
        c.fillStyle = '#e08a2a';
        c.beginPath(); c.ellipse(0, 18, 12, 30, 0, 0, U.TAU); c.fill();
        // paddler
        c.fillStyle = '#2b4a52';
        c.beginPath(); c.arc(0, -6, 11, 0, U.TAU); c.fill();
        c.fillStyle = '#f0c9a0';
        c.beginPath(); c.arc(0, -8, 7, 0, U.TAU); c.fill();
        // paddle
        var pa = strokeAnim * .9 * strokeSide + .5 * strokeSide;
        c.save();
        c.rotate(pa);
        c.strokeStyle = '#8a5a33'; c.lineWidth = 4; c.lineCap = 'round';
        c.beginPath(); c.moveTo(-56, 0); c.lineTo(56, 0); c.stroke();
        c.fillStyle = '#f2e6c8';
        c.beginPath(); c.ellipse(-62, 0, 12, 7, 0, 0, U.TAU); c.fill();
        c.beginPath(); c.ellipse(62, 0, 12, 7, 0, 0, U.TAU); c.fill();
        c.restore();
        c.restore();

        // speed lines
        if (speed > 170 || flow > 0) {
          c.save();
          c.strokeStyle = 'rgba(255,255,255,' + (.08 + (speed - 170) / 400) + ')';
          c.lineWidth = 2;
          for (var i = 0; i < 14; i++) {
            var a2 = heading + Math.PI + U.rand(-.5, .5);
            var r1 = 120 + Math.random() * 220;
            c.beginPath();
            c.moveTo(sxk + Math.cos(a2) * r1, syk + Math.sin(a2) * r1);
            c.lineTo(sxk + Math.cos(a2) * (r1 + 40), syk + Math.sin(a2) * (r1 + 40));
            c.stroke();
          }
          c.restore();
        }

        // HUD
        G.scrimTop(.42, 150);
        G.scrimBot(.55, 120);
        G.text('皮划艇', 54 + (G.insetL || 0), 104, { size: 24, color: 'rgba(255,255,255,.95)', serif: true, ls: 4, shadow: 'rgba(0,40,50,.5)' });
        G.text('KAYAKING · ' + Math.max(0, Math.ceil(timeLeft)) + 's', 56 + (G.insetL || 0), 132, { size: 12, color: 'rgba(255,255,255,.75)', ls: 3, shadow: 'rgba(0,40,50,.5)' });
        // gate pips
        for (var i = 0; i < gates.length; i++) {
          c.beginPath(); c.arc(56 + i * 16, 162, 4, 0, U.TAU);
          c.fillStyle = gates[i].hit ? '#ffd98a' : 'rgba(255,255,255,.22)'; c.fill();
        }
        G.text(passed + ' / ' + gates.length, 56 + (G.insetL || 0), 188, { size: 12, color: 'rgba(255,255,255,.75)', ls: 2 });
        // speed
        var knots = (speed / 12 * 1.94).toFixed(1);
        G.text(knots, 1210 - (G.insetR || 0), 104, { size: 34, color: '#fff', align: 'right', serif: true });
        G.text('KNOTS', 1212 - (G.insetR || 0), 130, { size: 9, color: 'rgba(255,255,255,.6)', align: 'right', ls: 3 });
        // flow
        if (flow > 0) {
          G.text('FLOW', 1210 - (G.insetR || 0), 164, { size: 12, color: '#ffd98a', align: 'right', ls: 3 });
        }

        // 左右桨按钮
        var btnY = 512, btnH = 66, btnW = 220;
        [[-1, 56], [1, 1004]].forEach(function (p) {
          var bx2 = p[1];
          var on = held === p[0] || (p[0] < 0 ? (Input.key('a') || Input.key('arrowleft')) : (Input.key('d') || Input.key('arrowright')));
          c.save();
          c.globalAlpha = on ? .95 : .6;
          G.rr(bx2, btnY, btnW, btnH, 33);
          c.fillStyle = on ? 'rgba(255,210,140,.62)' : 'rgba(6,38,45,.42)'; c.fill();
          c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 2; c.stroke();
          c.restore();
          G.text(p[0] < 0 ? '← 左桨' : '右桨 →', bx2 + btnW / 2, btnY + 43, { size: 22, color: 'rgba(255,255,255,.96)', align: 'center', ls: 2 });
        });
        G.text('按住左/右转向 · 交替划桨更快', 640, 556, { size: 13, color: 'rgba(255,255,255,.75)', align: 'center', ls: 2, shadow: 'rgba(0,0,0,.4)' });
        if (streak >= 3) {
          G.text('顺手 ×' + streak, 640, 300, { size: 24, color: 'rgba(255,230,170,.9)', align: 'center', serif: true, ls: 4, shadow: 'rgba(0,0,0,.35)' });
        }
        if (flashT > 0) {
          G.text('顺手！', 640, 250, { size: 34 + flashT * 8, color: 'rgba(255,230,170,' + Math.min(1, flashT * 2) + ')', align: 'center', serif: true, ls: 6, shadow: 'rgba(0,0,0,.35)' });
        }
        G.vignette(.3);
      }
    };
  });
})();
