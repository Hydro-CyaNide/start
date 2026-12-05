/* 请年假 — 海钓 */
(function () {
  'use strict';
  window.App.registerActivity('fishing', function (app, opts) {
    var D = window.DATA;
    var t = 0, done = false, result = null;
    var state = 'aim', st = 0;         // aim / charge / fly / wait / bite / reel / card / lose
    var power = 0, charging = false;
    var bob = { x: 640, y: 420, tx: 640, ty: 420 };
    var flyT = 0, flyFrom = { x: 640, y: 300 };
    var waitT = 0, biteT = 0, biteWindow = 0;
    var fish = null, isTrash = false;
    var reeling = false, progress = 0, tension = .15, runT = 1.6, warn = 0;
    var lands = 0, fishCount = 0, caught = [], timeLeft = 122;
    var cardT = 0, cardData = null, splashT = 0, lineShake = 0;
    var tipX = 646, tipY = 168;

    function pickFish() {
      var roll = Math.random() * (1 + power * .9);
      var rar = roll < .5 ? 1 : roll < .78 ? 2 : roll < .94 ? 3 : 4;
      var pool = D.FISH.filter(function (f) { return f.rarity === rar; });
      if (!pool.length) pool = D.FISH;
      return U.pick(pool);
    }

    function startCast() {
      power = 0; charging = true; state = 'charge'; st = 0;
      A.sfx('tick');
    }
    function release() {
      if (!charging) return;
      charging = false;
      state = 'fly'; flyT = 0;
      flyFrom = { x: 640, y: 430 };
      bob.tx = 640 + U.rand(-150, 150) * (.4 + power * .6);
      // 落点限制在海平面以内（水面 y≈330 以下），最远也留在海面上
      bob.ty = 446 - power * 66;
      A.sfx('whoosh');
    }

    function onBite() {
      if (state !== 'wait') return;
      state = 'bite'; biteT = 0; biteWindow = .95;
      A.sfx('bubble'); G.shake(3, .2); splashT = .4;
    }

    function hook() {
      state = 'reel'; st = 0;
      progress = 0; tension = .18; runT = U.rand(1.3, 2.4); reeling = false;
      isTrash = Math.random() < .16 && lands < 2;
      fish = isTrash ? U.pick(D.TRASH) : pickFish();
      A.sfx('splashBig'); splashT = .5; G.shake(5, .3);
    }

    function land() {
      lands++; cardT = 0;
      if (isTrash) {
        cardData = { trash: true, item: fish };
      } else {
        fishCount++;
        var cm = Math.round(U.rand(fish.size[0], fish.size[1]));
        var kg = (cm * cm * cm / 100000) * U.rand(.9, 1.15);
        cardData = { fish: fish, cm: cm, kg: kg, rar: fish.rarity };
        caught.push(fish.id);
      }
      A.sfx('chime');
      state = 'card';
    }

    function snap() {
      lands++; cardT = 0;
      cardData = { snap: true };
      state = 'card';
      A.sfx('snap'); G.shake(6, .4);
    }

    function finish() {
      if (done) return;
      done = true;
      var stars = fishCount >= 3 ? 3 : fishCount === 2 ? 2 : 1;
      result = {
        stars: stars, laughs: fishCount >= 3 ? 2 : 1,
        title: '回港',
        line: fishCount >= 3 ? '船长说，你运气不错。你说，是海不错。' : '海水冲了一下午的脚。值。',
        cap: '船长说，海不会记得你钓走了什么。但你会。'
      };
      A.sfx('bell');
    }

    function drawFish(kind, x, y, s, dir, time) {
      var c = G.ctx;
      c.save();
      c.translate(x, y); c.scale(dir * s, s);
      var wig = Math.sin((time || t) * 7) * .35;
      var body = kind.body || '#7d93a6', fin = kind.fin || '#c9d6e2';
      var shape = kind.shape || 'round';
      c.lineJoin = 'round';
      // tail
      c.beginPath();
      c.moveTo(-28, 0);
      c.quadraticCurveTo(-46, -20 + wig * 12, -56, -26 + wig * 18);
      c.quadraticCurveTo(-42, 0, -56, 26 + wig * 18);
      c.quadraticCurveTo(-46, 20 + wig * 12, -28, 0);
      c.fillStyle = fin; c.fill();
      c.strokeStyle = 'rgba(20,52,58,.45)'; c.lineWidth = 1.4; c.stroke();
      // body
      var rx = shape === 'bill' ? 38 : shape === 'long' ? 44 : shape === 'flat' ? 30 : 36;
      var ry = shape === 'bill' ? 16 : shape === 'long' ? 14 : shape === 'flat' ? 26 : 22;
      c.beginPath(); c.ellipse(0, 0, rx, ry, 0, 0, U.TAU);
      c.fillStyle = body; c.fill();
      c.strokeStyle = 'rgba(20,52,58,.5)'; c.lineWidth = 1.6; c.stroke();
      // dorsal
      c.beginPath();
      if (shape === 'bill') { c.moveTo(-14, -ry); c.quadraticCurveTo(4, -ry - 30, 26, -ry + 4); }
      else if (shape === 'flat') { c.moveTo(-20, -ry + 4); c.quadraticCurveTo(0, -ry - 24, 18, -ry + 2); }
      else { c.moveTo(-18, -ry + 3); c.quadraticCurveTo(0, -ry - 16, 16, -ry + 2); }
      c.closePath(); c.fillStyle = fin; c.fill();
      // bill
      if (shape === 'bill') {
        c.beginPath(); c.moveTo(rx - 4, -2); c.lineTo(rx + 40, -3); c.lineTo(rx - 4, 3); c.closePath();
        c.fillStyle = fin; c.fill();
      }
      // belly stripe
      c.beginPath(); c.ellipse(2, ry * .42, rx * .72, ry * .34, 0, 0, U.TAU);
      c.fillStyle = 'rgba(255,255,255,.28)'; c.fill();
      // eye
      c.beginPath(); c.arc(rx * .58, -ry * .22, 3.2, 0, U.TAU); c.fillStyle = '#12262b'; c.fill();
      c.beginPath(); c.arc(rx * .58 + 1, -ry * .22 - 1, 1.1, 0, U.TAU); c.fillStyle = '#fff'; c.fill();
      c.restore();
    }

    function drawTrash(item, x, y, s) {
      var c = G.ctx;
      c.save(); c.translate(x, y); c.scale(s, s);
      if (item.id === 'bottle') {
        c.fillStyle = 'rgba(180,220,230,.85)'; G.rr(-8, -26, 16, 46, 4); c.fill();
        c.fillStyle = 'rgba(220,240,245,.9)'; G.rr(-5, -34, 10, 10, 2); c.fill();
      } else if (item.id === 'slipper') {
        c.fillStyle = '#e86a4a'; G.rr(-20, -12, 40, 22, 10); c.fill();
        c.strokeStyle = '#f2a08c'; c.lineWidth = 3; c.beginPath(); c.arc(0, -6, 10, Math.PI, 0); c.stroke();
      } else if (item.id === 'net') {
        c.strokeStyle = 'rgba(220,220,200,.7)'; c.lineWidth = 2;
        for (var i = 0; i < 5; i++) { c.beginPath(); c.moveTo(-24, -16 + i * 8); c.lineTo(24, -20 + i * 8); c.stroke(); }
      } else if (item.id === 'can') {
        c.fillStyle = '#c9d2d6'; G.rr(-10, -20, 20, 40, 4); c.fill();
        c.fillStyle = '#9aa8b0'; c.fillRect(-10, -6, 20, 12);
      } else {
        c.fillStyle = 'rgba(240,240,230,.75)'; c.beginPath();
        c.moveTo(-18, -14); c.quadraticCurveTo(0, -26, 18, -12); c.quadraticCurveTo(8, 16, -6, 18); c.quadraticCurveTo(-16, 6, -18, -14); c.fill();
      }
      c.restore();
    }

    return {
      get done() { return done; },
      get result() { return result; },

      update: function (dt) {
        t += dt; st += dt;
        if (splashT > 0) splashT -= dt;
        if (lineShake > 0) lineShake -= dt;
        if (state === 'card') { cardT += dt; return; }
        if (state !== 'card') timeLeft -= dt;
        if (timeLeft <= 0 && state !== 'card') { finish(); return; }

        if (state === 'charge') {
          power = Math.min(1, power + dt / 1.25);
        } else if (state === 'fly') {
          flyT += dt / .65;
          var k = U.clamp(flyT, 0, 1);
          bob.x = U.lerp(flyFrom.x, bob.tx, k);
          bob.y = U.lerp(flyFrom.y, bob.ty, k) - Math.sin(k * Math.PI) * 120;
          if (k >= 1) { state = 'wait'; waitT = U.rand(1.4, 3.6); A.sfx('splash'); splashT = .5; }
        } else if (state === 'wait') {
          waitT -= dt;
          bob.y = bob.ty + Math.sin(t * 2.4) * 3;
          if (waitT <= 0) onBite();
        } else if (state === 'bite') {
          biteT += dt;
          bob.y = bob.ty + Math.sin(t * 22) * 5;
          if (biteT > biteWindow) { state = 'aim'; A.sfx('miss'); }
        } else if (state === 'reel') {
          var p = fish && fish.power ? fish.power : 1.2;
          if (reeling) {
            progress = Math.min(1, progress + dt * (.26 + p * .02));
            tension = Math.min(1, tension + dt * (.34 + p * .08));
          } else {
            progress = Math.max(0, progress - dt * .055);
            tension = Math.max(0, tension - dt * .95);
          }
          runT -= dt;
          if (runT <= 0) {
            runT = U.rand(1.4, 2.8);
            warn = 1; tension = Math.min(1, tension + .16);
            splashT = .4; G.shake(4, .25); A.sfx('splash');
          }
          if (warn > 0) warn -= dt * 1.6;
          if (tension >= 1) { snap(); return; }
          if (progress >= 1) { land(); return; }
        }
      },

      onDown: function (x, y) {
        if (state === 'card') {
          if (cardT < .35) return;
          if (lands >= 3) { finish(); return; }
          state = 'aim'; power = 0; A.sfx('click');
          return;
        }
        if (state === 'aim') { startCast(); return; }
        if (state === 'bite') { hook(); return; }
        if (state === 'reel') { reeling = true; return; }
      },
      onUp: function () {
        if (state === 'charge') release();
        if (state === 'reel') reeling = false;
      },
      onKey: function (k) {
        if (k === ' ' || k === 'arrowup') {
          if (state === 'aim') startCast();
          else if (state === 'bite') hook();
          else if (state === 'reel') reeling = true;
        }
      },

      render: function () {
        app.bg('fishing', t, .3);
        var c = G.ctx;
        // water shimmer
        c.save();
        for (var i = 0; i < 30; i++) {
          var sx = (i * 47 + Math.sin(t * .5 + i) * 14) % 1280;
          var sy = 330 + (i * 31) % 170;
          c.globalAlpha = .05 + .04 * Math.sin(t * 1.2 + i);
          c.fillStyle = '#fff6d8'; c.fillRect(sx, sy, 12 + (i % 3) * 8, 2);
        }
        c.restore();

        // fish shadow while waiting
        if (state === 'wait' || state === 'bite') {
          var sw = (1 - U.clamp(waitT / 2.6, 0, 1));
          var sx2 = bob.x + Math.sin(t * .9) * 40 - 40 * sw;
          c.save(); c.globalAlpha = .28; c.fillStyle = '#0b3d47';
          c.beginPath(); c.ellipse(sx2, bob.y + 26, 34 + sw * 20, 12 + sw * 6, 0, 0, U.TAU); c.fill();
          c.restore();
        }
        if (state === 'reel') {
          c.save(); c.globalAlpha = .35; c.fillStyle = '#0b3d47';
          var fx = bob.x + Math.sin(t * 9) * 16;
          c.beginPath(); c.ellipse(fx, bob.y + 18, 40, 14, 0, 0, U.TAU); c.fill();
          c.restore();
        }

        // rod
        var bend = tension * 40 + (state === 'reel' ? 30 : 0);
        var rodBaseX = 760, rodBaseY = 660;
        var rodTipX = tipX - bend, rodTipY = tipY + bend * .3;
        c.save();
        c.strokeStyle = 'rgba(38,44,40,.85)'; c.lineWidth = 5; c.lineCap = 'round';
        c.beginPath(); c.moveTo(rodBaseX, rodBaseY);
        c.quadraticCurveTo(760 - bend, 520, rodTipX, rodTipY); c.stroke();
        c.strokeStyle = 'rgba(200,170,120,.7)'; c.lineWidth = 2;
        c.beginPath(); c.moveTo(rodBaseX, rodBaseY);
        c.quadraticCurveTo(760 - bend, 520, rodTipX, rodTipY); c.stroke();
        c.restore();
        // line
        var ly = bob.y;
        c.save();
        c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 1.2;
        c.beginPath(); c.moveTo(rodTipX, rodTipY);
        c.quadraticCurveTo((rodTipX + bob.x) / 2, Math.min(rodTipY, ly) + 40, bob.x, ly);
        c.stroke();
        c.restore();
        // bobber
        if (state !== 'charge') {
          c.save();
          c.beginPath(); c.arc(bob.x, bob.y, 8, 0, U.TAU); c.fillStyle = '#f2613f'; c.fill();
          c.beginPath(); c.arc(bob.x, bob.y - 8, 8, Math.PI, 0); c.fillStyle = '#fdf6e7'; c.fill();
          c.strokeStyle = 'rgba(20,52,58,.4)'; c.lineWidth = 1; c.stroke();
          c.restore();
          if (splashT > 0) {
            c.save(); c.globalAlpha = splashT * 1.6;
            for (var r = 0; r < 3; r++) {
              c.beginPath(); c.arc(bob.x, bob.y + 4, 14 + r * 12 + (1 - splashT) * 30, 0, U.TAU);
              c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 2; c.stroke();
            }
            c.restore();
          }
        }

        // HUD
        G.scrimTop(.45, 150);
        G.scrimBot(.5, 100);
        G.text('出海', 54 + (G.insetL || 0), 104, { size: 24, color: 'rgba(253,246,231,.96)', serif: true, ls: 4, shadow: 'rgba(0,30,40,.4)' });
        G.text('FISHING · ' + Math.max(0, Math.ceil(timeLeft)) + 's', 56 + (G.insetL || 0), 134, { size: 12, color: 'rgba(253,246,231,.6)', ls: 3 });
        // catch slots
        for (var k = 0; k < 3; k++) {
          c.save();
          c.beginPath(); c.arc(1150 + k * 34 - (G.insetR || 0), 104, 12, 0, U.TAU);
          c.fillStyle = k < fishCount ? 'rgba(255,200,120,.95)' : 'rgba(253,246,231,.16)'; c.fill();
          c.strokeStyle = 'rgba(253,246,231,.4)'; c.lineWidth = 1; c.stroke();
          c.restore();
        }

        if (state === 'aim') {
          c.fillStyle = 'rgba(6,38,45,.55)'; G.rr(640 - 180, 550, 360, 40, 20); c.fill();
          G.text('按住蓄力 · 松手抛竿', 640, 576, { size: 14, color: 'rgba(253,246,231,.96)', align: 'center', ls: 3 });
        }
        if (state === 'charge') {
          var bw = 380, bx = 640 - bw / 2, by = 570;
          c.fillStyle = 'rgba(6,38,45,.55)'; G.rr(bx, by, bw, 16, 8); c.fill();
          var g = c.createLinearGradient(bx, 0, bx + bw, 0);
          g.addColorStop(0, '#7fe3d5'); g.addColorStop(.6, '#ffd23f'); g.addColorStop(1, '#f2613f');
          c.fillStyle = g; G.rr(bx + 2, by + 2, (bw - 4) * power, 12, 6); c.fill();
          G.text(power > .75 ? '远海' : power > .4 ? '礁缘' : '近礁', 640, by - 12, { size: 12, color: 'rgba(253,246,231,.8)', align: 'center', ls: 4 });
        }
        if (state === 'wait') {
          G.text('等鱼上钩…', 640, 572, { size: 14, color: 'rgba(253,246,231,.7)', align: 'center', ls: 4 });
        }
        if (state === 'bite') {
          G.text('！', 640, 550, { size: 72, color: '#ffd23f', align: 'center', shadow: 'rgba(0,0,0,.5)' });
          G.text('点一下', 640, 590, { size: 14, color: 'rgba(253,246,231,.9)', align: 'center', ls: 4 });
        }
        if (state === 'reel') {
          // tension meter
          var tw = 420, tx = 640 - tw / 2, ty2 = 556;
          c.fillStyle = 'rgba(6,38,45,.55)'; G.rr(tx, ty2, tw, 14, 7); c.fill();
          var tg = c.createLinearGradient(tx, 0, tx + tw, 0);
          tg.addColorStop(0, '#7fe3d5'); tg.addColorStop(.65, '#ffd23f'); tg.addColorStop(1, '#f2613f');
          c.fillStyle = tg; G.rr(tx + (tw - 8) * tension, ty2 - 3, 8, 20, 4); c.fill();
          G.text('线张力', tx - 6, ty2 + 11, { size: 10, color: 'rgba(253,246,231,.7)', align: 'right', ls: 2 });
          // progress
          var ph = 220, px = 1176, py = 330;
          c.fillStyle = 'rgba(6,38,45,.5)'; G.rr(px, py, 14, ph, 7); c.fill();
          c.fillStyle = '#7fe3d5'; G.rr(px + 2, py + ph - (ph - 4) * progress, 10, (ph - 4) * progress, 5); c.fill();
          G.text('收线', px + 7, py - 12, { size: 10, color: 'rgba(253,246,231,.7)', align: 'center', ls: 3 });
          if (warn > 0) {
            G.text('它要跑！', 640, 540, { size: 26, color: '#f2613f', align: 'center', ls: 4, shadow: 'rgba(0,0,0,.4)' });
          }
          c.fillStyle = 'rgba(6,38,45,.55)'; G.rr(640 - 150, 570, 300, 34, 17); c.fill();
          G.text(reeling ? '松手，别拉断线' : '按住收线 · 快满就松手', 640, 593, { size: 12, color: 'rgba(253,246,231,.95)', align: 'center', ls: 3 });
        }

        // card
        if (state === 'card' && cardData) {
          var a = U.clamp(cardT / .3, 0, 1);
          c.save(); c.globalAlpha = a;
          c.fillStyle = 'rgba(4,26,32,.45)'; c.fillRect(-600, -300, 2480, 1320);
          var w = 480, h = 470, x0 = 640 - w / 2, y0 = 116;
          c.save(); c.shadowColor = 'rgba(0,0,0,.45)'; c.shadowBlur = 40; c.shadowOffsetY = 16;
          G.rr(x0, y0, w, h, 24); c.fillStyle = '#fdf6e7'; c.fill(); c.restore();
          if (cardData.snap) {
            G.text('线断了', 640, y0 + 70, { size: 34, color: '#14343a', align: 'center', serif: true, ls: 6 });
            G.text('它比你想象的更大。', 640, y0 + 130, { size: 15, color: '#3c5a5e', align: 'center' });
            G.text('点击继续', 640, y0 + h - 40, { size: 12, color: '#7a8c8e', align: 'center', ls: 4 });
          } else if (cardData.trash) {
            var it = cardData.item;
            G.text('钓上来的是……', 640, y0 + 62, { size: 13, color: '#7a8c8e', align: 'center', ls: 4 });
            drawTrash(it, 640, y0 + 180, 2.2);
            G.text(it.cn, 640, y0 + 268, { size: 30, color: '#14343a', align: 'center', serif: true, ls: 3 });
            G.text(it.en.toUpperCase(), 640, y0 + 290, { size: 9, color: '#7a8c8e', align: 'center', ls: 4 });
            G.wrap(it.fact, 640, y0 + 340, 380, 26, { size: 14, color: '#3c5a5e', align: 'center' });
            G.text('点击继续', 640, y0 + h - 30, { size: 12, color: '#7a8c8e', align: 'center', ls: 4 });
          } else {
            var f = cardData.fish;
            G.text('渔获 · ' + '★'.repeat(cardData.rar), 640, y0 + 48, { size: 11, color: '#c08a2a', align: 'center', ls: 3 });
            // halo
            c.save();
            c.beginPath(); c.arc(640, y0 + 160, 92, 0, U.TAU);
            c.fillStyle = 'rgba(46,196,182,.12)'; c.fill();
            c.strokeStyle = 'rgba(20,52,58,.12)'; c.lineWidth = 1; c.stroke();
            c.restore();
            drawFish(f, 640, y0 + 160, 1.9, 1, t);
            G.text(f.cn, 640, y0 + 286, { size: 34, color: '#14343a', align: 'center', serif: true, ls: 4 });
            G.text(f.en.toUpperCase(), 640, y0 + 308, { size: 9, color: '#7a8c8e', align: 'center', ls: 4 });
            G.text(cardData.cm + ' cm　·　' + cardData.kg.toFixed(1) + ' kg', 640, y0 + 342, { size: 15, color: '#3c5a5e', align: 'center', ls: 2 });
            G.wrap(f.fact, 640, y0 + 386, 386, 24, { size: 13, color: '#3c5a5e', align: 'center' });
            G.text('点击继续', 640, y0 + h - 26, { size: 12, color: '#7a8c8e', align: 'center', ls: 4 });
          }
          c.restore();
        }
        G.vignette(.32);
      }
    };
  });
})();
