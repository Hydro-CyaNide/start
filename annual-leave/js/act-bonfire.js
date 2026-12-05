/* 请年假 — 篝火晚会（节奏） */
(function () {
  'use strict';
  window.App.registerActivity('bonfire', function (app, opts) {
    var t = 0, done = false, result = null;
    var bpm = 104, stepDur = 60 / bpm / 2;
    var hitY = 500, speed = 340;
    var lanes = [772, 852, 932, 1012], laneW = 76;
    var notes = [], songT = 0, lastT = 0;
    var perfect = 0, good = 0, miss = 0, combo = 0, bestCombo = 0, score = 0;
    var fireScale = 1, shakeT = 0, startT = 0, ended = false;
    var flashLane = [0, 0, 0, 0], judgement = null, judgeT = 0;
    var embers = [], sparks = [];

    // chart
    (function build() {
      var i = 8, n = 240;
      var lane = 1;
      while (i < n) {
        var tt = i * stepDur;
        if (Math.random() < .52) {
          notes.push({ t: tt, lane: lane, judged: false, hit: false });
          if (Math.random() < .14) notes.push({ t: tt, lane: (lane + 2) % 4, judged: false, hit: false });
        }
        lane = (lane + (Math.random() < .5 ? 1 : 3)) % 4;
        i += 1;
        if (i % 32 === 0) i += 8; // 呼吸口
      }
      lastT = notes.length ? notes[notes.length - 1].t : 10;
    })();

    function judge(lane) {
      if (ended) return;
      var best = null, bd = 1e9;
      for (var i = 0; i < notes.length; i++) {
        var n = notes[i];
        if (n.judged || n.lane !== lane) continue;
        var d = Math.abs(n.t - songT);
        if (d < bd) { bd = d; best = n; }
      }
      if (!best || bd > .26) { flashLane[lane] = .3; return; }
      best.judged = true;
      flashLane[lane] = 1;
      if (bd < .10) {
        best.hit = true; perfect++; combo++; score += 100 + combo * 4;
        judgement = 'PERFECT'; judgeT = .7; A.sfx('spark');
        fireScale = Math.min(2.2, fireScale + .05);
        for (var k = 0; k < 12; k++) {
          FX.add({ x: lanes[lane] + laneW / 2, y: hitY, vx: U.rand(-120, 120), vy: U.rand(-220, -40), life: U.rand(.3, .8), size: U.rand(1.5, 3.4), color: U.pick(['#ffd27a', '#ff9d4d', '#fff0c0']), grav: 180, drag: .95 });
        }
      } else if (bd < .18) {
        best.hit = true; good++; combo++; score += 60 + combo * 2;
        judgement = 'GOOD'; judgeT = .5; A.sfx('drum');
      } else {
        miss++; combo = 0; judgement = 'MISS'; judgeT = .5; A.sfx('miss');
      }
      if (combo > bestCombo) bestCombo = combo;
      if (combo > 0 && combo % 20 === 0) { A.sfx('chime'); fireScale = Math.min(2.4, fireScale + .2); }
    }

    function finish() {
      if (done) return;
      done = true;
      var total = perfect + good + miss;
      var acc = total ? (perfect + good * .6) / total : 0;
      var stars = acc >= .78 ? 3 : acc >= .52 ? 2 : 1;
      result = {
        stars: stars, laughs: Math.min(4, Math.floor(bestCombo / 15) + 1),
        title: '火快灭了',
        line: bestCombo >= 30 ? '你跳得比本地人还投入。有人给你递了一杯椰子水。' : '你不太会跳。但没有人看你。',
        cap: '鼓点响起来的时候，好像没有人是游客。'
      };
      A.sfx('bell');
    }

    return {
      get done() { return done; },
      get result() { return result; },

      enter: function () { A.music('bonfire'); },

      update: function (dt) {
        t += dt; startT += dt;
        if (ended) return;
        songT += dt;
        if (judgeT > 0) judgeT -= dt;
        for (var i = 0; i < 4; i++) if (flashLane[i] > 0) flashLane[i] = Math.max(0, flashLane[i] - dt * 4);
        fireScale = U.damp(fireScale, 1 + Math.min(1.1, combo * .012), 2, dt);

        // miss notes that passed
        for (var n = 0; n < notes.length; n++) {
          var o = notes[n];
          if (!o.judged && o.t < songT - .26) { o.judged = true; miss++; combo = 0; }
        }
        if (songT > lastT + 2.2) { ended = true; finish(); }

        // embers
        if (Math.random() < dt * 30) {
          embers.push({ x: 446 + U.rand(-40, 40), y: 560, vy: U.rand(-120, -50), vx: U.rand(-20, 20), life: U.rand(.8, 2.2), size: U.rand(1, 3) });
        }
        embers.forEach(function (e) { e.x += e.vx * dt; e.y += e.vy * dt; e.life -= dt; e.vx += Math.sin(t * 3 + e.y) * 10 * dt; });
        embers = embers.filter(function (e) { return e.life > 0; });
      },

      onDown: function (x, y) {
        if (ended || startT < .4) return;
        var best = -1, bd = 70;
        for (var i = 0; i < 4; i++) {
          var d = Math.abs(x - (lanes[i] + laneW / 2));
          if (d < bd) { bd = d; best = i; }
        }
        if (best >= 0) judge(best);
      },
      onKey: function (k) {
        if (ended || startT < .4) return;
        var map = { d: 0, f: 1, j: 2, k: 3 };
        if (k in map) judge(map[k]);
      },

      render: function () {
        app.bg('bonfire', t, .3);
        var c = G.ctx;

        // fire glow
        var fg = c.createRadialGradient(446, 540, 20, 446, 540, 320 * fireScale);
        fg.addColorStop(0, 'rgba(255,170,80,.42)');
        fg.addColorStop(1, 'rgba(255,120,50,0)');
        c.fillStyle = fg; c.fillRect(-600, -300, 2480, 1320);

        // extra flames
        c.save();
        c.globalCompositeOperation = 'lighter';
        for (var i = 0; i < 9; i++) {
          var fx = 446 + Math.sin(t * 6 + i * 1.7) * 22;
          var fh = (60 + Math.sin(t * 9 + i) * 24) * fireScale;
          c.fillStyle = 'rgba(255,' + (140 + i * 8) + ',60,.16)';
          c.beginPath();
          c.moveTo(fx - 16, 560);
          c.quadraticCurveTo(fx - 8, 560 - fh, fx, 560 - fh * 1.2);
          c.quadraticCurveTo(fx + 8, 560 - fh, fx + 16, 560);
          c.closePath(); c.fill();
        }
        c.restore();

        // embers
        embers.forEach(function (e) {
          c.globalAlpha = Math.min(1, e.life);
          c.fillStyle = '#ffb45a';
          c.beginPath(); c.arc(e.x, e.y, e.size, 0, U.TAU); c.fill();
        });
        c.globalAlpha = 1;

        // dancers
        var pulse = 1 + Math.sin(songT * Math.PI * 2 * bpm / 60) * .04;
        [296, 348, 592, 644].forEach(function (dx, i) {
          var dy = 610 + Math.sin(t * 3 + i) * 3;
          c.save();
          c.fillStyle = 'rgba(14,40,46,.82)';
          c.translate(dx, dy); c.scale(1, pulse);
          c.beginPath(); c.arc(0, -46, 9, 0, U.TAU); c.fill();
          c.beginPath(); c.ellipse(0, -16, 11, 24, 0, 0, U.TAU); c.fill();
          var arm = Math.sin(t * 4 + i * 1.3) * .9;
          c.strokeStyle = 'rgba(14,40,46,.82)'; c.lineWidth = 5; c.lineCap = 'round';
          c.beginPath(); c.moveTo(-8, -28); c.lineTo(-20 - arm * 10, -46 - arm * 12); c.stroke();
          c.beginPath(); c.moveTo(8, -28); c.lineTo(20 + arm * 10, -46 + arm * 12); c.stroke();
          c.restore();
        });

        // lanes
        for (var l = 0; l < 4; l++) {
          var lx = lanes[l];
          c.save();
          c.fillStyle = 'rgba(6,30,36,.42)';
          G.rr(lx, 150, laneW, hitY - 150, 10); c.fill();
          if (flashLane[l] > 0) {
            c.fillStyle = 'rgba(255,200,120,' + flashLane[l] * .26 + ')';
            G.rr(lx, 150, laneW, hitY - 150, 10); c.fill();
          }
          c.strokeStyle = 'rgba(255,220,170,.2)'; c.lineWidth = 1;
          G.rr(lx, 150, laneW, hitY - 150, 10); c.stroke();
          c.restore();
        }

        // notes
        for (var n = 0; n < notes.length; n++) {
          var o = notes[n];
          if (o.judged) continue;
          var y = hitY - (o.t - songT) * speed;
          if (y < 60 || y > 700) continue;
          var lx2 = lanes[o.lane] + laneW / 2;
          c.save();
          var g = c.createRadialGradient(lx2, y, 2, lx2, y, 26);
          g.addColorStop(0, 'rgba(255,250,220,1)');
          g.addColorStop(.35, 'rgba(255,190,100,.9)');
          g.addColorStop(1, 'rgba(255,140,60,0)');
          c.fillStyle = g;
          c.beginPath(); c.arc(lx2, y, 26, 0, U.TAU); c.fill();
          c.fillStyle = '#fff6d8';
          c.beginPath(); c.arc(lx2, y, 9, 0, U.TAU); c.fill();
          c.restore();
        }

        // hit line
        c.save();
        c.strokeStyle = 'rgba(255,220,160,.75)'; c.lineWidth = 2;
        c.beginPath(); c.moveTo(lanes[0] - 14, hitY); c.lineTo(lanes[3] + laneW + 14, hitY); c.stroke();
        c.globalAlpha = .5 + .2 * Math.sin(t * 4);
        c.strokeStyle = 'rgba(255,240,200,.9)'; c.lineWidth = 1;
        c.beginPath(); c.moveTo(lanes[0] - 14, hitY); c.lineTo(lanes[3] + laneW + 14, hitY); c.stroke();
        c.restore();

        // lane keys
        ['D', 'F', 'J', 'K'].forEach(function (k, i) {
          var lx3 = lanes[i] + laneW / 2;
          c.save();
          c.beginPath(); c.arc(lx3, hitY + 46, 27, 0, U.TAU);
          c.fillStyle = flashLane[i] > .2 ? 'rgba(255,220,160,.95)' : 'rgba(253,246,231,.2)'; c.fill();
          c.strokeStyle = 'rgba(253,246,231,.45)'; c.lineWidth = 1.4; c.stroke();
          c.restore();
          G.text(k, lx3, hitY + 53, { size: 16, color: flashLane[i] > .2 ? '#14343a' : 'rgba(255,255,255,.8)', align: 'center' });
        });

        // judgement
        if (judgeT > 0 && judgement) {
          var col = judgement === 'PERFECT' ? '#ffd27a' : judgement === 'GOOD' ? '#9fe3d8' : '#ff8f7a';
          G.text(judgement, 640, 340, { size: 30, color: col, align: 'center', serif: true, ls: 5, shadow: 'rgba(0,0,0,.4)' });
        }

        // HUD
        G.scrimTop(.46, 160);
        G.scrimBot(.6, 130);
        G.text('篝火晚会', 54 + (G.insetL || 0), 104, { size: 24, color: 'rgba(255,255,255,.95)', serif: true, ls: 4, shadow: 'rgba(0,30,40,.5)' });
        G.text('BONFIRE · BODU BERU', 56 + (G.insetL || 0), 132, { size: 12, color: 'rgba(255,255,255,.7)', ls: 3 });
        if (combo > 0) {
          G.text(combo + ' COMBO', 56 + (G.insetL || 0), 184, { size: 26, color: '#ffd27a', serif: true, ls: 3, shadow: 'rgba(0,0,0,.35)' });
        }
        G.text('分数 ' + score, 1224 - (G.insetR || 0), 104, { size: 12, color: 'rgba(255,255,255,.7)', align: 'right', ls: 2 });
        var acc = (perfect + good + miss) ? Math.round((perfect + good * .6) / (perfect + good + miss) * 100) : 100;
        G.text(acc + '%', 1224 - (G.insetR || 0), 138, { size: 20, color: 'rgba(255,255,255,.9)', align: 'right', serif: true });
        if (startT < .9) {
          G.text('跟着鼓点', 640, 300, { size: 30, color: 'rgba(255,250,235,' + (1 - startT) + ')', align: 'center', serif: true, ls: 6 });
        }
        G.vignette(.4);
      }
    };
  });
})();
