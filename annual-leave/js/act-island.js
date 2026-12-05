/* 度假 — 居民岛（榕树秋千） */
(function () {
  'use strict';
  window.App.registerActivity('island', function (app, opts) {
    var t = 0, done = false, result = null;
    var theta = .34, omega = 0, held = false, pushT = 0, maxAmp = .34;
    var pivot = { x: 648, y: 148 }, L = 258;
    var perfects = 0, pushes = 0, settleT = 0, ended = false, startT = 0;
    var leaves = [], timeLeft = 40;

    for (var i = 0; i < 16; i++) {
      leaves.push({ x: U.rand(140, 1140), y: U.rand(40, 360), s: U.rand(1.6, 4), ph: U.rand(0, 10), sp: U.rand(.4, 1.5) });
    }

    function seatPos(th) {
      return { x: pivot.x + Math.sin(th) * L, y: pivot.y + Math.cos(th) * L };
    }

    function finish() {
      if (done) return;
      done = true;
      var stars = maxAmp >= 1.02 ? 3 : maxAmp >= .72 ? 2 : 1;
      result = {
        stars: stars, laughs: Math.min(3, perfects),
        title: '榕树下',
        line: maxAmp >= 1.12 ? '你荡到最高的那一下，看见了岛另一边的海。' : '秋千慢慢停下来。风还在。',
        cap: '榕树的根垂到沙地上。我在下面荡了很久，没人催我。'
      };
      A.sfx('bell');
    }

    return {
      get done() { return done; },
      get result() { return result; },

      enter: function () { A.music('island'); },

      update: function (dt) {
        t += dt; startT += dt;
        if (ended) {
          settleT += dt;
          omega += -3.2 * Math.sin(theta) * dt;
          omega *= (1 - .3 * dt);
          theta += omega * dt;
          if (settleT > 1.3) finish();
          return;
        }
        if (Input.key(' ')) held = true;
        // 单摆
        omega += -3.2 * Math.sin(theta) * dt;
        omega *= (1 - .12 * dt);
        theta += omega * dt;
        if (Math.abs(theta) > 1.3) { theta = Math.sign(theta) * 1.3; omega *= -.35; }
        // 在最低点推
        if (held && pushT <= 0 && Math.abs(theta) < .22 && Math.abs(omega) > .22) {
          var perfect = Math.abs(theta) < .1;
          omega += Math.sign(omega) * (perfect ? .64 : .44);
          pushes++; pushT = .38;
          if (perfect) { perfects++; A.sfx('perfect'); } else A.sfx('whoosh');
          var sp = seatPos(theta);
          for (var k = 0; k < 7; k++) {
            FX.add({ x: sp.x, y: sp.y + 8, vx: U.rand(-70, 70), vy: U.rand(-90, -20), life: U.rand(.5, 1), size: U.rand(1.5, 3.2), color: U.pick(['#8fbf6a', '#c8d98a', '#f0c27a']), grav: 130, drag: .95 });
          }
        }
        if (pushT > 0) pushT -= dt;
        maxAmp = Math.max(maxAmp, Math.abs(theta));
        if (maxAmp >= 1.02) { ended = true; settleT = 0; A.sfx('chime'); }
        timeLeft -= dt;
        if (timeLeft <= 0) { ended = true; settleT = 0; }
        leaves.forEach(function (l) {
          l.y += l.sp * 12 * dt;
          l.x += Math.sin(t * .6 + l.ph) * 10 * dt;
          if (l.y > 420) { l.y = 30; l.x = U.rand(120, 1160); }
        });
      },

      onDown: function () { if (!ended) held = true; },
      onUp: function () { held = false; },
      onKey: function (k) { if (k === ' ') held = true; },

      render: function () {
        app.bg('island', t, .3);
        var c = G.ctx;
        G.scrimTop(.34, 150);
        G.scrimBot(.42, 150);

        // 飘落的叶子
        leaves.forEach(function (l) {
          c.save();
          c.globalAlpha = .5;
          c.fillStyle = '#8fbf6a';
          c.beginPath(); c.ellipse(l.x, l.y, l.s * 1.8, l.s, Math.sin(t + l.ph) * .8, 0, U.TAU); c.fill();
          c.restore();
        });

        var s = seatPos(theta);
        // 绳子
        c.save();
        c.strokeStyle = '#7a5230'; c.lineWidth = 4; c.lineCap = 'round';
        c.beginPath(); c.moveTo(pivot.x - 8, pivot.y); c.lineTo(s.x - 27, s.y + 5); c.stroke();
        c.beginPath(); c.moveTo(pivot.x + 8, pivot.y); c.lineTo(s.x + 27, s.y + 5); c.stroke();
        // 树杈
        c.fillStyle = '#6b4a2e';
        c.beginPath(); c.arc(pivot.x, pivot.y, 9, 0, U.TAU); c.fill();
        // 座板
        c.fillStyle = '#a9784a'; G.rr(s.x - 33, s.y + 2, 66, 10, 3); c.fill();
        c.fillStyle = 'rgba(0,0,0,.15)'; G.rr(s.x - 33, s.y + 9, 66, 3, 2); c.fill();

        // 人
        c.save();
        c.translate(s.x, s.y);
        c.rotate(theta * .26);
        c.strokeStyle = 'rgba(22,40,46,.92)'; c.lineWidth = 7; c.lineCap = 'round';
        c.beginPath(); c.moveTo(-8, 0); c.lineTo(-15, 34); c.stroke();
        c.beginPath(); c.moveTo(8, 0); c.lineTo(15, 34); c.stroke();
        c.fillStyle = '#e9c98f';
        G.rr(-13, -42, 26, 46, 11); c.fill();
        c.strokeStyle = '#e9c98f'; c.lineWidth = 6;
        c.beginPath(); c.moveTo(-10, -34); c.lineTo(-24, -6); c.stroke();
        c.beginPath(); c.moveTo(10, -34); c.lineTo(24, -6); c.stroke();
        c.fillStyle = '#3a2a22';
        c.beginPath(); c.arc(0, -54, 12, 0, U.TAU); c.fill();
        c.fillStyle = '#f7e6c4';
        c.beginPath(); c.ellipse(0, -64, 17, 4, -.08, 0, U.TAU); c.fill();
        c.restore();
        c.restore();

        // 高度标尺
        var gx = 1188, gy = 300, gh = 230;
        c.save();
        c.fillStyle = 'rgba(6,38,45,.35)'; G.rr(gx, gy, 14, gh, 7); c.fill();
        var frac = Math.min(1, maxAmp / 1.15);
        c.fillStyle = 'rgba(255,210,120,.9)'; G.rr(gx + 2, gy + gh - (gh - 4) * frac, 10, (gh - 4) * frac, 5); c.fill();
        c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 1;
        c.beginPath(); c.moveTo(gx - 6, gy + gh * .18); c.lineTo(gx + 20, gy + gh * .18); c.stroke();
        c.restore();

        // HUD
        G.text('居民岛', 54 + (G.insetL || 0), 104, { size: 24, color: 'rgba(255,252,238,.96)', serif: true, ls: 4, shadow: 'rgba(0,30,40,.45)' });
        G.text('LOCAL ISLAND · ' + Math.max(0, Math.ceil(timeLeft)) + 's', 56 + (G.insetL || 0), 132, { size: 12, color: 'rgba(255,252,238,.7)', ls: 3 });
        G.text('高度', gx + 7, gy - 14, { size: 10, color: 'rgba(255,252,238,.7)', align: 'center', ls: 2 });
        if (perfects > 0) G.text('×' + perfects + ' 刚好', 56 + (G.insetL || 0), 168, { size: 13, color: '#ffd98a', ls: 2 });

        if (startT < 3.2) {
          c.fillStyle = 'rgba(6,38,45,.5)'; G.rr(640 - 170, 596, 340, 36, 18); c.fill();
          G.text('按住屏幕，在最低点往前推', 640, 620, { size: 14, color: 'rgba(255,248,232,.95)', align: 'center', ls: 2 });
        } else if (Math.abs(theta) < .2 && !ended) {
          c.save(); c.globalAlpha = .55 + .25 * Math.sin(t * 8);
          c.strokeStyle = '#ffd98a'; c.lineWidth = 2;
          c.beginPath(); c.arc(640, 600, 18 + Math.sin(t * 6) * 2, 0, U.TAU); c.stroke();
          c.restore();
          G.text('推', 640, 606, { size: 12, color: '#ffd98a', align: 'center', ls: 1 });
        }
        if (ended) G.text('最高点！', 640, 300, { size: 34, color: 'rgba(255,240,200,' + Math.min(1, settleT * 1.6) + ')', align: 'center', serif: true, ls: 6 });
        G.vignette(.32);
      }
    };
  });
})();
