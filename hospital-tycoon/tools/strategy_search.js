require('../js/data.js');
require('../js/content.js');
require('../js/engine.js');
const E = globalThis.HK_ENGINE;
const D = globalThis.HK_DATA;
const C = globalThis.HK_CONTENT;

function pickCase(c, mode) {
  if (mode === 'ref') { const i = c.options.findIndex(o => o.k === 'ref'); return i >= 0 ? i : 0; }
  if (mode === 'max') {
    let best = 0, bs = -1e9;
    c.options.forEach((o, i) => {
      const sc = (o.rev || 0) - (o.cost || 0) + (o.cmi || 0) * 60 + (o.sat || 0) * 3;
      if (sc > bs) { bs = sc; best = i; }
    });
    return best;
  }
  let best = 0, br = 1e9;
  c.options.forEach((o, i) => { const r = o.risk || 0; if (r < br) { br = r; best = i; } });
  return best;
}

function trySpecialty(s) {
  const cands = D.DEPTS.filter(d => d.cat !== '平台')
    .map(d => ({ id: d.id, score: E.subjectScore(s, d) }))
    .filter(x => !(s.spec && s.spec[x.id]) && !(s.apps || []).some(a => a.deptId === x.id))
    .sort((a, b) => b.score - a.score);
  for (const c of cands) {
    const level = c.score >= 82 ? 'national' : c.score >= 68 ? 'province' : c.score >= 52 ? 'city' : null;
    if (!level) continue;
    const r = E.applySpecialty(s, c.id, level);
    if (r.ok) return true;
  }
  return false;
}

function play(cfg, seed) {
  const s = E.newState(seed);
  E.genCases(s);
  if (cfg.collect) E.collectProcurement(s);
  if (cfg.material) E.materialControl(s);
  if (cfg.group) E.setGroupTier(s, cfg.group);
  let guard = 0;
  while (!s.over && guard++ < 170) {
    (s.cases || []).forEach(c => E.resolveCase(s, c.uid, pickCase(c, cfg.casePick)));
    if (cfg.research && s.week % 8 === 0) {
      const running = ((s.research && s.research.projects) || []).map(p => p.id);
      const proj = C.RESEARCH.find(p => running.indexOf(p.id) < 0);
      if (proj) E.startResearch(s, proj.id);
    }
    if (cfg.specialty && s.week % 6 === 0) trySpecialty(s);
    if (cfg.upgrade && s.week % 13 === 0 && s.money > 900) {
      let best = null, bestRev = -1;
      Object.keys(s.depts).forEach(id => {
        const d = D.DEPTS.find(x => x.id === id);
        if (!d || s.depts[id].level >= 5) return;
        const rev = E.deptOutput(s, d).rev;
        if (rev > bestRev) { bestRev = rev; best = id; }
      });
      if (best) E.upgradeDept(s, best);
    }
    if (cfg.hire && s.week % 26 === 0 && s.money > 700) E.hire(s, 'doc', 10);
    if (cfg.raise && s.week === 20) E.raiseSalary(s);
    E.advance(s, cfg.strategy || 'normal');
    const ev = E.getEvent(s);
    if (ev) E.applyEvent(s, cfg.eventPick != null ? cfg.eventPick : 1);
  }
  return s;
}

function score(cfg, seeds) {
  const list = (seeds || [11]).map(sd => play(cfg, sd));
  const finished = list.filter(s => s.over && s.over.type === 'finish');
  const use = finished.length ? finished : list;
  return {
    grade: use.reduce((a, s) => a + s.gradeScore, 0) / use.length,
    money: use.reduce((a, s) => a + s.money, 0) / use.length,
    alive: finished.length, n: list.length,
    specs: use.reduce((a, s) => a + Object.keys(s.spec || {}).length, 0) / use.length,
    week: use.reduce((a, s) => a + s.week, 0) / use.length
  };
}

const FLAGS = ['collect', 'material', 'research', 'upgrade', 'hire', 'raise', 'specialty'];
const NAMES = { collect: '集采', material: '控耗材', research: '科研', upgrade: '升级', hire: '招聘', raise: '加薪', specialty: '重点专科' };

function build(bits, group, strategy, casePick) {
  const cfg = { strategy: strategy || 'quality', casePick: casePick || 'max', eventPick: 0, group: group || 0 };
  FLAGS.forEach((f, i) => { cfg[f] = !!(bits & (1 << i)); });
  return cfg;
}

// 全组合：128 种布尔组合 × 4 档集团
const results = [];
for (let bits = 0; bits < 128; bits++) {
  for (let g = 0; g < 4; g++) {
    const cfg = build(bits, g);
    const r = score(cfg, [11, 42, 77]);
    results.push({ bits, g, cfg, ...r });
  }
}
results.sort((a, b) => (b.alive - a.alive) || (b.grade - a.grade));

console.log('=== 全组合 Top 10（quality + 病例激进，3 seeds 平均） ===');
results.slice(0, 10).forEach((r, i) => {
  const on = FLAGS.filter((f, j) => r.bits & (1 << j)).map(f => NAMES[f]).join('+') || '无';
  console.log(`${i + 1}. ${r.grade.toFixed(1)} 分  资金 ${Math.round(r.money)}  ${on}  集团${r.g}  专科 ${r.specs.toFixed(1)} 个`);
});

const top = results[0];
console.log('\n最优组合 3 seed 验证:', score(top.cfg, [11, 42, 77]));

// 从最优组合里逐项去掉，看损失
console.log('\n=== 最优组合的逐项去除损失 ===');
FLAGS.forEach((f, i) => {
  if (!(top.bits & (1 << i))) return;
  const cfg = Object.assign({}, top.cfg);
  cfg[f] = false;
  const r = score(cfg, [11]);
  console.log(`去掉 ${NAMES[f].padEnd(5)} → ${r.grade.toFixed(1)} 分（-${(top.grade - r.grade).toFixed(1)}）  资金 ${Math.round(r.money)}`);
});

// 只换策略
console.log('\n=== 最优组合换策略 ===');
['normal', 'quality', 'volume', 'cost'].forEach(st => {
  const cfg = Object.assign({}, top.cfg, { strategy: st });
  const r = score(cfg, [11]);
  console.log(`${st.padEnd(8)} → ${r.grade.toFixed(1)} 分  资金 ${Math.round(r.money)}  存活 ${r.alive}/1`);
});
