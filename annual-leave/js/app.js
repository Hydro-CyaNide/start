/* 度假 — app shell: story flow, planner, results, album */
(function () {
  'use strict';
  var App = window.App = {
    state: null, screen: null, actInst: null, t: 0, ui: null,
    mode: 'title', activities: {}, banner: null, modal: null
  };
  App.registerActivity = function (id, factory) { App.activities[id] = factory; };

  var SAVE_KEY = 'annual-leave-v1';
  var D = window.DATA;

  // ---------- state ----------
  function newState() {
    return {
      v: 1, day: 0, slot: 0, mood: 35, energy: 100, laughs: 0,
      album: [], done: [], plan: [], results: [], finished: false,
      introSeen: false, best: {}
    };
  }
  function loadState() {
    try { var s = JSON.parse(localStorage.getItem(SAVE_KEY)); if (s && s.v === 1) return s; } catch (e) {}
    return null;
  }
  function save() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(App.state)); } catch (e) {} }

  // ---------- 存档码（base64url） ----------
  function b64e(str) {
    var bytes = new TextEncoder().encode(str), bin = '';
    for (var i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  function b64d(code) {
    code = String(code || '').trim().replace(/-/g, '+').replace(/_/g, '/');
    while (code.length % 4) code += '=';
    var bin = atob(code), bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new TextDecoder().decode(bytes);
  }
  function exportSaveCode() {
    var s = JSON.parse(JSON.stringify(App.state || newState()));
    s.album = (s.album || []).map(function (p) {
      return { id: p.id, title: p.title, cap: p.cap, day: p.day };
    });
    return b64e(JSON.stringify(s));
  }
  function importSaveCode(code) {
    var s = JSON.parse(b64d(code));
    if (!s || s.v !== 1 || !Array.isArray(s.album) || !Array.isArray(s.results)) throw new Error('bad save');
    var valid = {};
    D.ACTS.forEach(function (a) { valid[a.id] = 1; });
    s.day = Math.max(0, Math.min(4, parseInt(s.day, 10) || 0));
    s.slot = Math.max(0, Math.min(2, parseInt(s.slot, 10) || 0));
    s.mood = U.clamp(parseInt(s.mood, 10) || 0, 0, 100);
    s.energy = U.clamp(parseInt(s.energy, 10) || 0, 0, 100);
    s.laughs = Math.max(0, parseInt(s.laughs, 10) || 0);
    s.plan = (Array.isArray(s.plan) ? s.plan : []).map(function (p) { return p && valid[p] ? p : null; });
    s.results = s.results.filter(function (r) { return r && valid[r.id]; }).slice(0, 20).map(function (r) {
      return { id: r.id, stars: Math.max(1, Math.min(3, parseInt(r.stars, 10) || 1)) };
    });
    s.album = s.album.filter(function (p) { return p && valid[p.id]; }).slice(0, 40).map(function (p) {
      var a = actById(p.id), im = a ? IMG[a.img] : null;
      return { id: p.id, img: im ? im.src : '', title: String(p.title || ''), cap: String(p.cap || ''), day: Math.max(1, Math.min(5, parseInt(p.day, 10) || 1)) };
    });
    if (!s.best || typeof s.best !== 'object') s.best = {};
    s.finished = !!s.finished;
    s.introSeen = !!s.introSeen;
    App.state = s;
    save();
    return s;
  }

  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  function nl(s) { return esc(s).replace(/\n/g, '<br>'); }

  function starsHTML(n) {
    var p = 'M12 2.4l2.95 6.02 6.55.92-4.75 4.63 1.12 6.55L12 17.42 6.13 20.52l1.12-6.55L2.5 9.34l6.55-.92z';
    var out = '';
    for (var i = 0; i < 3; i++) {
      out += '<svg viewBox="0 0 24 24"><path d="' + p + '" fill="' + (i < n ? '#ffb43c' : 'rgba(20,52,58,.13)') + '"/></svg>';
    }
    return out;
  }

  function actById(id) { for (var i = 0; i < D.ACTS.length; i++) if (D.ACTS[i].id === id) return D.ACTS[i]; return null; }

  // ---------- rendering helpers ----------
  App.bg = function (key, t, amt, fx, fy) {
    var img = IMG[key];
    var c = G.ctx;
    var z = 1 + 0.045 * (amt === undefined ? 1 : amt);
    var w = 1280 * z, h = 720 * z;
    var dx = Math.sin(t * 0.1) * 9 * (amt === undefined ? 1 : amt);
    var dy = Math.cos(t * 0.085) * 6 * (amt === undefined ? 1 : amt);
    function paint() {
      if (img && img.width) {
        G.imgCover(img, (1280 - w) / 2 + dx, (720 - h) / 2 + dy, w, h, fx, fy);
      } else {
        var g = c.createLinearGradient(0, 0, 0, 720);
        g.addColorStop(0, '#ffd0b4'); g.addColorStop(.55, '#7fd8cf'); g.addColorStop(1, '#1f8f9e');
        c.fillStyle = g; c.fillRect(0, 0, 1280, 720);
      }
    }
    // 先按当前（安全区）变换画一遍，保证一定有图
    paint();
    // 游戏模式再叠一层整屏铺满，去掉两侧色条；失败也不影响上面那层
    if (G.mode === 'game' && G._bg) {
      try {
        c.save();
        c.setTransform(G.dpr * G._bg.s, 0, 0, G.dpr * G._bg.s, G.dpr * G._bg.ox, G.dpr * G._bg.oy);
        paint();
        c.restore();
      } catch (e) {
        try { c.restore(); } catch (_) {}
      }
    }
  };

  App.setUI = function (html) { App.ui.innerHTML = html; };

  App.toast = function (msg, ms) {
    var t = document.getElementById('toast');
    t.textContent = msg; t.classList.add('on');
    clearTimeout(t._timer);
    t._timer = setTimeout(function () { t.classList.remove('on'); }, ms || 2200);
  };

  // ---------- fullscreen ----------
  App._afterFS = function () {
    G.resize();
    try {
      if (screen.orientation && screen.orientation.lock) {
        var p = screen.orientation.lock('landscape');
        if (p && p.catch) p.catch(function () {});
      }
    } catch (e) {}
    setTimeout(function () { G.resize(); }, 500);
  };
  App.toggleFS = function () {
    var el = document.documentElement;
    var fsEl = document.fullscreenElement || document.webkitFullscreenElement;
    if (!fsEl) {
      var req = el.requestFullscreen || el.webkitRequestFullscreen;
      if (!req) {
        App.toast('这台设备不支持全屏。iPhone 请用 Safari 分享 → 添加到主屏幕', 3600);
        return;
      }
      try {
        var p = req.call(el);
        if (p && p.then) { p.then(App._afterFS, function () { App.toast('全屏被浏览器拒绝了，可以试试横屏'); }); }
        else setTimeout(App._afterFS, 400);
      } catch (e) { App.toast('全屏失败，可以试试横屏'); }
    } else {
      var exit = document.exitFullscreen || document.webkitExitFullscreen;
      if (exit) exit.call(document);
      setTimeout(function () { G.resize(); }, 300);
    }
  };
  App.isTouch = function () {
    return (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) || ('ontouchstart' in window);
  };

  App.transition = function (fn) {
    var f = document.getElementById('fade');
    f.classList.add('on');
    setTimeout(function () {
      fn();
      setTimeout(function () { f.classList.remove('on'); }, 40);
    }, 400);
  };

  // ---------- modal ----------
  App.closeModal = function () {
    if (App.modal) { App.modal.remove(); App.modal = null; }
  };
  App.openModal = function (html, onBackdrop) {
    App.closeModal();
    var m = document.createElement('div');
    m.className = 'modal';
    m.innerHTML = html;
    m.addEventListener('pointerdown', function (e) {
      if (e.target === m) { App.closeModal(); onBackdrop && onBackdrop(); }
    });
    document.getElementById('ui').appendChild(m);
    App.modal = m;
    return m;
  };

  // ---------- 存档弹窗 ----------
  function copyText(txt, btn) {
    function done() {
      if (!btn) return;
      var old = btn.textContent; btn.textContent = '已复制';
      setTimeout(function () { btn.textContent = old; }, 1300);
    }
    function fallback() {
      var ta = document.createElement('textarea');
      ta.value = txt; ta.setAttribute('readonly', '');
      ta.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0';
      document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); done(); } catch (e) {}
      ta.remove();
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(txt).then(done, fallback);
    } else fallback();
  }

  function openSaveModal() {
    var code = exportSaveCode();
    var link = location.origin + location.pathname + '?save=' + code;
    App.openModal(
      '<div class="modal-card save-card">' +
      '<div class="modal-head"><h3 class="modal-title">存档</h3>' +
      '<div class="modal-sub">换设备：导出存档码，在另一台设备导入</div></div>' +
      '<div class="save-tabs">' +
      '<button class="save-tab on" data-t="out">导出</button>' +
      '<button class="save-tab" data-t="in">导入</button></div>' +
      '<div class="save-pane" id="paneOut">' +
      '<textarea class="save-code" id="saveCode" readonly>' + esc(code) + '</textarea>' +
      '<div class="save-row"><button class="btn small primary" id="copyCode">复制存档码</button>' +
      '<button class="btn small ghost" id="copyLink">复制链接</button></div>' +
      '<div class="save-note">存档码含进度和星级，不含照片文件；导入会覆盖本机存档。</div>' +
      '</div>' +
      '<div class="save-pane" id="paneIn" style="display:none">' +
      '<textarea class="save-code" id="saveInput" placeholder="把另一台设备的存档码粘贴到这里…"></textarea>' +
      '<div class="save-row"><button class="btn small primary" id="doImport">导入并覆盖</button>' +
      '<span class="save-note" id="impMsg" style="margin:0"></span></div>' +
      '</div>' +
      '<div class="save-row end"><button class="btn small ghost" id="saveClose">关闭</button></div>' +
      '</div>'
    );
    var tabs = document.querySelectorAll('.save-tab');
    Array.prototype.forEach.call(tabs, function (t) {
      t.onclick = function () {
        Array.prototype.forEach.call(tabs, function (x) { x.classList.remove('on'); });
        t.classList.add('on');
        var out = t.getAttribute('data-t') === 'out';
        document.getElementById('paneOut').style.display = out ? '' : 'none';
        document.getElementById('paneIn').style.display = out ? 'none' : '';
      };
    });
    document.getElementById('copyCode').onclick = function () { copyText(code, this); };
    document.getElementById('copyLink').onclick = function () { copyText(link, this); };
    document.getElementById('doImport').onclick = function () {
      var txt = document.getElementById('saveInput').value.trim();
      var msg = document.getElementById('impMsg');
      if (!txt) { msg.textContent = '先粘贴存档码'; return; }
      try {
        importSaveCode(txt);
        App.closeModal();
        A.sfx('chime');
        App.toast('存档已导入');
        App.go('title');
      } catch (e) {
        msg.textContent = '存档码无效，检查是否复制完整';
      }
    };
    document.getElementById('saveClose').onclick = function () { App.closeModal(); };
  }

  // ---------- screens ----------
  var S = {};

  S.title = function () {
    var sc = {};
    sc.enter = function () {
      var st = App.state;
      var hasSave = !!(st && (st.album.length || st.day > 0) && !st.finished);
      var finished = !!(st && st.finished);
      var primary, second = '';
      if (hasSave) { primary = '继续旅程'; second = '<button class="btn ghost small" id="restart">重新开始</button>'; }
      else if (finished) { primary = '再请一次年假'; second = '<button class="btn ghost small" id="freeBtn">自由模式</button>'; }
      else { primary = '开始旅程'; second = '<button class="btn ghost small" id="freeBtn" disabled>自由模式</button>'; }
      var tipHTML = '', showTip = false;
      var forceTip = /[?&]tip=1/.test(location.search);
      try { showTip = (App.isTouch() || forceTip) && !localStorage.getItem('al-mtip'); } catch (e) { showTip = forceTip; }
      if (showTip) {
        tipHTML = '<div class="mobile-tip" id="mTip">' +
          '<div class="mt-t">手机建议：<b>横屏 + 全屏</b>。<br>这样按钮会大一点，底部也不会被浏览器工具栏挡住。</div>' +
          '<div class="mt-b"><button class="btn small primary" id="mTipFs">全屏</button>' +
          '<button class="btn small" id="mTipOk">知道了</button></div></div>';
      }
      App.setUI(
        '<div class="screen title-screen">' +
        '<div class="scrim bottom"></div>' +
        '<div class="title-meta">' +
        '<button class="icon-btn" id="fsBtn" title="全屏">⛶</button>' +
        '<button class="icon-btn" id="muteBtn" title="声音">' + (A.muted ? '🔇' : '♪') + '</button>' +
        '</div>' +
        '<div class="title-block">' +
        '<div class="title-kicker">A SMALL GAME ABOUT TAKING LEAVE</div>' +
        '<h1 class="title-cn">度假</h1>' +
        '<div class="title-en">FIVE DAYS IN IRU VELI · MALDIVES</div>' +
        '<div class="title-rule"></div>' +
        '<div class="title-menu">' +
        '<button class="btn primary" id="startBtn">' + primary + ' <span class="k">' + (hasSave ? '继续' : '5 天') + '</span></button>' +
        second +
        '<button class="btn ghost small" id="saveBtn">存档</button>' +
        '</div></div>' +
        '<div class="credit">ART · SEEDREAM　　SOUND · WEB AUDIO　　A FAN TRIBUTE　　BUILD 1205R</div>' +
        tipHTML +
        '</div>'
      );
      var fsb = document.getElementById('fsBtn');
      if (fsb) fsb.onclick = function () { A.sfx('click'); App.toggleFS(); };
      if (showTip) {
        var mark = function () { try { localStorage.setItem('al-mtip', '1'); } catch (e) {} var m = document.getElementById('mTip'); if (m) m.remove(); };
        document.getElementById('mTipFs').onclick = function () { A.sfx('click'); App.toggleFS(); mark(); };
        document.getElementById('mTipOk').onclick = function () { mark(); };
      }
      document.getElementById('startBtn').onclick = function () {
        A.init(); A.sfx('click');
        if (hasSave) { App.toast('继续第 ' + (st.day + 1) + ' 天'); App.go('planner'); }
        else { App.state = newState(); save(); App.go('intro'); }
        A.music('island');
      };
      var freeBtn = document.getElementById('freeBtn');
      if (freeBtn && !freeBtn.disabled) freeBtn.onclick = function () { A.init(); A.sfx('click'); App.go('free'); };
      var svb = document.getElementById('saveBtn');
      if (svb) svb.onclick = function () { A.init(); A.sfx('click'); openSaveModal(); };
      if (/[?&]saveui=1/.test(location.search)) setTimeout(openSaveModal, 260);
      var re = document.getElementById('restart');
      if (re) re.onclick = function () {
        App.transition(function () { App.state = newState(); save(); App.go('intro'); A.music('office'); });
      };
      document.getElementById('muteBtn').onclick = function () {
        A.init(); A.setMuted(!A.muted); this.textContent = A.muted ? '🔇' : '♪';
      };
      A.music(finished ? 'island' : (hasSave ? 'island' : 'island'));
    };
    sc.render = function () {
      App.bg('title', App.t, .7);
      // warm sun glow
      var c = G.ctx;
      var g = c.createRadialGradient(1010, 250, 10, 1010, 250, 260);
      g.addColorStop(0, 'rgba(255,240,190,.55)'); g.addColorStop(1, 'rgba(255,240,190,0)');
      c.fillStyle = g; c.fillRect(0, 0, 1280, 720);
      G.vignette(.42);
    };
    return sc;
  };

  S.intro = function () {
    var sc = {}, i = 0;
    function page() {
      var p = D.INTRO[i];
      var dots = D.INTRO.map(function (_, k) { return '<i class="' + (k <= i ? 'on' : '') + '"></i>'; }).join('');
      var bubble = p.bubble ? '<div style="margin-top:18px"><span class="chat-bubble"><b>' + esc(p.bubbleWho) + '</b>　' + esc(p.bubble) + '</span></div>' : '';
      var small = p.small ? '<div class="small">' + nl(p.small) + '</div>' : '';
      App.setUI(
        '<div class="screen intro" id="introLayer">' +
        '<div class="scrim bottom"></div>' +
        '<div class="intro-text-wrap"><div class="intro-line" key="' + i + '">' +
        '<div class="dim" style="font-family:var(--sans);font-size:12px;letter-spacing:.4em;margin-bottom:14px">' + esc(p.kicker) + '</div>' +
        nl(p.text) + bubble + small +
        '</div></div>' +
        '<div class="intro-dots">' + dots + '</div>' +
        '<div class="intro-hint">点击继续　→</div>' +
        '</div>'
      );
      var layer = document.getElementById('introLayer');
      layer.addEventListener('pointerdown', function (e) {
        var btn = e.target.closest('button'); if (btn) return;
        A.init(); A.sfx('click');
        if (i < D.INTRO.length - 1) { i++; page(); }
        else { App.state.introSeen = true; save(); App.go('planner'); }
      });
      A.music(i < 2 ? 'office' : 'island');
    }
    sc.enter = page;
    sc.render = function () {
      var p = D.INTRO[i];
      App.bg(p.img, App.t, .55);
      var c = G.ctx;
      c.fillStyle = 'rgba(4,26,32,.18)'; c.fillRect(0, 0, 1280, 720);
      G.vignette(.5);
    };
    return sc;
  };

  S.planner = function () {
    var sc = {};
    var st = App.state;
    var day = D.DAYS[st.day];
    var slots = day.slots;

    function availFor(slot) {
      return D.ACTS.filter(function (a) { return a.slots.indexOf(slot) >= 0; });
    }

    function render() {
      var slotHTML = slots.map(function (sl, j) {
        var meta = D.SLOT_META[sl];
        var id = st.plan[j];
        var a = id ? actById(id) : null;
        if (a) {
          return '<div class="slot" data-i="' + j + '" data-time="' + sl + '">' +
            '<div class="cost">' + (a.cost ? '−' + a.cost + ' 体力' : '+体力') + '</div>' +
            '<div class="slot-time">' + meta.en + ' · ' + meta.cn + '</div>' +
            '<div class="slot-ico">' + a.icon + '</div>' +
            '<h3 class="slot-name">' + a.name + '</h3>' +
            '<div class="slot-desc">' + esc(a.desc) + '</div>' +
            '<div class="slot-filled"><span class="go">点击更换</span><span>★</span></div>' +
            '</div>';
        }
        return '<div class="slot" data-i="' + j + '" data-time="' + sl + '">' +
          '<div class="slot-time">' + meta.en + ' · ' + meta.cn + '</div>' +
          '<div class="slot-ico" style="opacity:.28">＋</div>' +
          '<h3 class="slot-name" style="opacity:.45">还没安排</h3>' +
          '<div class="slot-desc">留白也可以。但这里只有「发呆」能留白。</div>' +
          '<div class="slot-empty">选择活动 →</div>' +
          '</div>';
      }).join('');

      var today = ['周一', '周二', '周三', '周四', '周五', '周六', '周日'][(st.day + 2) % 7];
      var ready = st.plan.filter(Boolean).length === slots.length;
      App.setUI(
        '<div class="screen planner">' +
        '<div class="scrim top"></div><div class="scrim bottom"></div>' +
        '<div class="planner-head">' +
        '<div><div class="day-label">DAY ' + day.n + ' / ' + D.DAYS.length + ' · ' + today + '</div>' +
        '<h2 class="day-title">今天想做什么？</h2>' +
        '<div class="day-sub">' + esc(day.note) + '</div></div>' +
        '<div class="stats">' +
        '<div class="stat"><div class="lab"><span>心情</span><b>' + Math.round(st.mood) + '</b></div><div class="bar mood"><i style="width:' + Math.min(100, st.mood / 1.6) + '%"></i></div></div>' +
        '<div class="stat"><div class="lab"><span>体力</span><b>' + Math.round(st.energy) + '</b></div><div class="bar energy"><i style="width:' + st.energy + '%"></i></div></div>' +
        '<div class="stat"><div class="lab"><span>笑</span><b>' + st.laughs + '</b></div><div class="bar mood"><i style="width:' + Math.min(100, st.laughs * 4) + '%"></i></div></div>' +
        '<button class="icon-btn dark" id="fsBtn2" title="全屏">⛶</button>' +
        '</div></div>' +
        '<div class="slots">' + slotHTML + '</div>' +
        '<div class="planner-foot">' +
        '<div class="hint">' + esc(D.TIPS[st.day % D.TIPS.length]) + '</div>' +
        '<div style="display:flex;gap:10px">' +
        '<button class="btn ghost small" id="backTitleP">回标题</button>' +
        '<button class="btn ghost small" id="albumBtnP">相册</button>' +
        '<button class="btn ghost small" id="autoPlan">帮我排</button>' +
        '<button class="btn primary" id="startDay"' + (ready ? '' : ' disabled') + '>开始这一天</button>' +
        '</div></div>' +
        '</div>'
      );
      Array.prototype.forEach.call(document.querySelectorAll('.slot'), function (el) {
        el.onclick = function () { openPicker(+el.dataset.i); };
      });
      document.getElementById('albumBtnP').onclick = function () {
        A.sfx('click'); App.go('album', { from: 'planner' });
      };
      document.getElementById('backTitleP').onclick = function () {
        A.sfx('click');
        App.transition(function () { App.go('title'); });
      };
      var f2 = document.getElementById('fsBtn2');
      if (f2) f2.onclick = function () { A.sfx('click'); App.toggleFS(); };
      document.getElementById('autoPlan').onclick = function () {        A.sfx('click');
        for (var j = 0; j < slots.length; j++) {
          if (st.plan[j]) continue;
          var av = availFor(slots[j]);
          var undone = av.filter(function (a) { return st.done.indexOf(a.id) < 0; });
          var pool = undone.length ? undone : av;
          st.plan[j] = U.pick(pool).id;
        }
        save(); render();
      };
      var sd = document.getElementById('startDay');
      if (ready) sd.onclick = function () { A.sfx('click'); startDay(); };
    }

    function openPicker(j) {
      var sl = slots[j];
      var av = availFor(sl).slice().sort(function (a, b) {
        var da = st.done.indexOf(a.id) >= 0 ? 1 : 0, db = st.done.indexOf(b.id) >= 0 ? 1 : 0;
        return da - db;
      });
      var cards = av.map(function (a) {
        var tired = st.energy < a.cost;
        var first = st.done.indexOf(a.id) < 0;
        return '<div class="act-opt" data-id="' + a.id + '">' +
          (first ? '<span class="tag">第一次</span>' : '') +
          '<div class="ico">' + a.icon + '</div>' +
          '<div class="nm">' + a.name + '</div>' +
          '<div class="en">' + a.en.toUpperCase() + '</div>' +
          '<div class="ds">' + esc(a.desc) + (tired ? '<br><span style="color:#f2613f">会有点累</span>' : '') + '</div>' +
          '</div>';
      }).join('');
      var m = App.openModal(
        '<div class="modal-card">' +
        '<div class="modal-head"><h3 class="modal-title">' + D.SLOT_META[sl].cn + '</h3>' +
        '<div class="modal-sub">' + D.SLOT_META[sl].en + ' · 选一个活动</div></div>' +
        '<div class="act-grid">' + cards + '</div>' +
        '</div>'
      );
      Array.prototype.forEach.call(m.querySelectorAll('.act-opt'), function (el) {
        el.onclick = function () {
          A.sfx('pop');
          st.plan[j] = el.dataset.id; save();
          App.closeModal(); render();
        };
      });
    }

    function startDay() {
      st.slot = 0; st.results = []; save();
      runSlot();
    }

    function runSlot() {
      var id = st.plan[st.slot];
      var first = st.done.indexOf(id) < 0;
      App.transition(function () {
        App.startActivity(id, { slot: slots[st.slot], first: first, free: false });
      });
    }

    sc.enter = function () {
      st.plan = st.plan || [];
      if (st.plan.length !== slots.length) st.plan = new Array(slots.length).fill(null);
      render();
      A.music('island');
      if (/[?&]pick=1/.test(location.search)) setTimeout(function () { openPicker(0); }, 250);
    };
    sc.advance = function () {
      st.slot++;
      if (st.slot < slots.length) runSlot();
      else if (st.day >= D.DAYS.length - 1) App.transition(function () { App.go('finale', { i: 0 }); });
      else App.go('dayend');
    };
    sc.render = function () {
      App.bg('map', App.t, .5, .5, .45);
      var c = G.ctx;
      c.fillStyle = 'rgba(4,30,36,.28)'; c.fillRect(0, 0, 1280, 720);
    };
    App._planner = sc;
    return sc;
  };

  S.dayend = function () {
    var sc = {};
    var st = App.state;
    sc.enter = function () {
      var lines = st.results.map(function (r) {
        var a = actById(r.id);
        var s = r.stars >= 3 ? '★★★' : r.stars === 2 ? '★★☆' : '★☆☆';
        return '<div class="day-line"><span class="dot"></span><span>' + a.name + '　<span style="letter-spacing:.2em;color:#ffb43c">' + s + '</span></span></div>';
      }).join('');
      var last = st.day === D.DAYS.length - 2;
      App.setUI(
        '<div class="screen"><div class="scrim full"></div>' +
        '<div class="center-card"><div class="paper">' +
        '<div class="kicker">DAY ' + D.DAYS[st.day].n + ' · 结束</div>' +
        '<h2>' + (last ? '最后一晚。' : '晚安。') + '</h2>' +
        '<p>' + esc(last ? '明天中午退房，下午的飞机。你把窗户开着，听了一会儿海。' : '海浪声比空调声好听。你很快就睡着了。') + '</p>' +
        '<div class="day-lines">' + lines + '</div>' +
        '<div class="day-sum">' +
        '<div class="rstat"><div class="v">' + Math.round(st.mood) + '</div><div class="k">心情</div></div>' +
        '<div class="rstat"><div class="v">' + st.laughs + '</div><div class="k">笑</div></div>' +
        '<div class="rstat"><div class="v">' + st.album.length + '</div><div class="k">照片</div></div>' +
        '</div>' +
        '<div class="paper-actions">' +
        '<button class="btn primary" id="sleepBtn">睡吧</button></div>' +
        '</div></div></div>'
      );
      document.getElementById('sleepBtn').onclick = function () {
        A.sfx('bell');
        st.energy = Math.min(100, st.energy + 85);
        st.mood += 3;
        st.plan = [];
        st.day++; st.slot = 0; save();
        App.transition(function () { App.go('planner'); });
      };
      A.music('night');
    };
    sc.render = function () {
      App.bg('villa', App.t, .4);
      var c = G.ctx;
      c.fillStyle = 'rgba(4,26,32,.34)'; c.fillRect(0, 0, 1280, 720);
      G.vignette(.5);
    };
    return sc;
  };

  S.finale = function (opts) {
    var sc = {}, i = (opts && opts.i) || 0;
    function page() {
      if (i >= D.FINALE.length) { end(); return; }
      var p = D.FINALE[i];
      var small = p.small ? '<div class="sub">' + nl(p.small) + '</div>' : '';
      App.setUI(
        '<div class="screen finale" id="finLayer">' +
        '<div class="scrim bottom"></div>' +
        '<div class="finale-text">' +
        '<div style="font-size:11px;letter-spacing:.5em;color:rgba(253,246,231,.6);margin-bottom:18px">' + esc(p.kicker) + '</div>' +
        '<div class="line">' + nl(p.text) + '</div>' + small +
        '</div>' +
        '<div class="intro-hint">点击继续　→</div>' +
        '</div>'
      );
      document.getElementById('finLayer').addEventListener('pointerdown', function () {
        A.init(); A.sfx('click'); i++; page();
      });
      A.music(i >= D.FINALE.length - 2 ? 'office' : (i === 0 ? 'night' : 'island'));
    }
    function end() {
      App.state.finished = true; App.state.plan = []; save();
      var st = App.state;
      App.setUI(
        '<div class="screen"><div class="scrim full"></div>' +
        '<div class="center-card"><div class="paper" style="text-align:center">' +
        '<div class="kicker">THE END</div>' +
        '<h2 style="letter-spacing:.18em">五天。</h2>' +
        '<p style="max-width:420px;margin:0 auto 6px">你带回来一枚贝壳、' + st.album.length + ' 张照片，和 ' + st.laughs + ' 次笑。</p>' +
        '<p style="max-width:420px;margin:0 auto;opacity:.7">够撑一阵子了。</p>' +
        '<div class="paper-actions center" style="margin-top:30px">' +
        '<button class="btn primary" id="albumBtn">看看相册</button>' +
        '<button class="btn" id="freeBtn2">自由模式</button>' +
        '</div></div></div></div>'
      );
      document.getElementById('albumBtn').onclick = function () { A.sfx('click'); App.go('album', { from: 'finale' }); };
      document.getElementById('freeBtn2').onclick = function () { A.sfx('click'); App.go('free'); };
      A.music('island');
    }
    sc.enter = page;
    sc.render = function () {
      var p = D.FINALE[Math.min(i, D.FINALE.length - 1)];
      App.bg(p.img, App.t, .45);
      var c = G.ctx;
      c.fillStyle = 'rgba(4,26,32,.3)'; c.fillRect(0, 0, 1280, 720);
      G.vignette(.55);
    };
    return sc;
  };

  S.album = function (opts) {
    var sc = {};
    sc.enter = function () {
      var st = App.state;
      var items = st.album.map(function (p, i) {
        var r = ((i * 37) % 7 - 3) * .8;
        return '<div class="album-item" style="--r:' + r + 'deg" data-i="' + i + '">' +
          '<div class="polaroid"><img src="' + p.img + '" alt=""><div class="date">DAY ' + p.day + '</div>' +
          '<div class="cap">' + esc(p.cap) + '</div></div></div>';
      }).join('');
      if (!st.album.length) items = '<div class="album-empty">还没有照片。去海边走走吧。</div>';
      App.setUI(
        '<div class="screen album-screen">' +
        '<div class="scrim top"></div><div class="scrim bottom"></div>' +
        '<div class="album-head">' +
        '<div><div class="day-label">ALBUM · ' + st.album.length + ' 张</div>' +
        '<h2 class="day-title">带回来的东西</h2></div>' +
        '<button class="btn ghost" id="backBtn">返回</button>' +
        '</div>' +
        '<div class="album-grid">' + items + '</div>' +
        '</div>'
      );
      document.getElementById('backBtn').onclick = function () {
        A.sfx('click'); App.go(opts && opts.from === 'finale' ? 'finale' : (st.finished ? 'title' : 'planner'), opts && opts.from === 'finale' ? { i: D.FINALE.length } : undefined);
      };
      Array.prototype.forEach.call(document.querySelectorAll('.album-item'), function (el) {
        el.onclick = function () {
          var p = st.album[+el.dataset.i];
          App.openModal('<div class="modal-card" style="width:min(560px,92vw);text-align:center"><img src="' + p.img + '" style="width:100%;border-radius:14px"><div style="font-family:var(--serif);font-size:20px;margin-top:18px">' + esc(p.title) + '</div><div style="font-size:13px;color:#3c5a5e;margin-top:8px;line-height:1.8">' + esc(p.cap) + '</div></div>');
        };
      });
    };
    sc.render = function () {
      App.bg('map', App.t, .35, .5, .5);
      var c = G.ctx;
      c.fillStyle = 'rgba(4,26,32,.5)'; c.fillRect(0, 0, 1280, 720);
    };
    return sc;
  };

  S.free = function () {
    var sc = {};
    sc.enter = function () {
      var st = App.state || newState();
      var cards = D.ACTS.map(function (a) {
        var b = st.best[a.id] || 0;
        return '<div class="free-card" data-id="' + a.id + '">' +
          (b ? '<div class="best">' + '★★★'.slice(0, b) + '</div>' : '') +
          '<div class="ico">' + a.icon + '</div>' +
          '<div class="nm">' + a.name + '</div>' +
          '<div class="en" style="font-size:9px;letter-spacing:.24em;opacity:.4">' + a.en.toUpperCase() + '</div>' +
          '<div class="ds">' + esc(a.desc) + '</div>' +
          '</div>';
      }).join('');
      App.setUI(
        '<div class="screen free-screen">' +
        '<div class="scrim top"></div><div class="scrim bottom"></div>' +
        '<div class="free-head"><div class="day-label">FREE MODE</div><h2 class="day-title">想再来一次？</h2></div>' +
        '<div class="free-grid">' + cards + '</div>' +
        '<div style="margin-top:30px"><button class="btn ghost" id="backBtn">回到标题</button></div>' +
        '</div>'
      );
      document.getElementById('backBtn').onclick = function () { A.sfx('click'); App.go('title'); };
      Array.prototype.forEach.call(document.querySelectorAll('.free-card'), function (el) {
        el.onclick = function () {
          A.sfx('pop');
          App.startActivity(el.dataset.id, { slot: 'afternoon', first: false, free: true });
        };
      });
      A.music('island');
    };
    sc.render = function () {
      App.bg('title', App.t, .4, .5, .5);
      var c = G.ctx;
      c.fillStyle = 'rgba(4,26,32,.55)'; c.fillRect(0, 0, 1280, 720);
    };
    return sc;
  };

  // ---------- tutorial ----------
  App.showTutorial = function (def) {
    App.paused = true;
    App.banner = null;
    var m = document.createElement('div');
    m.className = 'tut-wrap';
    m.innerHTML = '<div class="tut-card">' +
      '<div class="tut-kicker">HOW TO PLAY · ' + esc(def.en.toUpperCase()) + '</div>' +
      '<h3 class="tut-title">' + esc(def.name) + '</h3>' +
      '<ol class="tut-list">' + (def.how || []).map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ol>' +
      '<button class="btn primary" id="tutGo">开始</button></div>';
    document.getElementById('ui').appendChild(m);
    document.getElementById('tutGo').onclick = function () {
      A.init(); A.sfx('click'); m.remove(); App.paused = false;
    };
  };

  // ---------- universal quit ----------
  var EXIT = { x: 552, y: 118, w: 176, h: 48 };
  function drawExit() {
    var c = G.ctx;
    c.save();
    G.rr(EXIT.x, EXIT.y, EXIT.w, EXIT.h, 24);
    c.fillStyle = 'rgba(6,38,45,.66)'; c.fill();
    c.strokeStyle = 'rgba(255,248,232,.62)'; c.lineWidth = 1.4; c.stroke();
    c.restore();
    G.text('退出', EXIT.x + EXIT.w / 2, EXIT.y + 31, { size: 17, color: 'rgba(255,248,232,.96)', align: 'center', ls: 4 });
  }
  App.quitActivity = function () {
    if (App.mode !== 'activity' || App._quitting) return;
    var c = App._cur; if (!c) return;
    App._quitting = true;
    A.sfx('click');
    App.finishActivity(c.id, c.def, c.opts, { stars: 1, laughs: 0, line: '你提前结束了。', cap: '有些事没做完。但海一直在。' });
  };

  // ---------- activity lifecycle ----------
  App.startActivity = function (id, opts) {
    var def = actById(id);
    if (!App.activities[id]) { App.toast('这个活动还没做好'); return; }
    if (App._pop) setTimeout(function () { if (App.mode === 'activity') App.forceFinish(); }, 2400);
    App.closeModal();
    App.banner = null;
    App.setUI('');
    App.mode = 'activity';
    G.mode = 'game'; G.applyMode();
    App._quitting = false;
    App._finishing = false;
    var inst = App.activities[id](App, Object.assign({ def: def }, opts));
    App.actInst = inst;
    App._cur = { id: id, def: def, opts: opts };
    var finished = false;
    App.screen = {
      update: function (dt) {
        if (App.paused || App._quitting) return;
        inst.update(dt);
        if (inst.done && !finished && !App._quitting) {
          finished = true;
          setTimeout(function () { App.finishActivity(id, def, opts, inst.result || {}); }, 520);
        }
      },
      render: function () { inst.render(); drawExit(); },
      exit: function () { if (inst.exit) inst.exit(); }
    };
    Input.reset();
    Input.onDown = function (x, y) {
      if (x >= EXIT.x && x <= EXIT.x + EXIT.w && y >= EXIT.y && y <= EXIT.y + EXIT.h) { App.quitActivity(); return; }
      if (inst.onDown) inst.onDown(x, y);
    };
    Input.onMove = function (x, y) { if (inst.onMove) inst.onMove(x, y); };
    Input.onUp = function (x, y) { if (inst.onUp) inst.onUp(x, y); };
    Input.onKey = function (k, e) { if (inst.onKey) inst.onKey(k, e); };
    if (inst.enter) inst.enter();
    var mus = { bar: 'bar', bonfire: 'bonfire', rest: 'night' }[id] || 'island';
    A.music(mus);
    App.paused = false;
    if (opts.first && def.how && def.how.length) { App.showTutorial(def); }
    else if (opts.first) { App.banner = { text: def.first, t: 0, dur: 3.1 }; }
  };

  App.finishActivity = function (id, def, opts, res) {
    var st = App.state;
    App.mode = 'result';
    if (opts.free) {
      st.best[id] = Math.max(st.best[id] || 0, res.stars || 0);
      save();
      App.showResult(id, def, opts, res, function () { App.go('free'); });
      return;
    }
    var tired = st.energy < def.cost;
    var energy = st.energy - def.cost + (res.energy || 0);
    st.energy = U.clamp(energy, 0, 100);
    var gain = 8 + (res.stars || 0) * 4 + (opts.first ? 4 : 0) + (res.mood || 0);
    if (tired) gain = Math.round(gain * .72);
    st.mood += gain;
    st.laughs += (res.laughs || 0);
    if (st.done.indexOf(id) < 0) st.done.push(id);
    var cap = D.CAPTIONS[id];
    if (cap && !st.album.some(function (p) { return p.id === id; })) {
      var im = IMG[cap.img || def.img];
      st.album.push({ id: id, img: im ? im.src : '', title: res.photoTitle || cap.title, cap: res.cap || cap.cap, day: st.day + 1 });
    }
    st.best[id] = Math.max(st.best[id] || 0, res.stars || 0);
    st.results.push({ id: id, stars: res.stars || 0, mood: gain });
    st.plan[st.slot] = id;
    save();
    App.showResult(id, def, opts, res, function () {
      if (App._planner && App._planner.advance) App._planner.advance();
      else App.go('planner');
    }, gain, tired);
  };

  App.showResult = function (id, def, opts, res, next, gain, tired) {
    var cap = D.CAPTIONS[id];
    var img = IMG[cap ? (cap.img || def.img) : def.img];
    var stars = res.stars || 0;
    var line = res.line || '';
    var photoHTML = img ? (
      '<div class="polaroid"><img src="' + img.src + '" alt=""><div class="date">DAY ' + (App.state.day + 1) + '</div>' +
      '<div class="cap">' + esc(res.cap || (cap ? cap.cap : '')) + '</div></div>'
    ) : '';
    var statsHTML = '';
    if (!opts.free) {
      statsHTML = '<div class="result-stats">' +
        '<div class="rstat"><div class="v">+' + (gain || 0) + '</div><div class="k">心情</div></div>' +
        '<div class="rstat"><div class="v">+' + (res.laughs || 0) + '</div><div class="k">笑</div></div>' +
        '<div class="rstat"><div class="v">' + Math.round(App.state.energy) + '</div><div class="k">体力</div></div>' +
        '</div>';
    }
    var wrap = document.createElement('div');
    wrap.className = 'result-wrap';
    wrap.innerHTML =
      '<div class="result-card">' +
      '<div class="result-main">' +
      '<div class="result-kicker">' + def.en.toUpperCase() + ' · 完成</div>' +
      '<h3 class="result-title">' + (res.title || def.name) + '</h3>' +
      '<div class="stars">' + starsHTML(stars) + '</div>' +
      '<div class="result-line">' + esc(line) + (tired ? '<br><span style="font-size:12px;opacity:.7">你有点累了。回去睡一觉吧。</span>' : '') + '</div>' +
      statsHTML +
      '<button class="btn primary" id="nextBtn">' + (opts.free ? '再来一个' : '继续') + '</button>' +
      '</div>' + photoHTML + '</div>';
    document.getElementById('ui').appendChild(wrap);
    A.sfx('star');
    document.getElementById('nextBtn').onclick = function () {
      A.sfx('click');
      wrap.remove();
      next();
    };
  };

  // ---------- banner ----------
  function drawBanner(dt) {
    var b = App.banner; if (!b) return;
    b.t += dt;
    if (b.t > b.dur) { App.banner = null; return; }
    var a = b.t < .45 ? b.t / .45 : (b.t > b.dur - .7 ? (b.dur - b.t) / .7 : 1);
    a = U.clamp(a, 0, 1);
    var c = G.ctx;
    c.save(); c.globalAlpha = a;
    var w = 640, x = 640 - w / 2, y = 104;
    c.fillStyle = 'rgba(6,38,45,.72)';
    G.rr(x, y, w, 58, 16); c.fill();
    c.strokeStyle = 'rgba(255,200,120,.35)'; c.lineWidth = 1; c.stroke();
    G.text(b.text, 640, y + 36, { size: 15, color: '#fdf6e7', align: 'center', ls: 1.2 });
    c.restore();
  }

  // ---------- bot (debug: ?bot=1) ----------
  App.forceFinish = function () {
    var c = App._cur; if (!c || App.mode !== 'activity') return;
    App.finishActivity(c.id, c.def, c.opts, {
      stars: 2, laughs: 1, line: '（自动测试）', cap: D.CAPTIONS[c.id] ? D.CAPTIONS[c.id].cap : ''
    });
  };
  App.botStep = function () {
    if (!App.botOn) return;
    if (App.mode === 'activity') {
      if (App.paused) { var tg = document.getElementById('tutGo'); if (tg) { tg.click(); return; } }
      if (!App._botEnter) App._botEnter = Date.now();
      if (Date.now() - App._botEnter > 600) { App._botEnter = 0; App.forceFinish(); }
      return;
    }
    App._botEnter = 0;
    if (App.mode === 'intro') {
      var l = document.getElementById('introLayer');
      if (l) l.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
      return;
    }
    if (App.mode === 'finale') {
      var f = document.getElementById('finLayer');
      if (f) f.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
      return;
    }
    var ids = ['nextBtn', 'sleepBtn', 'startBtn'];
    for (var i = 0; i < ids.length; i++) {
      var b = document.getElementById(ids[i]);
      if (b && !b.disabled) { b.click(); return; }
    }
    if (App.mode === 'planner') {
      var sd = document.getElementById('startDay'), ap = document.getElementById('autoPlan');
      if (sd && !sd.disabled) { sd.click(); return; }
      if (ap && sd && sd.disabled) { ap.click(); return; }
    }
  };

  // ---------- loop ----------
  var last = 0;
  function loop(ts) {
    if (!last) last = ts;
    var dt = Math.min(.05, (ts - last) / 1000); last = ts;
    App.t += dt;
    G.tick(dt);
    G.clear('#062b33');
    G.begin();
    try {
      if (App.screen && App.screen.update) App.screen.update(dt);
      if (App.screen && App.screen.render) App.screen.render(dt);
    } catch (e) {
      App._errN = (App._errN || 0) + 1;
      if (App._errN <= 2) {
        var box = document.getElementById('err');
        if (!box) {
          box = document.createElement('div');
          box.id = 'err';
          box.style.cssText = 'position:fixed;inset:auto 12px 12px 12px;z-index:9999;background:#2b0b0b;color:#ffd7d7;' +
            'font:12px/1.6 Consolas,monospace;padding:14px 18px;border-radius:12px;white-space:pre-wrap;max-height:44vh;overflow:auto';
          document.body.appendChild(box);
        }
        box.textContent += (e && e.message ? e.message : String(e)) + ' @' + (App.mode || '?') + '\n';
      }
      try {
        G.ctx.fillStyle = '#0b3d47'; G.ctx.fillRect(0, 0, 1280, 720);
        G.text('出错了：' + (e && e.message ? e.message : '未知错误'), 640, 350, { size: 18, color: '#ffd7d7', align: 'center' });
        G.text('把这一行截图发给开发者', 640, 386, { size: 13, color: '#ffb3b3', align: 'center', ls: 2 });
      } catch (_) {}
    }
    FX.update(dt);
    FX.draw();
    drawBanner(dt);
    requestAnimationFrame(loop);
  }

  // ---------- boot ----------
  App.go = function (name, opts) {
    opts = opts || {};
    if (App.screen && App.screen.exit) App.screen.exit();
    App.closeModal();
    App.banner = null;
    App.mode = name;
    G.mode = 'ui'; G.applyMode();
    App.screen = S[name] ? S[name](opts) : null;
    if (App.screen && App.screen.enter) App.screen.enter();
  };

  function boot() {
    console.log('annual-leave BUILD 1205R');
    document.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    document.addEventListener('selectstart', function (e) { e.preventDefault(); });
    App.ui = document.getElementById('ui');
    G.init(document.getElementById('cv'));
    Input.init();
    var q = new URLSearchParams(location.search);
    if (q.get('fresh')) { try { localStorage.removeItem(SAVE_KEY); } catch (e) {} }
    if (q.get('static')) document.body.classList.add('static');

    var bootEl = document.getElementById('boot'), bootHidden = false, started = false;
    function hideBoot() {
      if (bootHidden) return; bootHidden = true;
      if (bootEl) { bootEl.classList.add('off'); setTimeout(function () { bootEl.style.display = 'none'; }, 700); }
    }
    var bootBar = document.querySelector('.boot-bar i');
    var bootSub = document.querySelector('.boot-sub');
    var bootItems = document.querySelectorAll('.boot-list span');
    var t0 = (window.performance && performance.now) ? performance.now() : Date.now();
    function onProg(p) {
      if (bootBar) bootBar.style.width = Math.max(4, Math.round(p * 100)) + '%';
      if (bootSub) bootSub.textContent = p >= .999 ? '行李收好了，出发。' : '正在收拾行李… ' + Math.round(p * 100) + '%';
      var n = Math.min(bootItems.length, Math.floor(p * (bootItems.length + 1)));
      for (var i = 0; i < bootItems.length; i++) bootItems[i].classList.toggle('on', i < n);
    }

    App.state = loadState() || newState();
    if (!App.state.best) App.state.best = {};
    App._pop = q.get('pop');
    if (q.get('demo')) {
      App.state.day = 2;
      App.state.mood = 88; App.state.energy = 64; App.state.laughs = 17;
      App.state.album = D.ACTS.slice(0, 6).map(function (a, i) {
        var cap = D.CAPTIONS[a.id], im = IMG[a.img];
        return { id: a.id, img: im ? im.src : '', title: cap.title, cap: cap.cap, day: (i % 3) + 2 };
      });
      App.state.results = [{ id: 'snorkel', stars: 3 }, { id: 'bar', stars: 2 }, { id: 'rest', stars: 3 }];
    }
    var s = q.get('s');

    function start() {
      if (started) return; started = true;
      var sc = q.get('save');
      if (sc) {
        try { importSaveCode(sc); App.toast('存档已导入'); } catch (e) {}
        try {
          var usp = new URLSearchParams(location.search);
          usp.delete('save');
          var qs = usp.toString();
          history.replaceState(null, '', location.pathname + (qs ? '?' + qs : ''));
        } catch (e) {}
      }
      if (q.get('day')) App.state.day = U.clamp(parseInt(q.get('day'), 10) || 0, 0, D.DAYS.length - 1);
      if (s && App.activities[s]) {
        App.state.day = U.clamp(parseInt(q.get('day') || '1', 10), 0, 4);
        App.go('planner');
        App.startActivity(s, { slot: q.get('slot') || 'afternoon', first: !!q.get('first'), free: true });
      } else if (s && S[s]) {
        if (s === 'planner') App.state.plan = new Array(D.DAYS[App.state.day].slots.length).fill(null);
        App.go(s, q.get('day') ? { i: parseInt(q.get('day'), 10) } : {});
      } else {
        App.go('title');
      }
      if (q.get('bot')) { App.botOn = true; setInterval(App.botStep, 380); }
      requestAnimationFrame(loop);
    }

    // 图片多半加载好再进入游戏，之前停在「收拾行李」
    loadAssets(onProg).then(function () {
      if (q.get('boothold')) return; // 仅供截图/调试
      var now = (window.performance && performance.now) ? performance.now() : Date.now();
      var wait = Math.max(0, 1600 - (now - t0));
      setTimeout(function () {
        try { start(); } catch (e) { if (window.console) console.error(e); }
        setTimeout(hideBoot, 600);
      }, wait);
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
