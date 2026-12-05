/* 请年假 — 发呆 */
(function () {
  'use strict';
  window.App.registerActivity('rest', function (app, opts) {
    var t = 0, breath = 0, phase = 'idle', cycles = 0, done = false, result = null;
    var inStart = 0, outStart = 0, inhaleT = 0, exhaleT = 0, scoreSum = 0, scoreN = 0;
    var thought = '', thoughtT = 0, warmth = 0, motes = [], crab = null, bird = null;
    var skipBtn = { x: 1020, y: 68, w: 200, h: 54 };
    var THOUGHTS = ['你听见自己的心跳。', '远处的船开过去了。', '你想起小时候的夏天。', '什么都没做。'];
    var canSkip = false, elapsed = 0;
    var night = !!(opts && opts.slot === 'evening');
    var stars = [];
    for (var si = 0; si < 72; si++) {
      stars.push({ x: U.rand(1280), y: U.rand(0, 330), r: U.rand(.6, 1.9), p: U.rand(0, 10) });
    }

    for (var i = 0; i < 26; i++) {
      motes.push({ x: U.rand(1280), y: U.rand(720), r: U.rand(.8, 2.4), s: U.rand(4, 14), a: U.rand(.15, .5) });
    }

    function cycleDone() {
      cycles++;
      if (cycles >= 4) { finish(); return; }
      thought = THOUGHTS[Math.min(cycles - 1, THOUGHTS.length - 1)];
      thoughtT = 4.2;
      warmth = Math.min(1, warmth + .28);
      A.sfx('chime');
      G.shake(2, .4);
      for (var k = 0; k < 26; k++) {
        var a = U.rand(0, U.TAU), sp = U.rand(20, 90);
        FX.add({ x: 640, y: 380, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: U.rand(.8, 1.8), size: U.rand(1.5, 3.4), color: '#ffd9a0', grav: -8, drag: .97 });
      }
      if (cycles >= 1) canSkip = true;
    }

    function finish() {
      if (done) return;
      done = true;
      var avg = scoreN ? scoreSum / scoreN : .7;
      var stars = avg > .82 ? 3 : avg > .55 ? 2 : 1;
      result = {
        stars: stars, laughs: stars, energy: 42,
        title: '什么都没做',
        line: '海浪一遍一遍地过来。你没有想工作的事，大概有十分钟。',
        cap: '什么都没做。这一天也很好。'
      };
      A.sfx('bell');
    }

    return {
      get done() { return done; },
      get result() { return result; },

      update: function (dt) {
        t += dt; elapsed += dt;
        if (phase === 'inhale') {
          breath = Math.min(1, breath + dt / 3.8);
          if (breath >= 1) { phase = 'holding'; }
        } else if (phase === 'holding') {
          breath = Math.min(1, breath + dt / 12);
        } else if (phase === 'exhale') {
          breath = Math.max(0, breath - dt / 5.6);
          if (breath <= 0.02) {
            if (inhaleT > 1.0) {
              var si = 1 - Math.min(1, Math.abs(inhaleT - 3.8) / 3.2);
              var se = 1 - Math.min(1, Math.abs(exhaleT - 5.6) / 4.2);
              scoreSum += (si + se) / 2; scoreN++;
              cycleDone();
            }
            phase = 'idle'; inhaleT = 0; exhaleT = 0; breath = 0;
          }
        }
        if (phase === 'exhale') exhaleT += dt;
        if (thoughtT > 0) thoughtT -= dt;
        if (elapsed > 70) { finish(); return; }
        if (elapsed > 6) canSkip = true;
        warmth = Math.min(1, warmth + dt * .006);
        motes.forEach(function (m) {
          m.y -= m.s * dt; m.x += Math.sin(t * .3 + m.y * .01) * 4 * dt;
          if (m.y < -10) { m.y = 730; m.x = U.rand(1280); }
        });
        if (!crab && elapsed > 9) crab = { x: -60, y: 646, t: 0 };
        if (crab) { crab.x += 22 * dt; crab.t += dt; if (crab.x > 1340) crab = null; }
        if (!bird && elapsed > 14) bird = { x: -40, y: 150, t: 0 };
        if (bird) { bird.x += 40 * dt; bird.t += dt; if (bird.x > 1340) bird = null; }
      },

      onDown: function (x, y) {
        var skx = skipBtn.x - (G.insetR || 0);
        if (x >= skx && x <= skx + skipBtn.w && y >= skipBtn.y && y <= skipBtn.y + skipBtn.h) {
          A.sfx('click'); finish(); return;
        }
        if (phase === 'inhale' || phase === 'holding') return;
        phase = 'inhale'; inStart = t; breath = Math.max(breath, .02);
      },

      render: function () {
        app.bg('rest', t, .35);
        var c = G.ctx;
        G.scrimTop(.38, 140);
        G.scrimBot(.4, 160);

        if (night) {
          // 夜色：压暗海边，换成星空
          var ng = c.createLinearGradient(0, 0, 0, 720);
          ng.addColorStop(0, 'rgba(6,12,36,.78)');
          ng.addColorStop(.52, 'rgba(8,22,46,.62)');
          ng.addColorStop(1, 'rgba(4,16,28,.5)');
          c.fillStyle = ng; c.fillRect(0, 0, 1280, 720);
          // 星星
          stars.forEach(function (s, i) {
            c.globalAlpha = .35 + .55 * Math.abs(Math.sin(t * .8 + s.p));
            c.fillStyle = i % 9 === 0 ? '#ffeec2' : '#eaf3ff';
            c.beginPath(); c.arc(s.x, s.y, s.r, 0, U.TAU); c.fill();
            if (i % 17 === 0) {
              c.globalAlpha *= .5;
              c.strokeStyle = '#fff'; c.lineWidth = .8;
              c.beginPath(); c.moveTo(s.x - 4, s.y); c.lineTo(s.x + 4, s.y);
              c.moveTo(s.x, s.y - 4); c.lineTo(s.x, s.y + 4); c.stroke();
            }
          });
          c.globalAlpha = 1;
          // 月亮
          var mg = c.createRadialGradient(940, 150, 10, 940, 150, 130);
          mg.addColorStop(0, 'rgba(255,246,214,.5)');
          mg.addColorStop(1, 'rgba(255,246,214,0)');
          c.fillStyle = mg; c.fillRect(800, 0, 300, 320);
          c.fillStyle = '#fbf2d2';
          c.beginPath(); c.arc(940, 150, 34, 0, U.TAU); c.fill();
          c.fillStyle = 'rgba(210,200,170,.45)';
          c.beginPath(); c.arc(930, 140, 7, 0, U.TAU); c.fill();
          c.beginPath(); c.arc(950, 162, 4.5, 0, U.TAU); c.fill();
          c.beginPath(); c.arc(936, 166, 3, 0, U.TAU); c.fill();
          // 海面月光
          c.save(); c.globalAlpha = .16;
          for (var mi = 0; mi < 16; mi++) {
            c.fillStyle = '#fff3c8';
            c.fillRect(900 + Math.sin(t * .7 + mi) * 10, 350 + mi * 12, 22 + (mi % 4) * 10, 2.5);
          }
          c.restore();
        }

        // warm / cool light grows with each breath cycle
        var g = c.createRadialGradient(700, 300, 40, 700, 300, 700);
        if (night) {
          g.addColorStop(0, 'rgba(150,190,255,' + (.05 + warmth * .07 + breath * .04) + ')');
          g.addColorStop(1, 'rgba(150,190,255,0)');
        } else {
          g.addColorStop(0, 'rgba(255,220,160,' + (.08 + warmth * .12 + breath * .05) + ')');
          g.addColorStop(1, 'rgba(255,220,160,0)');
        }
        c.fillStyle = g; c.fillRect(0, 0, 1280, 720);

        // drifting sea shimmer
        c.save();
        for (var i = 0; i < 40; i++) {
          var sx = (i * 37 + Math.sin(t * .4 + i) * 12) % 1280;
          var sy = 330 + (i * 53) % 120;
          c.globalAlpha = .05 + .05 * Math.sin(t * 1.4 + i * 1.7);
          c.fillStyle = '#fff6d8';
          c.fillRect(sx, sy, 10 + (i % 4) * 6, 2);
        }
        c.restore();

        // floating motes
        motes.forEach(function (m) {
          c.globalAlpha = m.a * (.6 + .4 * Math.sin(t + m.x));
          c.fillStyle = '#fff4d6';
          c.beginPath(); c.arc(m.x, m.y, m.r, 0, U.TAU); c.fill();
        });
        c.globalAlpha = 1;

        if (crab) {
          c.fillStyle = '#f2a08c';
          for (var l = 0; l < 3; l++) { c.fillRect(crab.x - 12, crab.y - 6 + l * 5, 7, 2); c.fillRect(crab.x + 8, crab.y - 6 + l * 5, 7, 2); }
          c.beginPath(); c.ellipse(crab.x, crab.y - 10, 12, 8, 0, 0, U.TAU); c.fill();
          c.fillStyle = '#2b1b16'; c.beginPath(); c.arc(crab.x - 4, crab.y - 16, 1.6, 0, U.TAU); c.arc(crab.x + 4, crab.y - 16, 1.6, 0, U.TAU); c.fill();
        }
        if (bird) {
          c.strokeStyle = 'rgba(40,60,60,.5)'; c.lineWidth = 2;
          var flap = Math.sin(bird.t * 8) * 6;
          c.beginPath(); c.moveTo(bird.x - 14, bird.y + flap); c.quadraticCurveTo(bird.x, bird.y - 6, bird.x, bird.y);
          c.quadraticCurveTo(bird.x, bird.y - 6, bird.x + 14, bird.y + flap); c.stroke();
        }

        // breathing ring
        var cx = 640, cy = 388;
        var r = 78 + breath * 118;
        c.save();
        c.globalAlpha = .38 + breath * .3;
        c.strokeStyle = 'rgba(255,250,232,1)';
        c.lineWidth = 2.2;
        for (var k = 0; k < 3; k++) {
          c.beginPath(); c.arc(cx, cy, r - k * 22, 0, U.TAU); c.stroke();
        }
        c.globalAlpha = .07 + breath * .12;
        c.fillStyle = '#fff2d0';
        c.beginPath(); c.arc(cx, cy, r, 0, U.TAU); c.fill();
        c.restore();

        // instruction
        if (cycles < 4) {
          var msg = breath < .06 && phase !== 'exhale' ? '按住，吸气' : (phase === 'exhale' ? '松开，呼气' : '慢慢来');
          c.save();
          c.fillStyle = 'rgba(6,38,45,.42)';
          G.rr(640 - 108, 524, 216, 38, 19); c.fill();
          c.restore();
          G.text(msg, 640, 549, { size: 15, color: 'rgba(255,250,236,' + (.8 + breath * .2) + ')', align: 'center', ls: 6, serif: true });
        }

        // cycle dots
        c.save();
        c.fillStyle = 'rgba(6,38,45,.42)';
        G.rr(640 - 46, 606, 92, 26, 13); c.fill();
        c.restore();
        for (var d = 0; d < 3; d++) {
          c.beginPath(); c.arc(618 + d * 22, 592, 3.2, 0, U.TAU);
          c.fillStyle = d < cycles ? 'rgba(255,210,140,.95)' : 'rgba(255,248,232,.5)';
          c.fill();
        }

        // thought
        if (thoughtT > 0) {
          var a = thoughtT > 3.4 ? (4.2 - thoughtT) / .8 : Math.min(1, thoughtT / 1.2);
          G.text(thought, 640, 300, { size: 26, color: 'rgba(255,250,238,' + a + ')', align: 'center', serif: true, ls: 4, shadow: 'rgba(0,0,0,.3)' });
        }

        // title
        G.text(night ? '发呆 · 夜' : '发呆', 64 + (G.insetL || 0), 104, { size: 26, color: 'rgba(255,248,232,.95)', serif: true, ls: 8, shadow: 'rgba(0,30,40,.4)' });
        G.text('DO NOTHING', 66 + (G.insetL || 0), 132, { size: 9, color: 'rgba(255,248,232,.6)', ls: 4 });

        var skx = skipBtn.x - (G.insetR || 0);
        G.rr(skx, skipBtn.y, skipBtn.w, skipBtn.h, 27);
        c.fillStyle = 'rgba(6,38,45,.6)'; c.fill();
        c.strokeStyle = 'rgba(255,248,232,.55)'; c.lineWidth = 1.5; c.stroke();
        G.text('结束发呆', skx + skipBtn.w / 2, skipBtn.y + 34, { size: 16, color: 'rgba(255,248,232,.95)', align: 'center', ls: 2 });
        G.vignette(.35);
      },

      onUp: function () {
        if (phase === 'inhale' || phase === 'holding') {
          inhaleT = t - inStart;
          phase = 'exhale';
        }
      },

      enter: function () {
        phase = 'idle';
      }
    };
  });
})();
