/* 度假 — 龙虾 BBQ */
(function () {
  'use strict';
  window.App.registerActivity('bbq', function (app, opts) {
    var t = 0, done = false, result = null;
    var lobsters = [], served = 0, perfects = 0, ok = 0, burnt = 0;
    var timeLeft = 52, ended = false, settleT = 0, toast = '', toastT = 0;
    var smoke = [], sparks = [], flash = 0;
    var GREEN = [.55, .88];

    [{ x: 640, y: 400, sp: .055 }, { x: 770, y: 392, sp: .065 }, { x: 900, y: 402, sp: .05 }].forEach(function (s) {
      lobsters.push({ x: s.x, y: s.y, sp: s.sp, cook: U.rand(0, .08), state: 'raw', flash: 0 });
    });

    function finish() {
      if (done) return;
      done = true;
      var stars = (perfects >= 2 && burnt === 0) ? 3 : (perfects + ok >= 2 ? 2 : 1);
      result = {
        stars: stars, laughs: Math.min(3, perfects),
        title: '烤好了',
        line: perfects >= 3 ? '三只都刚好。你第一次觉得，火候是件很具体的事。' : '有一只焦了。但海风一吹，好像也没关系。',
        cap: '炭火把龙虾烤得通红。有人递来一只，说，趁热。'
      };
      A.sfx('bell');
    }

    function puff(x, y, n, col) {
      for (var i = 0; i < n; i++) {
        smoke.push({ x: x + U.rand(-16, 16), y: y - 10, vx: U.rand(-14, 14), vy: U.rand(-40, -18), r: U.rand(4, 10), life: U.rand(.8, 1.6), a: .35 });
        if (col) sparks.push({ x: x, y: y, vx: U.rand(-70, 70), vy: U.rand(-110, -20), life: U.rand(.3, .7), size: U.rand(1.4, 3) });
      }
    }

    function flip(i) {
      if (ended) return;
      var l = lobsters[i];
      if (l.state !== 'raw') return;
      if (l.cook < .45) {
        l.flash = .6; A.sfx('tick'); toast = '还没熟'; toastT = 1.2;
        return;
      }
      l.flash = 1;
      if (l.cook <= GREEN[1]) {
        l.state = 'done'; served++;
        if (l.cook >= GREEN[0]) {
          perfects++; A.sfx('perfect');
          toast = '刚好！'; toastT = 1.1;
          for (var k = 0; k < 16; k++) {
            sparks.push({ x: l.x, y: l.y - 12, vx: U.rand(-120, 120), vy: U.rand(-160, -30), life: U.rand(.4, .9), size: U.rand(1.5, 3.4) });
          }
        } else {
          ok++; A.sfx('good');
          toast = '熟了'; toastT = .9;
        }
        puff(l.x, l.y, 10, true);
      } else {
        l.state = 'burnt'; burnt++; A.sfx('miss');
        toast = '焦了…'; toastT = 1.3;
        puff(l.x, l.y, 14, false);
      }
      if (served + burnt >= 3) { ended = true; settleT = 0; }
    }

    return {
      get done() { return done; },
      get result() { return result; },

      enter: function () { A.music('night'); },

      update: function (dt) {
        t += dt;
        if (toastT > 0) toastT -= dt;
        if (flash > 0) flash -= dt * 3;
        lobsters.forEach(function (l) {
          if (l.flash > 0) l.flash = Math.max(0, l.flash - dt * 2.5);
          if (l.state !== 'raw') return;
          l.cook += dt * l.sp;
          if (l.cook >= 1.02) {
            l.state = 'burnt'; burnt++; A.sfx('miss');
            toast = '焦了…'; toastT = 1.3;
            puff(l.x, l.y, 12, false);
            if (served + burnt >= 3) { ended = true; settleT = 0; }
          }
        });
        // 烟
        if (Math.random() < dt * 6) puff(770 + U.rand(-90, 90), 420, 1, false);
        smoke.forEach(function (s) {
          s.x += s.vx * dt; s.y += s.vy * dt; s.vy *= .99; s.r += dt * 8; s.life -= dt; s.a -= dt * .22;
        });
        smoke = smoke.filter(function (s) { return s.life > 0 && s.a > 0; });
        sparks.forEach(function (s) {
          s.x += s.vx * dt; s.y += s.vy * dt; s.vy += 160 * dt; s.life -= dt;
        });
        sparks = sparks.filter(function (s) { return s.life > 0; });
        if (ended) { settleT += dt; if (settleT > 1.1) finish(); return; }
        timeLeft -= dt;
        if (timeLeft <= 0) { ended = true; settleT = 0; }
      },

      onDown: function (x, y) {
        if (ended) return;
        var best = -1, bd = 70;
        for (var i = 0; i < lobsters.length; i++) {
          var d = U.dist(x, y, lobsters[i].x, lobsters[i].y);
          if (d < bd) { bd = d; best = i; }
        }
        if (best >= 0) flip(best);
      },
      onKey: function (k) {
        if (k === '1') flip(0);
        if (k === '2') flip(1);
        if (k === '3') flip(2);
      },

      render: function () {
        app.bg('bbq', t, .25);
        var c = G.ctx;
        G.scrimTop(.42, 150);
        G.scrimBot(.5, 140);

        // 火光
        var fg = c.createRadialGradient(770, 450, 20, 770, 450, 280);
        fg.addColorStop(0, 'rgba(255,150,70,.22)');
        fg.addColorStop(1, 'rgba(255,120,50,0)');
        c.fillStyle = fg; c.fillRect(-600, -300, 2480, 1320);

        // 龙虾
        lobsters.forEach(function (l) {
          drawLobster(c, l, GREEN);
        });

        // 烟
        smoke.forEach(function (s) {
          c.globalAlpha = Math.max(0, s.a);
          c.fillStyle = '#d8dde0';
          c.beginPath(); c.arc(s.x, s.y, s.r, 0, U.TAU); c.fill();
        });
        c.globalAlpha = 1;
        sparks.forEach(function (s) {
          c.globalAlpha = Math.min(1, s.life * 2);
          c.fillStyle = '#ffcf6a';
          c.beginPath(); c.arc(s.x, s.y, s.size, 0, U.TAU); c.fill();
        });
        c.globalAlpha = 1;

        // HUD
        G.text('龙虾 BBQ', 54 + (G.insetL || 0), 104, { size: 24, color: 'rgba(255,250,236,.96)', serif: true, ls: 4, shadow: 'rgba(0,30,40,.5)' });
        G.text('LOBSTER BBQ · ' + Math.max(0, Math.ceil(timeLeft)) + 's', 56 + (G.insetL || 0), 132, { size: 12, color: 'rgba(255,250,236,.7)', ls: 3 });
        G.text('已烤好 ' + served + ' / 3', 56 + (G.insetL || 0), 166, { size: 13, color: 'rgba(255,250,236,.85)', ls: 2 });

        if (toastT > 0) {
          G.text(toast, 640, 340, { size: 26, color: toast === '刚好！' ? '#ffd98a' : 'rgba(255,250,236,.9)', align: 'center', serif: true, ls: 4, shadow: 'rgba(0,0,0,.4)' });
        }
        if (timeLeft > 0 && !ended && served + burnt < 3) {
          c.fillStyle = 'rgba(6,38,45,.5)'; G.rr(640 - 175, 590, 350, 36, 18); c.fill();
          G.text('绿区里点龙虾翻面', 640, 614, { size: 14, color: 'rgba(255,248,232,.95)', align: 'center', ls: 2 });
        }
        if (ended) G.text(burnt === 0 ? '刚好！' : '开饭', 640, 300, { size: 34, color: 'rgba(255,240,200,' + Math.min(1, settleT * 1.6) + ')', align: 'center', serif: true, ls: 6 });
        G.vignette(.34);
      }
    };
  });

  function drawLobster(c, l, GREEN) {
    var x = l.x, y = l.y;
    var burnt = l.state === 'burnt';
    var body = burnt ? '#4a2a22' : (l.cook > .55 ? '#e0563a' : '#d9734a');
    c.save();
    c.translate(x, y);
    c.scale(1.5, 1.5);
    if (l.flash > 0) { c.translate(U.rand(-2, 2), U.rand(-2, 2)); }
    // 尾巴
    c.fillStyle = body;
    for (var i = 0; i < 3; i++) {
      c.beginPath(); c.ellipse(-24 - i * 9, i * 2 - 2, 9, 6, -.2, 0, U.TAU); c.fill();
    }
    // 身体
    c.beginPath(); c.ellipse(0, 0, 25, 13, 0, 0, U.TAU); c.fill();
    // 钳子
    c.beginPath(); c.ellipse(23, -9, 10, 6, -.5, 0, U.TAU); c.fill();
    c.beginPath(); c.ellipse(23, 9, 10, 6, .5, 0, U.TAU); c.fill();
    // 触须
    c.strokeStyle = burnt ? 'rgba(80,40,30,.8)' : 'rgba(120,50,30,.85)'; c.lineWidth = 1.6;
    c.beginPath(); c.moveTo(24, -14); c.quadraticCurveTo(40, -22, 48, -14); c.stroke();
    c.beginPath(); c.moveTo(24, 14); c.quadraticCurveTo(40, 22, 48, 14); c.stroke();
    // 眼睛
    c.fillStyle = '#2a1a14';
    c.beginPath(); c.arc(15, -4, 1.8, 0, U.TAU); c.fill();
    c.beginPath(); c.arc(15, 4, 1.8, 0, U.TAU); c.fill();
    // 熟度条
    if (l.state === 'raw') {
      var inGreen = l.cook >= GREEN[0] && l.cook <= GREEN[1];
      if (inGreen) {
        c.save();
        c.globalAlpha = .3 + .22 * Math.sin(Date.now() / 140);
        c.strokeStyle = '#7fe3d5'; c.lineWidth = 4;
        c.beginPath(); c.arc(0, 0, 36, 0, U.TAU); c.stroke();
        c.restore();
      }
      var bw = 68, bx = -bw / 2, by = -58;
      c.fillStyle = 'rgba(8,20,24,.6)'; G.rr(bx, by, bw, 9, 4.5); c.fill();
      // 绿区
      c.fillStyle = inGreen ? 'rgba(127,227,213,.85)' : 'rgba(127,227,213,.45)';
      G.rr(bx + bw * GREEN[0], by, bw * (GREEN[1] - GREEN[0]), 9, 4); c.fill();
      c.fillStyle = l.cook > GREEN[1] ? '#ff8f5a' : '#ffd23f';
      G.rr(bx + 1, by + 1, (bw - 2) * Math.min(1, l.cook), 7, 3.5); c.fill();
      c.strokeStyle = 'rgba(255,255,255,.45)'; c.lineWidth = 1;
      c.strokeRect(bx + bw * GREEN[0], by, bw * (GREEN[1] - GREEN[0]), 9);
    }
    if (l.state === 'done') {
      c.fillStyle = '#7fe3d5';
      G.text('✓', 0, -34, { size: 18, color: '#7fe3d5', align: 'center' });
    }
    if (burnt) {
      G.text('焦', 0, -34, { size: 14, color: '#ff9d7a', align: 'center' });
    }
    c.restore();
  }
})();
