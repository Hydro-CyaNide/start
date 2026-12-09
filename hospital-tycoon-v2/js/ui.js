/* =========================================================
   仁心与 KPI — UI 层
   ========================================================= */
(function (global) {
  'use strict';
  const E = global.HK_ENGINE, D = global.HK_DATA, C = global.HK_CONTENT;
  const KEY = 'hkpi_v2_save';
  const OLD_KEY = 'hkpi_v2_old';
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.prototype.slice.call((r || document).querySelectorAll(s));
  const fmt = n => Math.round(n).toLocaleString('en-US');
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  const AVA = {
    '医保': 'assets/portraits/p5.webp',
    '医疗': 'assets/portraits/p2.webp',
    '人力': 'assets/portraits/p4.webp',
    '舆情': 'assets/portraits/p1.webp',
    '政策': 'assets/portraits/p1.webp',
    '机遇': 'assets/portraits/p5.webp'
  };

  const UI = {
    state: null, view: 'yard', strategy: 'normal', sortBy: 'rev', booted: false,

    param(k) { try { return new URLSearchParams(location.search).get(k); } catch (e) { return null; } },

    /* ---------------- 启动 ---------------- */
    init() {
      this.bindStorageSync();
      let s = this.load();
      try {
        if (sessionStorage.getItem('hkpi_reset')) {
          sessionStorage.removeItem('hkpi_reset');
          localStorage.removeItem(KEY);
          localStorage.removeItem(OLD_KEY);
          s = null;
        }
      } catch (e) { }
      const isNew = !s;
      if (!s) { s = E.newState(); E.genCases(s); }
      this.state = s;
      this.bind();
      this.renderHUD();
      this.switchView('yard');
      global.HK_ISO.init($('#scene'), s);
      global.HK_ISO.onPick = (spot) => this.openBuilding(spot.id);
      setTimeout(() => global.HK_ISO.resize(), 120);
      setTimeout(() => {
        $('#boot').classList.add('hide');
        $('#app').classList.add('on');
        setTimeout(() => { $('#boot').style.display = 'none'; }, 500);
      }, 380);
      if (isNew) { if (!this.param('nointro')) setTimeout(() => this.showIntro(), 700); }
      else setTimeout(() => this.checkPending(), 600);
      window.addEventListener('resize', () => global.HK_ISO.resize());
      window.addEventListener('orientationchange', () => { setTimeout(() => global.HK_ISO.resize(), 120); setTimeout(() => global.HK_ISO.resize(), 500); });
      if (window.visualViewport) window.visualViewport.addEventListener('resize', () => global.HK_ISO.resize());
      document.addEventListener('visibilitychange', () => { if (document.hidden) this.save(); });
      setTimeout(() => {
        const v = this.param('view');
        if (v) this.switchView(v);
        const demo = this.param('demo');
        if (demo === 'cases') this.openCases();
        else if (demo === 'four') this.openFourDetail();
        else if (demo === 'ddd') { for (var di = 0; di < 8; di++) E.advance(this.state, 'normal'); this.state.pendingEvent = null; this.openDddTrend(); }
        else if (demo === 'advance') this.doAdvance();
        else if (demo === 'event') { this.state.pendingEvent = this.state.pendingEvent || { event: true, id: 'flycheck' }; this.openEvent(); }
        else if (demo === 'save') this.openSave();
        else if (demo === 'fast') this.fastForward(10);
        else if (demo === 'fastconfirm') this.confirmFast();
        else if (demo === 'ruinwarn') { this.state.money = -680; this.state.flags.ruinWarn = 6; this.renderHUD(); }
        else if (demo === 'hud20') { for (var hi = 0; hi < 20; hi++) { E.advance(this.state, 'normal'); this.state.pendingEvent = null; E.resolveCase(this.state, (this.state.cases[0] || {}).uid, 0); } this.renderHUD(); }
        else if (demo === 'research') this.openResearch();
        else if (demo === 'group') this.openGroup();
        else if (demo === 'specialty') this.openSpecialty('cardio');
        else if (demo === 'menu') this.openMenu();
        else if (demo === 'restart') this.confirmRestart();
        else if (demo === 'achievements') this.openAchievements();
        else if (demo === 'dept') this.openDept('cardio');
        else if (demo === 'dept6') { this.state.depts.cardio.tech = 5; this.openDept('cardio'); }
        else if (demo === 'build') this.openBuilding('research');
        else if (demo === 'buildrobot') this.openBuilding('robot');
        else if (demo === 'buildrobotkit') { this.state.flags.robot = 1; this.openBuilding('robot'); }
        else if (demo === 'staff') { this.switchView('staff'); }
        else if (demo === 'hire') { this.switchView('staff'); this.openHire('doc', 10); }
        else if (demo === 'review') this.showReview({ pass: true, score: 74.2 });
        else if (demo === 'reviewfail') this.showReview({ pass: false, score: 58.1 });
        else if (demo === 'achtest') { this.state.achievements = this.state.achievements.filter(x => x !== 'rep_80'); this.showAch(['声誉']); }
        else if (demo === 'fire') { this.switchView('staff'); this.openFire(); }
        else if (demo === 'robotmap') { this.state.buildings.robot = 1; this.scene.state = this.state; this.scene.draw(); }
        else if (demo === 'firedoc') { this.switchView('staff'); this.openFireDept(); }
        else if (demo === 'undo') { this.state._snap = JSON.stringify(this.state); this.undo(); }
        else if (demo === 'ending') { this.state.over = { type: 'bankrupt', title: '资金链断裂', text: '工资发不出来了。卫健委工作组进驻，医院进入托管程序。\n\n三个月后，医院被并入申州市中心医院，门口换了块牌子：「申州市中心医院（西院区）」。老周在朋友圈转了这条新闻，配文「早说了」——他确实在第一次院务会上提过这个预算缺口，只是当时大家都觉得，还能再撑撑。' }; this.showEnding(); }
        else if (demo === 'ending_ins') { this.state.over = { type: 'insurance', title: '医保协议中止', text: '因严重违规，医保经办机构中止服务协议。门诊量断崖式下跌。\n\n半年后，门诊楼三层以上全部关闭。导医台只剩一个人，原来排到楼梯口的队伍，现在连个影子都没有。' }; this.showEnding(); }
        else if (demo === 'ending_rep') { this.state.over = { type: 'reputation', title: '信任崩塌', text: '投诉、纠纷、舆情接连不断。你被免职的那天，门口没有一个人送。\n\n新院长上任第一件事，是把大厅那块「厚德精医」的匾摘下来，重新刷了一遍。' }; this.showEnding(); }
        else if (demo === 'ending_fin') { this.state.grade = 'A'; this.state.gradeScore = 80; this.state.four = 18.4; this.state.staffSat = 66; this.state.over = { type: 'finish', title: '三年任期结束', text: '你交出了这家医院。它比三年前好了一点，也可能没有。\n\n国考 A，比三年前高了一档。床位使用率、四级手术、CMI 都往上走了一点，财务没崩，人也没跑。\n\n交接材料写了 40 页，最后一句是：「建议下一任继续推进学科建设。」\n\n你后来听说，新院长上任第一个月就砍掉了两个在建项目。你没什么反应，只是把材料从电脑里删了。' }; this.showEnding(); }
        else if (demo === 'endingconfirm') { this.state.over = { type: 'finish', title: '三年任期结束', text: '你交出了这家医院。它比三年前好了一点，也可能没有。' }; this.confirmEndingRestart(); }
        else if (demo === 'ending_hi') { this.state.grade = 'A++'; this.state.gradeScore = 92; this.state.four = 24.1; this.state.staffSat = 78; this.state.over = { type: 'finish', title: '三年任期结束', text: '你交出了这家医院。它比三年前好了一点，也可能没有。\n\n交接那天，市卫健委把「全市公立医院高质量发展示范单位」的牌子钉在了门诊大厅。你在任三年，国考从 C 走到 A++，四级手术占比翻了一倍，CMI 进了全省前十。\n\n新院长是隔壁中心医院调来的，见面第一句话：「这摊子我可不敢乱动。」\n\n老周在食堂碰到你，难得没抱怨，只说：「今天的红烧肉，终于不柴了。」' }; this.showEnding(); }
      }, 500);
    },

    bind() {
      $$('.navbtn').forEach(b => b.addEventListener('click', () => this.switchView(b.dataset.view)));
      $('#btn-advance').addEventListener('click', () => this.advanceFlow());
      $('#sheet-wrap').addEventListener('click', e => { if (e.target.id === 'sheet-wrap') this.closeSheet(); });
      $('#modal-wrap').addEventListener('click', e => { if (e.target.id === 'modal-wrap') this.closeModal(); });
      $('#dept-sort').addEventListener('click', () => {
        this.sortBy = this.sortBy === 'rev' ? 'cmi' : this.sortBy === 'cmi' ? 'name' : 'rev';
        $('#dept-sort').textContent = this.sortBy === 'rev' ? '按收入' : this.sortBy === 'cmi' ? '按 CMI' : '按拼音';
        this.renderDept();
      });
    },

    checkPending() {
      if (this.state.over) { this.showEnding(); return; }
      if (this.state.pendingEvent) this.openEvent();
    },

    /* ---------------- HUD ---------------- */
    renderHUD() {
      const s = this.state;
      $('#hud-week').textContent = '第 ' + s.week + ' 周';
      $('#hud-date').textContent = this.dateLabel();
      $('#hud-money').textContent = fmt(s.money);
      const hd = $('#hud-debt');
      if (hd) hd.textContent = '负债 ' + fmt(s.debt) + ' 万';
      $('.hud-money').classList.toggle('neg', s.money < 0);
      const chips = [
        '<span class="chip grade">国考 ' + s.grade + '</span>',
        '<span class="chip" onclick="HK_UI.openFourDetail()" style="cursor:pointer"><i>四级</i><b class="' + (s.four >= 20 ? 'good' : s.four >= 12 ? 'warn' : 'bad') + '">' + s.four.toFixed(1) + '%</b></span>',
        '<span class="chip"><i>CMI</i><b class="' + (s.cmi >= 1.2 ? 'good' : s.cmi >= 0.9 ? 'warn' : 'bad') + '">' + s.cmi.toFixed(2) + '</b></span>',
        '<span class="chip" onclick="HK_UI.openDddTrend()" style="cursor:pointer"><i>DDDs</i><b class="' + (s.ddd <= 34 ? 'good' : s.ddd <= 40 ? 'warn' : 'bad') + '">' + s.ddd.toFixed(1) + '</b></span>',
        '<span class="chip"><i>合规</i><b class="' + (s.comp >= 80 ? 'good' : s.comp >= 60 ? 'warn' : 'bad') + '">' + Math.round(s.comp) + '</b></span>'
      ];
      $('#hud-chips').innerHTML = chips.join('');
      const hs = document.getElementById('hud-staff');
      if (hs) {
        hs.classList.toggle('danger', s.staffSat < 45);
        hs.classList.toggle('warn', s.staffSat >= 45 && s.staffSat < 58);
        const b = hs.querySelector('b');
        if (b) b.textContent = Math.round(s.staffSat);
      }
      const hp = document.getElementById('hud-pat');
      if (hp) {
        hp.classList.toggle('danger', s.patSat < 70);
        hp.classList.toggle('warn', s.patSat >= 70 && s.patSat < 80);
        const b = hp.querySelector('b');
        if (b) b.textContent = Math.round(s.patSat);
      }

      const alertEl = document.getElementById('hud-alert');
      if (alertEl) {
        let msg = '';
        if (s.flags && s.flags.ruinWarn && s.flags.ruinWarn <= 12) {
          msg = '⚠ 按当前亏损速度，约 ' + s.flags.ruinWarn + ' 周后资金链断裂';
        } else if (s.money < 0) {
          msg = '⚠ 资金已为负，注意现金流';
        }
        alertEl.textContent = msg;
        alertEl.classList.toggle('on', !!msg);
      }
      $('.hud-money').classList.toggle('danger', s.money < 0 || !!(s.flags && s.flags.ruinWarn));
      $('#btn-advance').classList.toggle('alert', !!(this.state.cases || []).some(c => c.choice == null) || !!this.state.pendingEvent);
      this.renderYardPanel();
    },

    renderYardPanel() {
      const s = this.state;
      const bed = document.getElementById('yp-bed');
      if (!bed) return;
      const t = E.totals(s, 'normal');
      const pending = (s.cases || []).filter(c => c.choice == null).length;
      bed.textContent = Math.min(99, Math.round(85 + t.out / 150)) + '%';
      document.getElementById('yp-op').textContent = Math.round(t.surg);
      document.getElementById('yp-case').textContent = pending;
      document.getElementById('yp-note').textContent = '第 ' + s.week + ' 周 · 国考 ' + s.grade + ' · ' +
        (pending ? pending + ' 个病例等你拍板' : '本周已处理完，点这里推进');
    },

    dateLabel() {
      const w = this.state.week;
      const y = 2027 + Math.floor((w - 1) / 52);
      const m = Math.min(12, Math.floor(((w - 1) % 52) / 4.33) + 1);
      return y + ' 年 ' + m + ' 月';
    },

    switchView(v) {
      this.view = v;
      $$('.view').forEach(el => el.classList.toggle('on', el.id === 'view-' + v));
      $$('.navbtn').forEach(b => b.classList.toggle('on', b.dataset.view === v));
      if (v === 'dept') this.renderDept();
      if (v === 'staff') this.renderStaff();
      if (v === 'report') this.renderReport();
      if (v === 'biz') this.renderBiz();
      if (v === 'yard') setTimeout(() => global.HK_ISO.resize(), 40);
    },

    /* ---------------- 院区 ---------------- */

    doSellBuilding(id) {
      const r = E.sellBuilding(this.state, id);
      this.toast(r.msg);
      if (r.ok) { this.save(); this.closeSheet(); this.renderHUD(); }
    },
    doUpgradeBuilding(id) {
      const r = E.upgradeBuilding(this.state, id);
      this.toast(r.msg);
      if (r.ok) { this.save(); this.openBuilding(id); }
    },
    openBuilding(id) {
      const s = this.state;
      const b = D.BUILDINGS.find(x => x.id === id);
      if (!b) return;
      const built = !!s.buildings[id];
      let html = '';
      if (built) {
        html = '<span class="kicker green">已投入使用</span>' +
          '<div class="sheet-title mt8">' + b.name + '</div>' +
          '<div class="sheet-sub">' + b.desc + '</div>' +
          '<div class="card mt12"><div class="split"><span class="small muted">建筑效果</span><b>' + b.effect + '</b></div>' +
          '<div class="split mt8"><span class="small muted">当前等级</span><b>' + E.buildingLevel(s, id) + ' / 3</b></div>' +
          '<div class="split mt8"><span class="small muted">院区床位</span><b>' + s.beds + ' 张</b></div></div>' +
          (E.buildingLevel(s, id) < 3 ? '<button class="btn block mt8" onclick="HK_UI.doUpgradeBuilding(\'' + id + '\')">扩建到 ' + (E.buildingLevel(s, id) + 1) + ' 级（' + Math.round(b.cost * 0.6 * E.buildingLevel(s, id)) + ' 万，产出 +12%）</button>' : '') +
          '<button class="btn ghost block mt8" onclick="HK_UI.doSellBuilding(\'' + id + '\')">卖出（回笼 ' + Math.round(b.cost * 0.6) + ' 万）</button>' +
          '<button class="btn block mt12" onclick="HK_UI.closeSheet();HK_UI.switchView(\'dept\')">查看科室</button>';
      } else {
        const price = (id === 'robot' && s.flags.robot) ? 1800 : b.cost;
        const can = s.money >= price;
        html = '<span class="kicker orange">待建</span>' +
          '<div class="sheet-title mt8">' + b.name + '</div>' +
          '<div class="sheet-sub">' + b.desc + '</div>' +
          '<div class="card mt12"><div class="split"><span class="small muted">建设投资</span><b>' + fmt(price) + ' 万' + ((id === 'robot' && s.flags.robot) ? '（已有设备，付差价）' : '') + '</b></div>' +
          '<div class="split mt8"><span class="small muted">建成效果</span><b>' + ((id === 'robot' && s.flags.robot) ? '外科收入 +10%' : b.effect) + '</b></div></div>' +
          '<button class="btn block orange mt12" onclick="HK_UI.build(\'' + id + '\')" ' + (can ? '' : 'disabled') + '>' +
          (can ? '开工建设 · ' + fmt(price) + ' 万' : '资金不足') + '</button>';
      }
      this.openSheet(html);
    },

    build(id) {
      const r = E.buildBuilding(this.state, id);
      this.toast(r.msg);
      if (r.ok) { this.afterChange(); this.closeSheet(); }
      else this.renderHUD();
    },

    /* ---------------- 科室 ---------------- */
    renderDept() {
      const s = this.state;
      const arr = D.DEPTS.map(d => ({ d, st: s.depts[d.id], o: E.deptOutput(s, d) }));
      if (this.sortBy === 'rev') arr.sort((a, b) => b.o.rev - a.o.rev);
      else if (this.sortBy === 'cmi') arr.sort((a, b) => b.d.cmi - a.d.cmi);
      else arr.sort((a, b) => a.d.name.localeCompare(b.d.name, 'zh'));
      const totalRev = arr.reduce((x, y) => x + y.o.rev, 0);
      $('#dept-summary').textContent = arr.length + ' 个科室 · 周收入 ' + fmt(totalRev) + ' 万';
      $('#dept-list').innerHTML = arr.map(({ d, st, o }) => {
        return '<div class="dept-item" onclick="HK_UI.openDept(\'' + d.id + '\')">' +
          '<div class="dept-badge" style="background:' + d.color + '">' + d.abbr.slice(0, 3) + '</div>' +
          '<div class="dept-main"><div class="dept-name">' + d.name +
          (st.focus ? '<em class="focus">重点</em>' : '') +
          (st.level >= 3 ? '<em>Lv.' + st.level + '</em>' : '') + '</div>' +
          '<div class="dept-meta"><span>床 <b>' + st.beds + '</b></span><span>医 <b>' + st.docs + '</b></span>' +
          '<span>CMI <b>' + d.cmi.toFixed(2) + '</b></span><span>收入 <b>' + fmt(o.rev) + '</b> 万</span></div></div>' +
          '<div class="dept-lv">Lv<b>' + st.level + '</b></div></div>';
      }).join('');
    },

    openDept(id) {
      const d = D.DEPTS.find(x => x.id === id), s = this.state, st = s.depts[id];
      if (!d || !st) return;
      const o = E.deptOutput(s, d);
      const upCost = E.DEPT_UPGRADE[st.level] || 0;
      const trainLv = (st.tech || 0) + 1;
      const trainCost = 260 + st.level * 100 + (st.tech || 0) * 80;
      const isRobotTech = trainLv >= 6;
      const canTrain = !isRobotTech || !!s.buildings.robot;
      const html = '<div class="split"><span class="kicker blue">' + d.cat + '</span><span class="pill">Lv.' + st.level + '</span></div>' +
        '<div class="sheet-title mt8">' + d.name + '</div>' +
        '<div class="sheet-sub">' + d.tech.join(' · ') + '</div>' +
        '<div class="row2 mt12">' +
        '<div class="card center"><div class="small muted">周出院</div><div style="font-size:19px;font-weight:800">' + Math.round(o.out) + '</div></div>' +
        '<div class="card center"><div class="small muted">周门诊</div><div style="font-size:19px;font-weight:800">' + Math.round(o.op) + '</div></div>' +
        '<div class="card center"><div class="small muted">周收入</div><div style="font-size:19px;font-weight:800">' + fmt(o.rev) + '<small style="font-size:9px"> 万</small></div></div>' +
        '</div>' +
        '<div class="card mt12">' +
        '<div class="split"><span class="small muted">开放床位</span><b>' + st.beds + ' 张</b></div>' +
        '<div class="split mt8"><span class="small muted">医生</span><b>' + st.docs + ' 人</b></div>' +
        '<div class="split mt8"><span class="small muted">技术等级</span><b>' + (st.tech || 0) + ' / 6</b></div>' +
        '<div class="split mt8"><span class="small muted">学科评分</span><b>' + E.subjectScore(s, d) + ' / 100</b></div>' +
        '<div class="split mt8"><span class="small muted">重点专科</span><b>' + (function () {
          const r = (s.spec && s.spec[id]) || 0;
          return r >= 0.2 ? '国家临床重点专科' : r >= 0.15 ? '省级重点专科' : r >= 0.1 ? '市级重点专科' : '—';
        })() + '</b></div>' +
        '<div class="split mt8"><span class="small muted">四级手术能力</span><b>' + (d.four * 100).toFixed(0) + '%</b></div>' +
        '<div class="split mt8"><span class="small muted">平均住院日</span><b>' + d.alos.toFixed(1) + ' 天</b></div>' +
        '<div class="split mt8"><span class="small muted">CMI</span><b>' + d.cmi.toFixed(2) + '</b></div>' +
        '</div>' +
        '<button class="btn block mt12" onclick="HK_UI.upgrade(\'' + id + '\')" ' + (st.level >= 5 ? 'disabled' : '') + '>' +
        (st.level >= 5 ? '已满级' : '升级到 Lv.' + (st.level + 1) + ' · ' + fmt(upCost) + ' 万') + '</button>' +
        '<button class="btn line block mt8" onclick="HK_UI.train(\'' + id + '\')" ' + (canTrain ? '' : 'disabled') + '>' +
        (isRobotTech
          ? (canTrain ? '引进机器人辅助手术 · ' + fmt(trainCost) + ' 万' : '机器人辅助手术（需要手术机器人）')
          : '引进技术：' + d.next + ' · ' + fmt(trainCost) + ' 万') +
        '</button>' +
        '<button class="btn ghost block mt8" onclick="HK_UI.openSpecialty(\'' + id + '\')">申报重点专科</button>' +
        '<button class="btn ghost block mt8" onclick="HK_UI.focus(\'' + id + '\')">' + (st.focus ? '取消重点发展' : '设为重点发展科室') + '</button>';
      this.openSheet(html);
    },

    upgrade(id) {
      const r = E.upgradeDept(this.state, id);
      this.toast(r.msg);
      if (r.ok) { this.afterChange(); this.openDept(id); }
    },
    train(id) {
      const r = E.trainDept(this.state, id);
      this.toast(r.msg);
      if (r.ok) { this.afterChange(); this.openDept(id); }
    },
    focus(id) {
      const r = E.toggleFocus(this.state, id);
      if (r && r.msg) this.toast(r.msg);
      this.afterChange();
      this.openDept(id);
    },

    /* ---------------- 人才 ---------------- */
    openStaffSheet() {
      const s = this.state;
      const ratio = (s.nurses / s.docs).toFixed(1);
      const html =
        '<div class="sheet-title">人员招聘</div>' +
        '<div class="sheet-sub">医生 / 护士 / 技师 / 药师，以及专家池状态。</div>' +
        '<div class="card mt12">' +
        '<div class="stat-row"><div class="k">医生<small>全院执业医师</small></div><div class="v">' + s.docs + '<small> 人</small></div></div>' +
        '<div class="stat-row"><div class="k">护士<small>医护比 1:' + ratio + '</small></div><div class="v">' + s.nurses + '<small> 人</small></div></div>' +
        '<div class="stat-row"><div class="k">技师 / 药师<small>检验、影像、病理、药学</small></div><div class="v">' + s.tech + ' / ' + s.pharm + '</div></div>' +
        '</div>' +
        '<div class="card mt12">' +
        '<div class="split"><span style="font-size:13px;font-weight:700">专家池</span><b>' + E.expertFree(s) + ' / ' + E.expertTotal(s) + ' 空闲</b></div>' +
        '<div class="small muted mt8">医疗集团输出、科研项目、重点专科申报都要占用高年资专家。</div>' +
        '<div class="bar mt8"><i style="width:' + Math.round(E.expertUsed(s) / Math.max(1, E.expertTotal(s)) * 100) + '%;background:var(--orange)"></i></div>' +
        '</div>' +
        '<div class="section-title">招聘</div>' +
        '<div class="split" style="gap:8px">' +
        '<button class="btn line" style="flex:1;font-size:13px" onclick="HK_UI.openHire(\'doc\',10)">医生 10 名 · 180 万</button>' +
        '<button class="btn line" style="flex:1;font-size:13px" onclick="HK_UI.hire(\'nurse\',20)">护士 20 名 · 160 万</button>' +
        '</div>' +
        '<div class="split mt8" style="gap:8px">' +
        '<button class="btn line" style="flex:1;font-size:13px" onclick="HK_UI.hire(\'tech\',5)">技师 5 名 · 50 万</button>' +
        '<button class="btn line" style="flex:1;font-size:13px" onclick="HK_UI.hire(\'pharm\',5)">药师 5 名 · 40 万</button>' +
        '</div>' +
        '<button class="btn ghost block mt8" onclick="HK_UI.openFire()">解雇人员</button>' +
        '<div class="section-title">薪酬与激励</div>' +
        '<div class="card"><div style="font-size:13px;font-weight:700">绩效总量</div><div class="small muted mt8">当前 +' + ((s.flags.salaryRaise || 0) * 5) + '%。</div>' +
        '<div class="split mt12" style="gap:8px">' +
        '<button class="btn sm orange" style="flex:1" onclick="HK_UI.raise()">上调 5%</button>' +
        '<button class="btn sm ghost" style="flex:1" onclick="HK_UI.lower()">下调 5%</button>' +
        '</div></div>';
      this.openSheet(html);
    },

    renderStaff() {
      const s = this.state;
      const ratio = (s.nurses / s.docs).toFixed(1);
      const html =
        '<div class="card">' +
        '<div class="stat-row"><div class="k">医生<small>全院执业医师</small></div><div class="v">' + s.docs + '<small> 人</small></div></div>' +
        '<div class="stat-row"><div class="k">护士<small>医护比 1:' + ratio + '</small></div><div class="v">' + s.nurses + '<small> 人</small></div></div>' +
        '<div class="stat-row"><div class="k">技师 / 药师<small>检验、影像、病理、药学</small></div><div class="v">' + s.tech + ' / ' + s.pharm + '</div></div>' +
        '</div>' +
        '<div class="card mt12">' +
        '<div class="split"><span style="font-size:13px;font-weight:700">专家池</span><b>' + E.expertFree(s) + ' / ' + E.expertTotal(s) + ' 空闲</b></div>' +
        '<div class="small muted mt8">医疗集团输出、科研项目、重点专科申报都要占用高年资专家。同时做不了太多。</div>' +
        '<div class="bar mt8"><i style="width:' + Math.round(E.expertUsed(s) / Math.max(1, E.expertTotal(s)) * 100) + '%;background:var(--orange)"></i></div>' +
        '</div>' +
        '<div class="section-title">招聘</div>' +
        '<div class="split" style="gap:8px">' +
        '<button class="btn line" style="flex:1;font-size:13px" onclick="HK_UI.openHire(\'doc\',10)">医生 10 名 · 180 万</button>' +
        '<button class="btn line" style="flex:1;font-size:13px" onclick="HK_UI.hire(\'nurse\',20)">护士 20 名 · 160 万</button>' +
        '</div>' +
        '<div class="split mt8" style="gap:8px">' +
        '<button class="btn line" style="flex:1;font-size:13px" onclick="HK_UI.hire(\'tech\',5)">技师 5 名 · 50 万</button>' +
        '<button class="btn line" style="flex:1;font-size:13px" onclick="HK_UI.hire(\'pharm\',5)">药师 5 名 · 40 万</button>' +
        '</div>' +
        '<button class="btn ghost block mt8" onclick="HK_UI.openFire()">解雇人员</button>' +
        '<div class="section-title">薪酬与激励</div>' +
        '<div class="card"><div style="font-size:13px;font-weight:700">绩效总量</div><div class="small muted mt8">当前 +' + ((s.flags.salaryRaise || 0) * 5) + '%。「两个允许」下，钱从结余里出。</div>' +
        '<div class="split mt12" style="gap:8px">' +
        '<button class="btn sm orange" style="flex:1" onclick="HK_UI.raise()">上调 5%</button>' +
        '<button class="btn sm ghost" style="flex:1" onclick="HK_UI.lower()">下调 5%</button>' +
        '</div></div>';

      $('#staff-body').innerHTML = html;
    },

    hire(kind, n) { const r = E.hire(this.state, kind, n); this.toast(r.msg); if (r.ok) this.afterChange(); },

    openHire(kind, n) {
      const s = this.state;
      const unit = (nn) => nn >= 10 ? 18 : nn >= 5 ? 19 : 20;
      const fee = (nn) => Math.round(nn * unit(nn));
      const rows = D.DEPTS.filter(d => d.cat !== '平台')
        .map(d => {
          const st = s.depts[d.id];
          const ratio = st.docs / d.docs;
          const dm = 0.55 + 0.45 * Math.pow(ratio, 0.72);
          const gap = Math.max(0, Math.round(d.docs - st.docs));
          return { d, st, ratio, dm, gap };
        })
        .sort((a, b) => a.ratio - b.ratio || b.d.docs - a.d.docs)
        .map(({ d, st, ratio, dm, gap }) => {
          return '<div class="hire-row">' +
            '<div class="hire-head"><span>' + d.name + '</span><b>' + st.docs + ' / ' + d.docs + ' 人</b></div>' +
            '<div class="hire-meta">产出系数 ' + dm.toFixed(2) + ' · 达基准 ' + Math.round(ratio * 100) + '%</div>' +
            '<div class="hire-btns">' +
            (gap > 0 ? '<button class="btn sm orange" onclick="HK_UI.hireTo(\'' + d.id + '\',' + gap + ')">补 ' + gap + ' 人 · ' + fee(gap) + ' 万</button>' : '') +
            '<button class="btn sm ghost" onclick="HK_UI.hireTo(\'' + d.id + '\',5)">+5 · ' + fee(5) + ' 万</button>' +
            '<button class="btn sm ghost" onclick="HK_UI.hireTo(\'' + d.id + '\',10)">+10 · ' + fee(10) + ' 万</button>' +
            '</div></div>';
        }).join('');
      this.openSheet('<span class="kicker blue">招聘 · 医生</span>' +
        '<div class="sheet-title mt8">招到哪个科室？</div>' +
        '<div class="sheet-sub">按缺人程度排序。系数越接近 1.0，说明这个科室越接近满编；超过 1.0 之后边际产出下降。</div>' +
        '<div class="mt12">' + rows + '</div>' +
        '<div class="small muted mt12">单价随批量递减：1 人 20 万、5 人 19 万/人、10 人 18 万/人。</div>');
    },

    hireTo(deptId, n) {
      const r = E.hire(this.state, 'doc', n, deptId);
      this.toast(r.msg);
      if (r.ok) { this.afterChange(); this.openHire('doc', n); }
    },
    assignHire(kind, n, deptId) {
      const r = E.hire(this.state, kind, n, deptId);
      this.toast(r.msg);
      if (r.ok) { this.afterChange(); this.openDept(deptId); }
      else this.renderHUD();
    },
    raise() { const r = E.raiseSalary(this.state); this.toast(r.msg); if (r.ok) this.afterChange(); },
    lower() { const r = E.lowerSalary(this.state); this.toast(r.msg); if (r.ok) this.afterChange(); },

    openFire() {
      this.openSheet('<span class="kicker" style="background:var(--red)">解雇</span>' +
        '<div class="sheet-title mt8">裁减人员</div>' +
        '<div class="sheet-sub">解雇会降低员工满意度，且不返还招聘费用。省下的是每周工资。</div>' +
        '<button class="btn ghost block mt12" onclick="HK_UI.openFireDept()">解聘 10 名医生（选科室）</button>' +
        '<button class="btn ghost block mt8" onclick="HK_UI.fire(\'nurse\',20)">解聘 20 名护士</button>' +
        '<button class="btn ghost block mt8" onclick="HK_UI.fire(\'tech\',5)">解聘 5 名技师</button>' +
        '<button class="btn ghost block mt8" onclick="HK_UI.fire(\'pharm\',5)">解聘 5 名药师</button>');
    },

    fire(kind, n) {
      const r = E.fire(this.state, kind, n);
      this.toast(r.msg);
      if (r.ok) { this.afterChange(); this.openFire(); }
    },

    openFireDept() {
      const s = this.state;
      const rows = D.DEPTS.filter(d => d.cat !== '平台').map(d => {
        const st = s.depts[d.id];
        if (!st) return '';
        const can = st.docs - 10 >= 2;
        return '<button class="optbtn" style="' + (can ? '' : 'opacity:.5') + '" onclick="HK_UI.fireDept(\'' + d.id + '\')">' +
          '<div class="t"><span>' + d.name + '</span><span class="fx">' + st.docs + ' 人</span></div>' +
          '<div class="d">' + (can ? '解聘 10 名 → 剩余 ' + (st.docs - 10) + ' 人' : '只有 ' + st.docs + ' 人，不能解聘 10 名') + '</div></button>';
      }).join('');
      this.openSheet('<span class="kicker" style="background:var(--red)">解雇</span>' +
        '<div class="sheet-title mt8">从哪个科室减人？</div>' +
        '<div class="sheet-sub">减完后该科室产出会下降。全院医生不能少于 100 人。</div>' + rows);
    },

    fireDept(deptId) {
      const r = E.fire(this.state, 'doc', 10, deptId);
      this.toast(r.msg);
      if (r.ok) { this.afterChange(); this.openFireDept(); }
    },
    doGov(type) {
      const r = E.govNegotiate(this.state, type);
      this.toast(r.msg);
      if (r.ok) { this.save(); this.openPolicy(); }
      else { this.save(); }
    },
    daycase() {
      const r = E.daycaseControl(this.state);
      this.toast(r.msg);
      if (r.ok) { this.save(); this.openPolicy(); }
    },
    antibiotic() { const r = E.antibioticCampaign(this.state); this.toast(r.msg); if (r.ok) this.afterChange(); },
    collect() { const r = E.collectProcurement(this.state); this.toast(r.msg); if (r.ok) this.afterChange(); },
    material() { const r = E.materialControl(this.state); this.toast(r.msg); if (r.ok) this.afterChange(); },

    /* ---------------- 报表 ---------------- */
    renderBiz() {
      const s = this.state;
      const groups = [
        {
          name: '人才与科研', cards: [
            { icon: '🎓', title: '人才市场', desc: '抽卡引进领军专家', click: 'HK_UI.openTalentMarket()' },
            { icon: '👥', title: '人员招聘', desc: '医生 / 护士 / 技师', click: 'HK_UI.openStaffSheet()' },
            { icon: '🔬', title: '科研项目', desc: '科研分 ' + ((s.research && s.research.score) || 0) + ' / 120', click: 'HK_UI.openResearch()' }
          ]
        },
        {
          name: '资金与资产', cards: [
            { icon: '🏦', title: '银行贷款', desc: '可用额度 ' + Math.round(E.loanLimit(s) - E.loanUsed(s)) + ' 万', click: 'HK_UI.openLoan()' },
            { icon: '💰', title: '医保谈判', desc: '额度 ' + Math.round(s.insuranceBudget) + ' 万', click: 'HK_UI.openNego()' }
          ]
        },
        {
          name: '设施与规模', cards: [
            { icon: '🩻', title: '设备采购', desc: (s.equips || []).length + ' 台设备', click: 'HK_UI.openEquip()' },
            { icon: '🏗️', title: '楼宇建设', desc: '9 座可建，扩建/卖出', click: 'HK_UI.openBuildings()' },
            { icon: '🏥', title: '院区扩张', desc: E.campusCount(s) + ' 个院区', click: 'HK_UI.openCampus()' },
            { icon: '🏢', title: '医疗集团', desc: '第 ' + ((s.group && s.group.tier) || 0) + ' 档', click: 'HK_UI.openGroup()' }
          ]
        },
        {
          name: '外部关系', cards: [
            { icon: '🤝', title: '企业合作', desc: s.industryFusion ? '医产融合已建' : '药企 / 器械商 / 特需部', click: 'HK_UI.openCorp()' },
            { icon: '🏆', title: '医院排行', desc: '全市第 ' + E.myRank(s) + ' 名', click: 'HK_UI.openRanking()' }
          ]
        },
        {
          name: '政策', cards: [
            { icon: '📜', title: '专项治理', desc: '抗菌 / 集采 / 耗材 / 日间', click: 'HK_UI.openPolicy()' }
          ]
        }
      ];
      let html = '<div class="kpis">' +
        '<div class="kpi"><div class="l">资金</div><div class="v">' + Math.round(s.money) + '<small> 万</small></div></div>' +
        '<div class="kpi"><div class="l">负债</div><div class="v">' + Math.round(s.debt) + '<small> 万</small></div></div>' +
        '<div class="kpi"><div class="l">床位</div><div class="v">' + s.beds + '</div></div>' +
        '</div>';
      groups.forEach(g => {
        html += '<div class="card mt12"><div class="section-title" style="margin-top:0">' + g.name + '</div>' +
          g.cards.map(c => '<button class="menu-item" onclick="' + c.click + '"><span><i class="ic">' + c.icon + '</i>' + c.title + '</span><span>' + c.desc + '</span></button>').join('') +
          '</div>';
      });
      $('#biz-body').innerHTML = html;
    },

    renderReport() {
      const s = this.state;
      const r = s.weekReport;
      const score = E.calcScore(s);
      const vals = this.radarValues(s);
      const insPct = clamp(s.insuranceUsed / (s.insuranceBudget * Math.max(1, s.week) / 52) * 100, 0, 200);
      const html =
        '<div class="kpis">' +
        '<div class="kpi"><div class="l">本周收入</div><div class="v">' + (r ? fmt(r.rev) : '—') + '<small> 万</small></div><div class="d ' + (r && r.profit >= 0 ? 'up' : 'down') + '">' + (r ? (r.profit >= 0 ? '结余 +' : '结余 ') + r.profit + ' 万' : '等待第一周') + '</div></div>' +
        '<div class="kpi"><div class="l">门诊 / 出院</div><div class="v">' + (r ? fmt(r.op) : '—') + '</div><div class="d muted">' + (r ? fmt(r.out) + ' 出院' : '') + '</div></div>' +
        '<div class="kpi"><div class="l">手术台次</div><div class="v">' + (r ? fmt(r.surg) : '—') + '</div><div class="d muted">四级 ' + s.four.toFixed(1) + '%</div></div>' +
        '</div>' +
        '<div class="card mt12"><div class="split"><div><div class="small muted">国家三级公立医院绩效考核</div><div style="font-size:26px;font-weight:800;line-height:1.2;margin-top:2px">' + s.grade + '<span style="font-size:12px;color:var(--muted);font-weight:500;margin-left:6px">' + score.toFixed(1) + ' 分</span></div></div>' +
        '<div class="radar-wrap">' + this.svgRadar(vals) + '</div></div>' +
        '<div class="small muted mt8">' + this.gradeHint(s) + '</div></div>' +
        '<div class="card mt12">' +
        '<div class="section-title" style="margin-top:0">核心指标</div>' +
        this.metricRow('四级手术占比', s.four.toFixed(1) + '%', s.four / 20 * 100, '≥ 20%', s.four >= 20, false, 60) +
        this.metricRow('CMI 病例组合指数', s.cmi.toFixed(2), (s.cmi - 0.7) / 0.5 * 100, '≥ 1.20', s.cmi >= 1.2, false, 75) +
        this.metricRow('抗菌药物使用强度', s.ddd.toFixed(1), (46 - s.ddd) / 12 * 100, '≤ 34', s.ddd <= 34, true) +
        this.metricRow('医疗服务收入占比', s.serviceRatio.toFixed(1) + '%', (s.serviceRatio - 18) / 13 * 100, '≥ 31%', s.serviceRatio >= 31, false, 25) +
        this.metricRow('医疗盈余率', (s.margin * 100).toFixed(1) + '%', (s.margin + 0.05) / 0.11 * 100, '≥ 6%', s.margin >= 0.06) +
        this.metricRow('平均住院日', s.alos.toFixed(1) + ' 天', (11 - s.alos) / 4.5 * 100, '≤ 6.5 天', s.alos <= 6.5, true, 60) +
        this.metricRow('患者满意度', Math.round(s.patSat) + '', (s.patSat - 62) / 24 * 100, '≥ 86', s.patSat >= 86) +
        this.metricRow('员工满意度', Math.round(s.staffSat) + '', (s.staffSat - 45) / 28 * 100, '≥ 73', s.staffSat >= 73) +
        '</div>' +
        '<div class="card mt12"><div class="split"><span class="small muted">社会声誉</span><b class="' + (s.rep < 60 ? 'down' : '') + '">' + Math.round(s.rep) + '<small class="muted" style="font-weight:500"> / 100</small></b></div>' +
        '<div class="bar mt8"><i style="width:' + Math.min(100, s.rep) + '%;background:' + (s.rep < 60 ? 'var(--red)' : s.rep < 78 ? 'var(--warn)' : 'var(--green)') + '"></i></div>' +
        '<div class="small muted mt8">声誉乘在科室产出上（62 分约 +5%，95 分约 +16%），也影响患者满意度目标。每周向 65 回归，靠病例和事件维护。</div></div>' +
        '<div class="card mt12"><div class="split"><span class="small muted">医保总额执行</span><b class="' + (insPct > 100 ? 'down' : '') + '">' + insPct.toFixed(0) + '%</b></div>' +
        '<div class="bar mt8"><i style="width:' + Math.min(100, insPct) + '%;background:' + (insPct > 95 ? 'var(--red)' : insPct > 80 ? 'var(--warn)' : 'var(--green)') + '"></i></div>' +
        '<div class="small muted mt8">已用 ' + fmt(s.insuranceUsed) + ' 万 / 预算 ' + fmt(s.insuranceBudget) + ' 万（时间进度 ' + Math.round(Math.min(100, s.week / 52 * 100)) + '%）' +
        (function () {
          const frac = Math.max(0.05, Math.min(1, s.week / 52));
          const est = s.insuranceUsed / frac;
          const over = Math.max(0, est - s.insuranceBudget);
          if (over > 100) return '<br><span style="color:#C0392B">按当前速度，年底预计超支 ' + fmt(over) + ' 万，医院承担 ' + fmt(over * 0.3) + ' 万。</span>';
          return '<br>按当前速度，年底不会超支。';
        })() + '</div></div>' +
        '<div class="card mt12"><div class="split"><span style="font-size:13px;font-weight:700">成就</span><span class="pill">' + s.achievements.length + ' / ' + C.ACHIEVEMENTS.length + '</span></div>' +
        '<div class="small muted mt8">' + (s.achievements.length ? s.achievements.map(id => { const a = C.ACHIEVEMENTS.find(x => x.id === id); return a ? a.name : ''; }).filter(Boolean).join(' · ') : '还没有解锁任何成就') + '</div></div>' +
        '<div class="section-title">最近动态</div>' +
        (s.log || []).slice(0, 6).map(l => '<div class="wk-msg">第 ' + l.w + ' 周 · ' + l.t + ' · ' + l.d + '</div>').join('');
      $('#report-body').innerHTML = html;
      $('#report-sub').textContent = this.dateLabel() + ' · 累计收入 ' + fmt(s.stats.rev) + ' 万';
    },

    metricRow(name, val, pct, target, ok, inverse, nearAt) {
      const near = !ok && pct >= (nearAt || 75);
      const color = ok ? 'var(--green)' : near ? 'var(--warn)' : 'var(--red)';
      const cls = ok ? 'good' : near ? 'warn' : 'bad';
      return '<div class="metric"><div class="mh"><span>' + name + ' <i style="font-style:normal;opacity:.6">目标 ' + target + '</i></span><b class="' + cls + '">' + val + '</b></div>' +
        '<div class="bar"><i style="width:' + clamp(pct, 3, 100) + '%;background:' + color + '"></i></div></div>';
    },

    radarValues(s) {
      return [
        clamp((s.four / 20) * 55 + ((s.cmi - 0.7) / 0.9) * 45, 0, 100),
        clamp(((s.margin + 0.05) / 0.12) * 55 + ((11 - s.alos) / 5) * 45, 0, 100),
        clamp(((s.serviceRatio - 18) / 20) * 100, 0, 100),
        clamp(((s.patSat - 60) / 35) * 50 + ((s.staffSat - 40) / 45) * 50, 0, 100),
        clamp(((s.comp - 40) / 50) * 100, 0, 100)
      ];
    },

    svgRadar(vals) {
      const cx = 72, cy = 70, R = 52;
      const ang = i => -Math.PI / 2 + i * Math.PI * 2 / 5;
      const pt = (i, r) => [cx + Math.cos(ang(i)) * r, cy + Math.sin(ang(i)) * r];
      let rings = '';
      [0.33, 0.66, 1].forEach(k => {
        const p = [0, 1, 2, 3, 4].map(i => pt(i, R * k).join(',')).join(' ');
        rings += '<polygon points="' + p + '" fill="none" stroke="#E8E3D7" stroke-width="1"/>';
      });
      const dp = vals.map((v, i) => pt(i, R * v / 100).join(',')).join(' ');
      const dots = vals.map((v, i) => { const p = pt(i, R * v / 100); return '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="2.2" fill="#2E6FD9"/>'; }).join('');
      return '<svg width="144" height="140" viewBox="0 0 144 140">' + rings +
        '<polygon points="' + dp + '" fill="rgba(46,111,217,.2)" stroke="#2E6FD9" stroke-width="1.8"/>' + dots +
        '<text x="72" y="8" font-size="8" fill="#8A94A6" text-anchor="middle">质量</text>' +
        '<text x="138" y="56" font-size="8" fill="#8A94A6" text-anchor="middle">效率</text>' +
        '<text x="118" y="132" font-size="8" fill="#8A94A6" text-anchor="middle">发展</text>' +
        '<text x="26" y="132" font-size="8" fill="#8A94A6" text-anchor="middle">满意</text>' +
        '<text x="6" y="56" font-size="8" fill="#8A94A6" text-anchor="middle">合规</text></svg>';
    },

    gradeHint(s) {
      if (s.gradeScore >= 83) return '全国前列。但你比谁都清楚，这分数是拿什么换的。';
      if (s.gradeScore >= 68) return '市域第一方阵。再往上，拼的是学科和真功夫。';
      if (s.gradeScore >= 60) return '中游偏上。稳住，别掉。';
      if (s.gradeScore >= 50) return '中下游。指标之间会互相拉扯，先补最短的那块板。';
      return '后进。复评的压力，比国考更近。';
    },

    /* ---------------- 推进 ---------------- */
    advanceFlow() {
      const s = this.state;
      if (s.over) { this.showEnding(); return; }
      if (s.pendingEvent) { this.openEvent(); return; }
      const pending = (s.cases || []).filter(c => c.choice == null);
      if (pending.length) { this.openCases(); return; }
      this.doAdvance();
    },

    openCases(keep) {
      const s = this.state;
      const cards = s.cases.map(c => {
        const done = c.choice != null;
        const opts = c.options.map((o, j) => {
          const net = (o.rev || 0) - (o.cost || 0);
          const ld = E.caseLoad(o, c.four);
          return '<button class="optbtn ' + (c.choice === j ? 'sel' : '') + '" onclick="HK_UI.chooseCase(\'' + c.uid + '\',' + j + ')">' +
            '<div class="t"><span>' + o.label + '</span><span class="fx">' + (net >= 0 ? '+' : '') + net.toFixed(1) + ' 万' +
            (ld ? ' · 占 ' + Math.round(ld * 100) + '%' : '') + '</span></div>' +
            '<div class="d">' + (o.desc || '建议转上级医院') + '</div>' +
            '<div class="opt-meta">' +
            (o.cmi ? '<span class="om good">CMI +' + o.cmi.toFixed(2) + '</span>' : '') +
            (o.risk ? '<span class="om ' + (o.risk >= 0.12 ? 'bad' : '') + '">风险 ' + Math.round(o.risk * 100) + '%</span>' : '') +
            (o.sat ? '<span class="om">患者满意度 ' + (o.sat > 0 ? '+' : '') + o.sat + '</span>' : '') +
            (o.four ? '<span class="om">四级</span>' : '') +
            '</div></button>';
        }).join('');
        return '<div class="case-card ' + (done ? 'done' : '') + '">' +
          '<div class="split"><span class="kicker ' + (c.four ? 'blue' : 'green') + '">' + (c.four ? '四级手术' : '常规病例') + '</span>' +
          '<span class="pill">权重 ' + c.weight + '</span></div>' +
          '<div class="case-dx">' + c.dx + '</div>' +
          '<div class="case-note">' + c.note + '</div>' +
          '<div class="case-stats"><span>DRG <b>' + c.drg + '</b></span><span>住院 <b>' + c.los + '</b> 天</span><span>风险 <b>' + (c.risk * 100).toFixed(1) + '%</b></span></div>' +
          opts + '</div>';
      }).join('');

      const strategies = [
        ['normal', '常规', '按部就班'],
        ['volume', '冲量', '收入 +12%，满意度 -3'],
        ['quality', '抓质量', '四级 +，收入 -4%'],
        ['cost', '控成本', '省耗材，满意度 -2']
      ].map(([k, n, d]) => '<button class="optbtn ' + (this.strategy === k ? 'sel' : '') + '" onclick="HK_UI.setStrategy(\'' + k + '\')" style="margin-top:6px"><div class="t"><span>' + n + '</span></div><div class="d">' + d + '</div></button>').join('');

      const allDone = s.cases.every(c => c.choice != null);
      this.openSheet('<span class="kicker blue">本周待决策</span>' +
        '<div class="sheet-title mt8">' + (allDone ? '都决定了' : '还有 ' + s.cases.filter(c => c.choice == null).length + ' 个病例等你拍板') + '</div>' +
        '<div class="sheet-sub">不收，是别人的病人；收了，是你的指标。</div>' +
        cards +
        '<div class="section-title">本周策略</div><div class="row2" style="flex-wrap:wrap;gap:6px">' + strategies + '</div>' +
        '<button class="btn block orange mt16" onclick="HK_UI.confirmAdvance()" ' + (allDone ? '' : '') + '>' +
        (allDone ? '推进本周' : '未决策的按转诊处理，推进') + '</button>' +
        '<button class="btn ghost block mt8" onclick="HK_UI.confirmFast()">以当前策略自动推进 10 周 →</button>', keep);
    },

    setStrategy(k) { this.strategy = k; this.openCases(true); },
    chooseCase(uid, idx) { E.resolveCase(this.state, uid, idx); this.openCases(true); },

    confirmAdvance() {
      this.closeSheet();
      setTimeout(() => this.doAdvance(), 120);
    },

    confirmFast() {
      const s = this.state;
      const stratName = { normal: '常规', volume: '冲量', quality: '抓质量', cost: '控成本' }[this.strategy] || '常规';
      const pending = (s.cases || []).filter(c => c.choice == null).length;
      this.openModal('<div class="center"><span class="kicker orange">自动推进</span></div>' +
        '<div class="ending-title" style="font-size:20px">快进 10 周？</div>' +
        '<div class="ending-text" style="text-align:left">将以「' + stratName + '」策略自动处理接下来 10 周的病例和事件。' +
        (pending ? '<br><br>当前还有 <b>' + pending + '</b> 个病例未决策，会按策略自动选择。' : '') +
        '<br><br>快进期间不会暂停，可能错过科研结题、专科评审、季度考核等节点。</div>' +
        '<button class="btn block mt16" onclick="HK_UI.closeModal();HK_UI.fastForward(10)">确认快进 10 周</button>' +
        '<button class="btn ghost block mt8" onclick="HK_UI.closeModal()">取消</button>');
    },

    fastForward(n) {
      const s = this.state;
      const start = { week: s.week, money: s.money, four: s.four, cmi: s.cmi, ddd: s.ddd, score: s.gradeScore, grade: s.grade };
      let profit = 0, weeks = 0;
      const events = [];
      for (let i = 0; i < n && !s.over; i++) {
        (s.cases || []).forEach(c => E.resolveCase(s, c.uid, E.autoPick(c, this.strategy)));
        const rep = E.advance(s, this.strategy);
        if (!rep) break;
        profit += rep.profit;
        weeks++;
        const ev = E.getEvent(s);
        if (ev) { E.applyEvent(s, 0); events.push(ev.title); }
      }
      this.save();
      this.closeSheet();
      this.renderHUD();
      this.showFastSummary(start, weeks, profit, events);
    },

    showFastSummary(start, weeks, profit, events) {
      const s = this.state;
      const d = (a, b) => ((b - a >= 0 ? '+' : '') + (b - a).toFixed(1));
      this.openModal('<div class="wk-head"><div class="wk-week">自动推进 ' + weeks + ' 周</div>' +
        '<div class="wk-money" style="color:' + (profit >= 0 ? 'var(--green)' : 'var(--red)') + '">' + (profit >= 0 ? '+' : '') + Math.round(profit) + '<small> 万</small></div>' +
        '<div class="small muted">第 ' + start.week + ' 周 → 第 ' + s.week + ' 周</div></div>' +
        '<div class="card mt12">' +
        '<div class="split"><span class="small muted">资金</span><b>' + fmt(s.money) + ' 万</b></div>' +
        '<div class="split mt8"><span class="small muted">四级手术</span><b>' + s.four.toFixed(1) + '%（' + d(start.four, s.four) + '）</b></div>' +
        '<div class="split mt8"><span class="small muted">CMI</span><b>' + s.cmi.toFixed(2) + '（' + d(start.cmi, s.cmi) + '）</b></div>' +
        '<div class="split mt8"><span class="small muted">DDDs</span><b class="' + (s.ddd > 40 ? 'down' : '') + '">' + s.ddd.toFixed(1) + '（' + d(start.ddd, s.ddd) + '）</b></div>' +
        '<div class="split mt8"><span class="small muted">国考</span><b>' + s.grade + '（' + d(start.score, s.gradeScore) + '）</b></div>' +
        '</div>' +
        (events.length ? '<div class="wk-msgs">' + events.map(e => '<div class="wk-msg">' + e + '</div>').join('') + '</div>' : '') +
        (s.over ? '<div class="result-box">' + s.over.title + '</div>' : '') +
        '<button class="btn block mt16" onclick="HK_UI.closeModal()' + (s.over ? ';HK_UI.showEnding()' : '') + '">继续</button>');
    },

    undo() {
      if (!this.state._snap) { this.toast('没有可撤销的回合'); return; }
      this.openModal('<div class="center"><span class="kicker orange">撤销</span></div>' +
        '<div class="ending-title" style="font-size:20px">重开本回合？</div>' +
        '<div class="ending-text">本周的所有操作会被撤销，回到本周开始的状态。已经处理过的事件会重新触发。</div>' +
        '<button class="btn block mt16" onclick="HK_UI.closeModal();HK_UI.doUndo()">确认撤销</button>' +
        '<button class="btn ghost block mt8" onclick="HK_UI.closeModal()">取消</button>');
    },

    doUndo() {
      const s = this.state;
      if (!s._snap) { this.toast('没有可撤销的回合'); return; }
      const snap = JSON.parse(s._snap);
      delete snap._snap;
      Object.keys(s).forEach(k => { if (!(k in snap)) delete s[k]; });
      Object.assign(s, snap);
      s._snap = null;
      this.closeSheet();
      this.closeModal();
      this.toast('已回到本周开始');
      this.renderHUD();
      if (this.view === 'dept') this.renderDept();
      if (this.view === 'staff') this.renderStaff();
      if (this.view === 'report') this.renderReport();
      this.save();
    },

    doAdvance() {
      const s = this.state;
      const report = E.advance(s, this.strategy);
      if (!report) { this.showEnding(); return; }
      s._snap = JSON.stringify(s);
      this.save();
      this.renderHUD();
      if (this.view === 'dept') this.renderDept();
      if (this.view === 'report') this.renderReport();
      this.showWeekReport(report);
      if (report.review) setTimeout(() => this.showReview(report.review), 620);
      if (report.ach && report.ach.length) {
        const names = report.ach.map(id => { const a = C.ACHIEVEMENTS.find(x => x.id === id); return a ? a.name : ''; }).filter(Boolean);
        if (names.length) this.showAch(names);
      }
    },

    showReview(r) {
      const ok = r.pass;
      this.openModal(
        '<div class="review-box ' + (ok ? 'ok' : 'bad') + '">' +
        '<div class="review-seal">' + (ok ? '通过' : '未通过') + '</div>' +
        '<div class="review-title">' + (ok ? '三甲复评通过' : '三甲复评未通过') + '</div>' +
        '<div class="review-score">综合得分 ' + r.score + '</div>' +
        '<div class="review-body">' + (ok
          ? '专家组给的评语是「管理规范、指标扎实」。牌子保住了，明年不用再提心吊胆地等电话。\n\n临走时，评审组长小声说了句：「你们那个四级手术，比去年好看多了。」'
          : '限期整改六个月。牌子暂时还在，但下一次就不是「整改」这么简单了。\n\n散会后，医务处的人把整改清单贴在会议室门口，一共 23 条。') + '</div>' +
        '<button class="btn block mt12" onclick="HK_UI.closeModal()">知道了</button>' +
        '</div>'
      );
    },

    showAch(names) {
      const el = document.getElementById('ach-toast');
      if (!el) return;
      el.textContent = '🏅 成就解锁：' + names.join('、');
      el.style.opacity = '1';
      el.style.transform = 'translateX(-50%) translateY(0)';
      clearTimeout(this._at);
      this._at = setTimeout(() => { el.style.opacity = '0'; el.style.transform = 'translateX(-50%) translateY(-14px)'; }, 3200);
    },

    showWeekReport(r) {
      const good = r.profit >= 0;
      let html = '<div class="wk-head"><div class="wk-week">第 ' + r.week + ' 周 · 结算</div>' +
        '<div class="wk-money" style="color:' + (good ? 'var(--green)' : 'var(--red)') + '">' + (good ? '+' : '') + r.profit + '<small> 万</small></div>' +
        '<div class="small muted">医疗盈余率 ' + r.margin + '%</div></div>' +
        '<div class="kpis"><div class="kpi"><div class="l">门诊</div><div class="v">' + fmt(r.op) + '</div></div>' +
        '<div class="kpi"><div class="l">出院</div><div class="v">' + fmt(r.out) + '</div></div>' +
        '<div class="kpi"><div class="l">手术</div><div class="v">' + fmt(r.surg) + '</div></div></div>' +
        '<div class="card mt12">' +
        '<div class="split"><span class="small muted">医疗收入</span><b>' + fmt(r.rev) + ' 万</b></div>' +
        '<div class="split mt8"><span class="small muted">医疗支出</span><b>' + fmt(r.cost) + ' 万</b></div>' +
        '<div class="split mt8"><span class="small muted">四级手术占比</span><b>' + r.four + '%</b></div>' +
        '<div class="split mt8"><span class="small muted">DDDs</span><b class="' + (r.ddd > 40 ? 'down' : '') + '">' + r.ddd + '</b></div>' +
        '<div class="split mt8"><span class="small muted">CMI</span><b>' + r.cmi + '</b></div>' +
        '<div class="split mt8"><span class="small muted">患者 / 员工满意度</span><b>' + r.patSat + ' / ' + r.staffSat + '</b></div>' +
        '</div>';
      if (r.msgs && r.msgs.length) {
        html += '<div class="wk-msgs">' + r.msgs.map(m => '<div class="wk-msg">' + m + '</div>').join('') + '</div>';
      }
      if (r.annual) {
        html += '<div class="result-box">第 ' + r.annual.year + ' 年结束 · 国考 ' + r.annual.grade + '（' + r.annual.score + ' 分）</div>';
      }
      html += '<button class="btn block mt16" onclick="HK_UI.afterReport()">继续</button>';
      this.openModal(html);
    },

    afterReport() {
      this.closeModal();
      if (this.state.pendingEvent) { setTimeout(() => this.openEvent(), 220); return; }
      if (this.state.over) { setTimeout(() => this.showEnding(), 260); return; }
      this.renderHUD();
      this.renderReportIfOpen();
    },

    renderReportIfOpen() { if (this.view === 'report') this.renderReport(); },

    /* ---------------- 事件 ---------------- */
    avatarFor(ev) {
      const who = ev.who || '', tag = ev.tag || '';
      let key = 'p1';
      if (/高见|医保/.test(who) || tag === '医保') key = 'p5';
      else if (/赵铁柱|外科|手术/.test(who)) key = 'p2';
      else if (/孙梅|护理|护士/.test(who)) key = 'p4';
      else if (/小林|规培/.test(who)) key = 'p3';
      else if (/王德发|患者/.test(who)) key = 'p6';
      else if (/院长|院办|宣传|纪检/.test(who)) key = 'p1';
      else if (tag === '医疗') key = 'p2';
      else if (tag === '人力') key = 'p4';
      else if (tag === '舆情') key = 'p1';
      else if (tag === '政策') key = 'p1';
      else if (tag === '机遇') key = 'p5';
      return 'assets/portraits/' + key + '.webp';
    },

    openEvent() {
      const ev = E.getEvent(this.state);
      if (!ev) { this.state.pendingEvent = null; return; }
      const ava = this.avatarFor(ev);
      const opts = ev.options.map((o, i) => {
        return '<button class="optbtn" onclick="HK_UI.chooseEvent(' + i + ')">' +
          '<div class="t"><span>' + o.label + '</span></div>' +
          '<div class="d">' + (o.desc || '建议转上级医院') + '</div></button>';
      }).join('');
      this.openSheet('<span class="kicker">' + ev.tag + '</span>' +
        '<div class="event-hero"><img class="event-ava" src="' + ava + '" alt=""><div><div class="sheet-title" style="font-size:17px">' + ev.title + '</div>' +
        '<div class="event-who">' + (ev.who || '') + '</div></div></div>' +
        '<div class="event-text">' + ev.text + '</div>' + opts +
        '<div class="small muted center mt12">有些选择，代价要几周后才到。</div>');
    },

    chooseEvent(i) {
      const r = E.applyEvent(this.state, i);
      this.save();
      this.renderHUD();
      if (!r) { this.closeSheet(); return; }
      const eff = r.option.eff || {};
      const parts = [];
      if (eff.money) parts.push('资金 ' + (eff.money > 0 ? '+' : '') + eff.money + ' 万');
      if (eff.rep) parts.push('声誉 ' + (eff.rep > 0 ? '+' : '') + eff.rep);
      if (eff.staff) parts.push('员工满意度 ' + (eff.staff > 0 ? '+' : '') + eff.staff);
      if (eff.pat) parts.push('患者满意度 ' + (eff.pat > 0 ? '+' : '') + eff.pat);
      if (eff.comp) parts.push('合规 ' + (eff.comp > 0 ? '+' : '') + eff.comp);
      let html = '<span class="kicker green">已处理</span><div class="sheet-title mt8">' + r.event.title + '</div>' +
        '<div class="result-box">' + (r.event.result || '事情暂时过去了。') + '</div>';
      if (parts.length) html += '<div class="small muted mt12">' + parts.join(' · ') + '</div>';
      html += '<div class="split mt16" style="gap:8px">' +
        '<button class="btn ghost" style="flex:1" onclick="HK_UI.closeSheet();HK_UI.openReport()">看报表</button>' +
        '<button class="btn orange" style="flex:1" onclick="HK_UI.closeSheet()">继续</button></div>';
      this.openSheet(html);
      this.renderHUD();
      this.renderDeptIfOpen();
    },

    renderDeptIfOpen() { if (this.view === 'dept') this.renderDept(); },

    /* ---------------- 结局 ---------------- */
    showEnding() {
      const s = this.state;
      if (!s.over) return;
      const o = s.over;
      const html = '<div class="center"><span class="kicker ' + (o.type === 'finish' ? 'green' : '') + '">' +
        (o.type === 'finish' ? '三年任期结束' : '游戏结束') + '</span></div>' +
        '<div class="ending-title">' + o.title + '</div>' +
        '<div class="ending-text" style="white-space:pre-line">' + o.text + '</div>' +
        '<div class="ending-stats">' +
        '<div class="ending-stat"><div class="l">最终国考</div><div class="v">' + s.grade + '</div></div>' +
        '<div class="ending-stat"><div class="l">资金</div><div class="v">' + fmt(s.money) + ' 万</div></div>' +
        '<div class="ending-stat"><div class="l">声誉</div><div class="v">' + Math.round(s.rep) + '</div></div>' +
        '<div class="ending-stat"><div class="l">患者满意度</div><div class="v">' + Math.round(s.patSat) + '</div></div>' +
        '</div>' +
        (o.type === 'finish' ? '<button class="btn block mt8" onclick="HK_UI.continueEndless()">继续经营（无尽模式）</button>' : '') +
        '<button class="btn block mt8" onclick="HK_UI.confirmEndingRestart()">再来一任</button>' +
        '<button class="btn ghost block mt8" onclick="HK_UI.closeModal()">看看这家医院</button>';
      this.openModal(html);
    },

    continueEndless() {
      const s = this.state;
      s.over = null;
      s.flags.endless = 1;
      this.save();
      this.closeModal();
      this.renderHUD();
      if (this.view === 'report') this.renderReport();
      this.toast('进入无尽模式：三年任期结束了，但你还在这家医院');
    },

    confirmEndingRestart() {
      this.openModal('<div class="center"><span class="kicker" style="background:var(--red)">重新开始</span></div>' +
        '<div class="ending-title" style="font-size:20px">再来一任？</div>' +
        '<div class="ending-text">当前这局的存档会被清空。想保留的话，先在「⋯ → 存档码」里复制一份。</div>' +
        '<button class="btn block mt16" style="background:var(--red)" onclick="HK_UI.restart()">确认清空并重开</button>' +
        '<button class="btn ghost block mt8" onclick="HK_UI.closeModal();HK_UI.showEnding()">取消</button>');
    },

    confirmRestart() {
      this.openModal('<div class="center"><span class="kicker" style="background:var(--red)">危险操作</span></div>' +
        '<div class="ending-title" style="font-size:20px">重新开始？</div>' +
        '<div class="ending-text">当前存档会被清空，无法撤销。建议先在「存档码」里复制一份备份。</div>' +
        '<button class="btn block mt16" style="background:var(--red)" onclick="HK_UI.restart()">确认清空并重开</button>' +
        '<button class="btn ghost block mt8" onclick="HK_UI.closeModal()">取消</button>');
    },

    restart() {
      this._restarting = true;
      try { localStorage.removeItem(KEY); } catch (e) { }
      try { sessionStorage.setItem('hkpi_reset', '1'); } catch (e) { }
      location.reload();
    },

    /* ---------------- 菜单 ---------------- */
    openMenu() {
      const s = this.state;
      this.openSheet('<div class="sheet-title">更多</div>' +
        '<div class="section-title">进度</div>' +
        '<div class="card">' +
        '<button class="menu-item" onclick="HK_UI.openSave()"><span><i class="ic">⇄</i>存档码</span><span>跨设备继承</span></button>' +
        '<button class="menu-item" onclick="HK_UI.openAchievements()"><span><i class="ic">★</i>成就</span><span>' + s.achievements.length + ' / ' + C.ACHIEVEMENTS.length + '</span></button>' +
        '<button class="menu-item" onclick="HK_UI.confirmSkipEnding()"><span><i class="ic">⏭</i>跳过看结局</span><span>以现有状态结算</span></button>' +
        '<button class="menu-item" onclick="HK_UI.confirmRestart()"><span><i class="ic">↺</i>重新开始</span><span>清空当前进度</span></button>' +
        '</div>' +
        '<div class="section-title">帮助</div>' +
        '<div class="card">' +
        '<button class="menu-item" onclick="HK_UI.openGuide()"><span><i class="ic">?</i>怎么玩</span><span>3 分钟上手</span></button>' +
        '<button class="menu-item" onclick="HK_UI.openAbout()"><span><i class="ic">i</i>关于</span><span>v2.0</span></button>' +
        '</div>');
    },

    async openSave() {
      const s = this.state;
      const code = await E.encodeShort(s);
      this.openSheet('<div class="sheet-title">存档码</div>' +
        '<div class="sheet-sub">复制这串码，在另一台设备上粘贴导入。存档包含当前全部进度。</div>' +
        '<textarea class="code-area mt12" id="code-out" readonly>' + code + '</textarea>' +
        '<div class="split mt8"><span class="small muted">长度 ' + code.length + ' 字符</span>' +
        '<button class="btn sm" onclick="HK_UI.copyCode()">复制</button></div>' +
        '<hr class="sep">' +
        '<div class="section-title" style="margin-top:4px">导入存档</div>' +
        '<textarea class="code-area" id="code-in" placeholder="粘贴 HKPI 开头的存档码（新旧格式都行）"></textarea>' +
        '<button class="btn block mt12" onclick="HK_UI.importCode()">导入并覆盖当前进度</button>' +
        '<div class="code-hint">导入会覆盖当前存档，且无法撤销。建议先复制一份当前存档码备份。</div>');
    },

    copyCode() {
      const el = $('#code-out');
      if (!el) return;
      el.select();
      el.setSelectionRange(0, 999999);
      let ok = false;
      try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
      if (navigator.clipboard && !ok) {
        navigator.clipboard.writeText(el.value).then(() => this.toast('已复制到剪贴板')).catch(() => this.toast('请长按选中复制'));
      } else {
        this.toast(ok ? '已复制到剪贴板' : '请长按选中复制');
      }
    },

    async importCode() {
      const el = $('#code-in');
      if (!el || !el.value.trim()) { this.toast('先粘贴存档码'); return; }
      try {
        const s = await E.decodeAny(el.value.trim());
        if (!s || typeof s !== 'object' || !s.depts) throw new Error('存档内容不完整');
        this.state = s;
        this.save();
        this.closeSheet();
        this.renderHUD();
        this.switchView('yard');
        global.HK_ISO.setState(s);
        global.HK_ISO.spawnPeople();
        this.toast('导入成功 · 第 ' + s.week + ' 周');
        if (s.pendingEvent) setTimeout(() => this.openEvent(), 600);
      } catch (e) {
        this.toast('存档码无效：' + (e.message || '解析失败'));
      }
    },

    openResearch() {
      const s = this.state;
      const score = (s.research && s.research.score) || 0;
      const running = (s.research && s.research.projects) || [];
      const rows = C.RESEARCH.map(p => {
        const run = running.find(r => r.id === p.id);
        return '<div class="case-card' + (run ? ' done' : '') + '">' +
          '<div class="split"><span class="kicker blue">' + p.name + '</span><span class="pill">' + p.cost + ' 万</span></div>' +
          '<div class="case-note">' + p.desc + '</div>' +
          '<div class="case-stats"><span>周期 <b>' + p.weeks + '</b> 周</span><span>科研分 <b>+' + p.win + '</b></span>' +
          (p.money ? '<span>收入 <b>+' + p.money + '</b> 万</span>' : '') + '</div>' +
          '<button class="btn block mt8" onclick="HK_UI.doResearch(\'' + p.id + '\')" ' + (run ? 'disabled' : '') + '>' +
          (run ? '进行中 · 还需 ' + run.weeks + ' 周' : '启动 · ' + p.cost + ' 万') + '</button></div>';
      }).join('');
      this.openSheet('<span class="kicker green">科研</span>' +
        '<div class="sheet-title mt8">科研分 ' + score + ' / 100</div>' +
        '<div class="sheet-sub">科研分影响学科评分和国考「持续发展」，每年衰减 10%。每个项目占 2 名专家，当前空闲 ' + E.expertFree(s) + ' / ' + E.expertTotal(s) + '。</div>' + rows);
    },

    doResearch(id) {
      const r = E.startResearch(this.state, id);
      this.toast(r.msg);
      if (r.ok) { this.afterChange(); this.openResearch(); }
    },

    openGroup() {
      const s = this.state;
      const cur = E.groupTier(s);
      const free = E.expertFree(s);
      const rows = C.GROUP.map(g => {
        const on = g.tier === cur;
        const need = E.GROUP_EXPERTS[g.tier] || 0;
        const can = on || g.tier < cur || free >= need;
        return '<button class="optbtn ' + (on ? 'sel' : '') + '" style="' + (can ? '' : 'opacity:.5') + '" onclick="HK_UI.setGroup(' + g.tier + ')">' +
          '<div class="t"><span>' + g.name + '</span><span class="fx">' + (g.flow ? '+' + Math.round(g.flow * 100) + '% 客流 · -' + Math.round(g.out * 100) + '% 产出' : '无加成') + '</span></div>' +
          '<div class="d">' + g.desc + (need ? ' · 专家 ' + need + ' 名' : '') + '</div></button>';
      }).join('');
      this.openSheet('<span class="kicker orange">紧密型城市医疗集团</span>' +
        '<div class="sheet-title mt8">资源输出：' + C.GROUP[cur].name + '</div>' +
        '<div class="sheet-sub">向成员单位输出专家与技术，换回下转患者和门诊量。输出越多，本院人力越紧。当前空闲专家 ' + free + ' / ' + E.expertTotal(s) + '。</div>' +
        rows + '<div class="small muted mt8">集团由市政府主导组建，签约与经费由财政统筹，医院只负责资源输出。</div>');
    },

    setGroup(tier) {
      const r = E.setGroupTier(this.state, tier);
      this.toast(r.msg);
      this.afterChange();
      this.openGroup();
    },
    openSpecialty(id) {
      const s = this.state;
      const d = D.DEPTS.find(x => x.id === id);
      const score = E.subjectScore(s, d);
      const parts = E.subjectParts(s, d);
      const rows = C.SPECIALTY.map(sp => {
        const can = score >= sp.score;
        return '<div class="case-card">' +
          '<div class="split"><span class="kicker ' + (can ? 'blue' : '') + '">' + sp.name + '</span><span class="pill">' + sp.cost + ' 万</span></div>' +
          '<div class="case-stats"><span>学科评分 <b>' + score + ' / ' + sp.score + '</b></span><span>收入 <b>+' + Math.round(sp.rev * 100) + '%</b></span><span>声誉 <b>+' + sp.rep + '</b></span></div>' +
          '<button class="btn block mt8" onclick="HK_UI.doSpecialty(\'' + id + '\',\'' + sp.id + '\')" ' + (can ? '' : 'disabled') + '>' +
          (can ? '申报' : '评分不足') + '</button></div>';
      }).join('');
      this.openSheet('<span class="kicker blue">重点专科</span>' +
        '<div class="sheet-title mt8">' + d.name + ' · 学科评分 ' + score + '</div>' +
        '<div class="sheet-sub">CMI ' + parts.cmi + ' · 四级 ' + parts.four + ' · 科研 ' + parts.research + ' · 人才 ' + parts.talent + ' · 合计 ' + parts.total + '。申报占 5 名专家，当前空闲 ' + E.expertFree(s) + '。</div>' + rows);
    },

    doSpecialty(id, level) {
      const r = E.applySpecialty(this.state, id, level);
      this.toast(r.msg);
      if (r.ok) { this.afterChange(); this.closeSheet(); }
      else this.renderHUD();
    },

    openAchievements() {      const s = this.state;
      const html = C.ACHIEVEMENTS.map(a => {
        const on = s.achievements.indexOf(a.id) >= 0;
        return '<div class="ach ' + (on ? 'on' : '') + '"><div class="n">' + a.name + '</div><div class="d">' + a.desc + '</div></div>';
      }).join('');
      this.openSheet('<div class="sheet-title">成就</div><div class="sheet-sub">' + s.achievements.length + ' / ' + C.ACHIEVEMENTS.length + '</div><div class="ach-grid mt12">' + html + '</div>');
    },

    openFourDetail() {
      const s = this.state;
      const rows = D.DEPTS.map(d => {
        const st = s.depts[d.id];
        const tech = 1 + 0.18 * ((st && st.tech) || 0);
        const four = d.four * tech;
        return { d, four, tech: (st && st.tech) || 0 };
      }).filter(x => x.d.cat !== '平台').sort((a, b) => b.four - a.four).slice(0, 12);
      const max = rows[0] ? rows[0].four : 1;
      const html = '<div class="sheet-title">四级手术分解</div>' +
        '<div class="sheet-sub">全院 ' + s.four.toFixed(1) + '% · 按科室能力排序</div>' +
        '<div class="card mt12">' + rows.map(r =>
          '<div class="split mt8"><span class="small">' + r.d.name + ' <em class="muted">Lv' + r.tech + '</em></span><b>' + (r.four * 100).toFixed(1) + '%</b></div>' +
          '<div class="bar"><i style="width:' + Math.round(r.four / max * 100) + '%;background:' + r.d.color + '"></i></div>'
        ).join('') + '</div>' +
        '<div class="small muted mt12">科室四级能力 = 基础占比 × (1 + 0.18 × 技术等级)。升级科室技术是最直接的提升方式。</div>';
      this.openSheet(html);
    },

    openDddTrend() {
      const s = this.state;
      const hist = (s.dddHist || []).slice(-16);
      const max = Math.max(55, ...hist);
      const min = Math.min(30, ...hist);
      const bars = hist.map(v => {
        const hh = Math.max(6, Math.round((v - min) / (max - min) * 90));
        return '<div style="flex:1;display:flex;flex-direction:column;align-items:center;gap:3px"><div style="height:' + hh + 'px;width:100%;background:' + (v > 40 ? '#E05A5A' : '#4A9BD6') + ';border-radius:3px 3px 0 0"></div><span style="font-size:9px;color:#8A94A6">' + v.toFixed(0) + '</span></div>';
      }).join('');
      const html = '<div class="sheet-title">DDDs 趋势</div>' +
        '<div class="sheet-sub">当前 ' + s.ddd.toFixed(1) + ' · 近 ' + hist.length + ' 周</div>' +
        '<div class="card mt12"><div style="display:flex;align-items:flex-end;gap:3px;height:120px">' + bars + '</div></div>' +
        '<div class="small muted mt12">红线 40 以上会扣国考分。抗菌药物专项治理能在 4 周内把它压下来，但一次只有 20 万，别等它涨到 50 再治。</div>';
      this.openSheet(html);
    },

    openTalentMarket() {
      const s = this.state;
      const leaders = (s.leaders || []).map(l => { const t = C.TALENTS.find(x => x.tier === l.tier); return t ? t.name : ''; }).filter(Boolean);
      const drawn = s._talentDraw ? C.TALENTS.find(x => x.tier === s._talentDraw) : null;
      let html = '<div class="sheet-title">人才市场</div>' +
        '<div class="sheet-sub">领军专家占专家池名额（院士 4、杰青 3、长江 2、优青 1）。每年会检查需求，不满足有 30% 流失。</div>' +
        '<div class="card mt12"><div class="split"><span class="small muted">已引进</span><b>' + (leaders.length ? leaders.join('、') : '暂无') + '</b></div>' +
        '<div class="split mt8"><span class="small muted">已占名额</span><b>' + E.leaderSlotsUsed(s) + ' / ' + E.expertTotal(s) + '</b></div></div>';
      if ((s.leaders || []).length) {
        html += '<div class="card mt12"><div class="section-title" style="margin-top:0">团队状态</div>';
        (s.leaders || []).forEach((l, i) => {
          const t = C.TALENTS.find(x => x.tier === l.tier);
          const need = E.leaderNeed(s, l.tier);
          const training = l.training && l.training > s.week;
          html += '<div class="split mt8"><span>' + (t ? t.name : l.tier) + (training ? '（进修中）' : '') + '</span><b class="' + (need.ok ? 'good' : 'bad') + '">' + need.label + '</b></div>';
          if (!need.ok) html += '<div class="small muted" style="color:#C0392B">需求未满足：每年 30% 流失风险</div>';
          if (!training && l.tier !== 'academician') html += '<button class="btn sm ghost mt4" onclick="HK_UI.doTrain(' + i + ')">送去进修（300 万，一年后可能晋升）</button>';
        });
        html += '</div>';
      }
      if (drawn) {
        html += '<div class="case-card mt12"><div class="split"><span class="kicker blue">' + drawn.name + '</span><span class="pill">' + drawn.cost + ' 万</span></div>' +
          '<div class="case-stats"><span>占 <b>' + drawn.slots + '</b> 名</span><span>科研 <b>+' + drawn.research + '</b></span><span>CMI <b>+' + (drawn.cmi * 100).toFixed(0) + '</b></span></div>' +
          '<div class="small muted mt8">' + drawn.desc + '</div>' +
          (drawn.tier === 'none' ? '<div class="small muted mt8">这轮没有遇到合适的人选。</div>' :
            '<button class="btn block mt8" onclick="HK_UI.doRecruit(\'' + drawn.tier + '\')">招募</button>') +
          '</div>';
      } else {
        html += '<button class="btn block mt12" onclick="HK_UI.drawMarket()">看看这轮市场（30 万）</button>';
      }
      this.openSheet(html);
    },
    doTrain(idx) {
      const r = E.trainLeader(this.state, idx);
      this.toast(r.msg);
      if (r.ok) { this.save(); this.openTalentMarket(); }
    },
    drawMarket() {
      const s = this.state;
      if (s.money < 30) { this.toast('资金不足，需要 30 万'); return; }
      s.money -= 30;
      const t = E.drawTalent(s);
      s._talentDraw = t.tier;
      this.save();
      this.openTalentMarket();
    },
    doRecruit(tier) {
      const r = E.recruitTalent(this.state, tier);
      this.toast(r.msg);
      if (r.ok) { this.state._talentDraw = null; this.save(); this.openTalentMarket(); }
    },

    openLoan() {
      const s = this.state;
      const avail = Math.max(0, E.loanLimit(s) - E.loanUsed(s));
      const rate = (E.loanRate(s) * 100).toFixed(0);
      let html = '<div class="sheet-title">银行贷款</div>' +
        '<div class="sheet-sub">额度按声誉和楼宇规模评估，年息 ' + rate + '%（声誉 80+、合规 80+ 会降息）。只对新借部分计息。</div>' +
        '<div class="card mt12">' +
        '<div class="split"><span class="small muted">可借额度</span><b>' + Math.round(avail) + ' 万</b></div>' +
        '<div class="split mt8"><span class="small muted">已借</span><b>' + Math.round(E.loanUsed(s)) + ' 万</b></div>' +
        '<div class="split mt8"><span class="small muted">每周利息</span><b>' + E.weeklyInterest(s) + ' 万</b></div>' +
        '<div class="split mt8"><span class="small muted">当前资金</span><b>' + Math.round(s.money) + ' 万</b></div>' +
        '</div>' +
        '<div class="section-title">借款</div>' +
        '<div class="split mt8"><button class="btn sm" onclick="HK_UI.doLoan(1000)">借 1000</button><button class="btn sm" onclick="HK_UI.doLoan(3000)">借 3000</button><button class="btn sm" onclick="HK_UI.doLoan(' + Math.round(avail) + ')">借满</button></div>' +
        '<div class="section-title">还款</div>' +
        '<div class="split mt8"><button class="btn sm ghost" onclick="HK_UI.doRepay(1000)">还 1000</button><button class="btn sm ghost" onclick="HK_UI.doRepay(3000)">还 3000</button><button class="btn sm ghost" onclick="HK_UI.doRepay(' + Math.round(s.money) + ')">还清能还的</button></div>';
      this.openSheet(html);
    },
    doLoan(amount) {
      const r = E.takeLoan(this.state, amount);
      this.toast(r.msg);
      if (r.ok) { this.save(); this.openLoan(); }
    },
    doRepay(amount) {
      const r = E.repayLoan(this.state, amount);
      this.toast(r.msg);
      if (r.ok) { this.save(); this.openLoan(); }
    },

    openRanking() {
      const s = this.state;
      const list = E.cityRanking(s);
      const rows = list.map((x, i) => {
        const canAcq = x.rivalIdx != null;
        return '<div class="split mt8" style="' + (x.me ? 'font-weight:700;color:#E08A2E' : '') + '"><span>' + (i + 1) + '. ' + x.name + '</span><b>' + x.power +
          (canAcq ? ' <button class="btn sm ghost" onclick="HK_UI.doAcquire(' + x.rivalIdx + ')">兼并</button>' : '') + '</b></div>';
      }).join('');
      this.openSheet('<div class="sheet-title">全市医院实力榜</div>' +
        '<div class="sheet-sub">综合分 = 国考 × 0.55 + 声誉 × 0.25 + 资金规模 + 楼宇/科室/院区。</div>' +
        '<div class="card mt12"><div class="split"><span class="small muted">你的病人流</span><b>' + Math.round(E.patientFlow(s) * 100) + '%</b></div>' +
        '<div class="small muted mt8">排名越高、声誉越好，病人越愿意来。对手会降价、挖人、扩建抢份额。</div>' +
        '</div>' +
        '<div class="card mt12">' + rows + '</div>');
    },

    doAcquire(idx) {
      const r = E.acquireHospital(this.state, idx);
      this.toast(r.msg);
      if (r.ok) { this.save(); this.openRanking(); }
    },

    openBuildings() {
      const s = this.state;
      const list = D.BUILDINGS.filter(b => !b.fixed);
      const rows = list.map(b => {
        const built = !!s.buildings[b.id];
        const lv = E.buildingLevel(s, b.id);
        let reqTxt = '';
        const reqMap = {
          research: ['科研分 ≥ 10', ((s.research && s.research.score) || 0) >= 10],
          maternal: ['患者满意度 ≥ 68', s.patSat >= 68],
          cancer: ['CMI ≥ 0.92', s.cmi >= 0.92],
          rehab: ['ALOS ≤ 9', s.alos <= 9],
          international: ['声誉 ≥ 62', s.rep >= 62],
          robot: ['四级 ≥ 12.8%', s.four >= 12.8],
          daycare: ['ALOS ≤ 9.2', s.alos <= 9.2],
          crc: ['科研分 ≥ 25', ((s.research && s.research.score) || 0) >= 25],
          helipad: ['声誉 ≥ 70', s.rep >= 70]
        };
        const rq = reqMap[b.id];
        if (rq) reqTxt = (rq[1] ? '✅ ' : '⛔ ') + rq[0];
        return '<div class="case-card"><div class="split"><span class="kicker ' + (built ? 'green' : rq && !rq[1] ? '' : 'blue') + '">' + b.name + '</span><span class="pill">' + (built ? (lv + ' 级') : b.cost + ' 万') + '</span></div>' +
          '<div class="case-stats"><span>' + b.effect + '</span><span>' + (built ? '已建成' : reqTxt) + '</span></div>' +
          (built ? '<div class="split mt8" style="gap:8px"><button class="btn sm ghost" style="flex:1" onclick="HK_UI.doUpgradeBuilding(\'' + b.id + '\')">扩建</button><button class="btn sm ghost" style="flex:1" onclick="HK_UI.doSellBuilding(\'' + b.id + '\')">卖出</button></div>'
            : '<button class="btn block mt8" onclick="HK_UI.build(\'' + b.id + '\')">建设（' + b.cost + ' 万）</button>') +
          '</div>';
      }).join('');
      this.openSheet('<div class="sheet-title">楼宇建设</div>' +
        '<div class="sheet-sub">共 ' + list.length + ' 座可建楼宇，已建 ' + list.filter(b => s.buildings[b.id]).length + ' 座。点击建设或扩建。</div>' + rows);
    },

    openPolicy() {
      const s = this.state;
      const longNodes = [
        { id: 'collect', name: '集采品种全面落地', cost: '免费', desc: '药占比 27.8% → 25%，服务收入上升', on: !!s.flags.collect, unlock: true, req: '无前置', click: 'HK_UI.collect()' },
        { id: 'material', name: '高值耗材专项整治', cost: '免费', desc: '耗占比 14.7% → 12.5%', on: !!s.flags.material, unlock: E.policyUnlocked(s, 'material'), req: '需先落地集采', click: 'HK_UI.material()' },
        { id: 'daycase', name: '日间手术推广', cost: '免费', desc: '平均住院日每周 -0.08', on: !!s.flags.daycase, unlock: E.policyUnlocked(s, 'daycase'), req: '需先整治耗材', click: 'HK_UI.daycase()' }
      ];
      let html = '<div class="sheet-title">政策</div>' +
        '<div class="sheet-sub">长期政策是树：按顺序解锁，效果永久。临时政策是短期措施。</div>' +
        '<div class="section-title">长期政策（树）</div>';
      longNodes.forEach((n, i) => {
        html += '<div class="case-card"><div class="split"><span class="kicker ' + (n.on ? 'green' : n.unlock ? 'blue' : '') + '">' + (i + 1) + '. ' + n.name + '</span><span class="pill">' + n.cost + '</span></div>' +
          '<div class="case-stats"><span>' + n.desc + '</span><span>' + (n.on ? '已落地' : n.unlock ? '可落地' : '未解锁') + '</span></div>' +
          (!n.on && n.unlock ? '<button class="btn block mt8" onclick="' + n.click + '">启动</button>' : '') +
          (!n.on && !n.unlock ? '<div class="small muted mt8">' + n.req + '</div>' : '') +
          '</div>';
        if (i < longNodes.length - 1) html += '<div style="text-align:center;color:#C9D2E0;font-size:12px;margin:2px 0">↓</div>';
      });
      html += '<div class="section-title">政府谈判</div>' +
        '<div class="case-card"><div class="split"><span class="kicker blue">向政府要资源</span><span class="pill">成功率 ' + Math.round(E.govChance(s) * 100) + '%</span></div>' +
        '<div class="case-stats"><span>要钱 / 要人 / 要设备，国考等级越高越容易批</span><span>' + (s._govWeek ? '距上次 ' + Math.max(0, s.week - s._govWeek) + ' 周' : '从未') + '</span></div>' +
        '<div class="split mt8" style="gap:8px"><button class="btn sm" style="flex:1" onclick="HK_UI.doGov(\'money\')">要钱</button><button class="btn sm" style="flex:1" onclick="HK_UI.doGov(\'staff\')">要人</button><button class="btn sm" style="flex:1" onclick="HK_UI.doGov(\'equip\')">要设备</button></div></div>' +
        '<div class="section-title">临时政策</div>' +
        '<div class="case-card"><div class="split"><span class="kicker">抗菌药物专项治理</span><span class="pill">20 万</span></div>' +
        '<div class="case-stats"><span>4 周内 DDDs 下降</span><span>' + ((s.flags.antibiotic || 0) > 0 ? '进行中 · 剩 ' + s.flags.antibiotic + ' 周' : '未启动') + '</span></div>' +
        ((s.flags.antibiotic || 0) > 0 ? '' : '<button class="btn block mt8" onclick="HK_UI.antibiotic()">启动</button>') + '</div>' +
        '<div class="case-card"><div class="split"><span class="kicker">绩效总量调整</span><span class="pill">当前 +' + ((s.flags.salaryRaise || 0) * 5) + '%</span></div>' +
        '<div class="case-stats"><span>上调提员工满意度，下调省钱</span><span>每次 ±5%</span></div>' +
        '<div class="split mt8" style="gap:8px"><button class="btn sm orange" style="flex:1" onclick="HK_UI.raise()">上调 5%</button><button class="btn sm ghost" style="flex:1" onclick="HK_UI.lower()">下调 5%</button></div></div>';
      this.openSheet(html);
    },

    openCorp() {
      const s = this.state;
      let html = '<div class="sheet-title">企业合作</div>' +
        '<div class="sheet-sub">药企赞助、器械商合作研究、医产融合、商业保险。企业有条件，踩线会有合规代价。</div>' +
        '<div class="card mt12"><div class="split"><span class="small muted">上次谈判</span><b>' + (s._corpWeek ? (s.week - s._corpWeek) + ' 周前' : '从未') + '</b></div>' +
        '<div class="split mt8"><span class="small muted">医产融合</span><b>' + (s.industryFusion ? '已建成' : '未建') + '</b></div>' +
        '<div class="split mt8"><span class="small muted">特需部</span><b>' + (s.commercial ? '开诊中（服务收入 +8）' : '未开') + '</b></div></div>' +
        '<button class="btn block mt12" onclick="HK_UI.doCorp()">谈一笔企业合作</button>' +
        '<button class="btn ghost block mt8" onclick="HK_UI.doToggleCommercial()">' + (s.commercial ? '关闭特需部' : '开特需部（声誉 85 + 患者 90）') + '</button>' +
        '<div class="section-title">器械绑定</div>' +
        C.EQUIPMENT.map(e => (!(s.equips || []).includes(e.id) ? '<button class="btn ghost block mt8" onclick="HK_UI.doBind(\'' + e.id + '\')">器械商免费投放 ' + e.name + '（绑耗材 8 万/周）</button>' : '')).join('') +
        (s.industryFusion ? '' : '<button class="btn ghost block mt8" onclick="HK_UI.doFusion()">建医产融合中心（4000 万）</button>');
      this.openSheet(html);
    },

    doToggleCommercial() {
      const r = E.toggleCommercial(this.state);
      this.toast(r.msg);
      if (r.ok) { this.save(); this.openCorp(); }
    },
    doBind(id) {
      const r = E.bindingEquipment(this.state, id);
      this.toast(r.msg);
      if (r.ok) { this.save(); this.openCorp(); }
    },
    doCorp() {
      const r = E.corporateDeal(this.state);
      this.toast(r.msg);
      if (r.ok) { this.save(); this.openCorp(); }
    },

    doFusion() {
      const r = E.industryFusion(this.state);
      this.toast(r.msg);
      if (r.ok) { this.save(); this.openCorp(); }
    },

    openNego() {
      const s = this.state;
      const last = s._insNegoWeek ? (s.week - s._insNegoWeek) : 999;
      let html = '<div class="sheet-title">医保谈判</div>' +
        '<div class="sheet-sub">年度调整窗口：投入公关/谈判资源，可能提高医保总额度，也可能被认定为不当公关（合规 -3）。每 26 周一次。</div>' +
        '<div class="card mt12">' +
        '<div class="split"><span class="small muted">当前额度</span><b>' + Math.round(s.insuranceBudget) + ' 万</b></div>' +
        '<div class="split mt8"><span class="small muted">距离上次</span><b>' + (last >= 999 ? '从未谈过' : last + ' 周') + '</b></div>' +
        '<div class="split mt8"><span class="small muted">成功率</span><b>55%</b></div>' +
        '</div>';
      if (last < 26) {
        html += '<div class="small muted mt12">还需要 ' + (26 - last) + ' 周才能再谈。</div>';
      } else {
        html += '<div class="section-title">投入</div>' +
          '<div class="split mt8"><button class="btn sm" onclick="HK_UI.doNego(500)">500 万</button><button class="btn sm" onclick="HK_UI.doNego(1000)">1000 万</button><button class="btn sm" onclick="HK_UI.doNego(2000)">2000 万</button></div>';
      }
      this.openSheet(html);
    },
    doNego(amount) {
      const r = E.negotiateInsurance(this.state, amount);
      this.toast(r.msg);
      if (r.ok) { this.save(); this.openNego(); }
    },

    openCampus() {
      const s = this.state;
      const n = E.campusCount(s);
      const cost = E.campusCost(s);
      const bld = Object.keys(s.buildings || {}).filter(k => ['research','maternal','cancer','rehab','international','robot'].includes(k)).length;
      let html = '<div class="sheet-title">院区扩张</div>' +
        '<div class="sheet-sub">多院区运营：每多一个院区，全资产出 +20%，但每周有维护费。新建需要声誉 75+ 和至少 2 座新楼。</div>' +
        '<div class="card mt12">' +
        '<div class="split"><span class="small muted">当前院区</span><b>' + n + ' 个</b></div>' +
        '<div class="split mt8"><span class="small muted">产出加成</span><b>+' + Math.round(E.campusBonus(s) * 100) + '%</b></div>' +
        '<div class="split mt8"><span class="small muted">维护费</span><b>' + Math.round(E.campusUpkeep(s) / 52) + ' 万/周</b></div>' +
        '<div class="split mt8"><span class="small muted">条件</span><b>声誉 ' + Math.round(s.rep) + ' / 新楼 ' + bld + '</b></div>' +
        '</div>';
      if (s.rep >= 75 && bld >= 2) {
        html += '<div class="section-title">新建院区</div>' +
          '<button class="btn block mt8" onclick="HK_UI.doNewCampus(\'urban\')">城区院区（12000 万，床位 +400，产出 +25%）</button>' +
          '<button class="btn ghost block mt8" onclick="HK_UI.doNewCampus(\'suburb\')">郊区院区（6000 万，床位 +300，产出 +12%）</button>';
        if (n > 1) html += '<button class="btn ghost block mt8" onclick="HK_UI.doSellCampus()">转让一个院区（回笼 4000 万）</button>';
      } else {
        html += '<div class="small muted mt12">还没满足新建条件：' + (s.rep < 75 ? '声誉不足 75；' : '') + (bld < 2 ? '新楼不足 2 座。' : '') + '</div>';
      }
      html += '<div class="section-title">协同</div>' +
        '<button class="btn ghost block mt8" onclick="HK_UI.doToggleSync()">' + (s.syncExperts ? '停止专家下沉（当前 +8%）' : '专家下沉分院（+8%，占 2 名专家）') + '</button>';
      this.openSheet(html);
    },
    doSellCampus() {
      const r = E.sellCampus(this.state);
      this.toast(r.msg);
      if (r.ok) { this.save(); this.openCampus(); }
    },
    doToggleSync() {
      const r = E.toggleSync(this.state);
      this.toast(r.msg);
      if (r.ok) { this.save(); this.openCampus(); }
    },
    doNewCampus(site) {
      const r = E.newCampus(this.state, site || 'urban');
      this.toast(r.msg);
      if (r.ok) { this.save(); this.openCampus(); }
    },

    openEquip() {
      const s = this.state;
      const owned = s.equips || [];
      const rows = C.EQUIPMENT.map(e => {
        const has = owned.includes(e.id);
        return '<div class="case-card"><div class="split"><span class="kicker ' + (has ? 'blue' : '') + '">' + e.name + '</span><span class="pill">' + (has ? '已购置' : e.cost + ' 万') + '</span></div>' +
          '<div class="case-stats"><span>' + e.desc + '</span><span>维护 <b>' + e.upkeep + ' 万/年</b></span></div>' +
          (has ? '<div class="case-stats"><span>利用率 <b>' + E.equipmentUtil(s, e.id) + '%</b></span><span>残值 <b>' + E.equipmentValue(s, e.id) + ' 万</b></span></div>' : '') +
          (has ? '<button class="btn ghost block mt8" onclick="HK_UI.doSellEquip(\'' + e.id + '\')">卖出（回笼 ' + E.equipmentValue(s, e.id) + ' 万）</button>' : '<button class="btn block mt8" onclick="HK_UI.doBuyEquip(\'' + e.id + '\')">购置</button>') +
          '</div>';
      }).join('');
      this.openSheet('<div class="sheet-title">设备采购</div>' +
        '<div class="sheet-sub">设备提升对应科室产出，每年有维护费。已购置 ' + owned.length + ' / ' + C.EQUIPMENT.length + '。</div>' + rows);
    },
    doSellEquip(id) {
      const r = E.sellEquipment(this.state, id);
      this.toast(r.msg);
      if (r.ok) { this.save(); this.openEquip(); }
    },
    doBuyEquip(id) {
      const r = E.buyEquipment(this.state, id);
      this.toast(r.msg);
      if (r.ok) { this.save(); this.openEquip(); }
    },

    confirmSkipEnding() {
      const s = this.state;
      this.openModal(
        '<div class="center"><span class="kicker orange">跳过</span></div>' +
        '<div class="ending-title" style="font-size:20px">以现有状态看结局？</div>' +
        '<div class="ending-text">当前是第 ' + s.week + ' 周。确认后会直接跳到三年结束，按现在的指标计算结局，不再结算后续周次。\n\n这个操作不可撤销。</div>' +
        '<button class="btn block mt12" onclick="HK_UI.skipToEnding()">确认，看结局</button>' +
        '<button class="btn ghost block mt8" onclick="HK_UI.closeModal()">再想想</button>'
      );
    },

    skipToEnding() {
      const s = this.state;
      s.week = 157;
      s.flags.endless = 0;
      E.advance(s, this.strategy);
      this.save();
      this.closeModal();
      this.renderHUD();
      this.showEnding();
    },

    openGuide() {
      this.openSheet('<div class="sheet-title">怎么玩</div>' +
        '<div class="card mt12"><div class="small" style="line-height:1.9">' +
        '<b>1. 每周点「推进」</b>，先处理 2 个重点病例，再结算。<br>' +
        '<b>2. 六项核心指标互相拉扯</b>：四级手术、CMI、DDDs、服务收入占比、盈余率、满意度。国考一共 13 项，但这六项占大头，没有全能解。<br>' +
        '<b>3. 医保总额是硬约束</b>：超支医院自己扛。集采、控耗材能省，但患者和科室会有意见。<br>' +
        '<b>4. 事件三选一</b>，代价可能几周后才到。<br>' +
        '<b>5. 三级甲等复评</b>在第 105 周，国考段位看综合分，最高 <b>A++</b>。<br>' +
        '<b>6. 存档码</b>在右上角「⋯」里，可跨设备继承。</div></div>');
    },

    openAbout() {
      this.openSheet('<div class="sheet-title">重生之我是三甲院长 V2</div>' +
        '<div class="sheet-sub">三年，从 C 到 A++ · v1.5</div>' +
        '<div class="card mt12"><div class="small" style="line-height:1.9">' +
        '这里没有反派。医生、患者、医保、监管，每个人都在自己的 KPI 里挣扎。<br><br>' +
        '所有科室、疾病、手术、药品、政策均参考现实，但不指向任何真实机构或个人。<br><br>' +
        '如果玩完之后，你下次去医院时多了一点耐心——这游戏就没白做。</div></div>');
    },

    /* ---------------- 通用 ---------------- */
    openSheet(html, keepScroll) {
      const el = $('#sheet');
      const sc = keepScroll ? el.scrollTop : 0;
      // 先让面板可见，再替换内容，否则隐藏状态下设置 scrollTop 无效
      $('#sheet-wrap').classList.add('on');
      el.innerHTML = html;
      el.scrollTop = sc;
      if (!keepScroll) {
        // 浏览器会做滚动锚定，下一帧再归零一次
        requestAnimationFrame(() => { el.scrollTop = 0; });
      }
    },
    closeSheet() { $('#sheet-wrap').classList.remove('on'); },
    openModal(html) {
      $('#modal').innerHTML = html;
      $('#modal-wrap').classList.add('on');
    },
    closeModal() { $('#modal-wrap').classList.remove('on'); },
    openReport() { this.switchView('report'); },

    toast(msg) {
      const t = $('#toast');
      if (!t) return;
      t.textContent = msg;
      t.classList.add('on');
      clearTimeout(this._tt);
      this._tt = setTimeout(() => t.classList.remove('on'), 1800);
    },

    afterChange() {
      this.save();
      this.renderHUD();
      if (this.view === 'dept') this.renderDept();
      if (this.view === 'staff') this.renderStaff();
      if (this.view === 'report') this.renderReport();
    },

    /* ---------------- 存档 ---------------- */
    save() {
      if (this._restarting) return;
      try {
        const raw = localStorage.getItem(KEY);
        if (raw) {
          const other = E.deserialize(raw);
          if (other && other._savedAt && other._savedAt > (this._savedAt || 0)) {
            this.toast('其他标签更新了存档，本页未保存；刷新以同步');
            return;
          }
        }
        this.state._savedAt = Date.now();
        this._savedAt = this.state._savedAt;
        localStorage.setItem(KEY, E.serialize(this.state));
      } catch (e) { }
    },
    load() {
      try {
        const raw = localStorage.getItem(KEY) || localStorage.getItem(OLD_KEY);
        if (!raw) return null;
        const s = E.deserialize(raw);
        if (s && s._savedAt) this._savedAt = s._savedAt;
        return s;
      } catch (e) { return null; }
    },
    bindStorageSync() {
      try {
        window.addEventListener('storage', (e) => {
          if (e.key === KEY && e.newValue && !document.hidden) {
            this.toast('其他标签更新了存档，刷新以同步');
          }
        });
      } catch (e) { }
    },

    /* ---------------- 开场 ---------------- */
    showIntro() {
      this.openModal('<div class="center"><span class="kicker orange">2027 年 1 月 · 申州</span></div>' +
        '<div class="ending-title" style="font-size:21px;margin-top:8px">重生之我是三甲院长 <span style="color:#E08A2E">V2</span></div>' +
        '<div class="ending-sub" style="font-size:13px;color:#6B7A8F;margin-top:2px">三年，从 C 到 A++</div>' +
        '<div class="ending-title" style="font-size:16px;margin-top:16px">你被任命为院长</div>' +
        '<div class="ending-text" style="text-align:left;font-size:12.5px">' +
        '任期三年。桌上三样东西：一份 327 页的三甲复评标准、一份比上年少 4% 的医保总额预算、一张 51 分的职工满意度调查——评语第一条是「食堂」。<br><br>' +
        '老院长临走前拍了拍你肩膀：「小同志，这医院底子好。」<br><br>' +
        '你后来才明白，他说的是「底子」，不是「里子」。' +
        '</div>' +
        '<button class="btn block orange mt16" onclick="HK_UI.closeModal();HK_UI.tipFirst()">接手这家医院</button>' +
        '<button class="btn ghost block mt8" onclick="HK_UI.closeModal();HK_UI.openGuide()">先看看怎么玩</button>');
    },

    tipFirst() {
      setTimeout(() => this.toast('点「推进」开始第 1 周 · 先在科室里设一个重点科室'), 400);
    }
  };

  global.HK_UI = UI;
})(typeof window !== 'undefined' ? window : globalThis);
