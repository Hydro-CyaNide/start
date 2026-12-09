/* =========================================================
   仁心与 KPI — 核心引擎（无 DOM 依赖）
   ========================================================= */
(function (global) {
  'use strict';

  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const round = (v, d) => { const p = Math.pow(10, d == null ? 1 : d); return Math.round(v * p) / p; };

  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function rnd(s) { s.rngState = (s.rngState * 1664525 + 1013904223) >>> 0; return s.rngState / 4294967296; }
  function pick(s, arr) { return arr[Math.floor(rnd(s) * arr.length) % arr.length]; }

  const DATA = () => global.HK_DATA;
  const CONTENT = () => global.HK_CONTENT;

  const GRADE_TABLE = [
    [85, 'A++'], [80, 'A+'], [74, 'A'], [66, 'B+'], [60, 'B'], [52, 'C+'], [0, 'C']
  ];
  function gradeOf(score) {
    for (const [min, g] of GRADE_TABLE) if (score >= min) return g;
    return 'C';
  }

  function newState(seed) {
    const sd = seed || (Date.now() % 1000000);
    const s = {
      v: 1, seed: sd, rngState: sd >>> 0 || 1, year: 1,
      week: 1, money: 4000, beds: 1380, docs: 420, nurses: 760, tech: 180, pharm: 90, admin: 350,
      rep: 62, staffSat: 54, patSat: 78, comp: 72,
      grade: 'C+', gradeScore: 55.6,
      ddd: 43.1, four: 11.2, cmi: 0.86, alos: 8.9, serviceRatio: 24.1, margin: -0.037,
      insuranceBudget: 52000, insuranceUsed: 0, debt: 30600,
      caseBonus: { cmi: 0, four: 0, sat: 0 },
      research: { score: 0, projects: [] },
      group: { tier: 0 },
      apps: [],
      spec: {},
      cYears: 0,
      buildings: {}, depts: {}, flags: {}, achievements: [], log: [],
      pendingEvent: null, cases: [], weekReport: null,
      stats: { out: 0, op: 0, rev: 0, cost: 0, complaints: 0, incidents: 0, flychecks: 0, events: 0 },
      tutorial: 0, over: null, eventHist: []
    };
    DATA().BUILDINGS.forEach(b => { if (b.fixed) s.buildings[b.id] = 1; });
    DATA().DEPTS.forEach(d => { s.depts[d.id] = { level: 1, beds: d.beds, docs: d.docs, focus: 0, tech: 0 }; });
    return s;
  }

  /* ---------- 科室产出 ---------- */
  function deptOutput(s, d) {
    const st = s.depts[d.id];
    if (!st) return { out: 0, op: 0, rev: 0, surg: 0, fourSurg: 0 };
    const lv = 1 + 0.13 * (st.level - 1);
    let dm = clamp(0.55 + 0.45 * Math.pow(st.docs / d.docs, 0.72), 0.5, 1.5);
    if (d.id === 'imaging' || d.id === 'lab' || d.id === 'path') {
      const tr = clamp((s.tech || 180) / 180, 0.5, 2.5);
      dm *= 0.6 + 0.4 * Math.pow(tr, 0.72);
    }
    let bm = d.beds ? clamp(0.6 + 0.4 * Math.pow(st.beds / d.beds, 0.75), 0.5, 1.6) : 1;
    if (d.beds) {
      const nr = clamp((s.nurses || 760) / (s.beds * 0.55), 0.6, 1.3);
      bm *= 0.8 + 0.2 * nr;
    }
    const repM = clamp(0.64 + s.rep / 200 + s.patSat / 820, 0.6, 1.35);
    // 口碑塌了业务量跟着塌（保留在 rev 乘数里，见 repM 公式）
    const focusCount = Object.keys(s.depts).filter(k => s.depts[k] && s.depts[k].focus).length;
    const focusM = st.focus ? 1.08 : (focusCount ? 0.98 : 1);
    const specRev = (s.spec && s.spec[d.id]) || 0;
    // 楼龄加成：楼建成越久，学科沉淀越深（每年 +10%，十年翻倍）
    const bAge = (id) => {
      const v = s.buildings[id];
      if (!v) return 0;
      const built = v > 1 ? v : s.week;
      return Math.max(0, (s.week - built) / 52);
    };
    const grow = (id) => 1 + bAge(id) * 0.10;
    let bMul = 1;
    if (d.id === 'onco' && s.buildings.cancer) bMul *= 1.18 * grow('cancer');
    if (d.id === 'obgyn' && s.buildings.maternal) bMul *= 1.22 * grow('maternal');
    if (d.id === 'rehab' && s.buildings.rehab) bMul *= 1.25 * grow('rehab');
    if (d.cat === '外科' && s.buildings.robot) bMul *= 1.07 * grow('robot');
    if (s.buildings.international) bMul *= 1.025 * grow('international');
    bMul *= 1 + equipmentBonus(s, d.id);
    bMul *= 1 + campusBonus(s) + syncBonus(s);
    bMul *= 1 - cityCompetition(s);
    bMul *= patientFlow(s);
    bMul *= 1 + (s.acquireBonus || 0);
    bMul *= 1 + (buildingLevel(s, 'cancer') > 1 ? 0 : 0);
    ['research','maternal','cancer','rehab','international','robot'].forEach(k => { const lv2 = buildingLevel(s, k); if (lv2 > 1) bMul *= 1 + (lv2 - 1) * 0.12; });
    const out = d.out * lv * dm * bm * repM * focusM * bMul;
    const op = d.op * lv * dm * repM * focusM * bMul;
    const rev = d.rev * lv * dm * bm * repM * focusM * (1 + specRev) * bMul * 1.12;
    const sr = d.cat === '外科' ? 0.62 : d.cat === '内科' ? 0.13 : 0;
    const surg = out * sr;
    const techMul = 1 + 0.18 * (st.tech || 0);
    const fourSurg = surg * d.four * 0.35 * techMul * (1 + 0.08 * (st.level - 1)) * (s.flags.material ? 0.95 : 1);
    return { out, op, rev, surg, fourSurg };
  }

  function totals(s, strategy) {
    const mul = {
      normal:  { rev: 1,    out: 1,    sat: 0,  risk: 1 },
      volume:  { rev: 1.08, out: 1.05, sat: -3, risk: 1.3 },
      quality: { rev: 0.98, out: 0.99, sat: 1,  risk: 0.8 },
      cost:    { rev: 1.0,  out: 1.0,  sat: -1, risk: 1.0 }
    }[strategy || 'normal'];
    let op = 0, out = 0, rev = 0, surg = 0, fourSurg = 0, cmiSum = 0, alosSum = 0, bedSum = 0;
    DATA().DEPTS.forEach(d => {
      const o = deptOutput(s, d);
      if (d.cat !== '平台') op += o.op * mul.out;
      out += o.out * mul.out;
      rev += o.rev * mul.rev;
      surg += o.surg * mul.out;
      fourSurg += o.fourSurg * mul.out;
      cmiSum += o.out * d.cmi;
      alosSum += o.out * d.alos;
      bedSum += s.depts[d.id].beds;
    });
    // 集采/控耗材省下的钱，一部分被 DRG 支付标准下调吃掉
    if (s.flags.collect) rev *= 0.985;
    if (s.flags.material) rev *= 0.99;
    const gt = (s.group && s.group.tier) || 0;
    const gcfg = CONTENT().GROUP[gt] || { flow: 0, out: 0 };
    rev = rev * (1 + gcfg.flow) * (1 - gcfg.out);
    // 轻症下转：出院量下降，留下的病例更复杂
    out = out * (1 - 0.02 * gt);
    cmiSum = cmiSum * (1 - 0.02 * gt);
    return { op, out, surg, fourSurg, rev, cmiSum, alosSum, bedSum, mul };
  }

  /* ---------- 成本 ---------- */
  function costOf(s, rev, mul) {
    const pharmK = clamp(1 - ((s.pharm || 90) - 90) / 3000, 0.94, 1.02);
    const drugRate = (s.flags.collect ? 0.25 : 0.278) * pharmK;
    const matRate = s.flags.material ? 0.125 : 0.147;
    const drug = rev * drugRate;
    const mat = rev * matRate;
    const dep = rev * 0.08 + Object.keys(s.buildings).length * 1.2;
    const energy = rev * 0.055 + 3;
    const other = rev * 0.072;
    const salary = s.docs * 0.48 + s.nurses * 0.288 + s.tech * 0.346 + s.pharm * 0.346 + s.admin * 0.23;
    const salaryMul = 1 + (s.flags.salaryRaise || 0) * 0.05;
    const finance = s.debt * 0.05 / 52;
    const total = drug + mat + dep + energy + other + salary * salaryMul + finance;
    return { total, drug, mat, salary: salary * salaryMul, dep, energy, other, finance };
  }

  /* ---------- 推进一周 ---------- */
  function advance(s, strategy) {
    if (s.over) return null;
    const strat = strategy || 'normal';
    const t = totals(s, strat);

    // 先结算本周病例（未处理的按转诊）
    let caseMoney = 0, caseRep = 0, casePat = 0, caseCmi = 0, caseFour = 0, caseRisk = 0;
    const caseMsgs = [];
    const loadByDept = {};
    (s.cases || []).forEach(c => {
      const sel = c.choice == null ? defaultChoice(c) : c.choice;
      const o = c.options[sel];
      if (!o) return;
      s.stats.cases = (s.stats.cases || 0) + 1;
      caseMoney += (o.rev || 0) - (o.cost || 0);
      caseRep += o.rep || 0;
      casePat += o.sat || 0;
      caseCmi += o.cmi || 0;
      if (o.four) caseFour += 0.35;
      if (o.k === 'robot') s.stats.robotSurgery = (s.stats.robotSurgery || 0) + 1;
      caseRisk += (o.risk || 0);
      const load = caseLoad(o, c.four);
      if (load > 0 && c.dept) loadByDept[c.dept] = (loadByDept[c.dept] || 0) + load;
    });

    // 重点病例占用本科室产能
    const loadInfo = [];
    Object.keys(loadByDept).forEach(id => {
      const d = DATA().DEPTS.find(x => x.id === id);
      if (!d) return;
      const o = deptOutput(s, d);
      const l = Math.min(0.35, loadByDept[id]);
      t.rev -= o.rev * l;
      t.surg -= o.surg * l;
      t.out -= o.out * l;
      loadInfo.push(d.name + ' -' + Math.round(l * 100) + '%');
    });

    const rev = t.rev + caseMoney;
    const c = costOf(s, rev, t.mul);
    const profit = rev - c.total;

    // 病例风险
    let riskMsg = null;
    if (rnd(s) < clamp(caseRisk, 0, 0.9)) {
      s.money -= 28; s.rep -= 2; s.patSat -= 3; s.comp -= 0.6; s.stats.incidents++;
      riskMsg = '本周发生一起并发症/不良事件，赔付与沟通成本 28 万。';
    }

    // 病例带来的指标红利：进入"加成池"，逐周衰减，避免线性膨胀
    s.caseBonus = s.caseBonus || { cmi: 0, four: 0, sat: 0 };
    s.caseBonus.cmi += caseCmi;
    s.caseBonus.four += caseFour;
    s.caseBonus.sat += casePat;

    // 指标
    const baseFour = t.surg > 1 ? (t.fourSurg / t.surg) * 100 : s.four;
    const targetFour = baseFour + s.caseBonus.four * 0.45;
    s.four = clamp(s.four + (targetFour - s.four) * 0.2, 0, 60);
    s.caseBonus.four *= 0.8;

    const baseCmi = (t.out > 1 ? (t.cmiSum / t.out) * 0.78 : s.cmi) * (1 + 0.03 * ((s.group && s.group.tier) || 0)) + (((s.research && s.research.score) || 0) * 0.0005) + leaderCmiBonus(s);
    const targetCmi = baseCmi + s.caseBonus.cmi * 0.12;
    s.cmi = clamp(s.cmi + (targetCmi - s.cmi) * 0.14, 0.5, 1.8);
    s.caseBonus.cmi *= 0.8;

    const targetAlos = t.out > 1 ? (t.alosSum / t.out) : s.alos;
    s.alos = clamp(s.alos + (targetAlos - s.alos) * 0.1 - (s.flags.daycase ? 0.08 : 0), 3.5, 16);

    // DDDs
    let dddDrift = 0.07 + (s.comp < 60 ? 0.05 : 0);
    dddDrift += (1 - clamp((s.pharm || 90) / 90, 0.4, 3)) * 0.12;
    if (s.flags.antibiotic > 0) { dddDrift -= 0.4; s.flags.antibiotic--; }
    if (s.buildings.research) s.research.score = Math.min(100, (s.research.score || 0) + 0.8);
    if (s.buildings.crc) s.research.score = Math.min(120, (s.research.score || 0) + 0.3);
    if (s.buildings.daycare) s.alos = clamp(s.alos - 0.04, 3.5, 16);
    if (s.buildings.helipad) s.rep = clamp(s.rep + 0.03, 0, 100);
    if (leaderResearchBonus(s)) s.research.score = Math.min(120, (s.research.score || 0) + leaderResearchBonus(s) * 0.03);
    if (s.industryFusion) s.research.score = Math.min(120, (s.research.score || 0) + 0.8);
    s.ddd = clamp(s.ddd + dddDrift, 24, 62);
    s.dddHist = s.dddHist || [];
    s.dddHist.push(s.ddd);
    if (s.dddHist.length > 16) s.dddHist.shift();

    // 服务收入占比
    const srTarget = clamp(24 + (0.28 - (s.flags.collect ? 0.235 : 0.28)) * 110 + (s.flags.material ? 2 : 0) + s.four * 0.08 + (s.commercial ? 8 : 0), 18, 45);
    s.serviceRatio = clamp(s.serviceRatio + (srTarget - s.serviceRatio) * 0.12, 15, 48);

    s.margin = rev > 0 ? profit / rev : 0;
    // 院区维护（V2）：每周扣维护费
    const campUp = Math.round(campusUpkeep(s) / 52);
    if (campUp > 0) { if (s.money >= campUp) s.money -= campUp; else s.debt += campUp; }
    // 器械绑定耗材（V2）
    const bindCost = bindingCost(s);
    if (bindCost > 0) { if (s.money >= bindCost) s.money -= bindCost; else s.debt += bindCost; }
    // 设备维护（V2）：每周扣维护费
    const eqUp = Math.round(equipmentUpkeep(s) / 52);
    if (eqUp > 0) { if (s.money >= eqUp) s.money -= eqUp; else s.debt += eqUp; }
    // 贷款周息（V2）：只对新借的贷款计息，付不起就滚进本金
    const wkInterest = weeklyInterest(s);
    if (wkInterest > 0) {
      if (s.money >= wkInterest) s.money -= wkInterest;
      else s.debt += wkInterest;
    }

    // 满意度：向目标值回归，而不是单调下滑
    const patTarget = clamp(74 + s.serviceRatio * 0.3 + (9 - s.alos) * 1.2 + (s.rep - 50) * 0.1 + s.caseBonus.sat * 0.1
      - (s.flags.collect ? 8 : 0) - (s.flags.material ? 3 : 0), 20, 97);
    s.patSat = clamp(s.patSat + (patTarget - s.patSat) * 0.1 + t.mul.sat * 0.3, 20, 97);
    s.caseBonus.sat *= 0.85;

    const staffTarget = clamp(52 + (s.flags.salaryRaise || 0) * 8 + (s.comp - 60) * 0.1 + (10 - s.alos) * 1.2
      - Math.min(4, s.week / 40) - (s.flags.material ? 5 : 0) + (((CONTENT().GROUP[(s.group && s.group.tier) || 0] || {}).staff) || 0), 20, 99);
    s.staffSat = clamp(s.staffSat + (staffTarget - s.staffSat) * 0.1 + t.mul.sat * 0.5, 20, 99);

    s.rep = clamp(s.rep + (65 - s.rep) * 0.045 + (s.patSat - 75) * 0.02, 10, 99);
    s.comp = clamp(s.comp + (68 - s.comp) * 0.025, 10, 99);

    // 医保累计
    s.insuranceUsed += rev * 0.55;
    s.money += profit;

    // 统计
    s.stats.out += t.out; s.stats.op += t.op; s.stats.rev += rev; s.stats.cost += c.total;

    // 国考分
    const raw = calcScore(s);
    s.gradeScore = s.gradeScore + (raw - s.gradeScore) * 0.25;
    s.grade = gradeOf(s.gradeScore);

    const report = {
      week: s.week, op: Math.round(t.op), out: Math.round(t.out), surg: Math.round(t.surg),
      rev: round(rev, 1), cost: round(c.total, 1), profit: round(profit, 1), margin: round(s.margin * 100, 1),
      four: round(s.four, 1), ddd: round(s.ddd, 1), cmi: round(s.cmi, 2), alos: round(s.alos, 1),
      serviceRatio: round(s.serviceRatio, 1), patSat: Math.round(s.patSat), staffSat: Math.round(s.staffSat),
      grade: s.grade, gradeScore: round(s.gradeScore, 1), rep: Math.round(s.rep), comp: Math.round(s.comp),
      msgs: []
    };
    if (caseMsgs.length) report.msgs.push(...caseMsgs);
    if (riskMsg) report.msgs.push(riskMsg);
    if (loadInfo.length) report.msgs.push('重点病例占用：' + loadInfo.join('、') + '，相应科室本周产出下降');

    // 资金链预警
    s.recentProfit = s.recentProfit || [];
    s.recentProfit.push(profit);
    if (s.recentProfit.length > 4) s.recentProfit.shift();
    const avgProfit = s.recentProfit.reduce((a, b) => a + b, 0) / s.recentProfit.length;
    if (avgProfit < 0) {
      const weeksToRuin = (s.money + 2000) / (-avgProfit);
      if (weeksToRuin <= 12) {
        s.flags.ruinWarn = Math.max(1, Math.ceil(weeksToRuin));
        report.msgs.push('资金链预警：按最近 4 周的平均亏损（' + Math.round(avgProfit) + ' 万/周），约 ' + s.flags.ruinWarn + ' 周后资金链断裂。');
      } else {
        s.flags.ruinWarn = 0;
      }
    } else {
      s.flags.ruinWarn = 0;
    }

    // 冲量策略的隐性代价：床位超负荷
    if (strat === 'volume') {
      if (rnd(s) < 0.1) {
        s.money -= 45; s.rep -= 3; s.comp -= 4; s.patSat -= 2;
        report.msgs.push('床位使用率超 98%，发生一起院内感染 / 患者跌倒纠纷，赔付 45 万。');
      }
      s.comp = clamp(s.comp - 0.8, 10, 99);
      s.patSat = clamp(s.patSat - 0.4, 20, 97);
      s.staffSat = clamp(s.staffSat - 0.3, 20, 99);
    }
    // 员工满意度低于 40，月度离职
    if (s.week % 4 === 0 && s.staffSat < 40) {
      const lose = Math.max(1, Math.round(s.docs * 0.02));
      Object.keys(s.depts).forEach(id => { s.depts[id].docs = Math.max(2, Math.round(s.depts[id].docs * 0.98)); });
      report.msgs.push('员工满意度低于 40，本月 ' + lose + ' 名医生离职。');
    }

    // 科研项目倒计时
    if (s.research && s.research.projects && s.research.projects.length) {
      s.research.projects.forEach(p => p.weeks--);
      const done = s.research.projects.filter(p => p.weeks <= 0);
      done.forEach(p => {
        const proj = CONTENT().RESEARCH.find(x => x.id === p.id);
        if (!proj) return;
        const ok = rnd(s) < proj.p;
        const gain = ok ? proj.win : proj.lose;
        s.research.score = clamp(s.research.score + gain, 0, 100);
        if (proj.money && ok) s.money += proj.money;
        report.msgs.push('科研 · ' + proj.name + (ok ? ' 立项/结题' : ' 未中标') + '，科研分 +' + gain);
      });
      s.research.projects = s.research.projects.filter(p => p.weeks > 0);
    }

    // 重点专科评审
    if (s.apps && s.apps.length) {
      s.apps.forEach(a => a.weeks--);
      const done = s.apps.filter(a => a.weeks <= 0);
      done.forEach(a => {
        const spec = CONTENT().SPECIALTY.find(x => x.id === a.level);
        const d = DATA().DEPTS.find(x => x.id === a.deptId);
        if (!spec || !d) return;
        const pass = a.score >= spec.score && rnd(s) < 0.8;
        if (pass) {
          s.spec[a.deptId] = Math.max(s.spec[a.deptId] || 0, spec.rev);
          s.rep = clamp(s.rep + spec.rep, 0, 99);
          report.msgs.push(d.name + ' 通过' + spec.name + '评审');
        } else {
          s.rep = clamp(s.rep - 1, 0, 99);
          report.msgs.push(d.name + ' 未通过' + spec.name + '评审');
        }
      });
      s.apps = s.apps.filter(a => a.weeks > 0);
    }

    // 医保预警（A：进度提示 + E：年底预览）
    const weekBudget = s.insuranceBudget / 52;
    const insPct = s.insuranceUsed / Math.max(1, s.insuranceBudget);
    if (insPct >= 0.85 && !s.flags.insWarn85) {
      s.flags.insWarn85 = 1;
      report.msgs.push('医保已用 ' + Math.round(insPct * 100) + '%（' + Math.round(s.insuranceUsed) + ' / ' + s.insuranceBudget + ' 万），注意控量。');
    }
    if (insPct >= 0.95) {
      const over = s.insuranceUsed - s.insuranceBudget;
      report.msgs.push('⚠ 医保已用 ' + Math.round(insPct * 100) + '%，按当前速度年底将超支 ' + Math.round(over) + ' 万，医院承担 ' + Math.round(over * 0.3) + ' 万。');
    }
    if (s.week >= 36 && s.week % 4 === 0) {
      const est = s.insuranceUsed / Math.max(1, s.week) * 52;
      const estOver = Math.max(0, est - s.insuranceBudget);
      if (estOver > 500) report.msgs.push('医保年度预告：按当前用量，年底预计超支 ' + Math.round(estOver) + ' 万，将扣 ' + Math.round(estOver * 0.3) + ' 万。');
    }
    if (s.insuranceUsed > weekBudget * s.week * 1.08 && s.week > 4 && !s.flags.insWarned) {
      s.flags.insWarned = 1;
      report.msgs.push('医保总额消耗偏快，年底可能超支。');
    }

    s.week++;
    if (s.week % 52 === 1 && s.week > 1) s.year = Math.floor((s.week - 1) / 52) + 1;
    s.cases = [];
    s.weekReport = report;

    // 年度结算
    if (s.week % 52 === 1 && s.week > 1) annualSettle(s, report);
    // 季度考核
    if (s.week % 13 === 0 && s.week > 13) quarterCheck(s, report);
    // 失败判定
    checkOver(s);
    // 成就
    report.ach = checkAchievements(s) || [];
    // 生成下周病例
    if (!s.over) genCases(s);
    // 触发事件
    if (!s.over) triggerEvent(s);

    s.log.unshift({ w: s.week, t: '周报', d: `第 ${report.week} 周结算，结余 ${report.profit} 万` });
    if (s.log.length > 60) s.log.length = 60;
    return report;
  }

  function defaultChoice(c) {
    const idx = c.options.findIndex(o => o.k === 'ref');
    return idx >= 0 ? idx : 0;
  }

  function calcScore(s) {
    // 各项得分累加，最后按权重总和归一化到 100：
    // 任何一项没拿满，总分就到不了 100
    let got = 0, max = 0;
    const add = (ratio, weight) => { got += clamp(ratio, 0, 1) * weight; max += weight; };

    add(1, 15);                                                    // 基础分
    add((s.four - 5) / 17, 17);                                    // 四级手术占比
    add((s.cmi - 0.7) / 0.6, 15);                                  // CMI
    add((46 - s.ddd) / 12, 12);                                    // DDDs
    add((s.serviceRatio - 18) / 13, 8);                            // 医疗服务收入占比
    add((s.margin + 0.05) / 0.11, 10);                             // 医疗盈余率
    add((11 - s.alos) / 4.5, 6);                                   // 平均住院日
    add((s.patSat - 62) / 24, 10);                                 // 患者满意度
    add((s.staffSat - 45) / 28, 9);                                // 员工满意度
    add((s.comp - 50) / 30, 6);                                    // 合规
    add((s.rep - 50) / 28, 5);                                     // 声誉
    add(Object.keys(s.spec || {}).length / 4, 4);                  // 重点专科
    add(((s.research && s.research.score) || 0) / 120, 4);         // 科研

    let sc = max > 0 ? (got / max) * 100 : 0;
    if (s.flags && s.flags.reviewPass) sc += (1 / max) * 100;      // 复评通过 +1 分（按同比例）
    return clamp(sc, 0, 100);
  }
  /* ---------- 年度 ---------- */
  function annualSettle(s, report) {
    const year = Math.floor((s.week - 1) / 52);
    const budget = s.insuranceBudget;
    if (s.insuranceUsed > budget) {
      const over = s.insuranceUsed - budget;
      const selfPay = over * 0.3;
      s.money -= selfPay;
      report.msgs.push(`年度医保超支 ${Math.round(over)} 万，医院承担 ${Math.round(selfPay)} 万。`);
    } else {
      const saved = Math.max(0, budget - s.insuranceUsed);
      const keep = Math.round(saved * 0.4);
      s.money += keep;
      report.msgs.push('医保结余留用：' + Math.round(saved) + ' 万结余，医院留用 ' + keep + ' 万。');
    }
    // 债务
    s.debt = Math.max(0, s.debt - (s.money > 0 ? s.money * 0.15 : 0));
    s.insuranceUsed = 0;
    s.insuranceBudget = Math.round(budget * 1.04);
    s.flags.insWarned = 0;
    s.flags.insWarn85 = 0;
    s.flags.daycase = 0;
    // 人才流失
    if (s.staffSat < 50) {      const lose = Math.max(1, Math.round(s.docs * 0.04));
      Object.keys(s.depts).forEach(id => { s.depts[id].docs = Math.max(2, Math.round(s.depts[id].docs * 0.96)); });
      report.msgs.push('员工满意度低迷，' + lose + ' 名医生离职，部分科室排班告急。');
    }
    if (s.research && s.research.score > 0) s.research.score = Math.round(s.research.score * 0.9);

    // 国考连续 C：约谈与限制
    if (s.gradeScore < 50) {
      s.cYears = (s.cYears || 0) + 1;
      if (s.cYears >= 2) {
        s.insuranceBudget = Math.round(s.insuranceBudget * 0.95);
        s.flags.bedBan = 1;
        report.msgs.push('国考连续两年 C，市卫健委约谈：医保总额下调 5%，新增床位暂停审批。');
      } else {
        report.msgs.push('国考 C，收到市卫健委提醒函。再有一年，就要约谈了。');
      }
    } else {
      if (s.cYears > 0) report.msgs.push('国考回到 C 以上，解除床位限制。');
      s.cYears = 0;
      s.flags.bedBan = 0;
    }
    // 复评
    if (s.week >= 105 && !s.flags.reviewed) {
      s.flags.reviewed = 1;
      const pass = s.gradeScore >= 62 && s.comp >= 60 && s.alos < 11;
      report.msgs.push(pass ? '三甲复评通过。牌子保住了。' : '三甲复评未通过，限期整改。');
      report.review = { pass: !!pass, score: round(s.gradeScore, 1) };
      if (!pass) { s.rep -= 6; s.comp -= 3; s.flags.reviewFail = 1; }
      else { s.rep += 5; s.staffSat += 3; s.flags.reviewPass = 1; }
    }
    // 通胀：钱放着会贬值（每年 -3%）
    if (s.flags.inflation) s.money *= 0.97;
    // 对手行为（V2）：每季度
    const rival = rivalAction(s);
    if (rival) {
      report.msgs.push(rival.msg);
      if (rival.kind === 'poach' && s.docs > 200) { s.docs -= 1; }
    }
    // 设备故障判定（V2）
    const faults = equipmentFault(s);
    if (faults.length) { s.money -= faults.length * 30; }
    // 领军人才：年度需求判定 + 进修结算（V2）
    const lostLeaders = leaderLoseRoll(s);
    (s.leaders || []).forEach(l => {
      if (l.training && s.week >= l.training) {
        l.training = 0;
        const order = ['youqing', 'changjiang', 'jieqing'];
        const i = order.indexOf(l.tier);
        if (i >= 0 && rnd(s) < 0.7) { l.tier = i + 1 < order.length ? order[i + 1] : l.tier; s.rep += 2; }
      }
    });
    // 年度报告推送
    report.annual = {
      year, grade: s.grade, score: round(s.gradeScore, 1),
      rev: Math.round(s.stats.rev), profit: Math.round(s.money)
    };
  }

  /* ---------- 季度考核 ---------- */
  function quarterCheck(s, report) {
    const pool = [
      { name: '医保控费', ok: s.margin > -0.03 && s.serviceRatio > 24, fail: { money: -60 }, pass: { money: 20 } },
      { name: '医疗质量', ok: s.four >= 12, fail: { comp: -2 }, pass: { comp: 1 } },
      { name: '患者满意度暗访', ok: s.patSat >= 76, fail: { rep: -2 }, pass: { pat: 1 } },
      { name: '安全生产', ok: s.comp >= 60, fail: { money: -40 }, pass: { comp: 1 } }
    ];
    const shuffled = pool.slice().sort(() => rnd(s) - 0.5);
    const picks = [shuffled[0]];
    picks.forEach(p => {
      if (p.ok) { applyEffect(s, p.pass); report.msgs.push('季度考核 · ' + p.name + '：通过'); }
      else { applyEffect(s, p.fail); report.msgs.push('季度考核 · ' + p.name + '：不通过，通报整改'); }
    });
  }

  /* ---------- 事件 ---------- */
  function triggerEvent(s) {
    // 固定政策
    const pol = CONTENT().POLICIES.find(p => p.week === s.week);
    if (pol) { s.pendingEvent = { policy: true, id: pol.id, title: pol.title, text: pol.text, eff: pol.eff, tag: '政策' }; return; }
    if (rnd(s) < 0.22) return;
    const pool = CONTENT().EVENTS.filter(e => {
      if (s.eventHist.indexOf(e.id) >= 0) return false;
      if (e.id === 'robot' && (s.flags.robot || s.buildings.robot)) return false;
      if (e.id === 'costcut' && s.flags.collect && s.flags.material) return false;
      if (e.id === 'stent' && (!s.flags.collect || s.flags.material)) return false;
      return true;
    });
    if (!pool.length) { s.eventHist = []; return; }
    const ev = pool[Math.floor(rnd(s) * pool.length) % pool.length];
    s.eventHist.push(ev.id);
    if (s.eventHist.length > 14) s.eventHist.shift();
    s.pendingEvent = { event: true, id: ev.id };
    s.stats.events++;
  }

  function getEvent(s) {
    if (!s.pendingEvent || !s.pendingEvent.event) return null;
    return CONTENT().EVENTS.find(e => e.id === s.pendingEvent.id) || null;
  }

  function applyEvent(s, optionIndex) {
    const pe = s.pendingEvent;
    if (!pe) return null;
    let ev = null;
    if (pe.event) ev = CONTENT().EVENTS.find(e => e.id === pe.id);
    if (!ev) { s.pendingEvent = null; return null; }
    const opt = ev.options[optionIndex] || ev.options[0];
    const before = { money: s.money, rep: s.rep };
    applyEffect(s, opt.eff);

    // 特殊事件
    if (ev.special === 'flycheck') {
      s.stats.flychecks++;
      const passChance = s.comp / 100;
      if (optionIndex === 0) { // 自查
        s.comp = clamp(s.comp + 4, 0, 99);
        if (rnd(s) < passChance + 0.2) { s.rep += 2; s.stats.passed++; ev.result = '飞检零问题。秦岚在总结会上只说了一句：「继续保持。」'; }
        else { s.money -= 30; ev.result = '仍被查出 3 个问题，扣款 30 万。但态度分保住了。'; }
      } else if (optionIndex === 1) {
        if (rnd(s) < passChance) { s.rep += 1; s.stats.passed++; ev.result = '飞检通过，没有大问题。高见长出一口气。'; }
        else { s.money -= 80; s.comp -= 10; s.rep -= 3; ev.result = '查出分解住院与超标准收费，扣款 80 万，全市通报。'; }
      } else {
        s.comp -= 12; s.rep -= 2;
        if (rnd(s) < 0.35) { s.money -= 60; s.comp -= 8; ev.result = '「协调」的人被举报了。事情比原来更大。'; }
        else ev.result = '事情暂时压住了。但你不知道它什么时候会回来。';
      }
    }

    // 概率风险
    if (opt.eff && opt.eff.risk && rnd(s) < opt.eff.risk) {
      s.money -= 40; s.rep -= 3; s.comp -= 3;
      ev.result = (ev.result ? ev.result + ' ' : '') + '后续还是出了问题，损失 40 万。';
    }

    s.pendingEvent = null;
    s.log.unshift({ w: s.week, t: ev.tag, d: opt.label });
    if (s.log.length > 60) s.log.length = 60;
    return { event: ev, option: opt, before, after: { money: s.money, rep: s.rep } };
  }

  function applyEffect(s, eff) {
    if (!eff) return;
    if (eff.money) s.money += eff.money;
    if (eff.rep) s.rep = clamp(s.rep + eff.rep, 0, 99);
    if (eff.staff) s.staffSat = clamp(s.staffSat + eff.staff, 0, 99);
    if (eff.pat) s.patSat = clamp(s.patSat + eff.pat, 0, 99);
    if (eff.comp) s.comp = clamp(s.comp + eff.comp, 0, 99);
    if (eff.ddd) s.ddd = clamp(s.ddd + eff.ddd, 20, 70);
    if (eff.four) s.four = clamp(s.four + eff.four, 0, 60);
    if (eff.cmi) s.cmi = clamp(s.cmi + eff.cmi, 0.4, 2.8);
    if (eff.ins) s.insuranceUsed += eff.ins;
    if (eff.beds) s.beds += eff.beds;
    if (eff.docs) {
      s.docs = Math.max(50, s.docs + eff.docs);
      const cands = DATA().DEPTS.filter(d => d.cat !== '平台');
      if (cands.length) {
        const d = cands[Math.floor(Math.random() * cands.length)];
        if (s.depts[d.id]) s.depts[d.id].docs += eff.docs;
      }
    }
    if (eff.experts) s.extraExperts = (s.extraExperts || 0) + eff.experts;
    if (eff.robotKit) s.flags.robot = 1;
    if (eff.nurses) s.nurses = Math.max(50, s.nurses + eff.nurses);
    if (eff.alos) s.alos = clamp(s.alos + eff.alos, 3, 18);
    if (eff.daycase) s.flags.daycase = 1;
    if (eff.collect) s.flags.collect = 1;
    if (eff.material) s.flags.material = 1;
    if (eff.deptLevel) {
      const cands = DATA().DEPTS.filter(d => d.cat !== '平台' && (!eff.dept || d.id === eff.dept) && s.depts[d.id] && s.depts[d.id].level < 5);
      if (cands.length) {
        const d = cands[0];
        const st = s.depts[d.id];
        st.level += eff.deptLevel;
        const add = 4 + st.level * 2;
        st.docs += add;
        s.docs += add;
      }
    }
  }

  /* ---------- 病例 ---------- */
  function genCases(s) {
    s.cases = [];
    const pool = DATA().CASES.filter(c => !c.req || s.buildings[c.req] || (c.req === 'robot' && s.flags.robot));
    const used = {};
    for (let i = 0; i < 2; i++) {
      let idx = Math.floor(rnd(s) * pool.length) % pool.length;
      let guard = 0;
      while (used[idx] && guard++ < 20) idx = Math.floor(rnd(s) * pool.length) % pool.length;
      used[idx] = 1;
      const c = JSON.parse(JSON.stringify(pool[idx]));
      c.uid = 'c' + s.week + '_' + i;
      c.choice = null;
      s.cases.push(c);
    }
  }

  function resolveCase(s, uid, optIndex) {
    const c = s.cases.find(x => x.uid === uid);
    if (!c) return null;
    c.choice = optIndex;
    return { case: c, option: c.options[optIndex] };
  }

  /* ---------- 操作 ---------- */
  const DEPT_UPGRADE = [0, 400, 1000, 2000, 3200];
  function upgradeDept(s, id) {
    const st = s.depts[id];
    if (!st || st.level >= 5) return { ok: false, msg: '已满级' };
    const cost = DEPT_UPGRADE[st.level];
    if (s.money < cost) return { ok: false, msg: '资金不足' };
    s.money -= cost;
    st.level++;
    st.tech = Math.min(6, (st.tech || 0) + 1);
    const add = 4 + st.level * 2;
    st.docs += add;
    s.docs += add;
    s.rep = clamp(s.rep + 0.8, 0, 99);
    return { ok: true, msg: '升级完成 · 技术等级 +1' };
  }

  function buildBuilding(s, id) {
    const b = DATA().BUILDINGS.find(x => x.id === id);
    if (!b || b.fixed) return { ok: false, msg: '不可建造' };
    if (s.buildings[id]) return { ok: false, msg: '已建成' };
    if (s.flags.bedBan && ['maternal', 'rehab', 'cancer'].includes(id)) {
      return { ok: false, msg: '国考连续 C，新增床位暂停审批' };
    }
    const REQ = {
      research: { ok: st => st.research && st.research.score >= 10, msg: '科研分需达 10' },
      international: { ok: st => st.rep >= 62, msg: '声誉需达 62' },
      robot: { ok: st => st.four >= 12.8, msg: '四级手术占比需达 12.8%' },
      maternal: { ok: st => st.patSat >= 68, msg: '患者满意度需达 68' },
      cancer: { ok: st => st.cmi >= 0.92, msg: 'CMI 需达 0.92' },
      rehab: { ok: st => st.alos <= 9, msg: '平均住院日需 ≤ 9 天' },
      daycare: { ok: st => st.alos <= 9.2, msg: '平均住院日需 ≤ 9.2 天' },
      crc: { ok: st => ((st.research && st.research.score) || 0) >= 25, msg: '科研分需达 25' },
      helipad: { ok: st => st.rep >= 70, msg: '声誉需达 70' }
    };
    const req = REQ[id];
    if (req && !req.ok(s)) return { ok: false, msg: '审批未通过：' + req.msg };
    let price = b.cost;
    if (id === 'robot' && s.flags.robot) price = 1800;
    if (s.money < price) return { ok: false, msg: '资金不足' };
    s.money -= price;
    s.buildings[id] = s.week;
    if (id === 'maternal') { s.beds += 120; s.depts.obgyn.beds += 80; }
    if (id === 'rehab') { s.beds += 60; s.depts.rehab.beds += 40; }
    if (id === 'cancer') { s.beds += 40; s.depts.onco.beds += 30; }
    if (id === 'research') s.flags.research = 1;
    if (id === 'international') s.flags.international = 1;
    s.rep = clamp(s.rep + 1.5, 0, 99);
    return { ok: true, msg: '已开工并投入使用' };
  }

  function hire(s, kind, n, deptId) {
    let unit;
    if (kind === 'doc') unit = n >= 10 ? 18 : n >= 5 ? 19 : 20;
    else if (kind === 'nurse') unit = n >= 20 ? 8 : n >= 10 ? 8.5 : 9;
    else if (kind === 'tech') unit = n >= 10 ? 9 : n >= 5 ? 10 : 11;
    else unit = n >= 10 ? 7 : n >= 5 ? 8 : 9;
    const total = Math.round(unit * n);
    if (s.money < total) return { ok: false, msg: '资金不足' };
    s.money -= total;
    if (kind === 'doc') {
      s.docs += n;
      let target = deptId && s.depts[deptId] ? deptId : null;
      if (!target) {
        let worst = null, worstRatio = 9;
        DATA().DEPTS.forEach(d => {
          const st = s.depts[d.id];
          if (!st || d.cat === '平台') return;
          const r = st.docs / d.docs;
          if (r < worstRatio) { worstRatio = r; worst = d.id; }
        });
        target = worst;
      }
      if (target) s.depts[target].docs += n;
      const d = DATA().DEPTS.find(x => x.id === target);
      return { ok: true, msg: '招聘 ' + n + ' 名医生，分配到' + (d ? d.name : '临床科室') };
    }
    if (kind === 'tech') { s.tech += n; return { ok: true, msg: '招聘 ' + n + ' 名技师，医技检查产能提升' }; }
    if (kind === 'pharm') { s.pharm += n; return { ok: true, msg: '招聘 ' + n + ' 名药师，处方审核更严' }; }
    s.nurses += n;
    return { ok: true, msg: '招聘 ' + n + ' 名护士' };
  }

  function trainDept(s, id) {
    const d = DATA().DEPTS.find(x => x.id === id);
    const st = s.depts[id];
    if (!d || !st) return { ok: false };
    const lv = (st.tech || 0) + 1;
    if (lv > 6) return { ok: false, msg: '技术已到顶' };
    if (lv === 6 && !s.buildings.robot && !s.flags.robot) {
      return { ok: false, msg: '第 6 级是机器人辅助手术，需要先引进手术机器人或建成数智手术中心' };
    }
    const cost = 260 + st.level * 100 + (st.tech || 0) * 80;
    if (s.money < cost) return { ok: false, msg: '资金不足' };
    s.money -= cost;
    st.tech = lv;
    s.rep = clamp(s.rep + 2, 0, 99);
    s.comp = clamp(s.comp + 1, 0, 99);
    st.docs += 3; s.docs += 3;
    const name = lv >= 6 ? '机器人辅助手术' : d.next;
    return { ok: true, msg: '引进技术：' + name + '（技术等级 ' + lv + '/6）' };
  }

  function antibioticCampaign(s) {
    if (s.money < 20) return { ok: false, msg: '资金不足' };
    s.money -= 20;
    s.flags.antibiotic = 4;
    s.comp = clamp(s.comp + 2, 0, 99);
    return { ok: true, msg: '抗菌药物专项治理启动（4 周）' };
  }

  function collectProcurement(s) {
    if (s.flags.collect) return { ok: false, msg: '已在执行集采' };
    s.flags.collect = 1;
    s.patSat = clamp(s.patSat - 3, 0, 99);
    s.rep = clamp(s.rep - 1, 0, 99);
    s.comp = clamp(s.comp + 2, 0, 99);
    return { ok: true, msg: '集采落地：药占比降至 23.5%，但患者信任与口碑要慢慢还' };
  }

  function materialControl(s) {
    if (!s.flags.collect) return { ok: false, msg: '需要先落地集采' };
    if (s.flags.material) return { ok: false, msg: '已在控耗材' };
    s.flags.material = 1;
    s.staffSat = clamp(s.staffSat - 4, 0, 99);
    s.comp = clamp(s.comp + 2, 0, 99);
    return { ok: true, msg: '耗材整治启动：耗占比降至 12.5%，外科医生有意见' };
  }

  function raiseSalary(s) {
    const lv = (s.flags.salaryRaise || 0) + 1;
    if (lv > 4) return { ok: false, msg: '已到上限' };
    s.flags.salaryRaise = lv;
    s.staffSat = clamp(s.staffSat + 6, 0, 99);
    return { ok: true, msg: `绩效总量上调 ${lv * 5}%` };
  }

  function fire(s, kind, n, deptId) {
    if (kind === 'doc') {
      if (s.docs - n < 100) return { ok: false, msg: '全院医生不能少于 100 人' };
      let target = deptId && s.depts[deptId] ? deptId : null;
      if (target) {
        if (s.depts[target].docs - n < 2) return { ok: false, msg: '该科室医生不能少于 2 人' };
      } else {
        let most = -1;
        DATA().DEPTS.forEach(d => {
          const st = s.depts[d.id];
          if (!st || d.cat === '平台') return;
          if (st.docs > most) { most = st.docs; target = d.id; }
        });
      }
      s.docs -= n;
      if (target) s.depts[target].docs = Math.max(2, s.depts[target].docs - n);
      s.staffSat = clamp(s.staffSat - 4, 20, 99);
      s.stats.fired = (s.stats.fired || 0) + n;
      return { ok: true, msg: '解聘 ' + n + ' 名医生，员工满意度下降' };
    }
    if (kind === 'nurse') {
      if (s.nurses - n < 300) return { ok: false, msg: '护士不能少于 300 人' };
      s.nurses -= n;
      s.staffSat = clamp(s.staffSat - 4, 20, 99);
      return { ok: true, msg: '解聘 ' + n + ' 名护士，员工满意度下降' };
    }
    if (kind === 'tech') {
      if (s.tech - n < 40) return { ok: false, msg: '技师不能少于 40 人' };
      s.tech -= n;
      s.staffSat = clamp(s.staffSat - 3, 20, 99);
      return { ok: true, msg: '解聘 ' + n + ' 名技师' };
    }
    if (kind === 'pharm') {
      if (s.pharm - n < 20) return { ok: false, msg: '药师不能少于 20 人' };
      s.pharm -= n;
      s.staffSat = clamp(s.staffSat - 3, 20, 99);
      return { ok: true, msg: '解聘 ' + n + ' 名药师' };
    }
    return { ok: false, msg: '未知类型' };
  }

  function lowerSalary(s) {
    const lv = s.flags.salaryRaise || 0;
    if (lv <= 0) return { ok: false, msg: '绩效已经是最低档' };
    s.flags.salaryRaise = lv - 1;
    s.staffSat = clamp(s.staffSat - 8, 20, 99);
    s.stats.salaryDown = 1;
    return { ok: true, msg: '绩效总量下调到 ' + (lv - 1) * 5 + '%' };
  }

  function toggleFocus(s, id) {
    const st = s.depts[id];
    if (!st) return { ok: false };
    if (!st.focus) {
      const n = Object.keys(s.depts).filter(k => s.depts[k] && s.depts[k].focus).length;
      if (n >= 3) return { ok: false, msg: '最多同时设 3 个重点发展科室' };
    }
    st.focus = st.focus ? 0 : 1;
    return { ok: true, msg: st.focus ? '已设为重点发展（其它科室产出 -2%）' : '已取消重点发展' };
  }

  /* ---------- 结局 ---------- */
  function checkOver(s) {
    if (s.over) return;
    if (s.money < -2000) s.over = { type: 'bankrupt', title: '资金链断裂', text: '工资发不出来了。卫健委工作组进驻，医院进入托管程序。\n\n三个月后，医院被并入申州市中心医院，门口换了块牌子：「申州市中心医院（西院区）」。老周在朋友圈转了这条新闻，配文「早说了」——他确实在第一次院务会上提过这个预算缺口，只是当时大家都觉得，还能再撑撑。' };
    else if (s.comp < 20) s.over = { type: 'insurance', title: '医保协议中止', text: '因严重违规，医保经办机构中止服务协议。门诊量断崖式下跌。\n\n半年后，门诊楼三层以上全部关闭。导医台只剩一个人，原来排到楼梯口的队伍，现在连个影子都没有。' };
    else if (s.rep < 25) s.over = { type: 'reputation', title: '信任崩塌', text: '投诉、纠纷、舆情接连不断。你被免职的那天，门口没有一个人送。\n\n新院长上任第一件事，是把大厅那块「厚德精医」的匾摘下来，重新刷了一遍。' };
    else if (s.week > 156 && !s.flags.endless) {
      const g = s.gradeScore;
      // A++ 优先走段位结局，不让特殊结局盖掉顶级评价
      if (g < 85) {
        const PRIO = ['iron','academic','empire','beloved','employer','hub','rich'];
        const hit = (CONTENT().ENDINGS || []).slice().sort((a, b) => PRIO.indexOf(a.id) - PRIO.indexOf(b.id)).find(e => e.cond(s));
        if (hit) {
          const txt = typeof hit.text === 'function' ? hit.text(s) : hit.text;
          s.over = { type: 'finish', title: hit.title, text: txt };
          return;
        }
      }
      let tail;
      if (g >= 85) tail = '交接那天，市卫健委把「全市公立医院高质量发展示范单位」的牌子钉在了门诊大厅。三年，国考从 C 走到 A++——四级手术、CMI、患者满意度，每一项都写在述职报告的第三页。\n\n新院长是隔壁中心医院调来的，见面第一句话：「这摊子我可不敢乱动。」\n\n老周在食堂碰到你，难得没抱怨，只说：「今天的红烧肉，终于不柴了。」';
      else if (g >= 80) tail = '三年后，申州市第一人民医院在省里的排名从第 18 位挪到了第 9 位。国考 A+，不算顶尖，但在省内拿得出手。\n\n你走那天，人事科的小姑娘抱着纸箱送你到楼下，说：「院长，您下次回来，食堂应该还是那几样。」\n\n你笑了笑，没告诉她，你其实挺想念那碗面。';
      else if (g >= 74) tail = '国考 A，比三年前高了一档。床位使用率、四级手术、CMI 都往上走了一点，财务没崩，人也没跑。\n\n交接材料写了 40 页，最后一句是：「建议下一任继续推进学科建设。」\n\n你后来听说，新院长上任第一个月就砍掉了两个在建项目。你没什么反应，只是把材料从电脑里删了。';
      else if (g >= 67) tail = '国考 ' + s.grade + '。三年的账算下来，医院没退步，也没怎么进步。该有的都有，该缺的还缺。\n\n老院长在退休群里发了条消息：「小同志辛苦了，这摊子不好接。」\n\n你回了个「应该的」，然后发现群里 30 个人，只有他一个人说话。';
      else tail = '国考 ' + s.grade + '。三年任期结束，医院的数字和当初几乎一样——病床还是那些病床，人还是那些人，问题还是那些问题。\n\n交接会上，主持的副主任念完你的述职，抬头问：「就这些？」\n\n你说：「就这些。」\n\n散会时，走廊里的灯坏了一盏，没人报修。';
      const lead = g >= 85 ? '你交出了这家医院。' : '你交出了这家医院。它比三年前好了一点，也可能没有。';
      s.over = { type: 'finish', title: '三年任期结束', text: lead + '\n\n' + tail };
    }
  }

  /* ---------- 成就 ---------- */
  function checkAchievements(s) {
    const A = CONTENT().ACHIEVEMENTS;
    const has = id => s.achievements.indexOf(id) >= 0;
    const fresh = [];
    const add = id => { if (!has(id)) { s.achievements.push(id); fresh.push(id); } };
    if ((s.stats.cases || 0) > 0) add('first_case');
    if (s.four >= 15) add('four_15');
    if (s.four >= 20) add('four_20');
    if (s.ddd <= 40) add('ddd_40');
    if (s.ddd <= 35) add('ddd_35');
    if (s.margin >= 0) add('margin_0');
    if (s.money >= 5000) add('money_5000');
    if (s.rep >= 80) add('rep_80');
    if (s.staffSat >= 75) add('staff_75');
    if (s.patSat >= 90) add('pat_90');
    if (s.comp >= 90) add('comp_90');
    if (s.gradeScore >= 60) add('grade_b');
    if (s.gradeScore >= 74) add('grade_a');
    if (s.stats.passed > 0) add('fly_pass');
    if (s.buildings.research) add('research');
    if (s.buildings.maternal) add('maternal');
    if (s.buildings.robot || s.flags.robot) add('robot');
    if (s.week >= 52) add('week_52');
    if (s.week >= 104) add('week_104');
    if (s.week >= 156) add('week_156');
    if (s.debt <= 0) add('zero_debt');
    if (s.money <= -2000) add('bankrupt');
    if (s.comp < 20) add('insurance_fail');
    if (s.rep < 25) add('rep_20');
    if (s.docs < 150) add('docs_150');
    if (s.gradeScore >= 85) add('grade_aplus');
    if (['research', 'maternal', 'cancer', 'rehab', 'international', 'robot'].every(id => s.buildings[id])) add('all_buildings');
    if (s.group && s.group.tier >= 3) add('group3');
    if (Object.keys(s.spec || {}).length >= 5) add('specialty_5');
    if (((s.research && s.research.score) || 0) >= 100) add('research_100');
    if (s.stats.robotSurgery) add('robot_surgery');
    if (s.stats.fired) add('fire');
    if (s.stats.salaryDown) add('salary_down');
    (CONTENT().ENDINGS || []).forEach(e => { if (e.cond(s)) add('end_' + e.id); });
    return fresh;
  }


  /* ---------- 人才抽卡（V2） ---------- */
  function leaderSlotsUsed(s) {
    return (s.leaders || []).reduce((a, l) => {
      const t = CONTENT().TALENTS.find(x => x.tier === l.tier);
      return a + (t ? t.slots : 0);
    }, 0);
  }
  function leaderResearchBonus(s) {
    return (s.leaders || []).reduce((a, l) => {
      const t = CONTENT().TALENTS.find(x => x.tier === l.tier);
      return a + (t ? t.research : 0);
    }, 0);
  }
  function leaderCmiBonus(s) {
    return (s.leaders || []).reduce((a, l) => {
      const t = CONTENT().TALENTS.find(x => x.tier === l.tier);
      return a + (t ? t.cmi : 0);
    }, 0);
  }
  function drawTalent(s) {
    const list = CONTENT().TALENTS.filter(t => t.tier !== 'none');
    const total = list.reduce((a, t) => a + t.weight, 0) + 10;
    let r = rnd(s) * total, acc = 0;
    for (const t of list) { acc += t.weight; if (r < acc) return t; }
    return CONTENT().TALENTS.find(t => t.tier === 'none');
  }
  function recruitTalent(s, tier) {
    const t = CONTENT().TALENTS.find(x => x.tier === tier);
    if (!t || tier === 'none') return { ok: false, msg: '这轮没有合适的人选' };
    if (s.money < t.cost) return { ok: false, msg: '资金不足，需要 ' + t.cost + ' 万' };
    if (expertFree(s) < t.slots) return { ok: false, msg: '专家池不够：引进需占 ' + t.slots + ' 名，当前空闲 ' + expertFree(s) };
    s.money -= t.cost;
    s.leaders = s.leaders || [];
    s.leaders.push({ tier: t.tier, week: s.week });
    if (t.deptUp) {
      let best = null, bs = -1;
      Object.keys(s.depts).forEach(id => { const d = DATA().DEPTS.find(x => x.id === id); if (!d || d.cat === '平台') return; if (s.depts[id].level >= 5) return; const sc = d.rev; if (sc > bs) { bs = sc; best = id; } });
      if (best) { s.depts[best].level += 1; s.depts[best].docs += 6; s.docs += 6; }
    }
    return { ok: true, msg: '引进 ' + t.name + '：' + t.desc, talent: t };
  }

  /* ---------- 贷款（V2） ---------- */
  const BASE_DEBT = 30600;
  function loanLimit(s) {
    const bld = Object.keys(s.buildings || {}).filter(k => ['research','maternal','cancer','rehab','international','robot'].includes(k)).length;
    return Math.round(5000 + (s.rep || 60) * 50 + bld * 600);
  }
  function loanUsed(s) { return Math.max(0, (s.debt || 0) - BASE_DEBT); }
  function loanRate(s) {
    let r = 0.08;
    if (s.rep >= 80) r -= 0.02;
    if (s.comp >= 80) r -= 0.01;
    return Math.max(0.05, r);
  }
  function takeLoan(s, amount) {
    const avail = loanLimit(s) - loanUsed(s);
    if (amount > avail) return { ok: false, msg: '额度不足：最多还能借 ' + Math.round(avail) + ' 万' };
    if (amount <= 0) return { ok: false, msg: '金额无效' };
    s.debt = (s.debt || 0) + amount;
    s.money += amount;
    return { ok: true, msg: '借款 ' + Math.round(amount) + ' 万，当前负债 ' + Math.round(s.debt) + ' 万' };
  }
  function repayLoan(s, amount) {
    if (amount <= 0) return { ok: false, msg: '金额无效' };
    const used = loanUsed(s);
    if (used <= 0) return { ok: false, msg: '没有可还的贷款' };
    const pay = Math.min(amount, used);
    if (s.money < pay) return { ok: false, msg: '资金不足' };
    s.money -= pay;
    s.debt -= pay;
    return { ok: true, msg: '还款 ' + Math.round(pay) + ' 万，剩余负债 ' + Math.round(s.debt) + ' 万' };
  }
  function weeklyInterest(s) {
    return Math.round(loanUsed(s) * loanRate(s) / 52);
  }

  /* ---------- 设备系统（V2） ---------- */
  function equipmentBonus(s, deptId) {
    return (s.equips || []).reduce((a, id) => {
      const e = CONTENT().EQUIPMENT.find(x => x.id === id);
      return a + (e && e.dept === deptId ? e.bonus : 0);
    }, 0);
  }
  function buyEquipment(s, id) {
    const e = CONTENT().EQUIPMENT.find(x => x.id === id);
    if (!e) return { ok: false, msg: '无效设备' };
    if ((s.equips || []).includes(id)) return { ok: false, msg: '已购置' };
    if (s.money < e.cost) return { ok: false, msg: '资金不足，需要 ' + e.cost + ' 万' };
    s.money -= e.cost;
    s.equips = s.equips || [];
    s.equips.push(id);
    s.equipWeek = s.equipWeek || {};
    s.equipWeek[id] = s.week;
    return { ok: true, msg: '购置 ' + e.name + '：' + e.desc };
  }
  function equipmentUpkeep(s) {
    return (s.equips || []).reduce((a, id) => {
      const e = CONTENT().EQUIPMENT.find(x => x.id === id);
      return a + (e ? e.upkeep : 0);
    }, 0);
  }

  /* ---------- 楼宇扩建（V2） ---------- */
  function buildingLevel(s, id) {
    if (s.buildingLv && s.buildingLv[id]) return s.buildingLv[id];
    return s.buildings && s.buildings[id] ? 1 : 0;
  }
  function upgradeBuilding(s, id) {
    const b = DATA().BUILDINGS.find(x => x.id === id);
    if (!b || b.fixed) return { ok: false, msg: '不可扩建' };
    if (!s.buildings || !s.buildings[id]) return { ok: false, msg: '还没建成' };
    const lv = buildingLevel(s, id);
    if (lv >= 3) return { ok: false, msg: '已经满级（3 级）' };
    const cost = Math.round(b.cost * 0.6 * lv);
    if (s.money < cost) return { ok: false, msg: '资金不足，需要 ' + cost + ' 万' };
    s.money -= cost;
    s.buildingLv = s.buildingLv || {};
    s.buildingLv[id] = lv + 1;
    return { ok: true, msg: b.name + ' 扩建到 ' + (lv + 1) + ' 级，产出提升' };
  }

  /* ---------- 院区扩张（V2） ---------- */
  function campusCount(s) { return 1 + (s.campuses || []).length; }
  function campusCost(s) { return 8000 + (s.campuses || []).length * 4000; }
  function newCampus(s, site) {
    if (s.rep < 75) return { ok: false, msg: '声誉不足：新建院区需要声誉 75 以上' };
    const bld = Object.keys(s.buildings || {}).filter(k => ['research','maternal','cancer','rehab','international','robot'].includes(k)).length;
    if (bld < 2) return { ok: false, msg: '需要至少 2 座新楼' };
    const urban = site !== 'suburb';
    const cost = urban ? 12000 : 6000;
    if (s.money < cost) return { ok: false, msg: '资金不足，需要 ' + cost + ' 万' };
    s.money -= cost;
    s.campuses = s.campuses || [];
    s.campuses.push({ week: s.week, site: urban ? 'urban' : 'suburb', name: (urban ? '城区' : '郊区') + '第 ' + (s.campuses.length + 2) + ' 院区' });
    s.beds += urban ? 400 : 300;
    return { ok: true, msg: (urban ? '城区' : '郊区') + '新院区启用：床位 +' + (urban ? 400 : 300) + '，产出 +' + (urban ? 25 : 12) + '%' };
  }
  function campusBonus(s) { return (s.campuses || []).reduce((a, c) => a + (c.site === 'suburb' ? 0.12 : 0.25), 0); }
  function campusUpkeep(s) { return (campusCount(s) - 1) * 150; }

  /* ---------- 医保谈判（V2） ---------- */
  function negotiateInsurance(s, spend) {
    if (s.week < 20) return { ok: false, msg: '太早了，医保局还没进入年度调整窗口' };
    if (s.money < spend) return { ok: false, msg: '资金不足' };
    if (spend < 200) return { ok: false, msg: '低于 200 万的投入没有意义' };
    if (s._insNegoWeek && s.week - s._insNegoWeek < 26) return { ok: false, msg: '距离上次谈判不足 26 周' };
    s.money -= spend;
    s._insNegoWeek = s.week;
    const roll = rnd(s);
    if (roll < 0.55) {
      const gain = Math.round(spend * (2.2 + roll * 1.6));
      s.insuranceBudget += gain;
      return { ok: true, msg: '谈判成功：医保总额度 +' + gain + ' 万' };
    }
    s.comp -= 3;
    return { ok: false, msg: '谈判失败：被认定为不当公关，合规 -3' };
  }

  /* ---------- 资产出售（V2） ---------- */
  function sellEquipment(s, id) {
    const e = CONTENT().EQUIPMENT.find(x => x.id === id);
    if (!e || !(s.equips || []).includes(id)) return { ok: false, msg: '没有该设备' };
    const price = equipmentValue(s, id);
    s.money += price;
    s.equips = s.equips.filter(x => x !== id);
    return { ok: true, msg: '卖出 ' + e.name + '，回笼 ' + price + ' 万' };
  }
  function sellBuilding(s, id) {
    const b = DATA().BUILDINGS.find(x => x.id === id);
    if (!b || !s.buildings[id]) return { ok: false, msg: '没有该楼' };
    if (b.fixed) return { ok: false, msg: '基础楼宇不可出售' };
    const price = Math.round(b.cost * 0.6);
    s.money += price;
    delete s.buildings[id];
    if (s.buildingLv) delete s.buildingLv[id];
    return { ok: true, msg: '卖出 ' + b.name + '，回笼 ' + price + ' 万' };
  }
  function sellCampus(s) {
    if (!s.campuses || !s.campuses.length) return { ok: false, msg: '只有一个院区，不能卖' };
    const price = 4000;
    s.money += price;
    s.campuses.pop();
    s.beds = Math.max(300, s.beds - 400);
    return { ok: true, msg: '转让一个院区，回笼 ' + price + ' 万' };
  }

  /* ---------- 医院排行（V2） ---------- */
  const RIVALS = [
    { name: '申州市中心医院', base: 88, trend: 1 },
    { name: '申州市第二人民医院', base: 72, trend: 1 },
    { name: '申州市人民医院', base: 70, trend: 0 },
    { name: '申州市中医院', base: 66, trend: -1 },
    { name: '申州市妇幼保健院', base: 62, trend: 0 },
    { name: '申州市区人民医院', base: 58, trend: 1 },
    { name: '申州市骨科医院', base: 54, trend: -1 }
  ];
  function myPower(s) {
    const bld = Object.keys(s.buildings || {}).filter(k => ['research','maternal','cancer','rehab','international','robot'].includes(k)).length;
    const lv3 = Object.values(s.depts || {}).filter(d => d.level >= 3).length;
    return Math.round(s.gradeScore * 0.55 + s.rep * 0.25 + Math.log10(Math.max(1000, s.money)) * 8 + bld * 2 + lv3 * 1.5 + campusCount(s) * 4);
  }
  function cityRanking(s) {
    const weekF = s.week / 52;
    const list = RIVALS.map((r, idx) => ({ name: r.name, power: Math.round(r.base + r.trend * weekF * 0.8 + (r.base > 80 ? weekF * 1.2 : 0)), rivalIdx: idx, me: false }));
    list.push({ name: '申州市第一人民医院（你）', power: myPower(s), me: true });
    list.sort((a, b) => b.power - a.power);
    return list;
  }
  function myRank(s) {
    const list = cityRanking(s);
    return list.findIndex(x => x.me) + 1;
  }

  /* ---------- 兼并 / 企业合作 / 医产融合（V2） ---------- */
  function acquireHospital(s, idx) {
    const r = RIVALS[idx];
    if (!r) return { ok: false, msg: '无效目标' };
    const cost = Math.round(r.base * 65);
    if (s.money < cost) return { ok: false, msg: '资金不足，收购 ' + r.name + ' 需要 ' + cost + ' 万' };
    if (s.rep < 70) return { ok: false, msg: '声誉不足：兼并需要声誉 70 以上' };
    if ((s.acquired || []).includes(r.name)) return { ok: false, msg: '已经兼并过' };
    s.money -= cost;
    s.beds += 200;
    s.rep += 3;
    s.acquired = s.acquired || [];
    s.acquired.push(r.name);
    s.acquireBonus = (s.acquireBonus || 0) + 0.06;
    return { ok: true, msg: '兼并 ' + r.name + '：床位 +200，声誉 +3，全院产出 +6%' };
  }
  function corporateDeal(s) {
    if (s._corpWeek && s.week - s._corpWeek < 8) return { ok: false, msg: '距离上次企业谈判不足 8 周' };
    s._corpWeek = s.week;
    const roll = rnd(s);
    if (roll < 0.5) {
      const gain = 200 + Math.round(rnd(s) * 300);
      s.money += gain;
      return { ok: true, msg: '药企赞助谈成：+ ' + gain + ' 万（合规 +1）', comp: 1 };
    } else if (roll < 0.8) {
      s.research.score = Math.min(120, (s.research.score || 0) + 8);
      return { ok: true, msg: '器械商合作研究：科研分 +8' };
    }
    s.comp -= 2;
    return { ok: false, msg: '企业附加条件被认定为不当，合规 -2' };
  }
  function industryFusion(s) {
    if (s.industryFusion) return { ok: false, msg: '已经建成' };
    if (s.money < 4000) return { ok: false, msg: '需要 4000 万' };
    if (s.rep < 80) return { ok: false, msg: '声誉需达 80' };
    if (((s.research && s.research.score) || 0) < 60) return { ok: false, msg: '科研分需达 60' };
    s.money -= 4000;
    s.industryFusion = true;
    s.research.score = Math.min(120, (s.research.score || 0) + 40);
    return { ok: true, msg: '医产融合中心建成：科研 +40，之后每周科研额外增长' };
  }

  /* ---------- 领军人才：需求 / 流失 / 培养（V2） ---------- */
  function leaderNeed(s, tier) {
    if (tier === 'academician') return { label: '实验室（科研楼）+ 科研分 ≥ 80', ok: !!s.buildings.research && ((s.research && s.research.score) || 0) >= 80 };
    if (tier === 'jieqing') return { label: '专家池总量 ≥ 30', ok: expertTotal(s) >= 30 };
    if (tier === 'changjiang') return { label: '科室等级总和 ≥ 32', ok: Object.values(s.depts || {}).reduce((a, d) => a + d.level, 0) >= 32 };
    if (tier === 'youqing') return { label: '床位 ≥ 1500', ok: s.beds >= 1500 };
    return { label: '—', ok: true };
  }
  function leaderLoseRoll(s) {
    const lost = [];
    (s.leaders || []).forEach(l => {
      const need = leaderNeed(s, l.tier);
      if (!need.ok && rnd(s) < 0.3) lost.push(l);
    });
    if (lost.length) {
      s.leaders = (s.leaders || []).filter(l => !lost.includes(l));
      s.rep = Math.max(0, s.rep - 3 * lost.length);
    }
    return lost.map(l => {
      const t = CONTENT().TALENTS.find(x => x.tier === l.tier);
      return t ? t.name : l.tier;
    });
  }
  function trainLeader(s, idx) {
    const l = (s.leaders || [])[idx];
    if (!l) return { ok: false, msg: '没有这个人' };
    if (l.tier === 'academician') return { ok: false, msg: '院士不需要再培养了' };
    if (l.training) return { ok: false, msg: '已经在进修' };
    if (s.money < 200) return { ok: false, msg: '进修需要 200 万' };
    s.money -= 200;
    l.training = s.week + 52;
    return { ok: true, msg: '送去进修：一年后有机会晋升一级（期间不占额外名额）' };
  }

  /* ---------- 设备：利用率 / 折旧 / 竞争（V2） ---------- */
  function equipmentUtil(s, id) {
    const e = CONTENT().EQUIPMENT.find(x => x.id === id);
    if (!e) return 0;
    const d = DATA().DEPTS.find(x => x.id === e.dept);
    if (!d) return 0;
    const t = deptOutput(s, d);
    const capacity = e.cost * 0.07;
    return Math.max(20, Math.min(100, Math.round(t.rev / Math.max(1, capacity) * 100)));
  }
  function equipmentValue(s, id) {
    const e = CONTENT().EQUIPMENT.find(x => x.id === id);
    if (!e) return 0;
    const bought = (s.equipWeek && s.equipWeek[id]) || s.week;
    const years = Math.max(0, (s.week - bought) / 52);
    return Math.round(e.cost * Math.max(0.3, 1 - years * 0.12));
  }
  function equipmentFault(s) {
    const faults = [];
    (s.equips || []).forEach(id => {
      if (rnd(s) < 0.08) faults.push(id);
    });
    return faults;
  }
  function cityCompetition(s) {
    const leader = cityRanking(s)[0];
    if (leader && !leader.me && leader.power >= 95) return 0.05;
    return 0;
  }

  /* ---------- 企业合作深挖（V2） ---------- */
  function toggleCommercial(s) {
    if (s.commercial) { s.commercial = false; return { ok: true, msg: '特需部关闭，恢复普通门诊' }; }
    if (s.rep < 85) return { ok: false, msg: '声誉需达 85' };
    if (s.patSat < 90) return { ok: false, msg: '患者满意度需达 90（特需部对服务要求更高）' };
    s.commercial = true;
    return { ok: true, msg: '特需部开诊：服务收入占比上升，但患者满意度压力大' };
  }
  function bindingEquipment(s, id) {
    const e = CONTENT().EQUIPMENT.find(x => x.id === id);
    if (!e) return { ok: false, msg: '无效设备' };
    if ((s.equips || []).includes(id)) return { ok: false, msg: '已有该设备' };
    s.equips = s.equips || [];
    s.equips.push(id);
    s.binding = s.binding || {};
    s.binding[id] = s.week;
    return { ok: true, msg: '器械商免费投放 ' + e.name + '，但每周绑耗材成本 5 万' };
  }
  function bindingCost(s) {
    return Object.keys(s.binding || {}).length * 5;
  }

  /* ---------- 竞争：病人分流 / 对手行为（V2） ---------- */
  function patientFlow(s) {
    const rank = myRank(s);
    const base = 1 - (rank - 1) * 0.02;
    const repAdj = (s.rep - 60) * 0.003;
    return Math.max(0.7, Math.min(1.2, base + repAdj));
  }
  function rivalAction(s) {
    if (s._rivalWeek && s.week - s._rivalWeek < 13) return null;
    s._rivalWeek = s.week;
    const r = rnd(s);
    if (r < 0.35) return { kind: 'price', msg: '市中心医院降价抢病人：本月门诊量被分流 3%' };
    if (r < 0.65) return { kind: 'poach', msg: '市中心医院来挖人：一名骨干医生被高薪挖走' };
    return { kind: 'build', msg: '市中心医院扩建新院区：实力上升' };
  }

  /* ---------- 院区协同（V2） ---------- */
  function toggleSync(s) {
    if (s.syncExperts) { s.syncExperts = false; return { ok: true, msg: '停止专家下沉，专家回到总院' }; }
    if (expertFree(s) < 2) return { ok: false, msg: '专家池空闲不足 2 名' };
    s.syncExperts = true;
    return { ok: true, msg: '专家下沉：全资产出 +8%，占 2 名专家' };
  }
  function syncBonus(s) { return s.syncExperts ? 0.08 : 0; }

  /* ---------- 政策树前置（V2） ---------- */
  function policyUnlocked(s, id) {
    if (id === 'material') return !!s.flags.collect;
    if (id === 'daycase') return !!s.flags.material;
    return true;
  }

  function daycaseControl(s) {
    if (s.flags.daycase) return { ok: false, msg: '已推广' };
    if (!s.flags.material) return { ok: false, msg: '需要先整治高值耗材' };
    s.flags.daycase = 1;
    return { ok: true, msg: '日间手术推广：平均住院日每周 -0.08' };
  }

  /* ---------- 政府谈判（V2） ---------- */
  function govChance(s) {
    return Math.max(0.2, Math.min(0.8, 0.25 + (s.gradeScore - 50) / 80));
  }
  function govNegotiate(s, type) {
    if (s._govWeek && s.week - s._govWeek < 13) return { ok: false, msg: '距上次谈判不足 13 周' };
    s._govWeek = s.week;
    if (rnd(s) > govChance(s)) {
      s.rep = Math.max(0, s.rep - 2);
      return { ok: false, msg: '谈判失败：领导觉得你太急，声誉 -2' };
    }
    if (type === 'money') {
      const amt = Math.round(250 + Math.max(0, s.gradeScore - 50) * 12);
      s.money += amt;
      return { ok: true, msg: '财政专项补贴到账：+' + amt + ' 万' };
    }
    if (type === 'staff') {
      s.docs += 10;
      return { ok: true, msg: '争取到 10 个医生编制（卫健委专项）' };
    }
    if (type === 'equip') {
      const owned = s.equips || [];
      const free = CONTENT().EQUIPMENT.find(e => !owned.includes(e.id));
      if (!free) return { ok: true, msg: '设备额度批了，但你已经买齐了' };
      s.equips = s.equips || [];
      s.equips.push(free.id);
      s.equipWeek = s.equipWeek || {};
      s.equipWeek[free.id] = s.week;
      return { ok: true, msg: '设备配置许可获批：免费获得 ' + free.name };
    }
    return { ok: false, msg: '无效的谈判类型' };
  }
  /* ---------- 存档 ---------- */
  function serialize(s) {
    const copy = JSON.parse(JSON.stringify(s));
    copy.cases = (s.cases || []).map(c => ({ id: c.id, uid: c.uid, choice: c.choice }));
    copy.log = (s.log || []).slice(0, 12);
    copy.weekReport = null;
    copy.pendingEvent = s.pendingEvent || null;
    delete copy._snap;
    return JSON.stringify(copy);
  }
  function deserialize(str) {
    const s = JSON.parse(str);
    if (!s || !s.depts) throw new Error('存档格式不正确');
    if (!s.caseBonus) s.caseBonus = { cmi: 0, four: 0, sat: 0 };
    if (s.alliance != null && !s.group) s.group = { tier: Math.min(3, s.alliance) };
    if (!s.group) s.group = { tier: 0 };
    if (s.centers) delete s.centers;
    if (s.cases && s.cases.length && s.cases[0] && !s.cases[0].dx) {
      const pool = DATA().CASES;
      s.cases = s.cases.map(x => {
        const base = pool.find(c => c.id === x.id);
        if (!base) return null;
        const c = JSON.parse(JSON.stringify(base));
        c.uid = x.uid;
        c.choice = x.choice == null ? null : x.choice;
        return c;
      }).filter(Boolean);
    }
    return s;
  }
  function encode(s) {
    const json = serialize(s);
    const b64 = btoa(unescape(encodeURIComponent(json)));
    return 'HKPI1-' + b64;
  }
  function decode(code) {
    let c = (code || '').trim();
    if (c.indexOf('HKPI1-') === 0) c = c.slice(6);
    c = c.replace(/\s+/g, '');
    const json = decodeURIComponent(escape(atob(c)));
    return deserialize(json);
  }

  // 压缩存档码：gzip + base64，长度约为 HKPI1 的三分之一
  async function encodeShort(s) {
    const json = serialize(s);
    if (typeof CompressionStream === 'undefined') return encode(s);
    try {
      const cs = new CompressionStream('gzip');
      const stream = new Blob([json]).stream().pipeThrough(cs);
      const buf = await new Response(stream).arrayBuffer();
      const bytes = new Uint8Array(buf);
      let bin = '';
      for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
      return 'HKPI2-' + btoa(bin);
    } catch (e) { return encode(s); }
  }

  async function decodeAny(code) {
    let c = (code || '').trim();
    if (c.indexOf('HKPI2-') === 0) {
      const bin = atob(c.slice(6).replace(/\s+/g, ''));
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      const ds = new DecompressionStream('gzip');
      const stream = new Blob([bytes]).stream().pipeThrough(ds);
      const text = await new Response(stream).text();
      return deserialize(text);
    }
    return decode(c);
  }

  /* ---------- 汇总 ---------- */
  function snapshot(s) {
    const t = totals(s, 'normal');
    return { beds: s.beds, docs: s.docs, nurses: s.nurses, op: Math.round(t.op), out: Math.round(t.out), surg: Math.round(t.surg), rev: round(t.rev, 1) };
  }

  /* ---------- 学科 / 科研 / 医联体 ---------- */
  function subjectParts(s, d) {
    const st = s.depts[d.id];
    if (!st) return { cmi: 0, four: 0, research: 0, talent: 0, total: 0 };
    const tech = 1 + 0.18 * (st.tech || 0);
    const cmi = Math.round(clamp((d.cmi - 0.7) / 1.0, 0, 1) * 30);
    const four = Math.round(clamp((d.four * tech * 100 - 8) / 50, 0, 1) * 25);
    const research = Math.round(clamp(((s.research && s.research.score) || 0) / 100, 0, 1) * 25);
    const talent = Math.round(clamp((st.docs / d.docs - 0.8) / 0.6, 0, 1) * 20);
    return { cmi, four, research, talent, total: cmi + four + research + talent };
  }
  function subjectScore(s, d) { return subjectParts(s, d).total; }

  function applySpecialty(s, id, level) {
    const spec = CONTENT().SPECIALTY.find(x => x.id === level);
    const d = DATA().DEPTS.find(x => x.id === id);
    if (!spec || !d) return { ok: false, msg: '无效' };
    if (s.spec[id] && s.spec[id] >= spec.rev) return { ok: false, msg: '已有同级或更高重点专科' };
    if (s.apps.some(a => a.deptId === id)) return { ok: false, msg: '评审中' };
    const score = subjectScore(s, d);
    if (score < spec.score) return { ok: false, msg: '学科评分 ' + score + '，需 ' + spec.score };
    if (s.money < spec.cost) return { ok: false, msg: '资金不足' };
    if (expertFree(s) < 5) return { ok: false, msg: '专家不足：申报需要 5 名，当前空闲 ' + expertFree(s) };
    s.money -= spec.cost;
    s.apps.push({ deptId: id, level, weeks: 8, score });
    return { ok: true, msg: '已提交' + spec.name + '申报，8 周后出结果' };
  }

  function startResearch(s, projectId) {
    const proj = CONTENT().RESEARCH.find(x => x.id === projectId);
    if (!proj) return { ok: false };
    if (!s.research) s.research = { score: 0, projects: [] };
    if (s.research.projects.some(p => p.id === projectId)) return { ok: false, msg: '该项目进行中' };
    if (s.money < proj.cost) return { ok: false, msg: '资金不足' };
    if (expertFree(s) < 4) return { ok: false, msg: '专家不足：项目需要 4 名，当前空闲 ' + expertFree(s) };
    s.money -= proj.cost;
    s.research.projects.push({ id: projectId, weeks: proj.weeks });
    return { ok: true, msg: '已启动：' + proj.name };
  }

  /* ---------- 专家池 ---------- */
  const GROUP_EXPERTS = [0, 1, 4, 8, 11];
  function expertTotal(s) {
    let t = 0;
    DATA().DEPTS.forEach(d => {
      if (d.cat === '平台') return;
      const st = s.depts[d.id];
      if (!st) return;
      t += Math.floor(st.docs / 13) + Math.max(0, st.level - 1);
    });
    t += (s.extraExperts || 0);
    return t;
  }
  function expertUsed(s) {
    let u = GROUP_EXPERTS[(s.group && s.group.tier) || 0] || 0;
    u += ((s.research && s.research.projects) || []).length * 4;
    u += (s.apps || []).length * 5;
    return u;
  }
  function expertFree(s) { return Math.max(0, expertTotal(s) - expertUsed(s)); }

  function setGroupTier(s, tier) {
    const t = clamp(Math.round(tier), 0, 3);
    if (!s.group) s.group = { tier: 0 };
    const old = s.group.tier;
    s.group.tier = t;
    if (expertUsed(s) > expertTotal(s)) {
      s.group.tier = old;
      return { ok: false, msg: '专家不足：需要 ' + GROUP_EXPERTS[t] + ' 名，当前空闲 ' + expertFree(s) + ' 名' };
    }
    const g = CONTENT().GROUP[t];
    return { ok: true, msg: '医疗集团资源输出调整为：' + g.name };
  }

  function groupTier(s) { return (s.group && s.group.tier) || 0; }

  function caseLoad(o, isFour) {
    if (!o) return 0;
    if (o.k === 'ref') return 0;
    if (typeof o.load === 'number') return o.load;
    return isFour ? 0.06 : 0.03;
  }

  function autoPick(c, strategy) {
    let best = 0, bestScore = -Infinity;
    c.options.forEach((o, i) => {
      let sc = 0;
      if (strategy === 'cost') sc = -(o.cost || 0) + (o.rev || 0) * 0.1;
      else if (strategy === 'quality') sc = (o.four ? 100 : 0) + (o.rev || 0) - (o.risk || 0) * 300;
      else if (strategy === 'volume') sc = (o.rev || 0);
      else sc = (o.rev || 0) - (o.cost || 0);
      if (sc > bestScore) { bestScore = sc; best = i; }
    });
    return best;
  }

  global.HK_ENGINE = {
    newState, totals, deptOutput, advance, getEvent, applyEvent, resolveCase,
    upgradeDept, buildBuilding, hire, trainDept, antibioticCampaign, collectProcurement,
    materialControl, raiseSalary, toggleFocus, calcScore, gradeOf, snapshot,
    serialize, deserialize, encode, decode, encodeShort, decodeAny, checkAchievements, genCases,
    leaderSlotsUsed, leaderResearchBonus, leaderCmiBonus, drawTalent, recruitTalent, leaderNeed, leaderLoseRoll, trainLeader,
    loanLimit, loanUsed, loanRate, takeLoan, repayLoan, weeklyInterest, BASE_DEBT,
    equipmentBonus, buyEquipment, equipmentUpkeep, equipmentUtil, equipmentValue, equipmentFault, cityCompetition, buildingLevel, upgradeBuilding,
    campusCount, campusCost, newCampus, campusBonus, campusUpkeep, negotiateInsurance, toggleSync, syncBonus,
    sellEquipment, sellBuilding, sellCampus, cityRanking, myRank, myPower,
    acquireHospital, corporateDeal, industryFusion, toggleCommercial, bindingEquipment, bindingCost,
    patientFlow, rivalAction, policyUnlocked, daycaseControl, govChance, govNegotiate,
    quarterCheck, autoPick, caseLoad,
    subjectScore, subjectParts, applySpecialty, startResearch, setGroupTier, groupTier, fire, lowerSalary,  expertTotal, expertUsed, expertFree, GROUP_EXPERTS,
    DEPT_UPGRADE, clamp, round
  };
})(typeof window !== 'undefined' ? window : globalThis);
