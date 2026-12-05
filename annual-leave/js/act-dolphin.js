/* 请年假 — 看海豚 */
(function () {
  'use strict';
  window.App.registerActivity('dolphin', function (app, opts) {
    var t = 0, done = false, result = null;
    var waterY = 556;
    var boatX = 300, boatTarget = 300;
    var podX = 700, podDir = 1, excite = 0;
    var dolphins = [], shots = [], combo = 0, best = 0;
    var flash = 0, freeze = 0, finale = -1, timeLeft = 110;
    var splash = [], lens = 0, shutter = { x: 640, y: 640, r: 34 };
    var msg = '', msgT = 0, card = null, cardT = 0;

    function makePod() {
      dolphins = [];
      for (var i = 0; i < 4; i++) {
        dolphins.push({
          off: (i - 1.5) * 120 + U.rand(-30, 30),
          state: 'swim', jt: 0, jumpDur: U.rand(1.5, 2.1),
          dir: 1, wait: U.rand(.2, 1.4), phase: U.rand(0, 10),
          x: 0, y: 0, rot: 0, size: U.rand(.9, 1.15)
        });
      }
    }
    makePod();

    function startJump(d) {
      d.state = 'jump'; d.jt = 0; d.dir = podDir;
      d.jumpDur = U.rand(1.45, 2.0);
      splash.push({ x: d.x, t: 0, big: true });
      A.sfx('splash');
    }

    function capture(d, x, y) {
      var apex = 1 - Math.abs(d.jt - .5) / .5;
      apex = U.clamp(apex, 0, 1);
      var stars = apex > .8 ? 3 : apex > .5 ? 2 : 1;
      if (stars >= 3) { combo++; A.sfx('perfect'); }
      else { combo = 0; A.sfx('camera'); }
      best = Math.max(best, stars);
      shots.push({ stars: stars, t: 0 });
      flash = 1; freeze = .26;
      A.sfx('camera');
      for (var i = 0; i < 18; i++) {
        FX.add({ x: x, y: y, vx: U.rand(-160, 160), vy: U.rand(-180, 60), life: U.rand(.4, 1), size: U.rand(1.5, 3), color: '#fff6d8', grav: 220, drag: .96 });
      }
      msg = stars >= 3 ? '完美。' : stars === 2 ? '不错。' : '有点糊。';
      msgT = 1.4;
      if (shots.length >= 6) startFinale();
    }

    function startFinale() {
      if (finale >= 0) return;
      finale = 0;
      dolphins.forEach(function (d) { d.state = 'jump'; d.jt = -.2 - Math.random() * .3; d.dir = 1; d.jumpDur = 2.4; });
      A.sfx('chime');
    }

    function finish() {
      if (done) return;
      done = true;
      var n = shots.length;
      var stars = n >= 6 ? 3 : n >= 4 ? 2 : 1;
      result = {
        stars: stars, laughs: Math.min(3, Math.floor(n / 2)),
        title: '回航',
        line: n >= 6 ? '船长说，它们今天心情好。你想，可能是自己心情好。' : '海豚出现过几次。你只顾着看，忘了拍。',
        cap: '海豚跳起来的那一下，我忘了按快门。'
      };
      A.sfx('bell');
    }

    return {
      get done() { return done; },
      get result() { return result; },

      update: function (dt) {
        t += dt;
        if (freeze > 0) { freeze -= dt; return; }
        if (flash > 0) flash = Math.max(0, flash - dt * 2.6);
        if (msgT > 0) msgT -= dt;
        if (finale >= 0) { finale += dt; if (finale > 3.2) { finish(); return; } }
        if (finale < 0 && timeLeft > 0) timeLeft -= dt;
        if (timeLeft <= 0 && finale < 0) { finish(); return; }

        // boat
        boatX = U.damp(boatX, boatTarget, 5, dt);
        boatX = U.clamp(boatX, 140, 1140);

        // pod drift
        podX += podDir * 26 * dt;
        if (podX > 1000) podDir = -1;
        if (podX < 380) podDir = 1;

        var near = Math.abs(boatX - podX) < 420;
        excite = U.damp(excite, near ? 1 : 0, 1.5, dt);

        dolphins.forEach(function (d, i) {
          if (d.state === 'swim') {
            d.wait -= dt * (1.1 + excite * 1.8);
            d.x = podX + d.off + Math.sin(t * .7 + d.phase) * 30;
            d.y = waterY + 20 + Math.sin(t * 1.2 + d.phase) * 8;
            if (d.wait <= 0 && finale < 0) startJump(d);
          } else {
            d.jt += dt / d.jumpDur;
            var k = U.clamp(d.jt, 0, 1);
            d.x = podX + d.off + d.dir * (k * 300 - 150);
            d.y = waterY - Math.sin(k * Math.PI) * (180 + d.size * 40) + 10;
            d.rot = d.dir * (Math.PI / 2 - k * Math.PI) * .55;
            if (d.jt >= 1) {
              splash.push({ x: d.x, t: 0, big: true });
              A.sfx('splash');
              d.state = 'swim'; d.wait = U.rand(1.4, 3.6); d.jt = 0;
            }
          }
        });
        splash.forEach(function (s) { s.t += dt; });
        splash = splash.filter(function (s) { return s.t < 1; });
        shots.forEach(function (s) { s.t += dt; });
      },

      onDown: function (x, y) {
        if (freeze > 0) return;
        // capture if a dolphin is near the tap
        var hit = null;
        dolphins.forEach(function (d) {
          if (d.state !== 'jump') return;
          if (U.dist(x, y, d.x - 0, d.y) < 70) hit = d;
        });
        if (hit) { capture(hit, x, y); return; }
        // 点游着的海豚：让它跳一下，给个即时反馈
        var swim = null;
        dolphins.forEach(function (d) {
          if (d.state === 'swim' && U.dist(x, y, d.x, d.y) < 90) swim = d;
        });
        if (swim) { startJump(swim); return; }
        // steering by tapping the water
        boatTarget = U.clamp(x, 140, 1140);
      },
      onMove: function (x, y) {
        if (Input.down) boatTarget = U.clamp(x, 140, 1140);
      },
      onKey: function (k) {
        if (k === 'a' || k === 'arrowleft') boatTarget -= 60;
        if (k === 'd' || k === 'arrowright') boatTarget += 60;
      },

      render: function () {
        app.bg('dolphin', t, .35);
        var c = G.ctx;

        // sun glitter
        c.save();
        for (var i = 0; i < 46; i++) {
          var gx = 640 + Math.sin(i * 12.9898) * 210 + Math.sin(t * .8 + i) * 14;
          var gy = waterY + (i * 37) % 160;
          c.globalAlpha = .1 + .12 * Math.abs(Math.sin(t * 1.6 + i));
          c.fillStyle = '#fff3c4';
          c.fillRect(gx, gy, 10 + (i % 4) * 8, 2);
        }
        c.restore();

        // dolphins
        dolphins.forEach(function (d) {
          if (d.state === 'jump') { drawDolphin(c, d.x, d.y, d.rot, d.size); return; }
          // 背鳍露出水面
          var sx = d.x, sy = waterY + 6;
          c.save();
          c.fillStyle = 'rgba(18,58,72,.9)';
          c.beginPath();
          c.moveTo(sx - 12, sy);
          c.quadraticCurveTo(sx - 2, sy - 26, sx + 10, sy);
          c.closePath(); c.fill();
          c.strokeStyle = 'rgba(255,255,255,.22)'; c.lineWidth = 1.4;
          c.beginPath(); c.ellipse(sx, sy + 3, 26, 5, 0, 0, U.TAU); c.stroke();
          c.restore();
        });

        // splashes
        splash.forEach(function (s) {
          var a = 1 - s.t;
          c.save(); c.globalAlpha = a * .8; c.fillStyle = '#ffffff';
          for (var i = 0; i < 14; i++) {
            var ang = U.rand(-Math.PI, 0);
            var rr = U.rand(10, 80) * (1 + s.t);
            c.beginPath(); c.arc(s.x + Math.cos(ang) * rr, waterY + Math.sin(ang) * rr * .4 - s.t * 20, 2 * a, 0, U.TAU); c.fill();
          }
          c.restore();
        });

        // boat silhouette
        c.save();
        c.translate(boatX, waterY + 16);
        c.fillStyle = 'rgba(18,58,72,.28)';
        c.beginPath(); c.ellipse(0, 36, 86, 8, 0, 0, U.TAU); c.fill();
        c.fillStyle = '#123a42';
        c.beginPath();
        c.moveTo(-110, 4); c.quadraticCurveTo(-80, 34, 0, 38);
        c.quadraticCurveTo(80, 34, 110, 4); c.quadraticCurveTo(66, 16, 0, 16);
        c.quadraticCurveTo(-66, 16, -110, 4); c.fill();
        c.fillRect(-3, -62, 5, 66);
        c.beginPath(); c.arc(0, -66, 6, 0, U.TAU); c.fill();
        c.beginPath(); c.moveTo(2, -58); c.lineTo(46, -40); c.lineTo(2, -30); c.closePath(); c.fill();
        c.restore();
        // boat wake
        c.save(); c.globalAlpha = .25; c.strokeStyle = '#fff';
        c.beginPath(); c.moveTo(boatX - 70, waterY + 20);
        c.quadraticCurveTo(boatX - 130, waterY + 34, boatX - 176, waterY + 26); c.stroke();
        c.beginPath(); c.moveTo(boatX + 70, waterY + 20);
        c.quadraticCurveTo(boatX + 130, waterY + 34, boatX + 176, waterY + 26); c.stroke();
        c.restore();

        // viewfinder
        c.save();
        c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 2;
        var fx = 80, fy = 90, fw = 1120, fh = 490;
        [[fx, fy, 1, 1], [fx + fw, fy, -1, 1], [fx, fy + fh, 1, -1], [fx + fw, fy + fh, -1, -1]].forEach(function (p) {
          c.beginPath(); c.moveTo(p[0], p[1] + 30 * p[3]); c.lineTo(p[0], p[1]); c.lineTo(p[0] + 30 * p[2], p[1]); c.stroke();
        });
        c.restore();
        // rec dot
        if (Math.sin(t * 4) > 0) {
          c.fillStyle = '#f2613f'; c.beginPath(); c.arc(104, 72, 5, 0, U.TAU); c.fill();
        }

        // HUD
        G.scrimTop(.42, 150);
        G.scrimBot(.42, 110);
        G.text('看海豚', 54 + (G.insetL || 0), 104, { size: 24, color: 'rgba(255,255,255,.96)', serif: true, ls: 4, shadow: 'rgba(60,20,20,.5)' });
        G.text('DOLPHIN WATCH · ' + Math.max(0, Math.ceil(timeLeft)) + 's', 56 + (G.insetL || 0), 132, { size: 12, color: 'rgba(255,255,255,.7)', ls: 3 });
        // captured dots
        for (var i = 0; i < 6; i++) {
          c.beginPath(); c.arc(1140 - i * 24 - (G.insetR || 0), 104, 7, 0, U.TAU);
          c.fillStyle = i < shots.length ? '#fff3c4' : 'rgba(255,255,255,.2)'; c.fill();
        }
        G.text('照片 ' + shots.length + '/6', 1140 - (G.insetR || 0), 142, { size: 10, color: 'rgba(255,255,255,.65)', align: 'right', ls: 2 });

        if (msgT > 0) {
          G.text(msg, 640, 250, { size: 28, color: 'rgba(255,250,235,' + Math.min(1, msgT * 2) + ')', align: 'center', serif: true, ls: 4, shadow: 'rgba(0,0,0,.4)' });
        }
        if (shots.length === 0) {
          c.fillStyle = 'rgba(6,38,45,.5)'; G.rr(640 - 190, 614, 380, 38, 19); c.fill();
          G.text('点海豚拍照 · 点海面移动船', 640, 640, { size: 12, color: 'rgba(255,255,255,.95)', align: 'center', ls: 3 });
        }
        if (finale >= 0) {
          G.text('它们一起跳了起来。', 640, 300, { size: 26, color: 'rgba(255,250,235,' + Math.min(1, finale * 1.5) + ')', align: 'center', serif: true, ls: 4, shadow: 'rgba(0,0,0,.45)' });
        }
        if (flash > 0) { c.fillStyle = 'rgba(255,255,255,' + flash * .8 + ')'; c.fillRect(-600, -300, 2480, 1320); }
        G.vignette(.36);
      }
    };

    function drawDolphin(c, x, y, rot, s) {
      c.save();
      c.translate(x, y); c.rotate(rot); c.scale(s * .82, s * .82);
      c.fillStyle = '#123a48';
      c.strokeStyle = 'rgba(255,220,180,.25)'; c.lineWidth = 1.2;
      // body
      c.beginPath();
      c.moveTo(-52, 4);
      c.bezierCurveTo(-32, -16, 4, -19, 32, -8);
      c.bezierCurveTo(42, -4, 46, 2, 38, 7);
      c.bezierCurveTo(16, 15, -22, 16, -44, 10);
      c.closePath(); c.fill();
      // beak
      c.beginPath(); c.moveTo(38, 0); c.quadraticCurveTo(56, 1, 62, 5); c.quadraticCurveTo(48, 7, 38, 7); c.closePath(); c.fill();
      // dorsal
      c.beginPath(); c.moveTo(-8, -15); c.quadraticCurveTo(2, -34, 16, -14); c.closePath(); c.fill();
      // fluke
      c.beginPath(); c.moveTo(-48, 4); c.lineTo(-70, -8); c.lineTo(-61, 4); c.lineTo(-70, 16); c.closePath(); c.fill();
      // pectoral
      c.beginPath(); c.moveTo(14, 11); c.lineTo(0, 26); c.lineTo(26, 14); c.closePath(); c.fill();
      // eye
      c.fillStyle = 'rgba(255,240,220,.6)';
      c.beginPath(); c.arc(34, 1, 1.7, 0, U.TAU); c.fill();
      c.restore();
    }
  });
})();
