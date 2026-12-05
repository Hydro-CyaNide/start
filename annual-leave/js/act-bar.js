/* 请年假 — 调酒（Chemistry 主酒吧） */
(function () {
  'use strict';
  window.App.registerActivity('bar', function (app, opts) {
    var D = window.DATA;
    var t = 0, done = false, result = null, hintT = 0;

    var GX = 386, GY = 244, GW = 82, GH = 210;
    var PX = 300, PY = 210, PW = 252, PH = 250;
    var shelf = [], recipeChips = [], garnishBtns = [];
    var state = 'arrive', phaseT = 0;
    var guest = null, cocktail = null, ii = 0, fill = 0, startFill = 0;
    var pouring = false, layers = [], acc = [], perfects = 0, combo = 0;
    var patience = 30, maxPatience = 30, guestsDone = 0, guestStars = 0;
    var serveT = 0, reactT = 0, flash = 0, shakeT = 0, comboPop = 0;
    var lastGuestId = -1, usedCocktails = [];
    var bubbles = [];
    var allIng = [];
    Object.keys(D.ING).forEach(function (k) { allIng.push(k); });
    // 只上有用到的酒材，按类型排序
    var order = ['rum', 'dark', 'gin', 'vodka', 'tequila', 'cachaca', 'triple', 'campari', 'vermouth', 'blue',
      'aperol', 'prosecco', 'lime', 'pineapple', 'cranberry', 'orange', 'soda', 'tonic', 'syrup', 'grenadine'];
    var ings = order.filter(function (k) { return D.ING[k]; });

    function buildShelf() {
      shelf = [];
      var cols = 10, w = 112, h = 40, gapX = 8, gapY = 5;
      var totalW = cols * w + (cols - 1) * gapX;
      var x0 = (1280 - totalW) / 2;
      ings.forEach(function (id, i) {
        var r = Math.floor(i / cols), c = i % cols;
        shelf.push({ id: id, x: x0 + c * (w + gapX), y: 500 + r * (h + gapY), w: w, h: h });
      });
    }
    buildShelf();

    function targetFor(i) {
      var total = 0, cum = 0;
      cocktail.recipe.forEach(function (r) { total += r[1]; });
      for (var k = 0; k <= i; k++) cum += cocktail.recipe[k][1];
      return cum / total;
    }

    function pickGuest() {
      var gi = U.rint(0, D.GUESTS.length - 1);
      if (gi === lastGuestId) gi = (gi + 1) % D.GUESTS.length;
      lastGuestId = gi;
      var pool = D.COCKTAILS.filter(function (c) { return usedCocktails.indexOf(c.id) < 0; });
      if (!pool.length) pool = D.COCKTAILS;
      var ck = U.pick(pool);
      usedCocktails.push(ck.id);
      guest = D.GUESTS[gi]; cocktail = ck;
      ii = 0; fill = 0; startFill = 0; layers = []; acc = []; guestStars = 0;
      patience = maxPatience = 30; combo = 0; pouring = false;
      state = 'arrive'; phaseT = 0;
      // recipe chips
      recipeChips = cocktail.recipe.map(function (r, k) {
        return { id: r[0], ml: r[1], done: false, k: k };
      });
      // garnish choices
      var keys = Object.keys(D.GARNISH);
      var choices = [cocktail.garnish];
      while (choices.length < 3) { var g = U.pick(keys); if (choices.indexOf(g) < 0) choices.push(g); }
      garnishBtns = U.shuffle(choices).map(function (g, k) {
        return { id: g, x: 590 + k * 82, y: 452, w: 74, h: 38 };
      });
    }

    function q(d) { return d <= .012 ? 0 : d <= .032 ? 1 : d <= .055 ? 2 : 3; }

    function stopPour() {
      if (!pouring) return;
      pouring = false;
      if (fill - startFill < .03) { fill = startFill; hintT = 1.6; return; }
      var target = targetFor(ii);
      var d = Math.abs(fill - target);
      var k = q(d);
      var sc = [100, 86, 62, 28][k];
      acc.push(sc);
      layers.push({ id: cocktail.recipe[ii][0], from: startFill, to: fill });
      if (k === 0) {
        perfects++; combo++; comboPop = 1; A.sfx('perfect');
        G.shake(3, .18);
        FX.burst(GX + GW / 2, GY + GH * (1 - fill), 14, { colors: ['#ffe6a8', '#fff6d8'], min: 40, max: 140, lifeMax: .8, grav: 60 });
      } else if (k === 1) { combo++; A.sfx('good'); }
      else { combo = 0; A.sfx(k === 3 ? 'miss' : 'tick'); if (k === 3) { flash = 1; patience -= 2; } }
      recipeChips[ii].done = true;
      ii++;
      if (ii >= cocktail.recipe.length) { state = 'garnish'; phaseT = 0; A.sfx('chime'); }
    }

    function chooseGarnish(id) {
      if (state !== 'garnish') return;
      var ok = id === cocktail.garnish;
      if (ok) { A.sfx('perfect'); combo++; } else { A.sfx('miss'); flash = .6; }
      var avg = acc.length ? acc.reduce(function (a, b) { return a + b; }, 0) / acc.length : 0;
      var sc = avg + (ok ? 6 : -14);
      guestStars = sc >= 88 ? 3 : sc >= 66 ? 2 : sc >= 40 ? 1 : 0;
      if (!ok) guestStars = Math.max(0, guestStars - 1);
      state = 'serve'; serveT = 0; phaseT = 0;
    }

    function nextGuest() {
      guestsDone++;
      if (guestsDone >= 4) { finish(); return; }
      pickGuest();
    }

    function finish() {
      if (done) return;
      done = true;
      var avg = guestTotalStars / 4;
      var st = Math.round(avg);
      result = {
        stars: U.clamp(st, 1, 3),
        laughs: perfects,
        title: '打烊',
        line: perfects >= 6
          ? '一晚上没洒。最后一位客人说：你以前干过这个吧？你说没有。'
          : '杯子洗完了，手上有柠檬的味道。',
        cap: '在吧台后面站了一晚。第一次觉得，递出去一杯东西也能让人高兴。'
      };
      A.sfx('chime');
    }

    var guestTotalStars = 0;

    function drawGlass(alpha, ox, oy) {
      var c = G.ctx;
      c.save();
      c.globalAlpha = alpha === undefined ? 1 : alpha;
      c.translate(ox || 0, oy || 0);
      // frosted backdrop
      G.rr(PX, PY, PW, PH, 20);
      c.fillStyle = 'rgba(4,30,36,.34)'; c.fill();
      c.strokeStyle = 'rgba(253,246,231,.18)'; c.lineWidth = 1.2; c.stroke();
      // body
      G.rr(GX, GY, GW, GH, 6);
      c.fillStyle = 'rgba(240,250,255,.2)'; c.fill();
      c.strokeStyle = 'rgba(255,255,255,.95)'; c.lineWidth = 2.6; c.stroke();
      // ticks
      c.strokeStyle = 'rgba(255,255,255,.22)'; c.lineWidth = 1;
      for (var tk = 1; tk < 5; tk++) {
        var ty = GY + GH * tk / 5;
        c.beginPath(); c.moveTo(GX + 2, ty); c.lineTo(GX + 10, ty); c.stroke();
        c.beginPath(); c.moveTo(GX + GW - 10, ty); c.lineTo(GX + GW - 2, ty); c.stroke();
      }
      // liquid
      c.save();
      G.rr(GX + 2, GY + 2, GW - 4, GH - 4, 5); c.clip();
      layers.forEach(function (l) {
        var y1 = GY + GH * (1 - l.to), y2 = GY + GH * (1 - l.from);
        c.fillStyle = D.ING[l.id].color;
        c.globalAlpha = .92 * (alpha === undefined ? 1 : alpha);
        c.fillRect(GX, y1, GW, y2 - y1);
      });
      if (pouring) {
        var yTop = GY + GH * (1 - fill);
        c.globalAlpha = .92; c.fillStyle = D.ING[cocktail.recipe[ii][0]].color;
        c.fillRect(GX, yTop, GW, GY + GH - yTop);
      }
      // surface
      var fy = GY + GH * (1 - fill);
      c.globalAlpha = .9; c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 1.4;
      c.beginPath(); c.moveTo(GX + 2, fy); c.lineTo(GX + GW - 2, fy); c.stroke();
      // ice
      c.globalAlpha = .32; c.fillStyle = '#ffffff';
      for (var i = 0; i < 3; i++) {
        var iy = GY + 36 + i * 44 + Math.sin(t * .8 + i) * 2;
        G.rr(GX + 12 + (i % 2) * 30, iy, 24, 24, 5); c.fill();
      }
      // bubbles
      bubbles.forEach(function (b) {
        c.globalAlpha = b.a; c.fillStyle = '#ffffff';
        c.beginPath(); c.arc(b.x, b.y, b.r, 0, U.TAU); c.fill();
      });
      c.restore();
      // shine
      c.globalAlpha = .22 * (alpha === undefined ? 1 : alpha);
      c.fillStyle = '#ffffff';
      G.rr(GX + 8, GY + 12, 8, GH - 40, 4); c.fill();
      // target band
      if (state === 'mix' || state === 'arrive') {
        var tg = targetFor(Math.min(ii, cocktail.recipe.length - 1));
        var by = GY + GH * (1 - tg);
        c.globalAlpha = .16; c.fillStyle = '#8ef0a8';
        c.fillRect(GX - 6, by - 9, GW + 12, 18);
        c.globalAlpha = .85; c.strokeStyle = '#8ef0a8'; c.lineWidth = 1.6;
        c.beginPath(); c.moveTo(GX - 10, by); c.lineTo(GX + GW + 10, by); c.stroke();
        c.globalAlpha = 1;
        G.text('目标', GX + GW + 18, by + 4, { size: 10, color: '#9df0b4', ls: 2 });
      }
      c.restore();
    }

    function drawGuest() {
      var c = G.ctx;
      var cx = 1096, cy = 158, r = 86;
      // ring
      c.save();
      c.beginPath(); c.arc(cx, cy, r + 7, 0, U.TAU);
      c.fillStyle = 'rgba(253,246,231,.16)'; c.fill();
      c.strokeStyle = 'rgba(253,246,231,.5)'; c.lineWidth = 2; c.stroke();
      // portrait
      c.beginPath(); c.arc(cx, cy, r, 0, U.TAU); c.clip();
      var img = IMG[guest.img];
      if (img && img.width) {
        var s = Math.max((r * 2) / img.width, (r * 2) / img.height) * 1.25;
        c.drawImage(img, cx - img.width * s / 2, cy - img.height * s / 2 - r * .05, img.width * s, img.height * s);
      } else { c.fillStyle = '#f0dcc0'; c.fillRect(cx - r, cy - r, r * 2, r * 2); }
      c.restore();
      c.save();
      c.beginPath(); c.arc(cx, cy, r + 7, 0, U.TAU);
      c.strokeStyle = 'rgba(255,210,140,.65)'; c.lineWidth = 2.4; c.stroke();
      c.restore();
    }

    function drawOrder() {
      var c = G.ctx;
      var x = 860, y = 286, w = 378, h = 180;
      c.save();
      c.shadowColor = 'rgba(0,0,0,.3)'; c.shadowBlur = 24; c.shadowOffsetY = 8;
      G.rr(x, y, w, h, 18); c.fillStyle = 'rgba(253,246,231,.96)'; c.fill();
      c.restore();
      G.text(guest.name, x + 26, y + 32, { size: 12, color: '#7a8c8e', ls: 1 });
      G.text(cocktail.cn, x + 24, y + 70, { size: 30, color: '#14343a', serif: true, ls: 2 });
      G.text(cocktail.name.toUpperCase() + ' · ' + cocktail.country.toUpperCase(), x + 26, y + 92, { size: 10, color: '#3c5a5e', ls: 3 });
      G.text('“' + cocktail.lineCn + '”', x + 26, y + 128, { size: 13, color: '#3c5a5e' });
      G.text(guest.country.toUpperCase(), x + w - 26, y + 32, { size: 10, color: '#3c5a5e', align: 'right', ls: 3 });
    }

    function drawHUD() {
      var c = G.ctx;
      // patience
      var pw = 360, px = 640 - pw / 2, py = 84;
      G.text('耐心', px - 44, py + 11, { size: 10, color: 'rgba(253,246,231,.7)', ls: 3 });
      c.fillStyle = 'rgba(6,38,45,.4)'; G.rr(px, py, pw, 8, 4); c.fill();
      var frac = U.clamp(patience / maxPatience, 0, 1);
      c.fillStyle = frac > .5 ? '#7fe3d5' : frac > .25 ? '#ffc857' : '#f2613f';
      G.rr(px, py, pw * frac, 8, 4); c.fill();
      // title
      G.text('Chemistry 主酒吧', 56 + (G.insetL || 0), 104, { size: 24, color: 'rgba(253,246,231,.94)', serif: true, ls: 4 });
      G.text('BARTENDING · 4 GUESTS', 58 + (G.insetL || 0), 132, { size: 11, color: 'rgba(253,246,231,.55)', ls: 4 });
      // recipe chips
      var rx = 590, ry = 300;
      G.text('配方 · ' + cocktail.cn, rx, ry - 14, { size: 10, color: 'rgba(253,246,231,.72)', ls: 2 });
      cocktail.recipe.forEach(function (r, k) {
        var y = ry + k * 40;
        var on = k === ii && state === 'mix';
        var done = k < ii;
        var ing = D.ING[r[0]];
        c.save();
        G.rr(rx, y, 236, 32, 8);
        c.fillStyle = on ? 'rgba(255,210,140,.26)' : 'rgba(6,38,45,.55)'; c.fill();
        if (on) { c.strokeStyle = 'rgba(255,210,140,.7)'; c.lineWidth = 1.2; c.stroke(); }
        c.restore();
        c.fillStyle = ing.color;
        c.beginPath(); c.arc(rx + 16, y + 16, 6, 0, U.TAU); c.fill();
        G.text(ing.cn, rx + 32, y + 21, { size: 13, color: done ? 'rgba(253,246,231,.45)' : '#fdf6e7' });
        G.text(r[1] + 'ml', rx + 214, y + 21, { size: 11, color: 'rgba(253,246,231,.55)', align: 'right' });
        if (done) G.text('✓', rx + 224, y + 21, { size: 14, color: '#7fe3d5' });
      });

      // garnish
      if (state === 'garnish') {
        G.text('加个装饰', 590, 436, { size: 12, color: 'rgba(253,246,231,.9)', ls: 3 });
        garnishBtns.forEach(function (b) {
          G.button(b.x, b.y, b.w, b.h, D.GARNISH[b.id].cn, { size: 12, bg: 'rgba(253,246,231,.95)' });
          c.fillStyle = D.GARNISH[b.id].color;
          c.beginPath(); c.arc(b.x + 13, b.y + 19, 5, 0, U.TAU); c.fill();
        });
      }

      // shelf
      shelf.forEach(function (b) {
        var highlighted = false;
        if (state === 'mix' && ii < cocktail.recipe.length) highlighted = cocktail.recipe[ii][0] === b.id;
        var c2 = G.ctx;
        c2.save();
        G.rr(b.x, b.y, b.w, b.h, 10);
        c2.fillStyle = highlighted ? 'rgba(255,235,190,.96)' : 'rgba(253,246,231,.86)';
        c2.fill();
        if (highlighted) { c2.strokeStyle = 'rgba(255,180,60,.9)'; c2.lineWidth = 2; c2.stroke(); }
        c2.restore();
        c2.fillStyle = D.ING[b.id].color;
        G.rr(b.x + 10, b.y + 12, 10, 20, 3); c2.fill();
        G.text(D.ING[b.id].cn, b.x + 26, b.y + 25, { size: 12, color: '#14343a' });
      });

      // combo
      if (combo >= 2) {
        var pop = 1 + comboPop * .35;
        G.text('PERFECT ×' + combo, GX + GW / 2, GY - 26, {
          size: 16 + pop * 2, color: '#ffe6a8', align: 'center', ls: 2, shadow: 'rgba(0,0,0,.4)'
        });
      }

      if (hintT > 0) {
        c.fillStyle = 'rgba(6,38,45,.6)'; G.rr(GX + GW / 2 - 90, GY - 56, 180, 34, 17); c.fill();
        G.text('按住不放，倒到绿线', GX + GW / 2, GY - 33, { size: 13, color: '#ffd98a', align: 'center', ls: 1 });
      }
      // hint
      if (state === 'mix' && ii === 0) {
        G.text('按住酒瓶倒酒，松手停下', 640, 518, { size: 12, color: 'rgba(253,246,231,.8)', align: 'center', ls: 3, shadow: 'rgba(0,0,0,.5)' });
      }

      // flash
      if (flash > 0) {
        c.fillStyle = 'rgba(242,97,63,' + (flash * .18) + ')';
        c.fillRect(-600, -300, 2480, 1320);
      }
    }

    return {
      get done() { return done; },
      get result() { return result; },

      enter: function () { pickGuest(); },

      update: function (dt) {
        t += dt; phaseT += dt;
        if (hintT > 0) hintT -= dt;
        if (comboPop > 0) comboPop = Math.max(0, comboPop - dt * 3);
        if (flash > 0) flash = Math.max(0, flash - dt * 2.4);
        if (state === 'arrive' && phaseT > .6) { state = 'mix'; phaseT = 0; }
        if (state === 'mix') {
          patience -= dt;
          if (patience <= 0) { patience = 0; acc.push(0); guestStars = 0; state = 'serve'; serveT = 0; }
        }
        if (pouring) {
          fill = Math.min(1, fill + dt * .36);
          if (Math.random() < .3) {
            bubbles.push({ x: GX + 10 + Math.random() * (GW - 20), y: GY + GH * (1 - fill) + Math.random() * 30, r: U.rand(1, 2.6), a: .5, v: U.rand(10, 30) });
          }
          if (fill >= 1) stopPour();
        }
        bubbles.forEach(function (b) { b.y -= b.v * dt; b.a -= dt * .8; });
        bubbles = bubbles.filter(function (b) { return b.a > 0; });
        if (state === 'serve') { serveT += dt; if (serveT > 1.1) { state = 'react'; reactT = 0; } }
        if (state === 'react') {
          reactT += dt;
          if (reactT > 1.9) {
            guestTotalStars += guestStars;
            if (guestStars >= 2) A.sfx('coin');
            nextGuest();
          }
        }
        if (shakeT > 0) shakeT -= dt;
      },

      onDown: function (x, y) {
        if (state === 'garnish') {
          for (var i = 0; i < garnishBtns.length; i++) if (G.inRect(garnishBtns[i], x, y)) { chooseGarnish(garnishBtns[i].id); return; }
        }
        if (state !== 'mix') return;
        if (ii >= cocktail.recipe.length) return;
        for (var k = 0; k < shelf.length; k++) {
          if (G.inRect(shelf[k], x, y)) {
            if (shelf[k].id === cocktail.recipe[ii][0]) {
              pouring = true; startFill = fill; A.sfx('tick');
            } else {
              patience -= 5; flash = 1; combo = 0; A.sfx('miss');
              G.shake(4, .18);
            }
            return;
          }
        }
      },
      onUp: function () { stopPour(); },

      render: function () {
        app.bg('bar', t, .35);
        var c = G.ctx;
        c.fillStyle = 'rgba(4,26,32,.18)'; c.fillRect(-600, -300, 2480, 1320);
        drawGuest();
        if (state === 'serve' || state === 'react') {
          var k = U.clamp(serveT / 1.1, 0, 1);
          c.save();
          c.globalAlpha = 1 - k;
          c.translate(U.lerp(0, 700, U.easeOut(k)), U.lerp(0, -120, U.easeOut(k)));
          c.scale(1 - k * .5, 1 - k * .5);
          drawGlass(1 - k, 0, 0);
          c.restore();
        } else {
          drawOrder();
          drawGlass(1, 0, 0);
        }
        drawHUD();

        if (state === 'serve' || state === 'react') {
          var cx = 1092, cy = 320;
          var msg = guestStars >= 3 ? '完美。' : guestStars === 2 ? '不错，谢谢。' : guestStars === 1 ? '嗯……还行。' : '（客人看了一眼，放下了杯子）';
          var a = U.clamp((serveT - .2) / .5, 0, 1);
          c.save(); c.globalAlpha = a;
          c.fillStyle = 'rgba(253,246,231,.95)';
          var w = 250, h = 62;
          G.rr(cx - w / 2, cy - 40, w, h, 16); c.fill();
          G.text(msg, cx, cy - 2, { size: 14, color: '#14343a', align: 'center' });
          if (state === 'react') {
            for (var s = 0; s < 3; s++) {
              var on = s < guestStars;
              G.text('★', cx - 34 + s * 34, cy + 40, { size: 26, color: on ? '#ffb43c' : 'rgba(253,246,231,.25)', align: 'center' });
            }
          }
          c.restore();
        }
        G.vignette(.3);
      }
    };
  });
})();
