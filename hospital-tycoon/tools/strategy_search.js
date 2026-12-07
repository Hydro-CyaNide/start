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
      const running = (s.research.projects || []).map(p => p.id);
      const proj = C.RESEARCH.find(p => running.indexOf(p.id) < 0);
      if (proj) E.startResearch(s, proj.id);
    }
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

const SEEDS = [11, 42, 77];
function score(cfg) {
  const out = SEEDS.map(sd => play(cfg, sd));
  const alive = out.filter(s => s.over && s.over.type === 'finish').length;
  const grade = out.reduce((a, s) => a + s.gradeScore, 0) / out.length;
  const money = out.reduce((a, s) => a + s.money, 0) / out.length;
  const week = out.reduce((a, s) => a + s.week, 0) / out.length;
  return { grade, money, alive, week };
}

const base = { strategy: 'normal', casePick: 'safe', eventPick: 1 };
const ops = [
  ['集采', { collect: true }],
  ['控耗材', { material: true }],
  ['集团 tier1', { group: 1 }],
  ['集团 tier2', { group: 2 }],
  ['集团 tier3', { group: 3 }],
  ['科研', { research: true }],
  ['升级科室', { upgrade: true }],
  ['招聘', { hire: true }],
  ['加薪', { raise: true }],
  ['病例选激进', { casePick: 'max' }],
  ['病例全转诊', { casePick: 'ref' }],
  ['策略=冲量', { strategy: 'volume' }],
  ['策略=抓质量', { strategy: 'quality' }],
  ['策略=控成本', { strategy: 'cost' }]
];

const rows = [];
ops.forEach(([name, patch]) => {
  const cfg = Object.assign({}, base, patch);
  const r = score(cfg);
  rows.push({ name, ...r });
});
rows.sort((a, b) => b.grade - a.grade);
console.log('=== 单操作边际收益（对照：全默认） ===');
rows.forEach(r => {
  console.log(`${r.name.padEnd(10)} 国考 ${r.grade.toFixed(1).padStart(5)}  资金 ${Math.round(r.money).toString().padStart(6)}  存活 ${r.alive}/3`);
});

// 贪心：从默认开始，每步加入提升最大的操作
let cur = Object.assign({}, base);
let curScore = score(cur);
const used = {};
console.log('\n=== 贪心路径 ===');
console.log(`起点 国考 ${curScore.grade.toFixed(1)} 资金 ${Math.round(curScore.money)}`);
for (let step = 0; step < 8; step++) {
  let best = null, bestGain = 0.3;
  ops.forEach(([name, patch]) => {
    if (used[name]) return;
    const cfg = Object.assign({}, cur, patch);
    const r = score(cfg);
    const gain = r.grade - curScore.grade;
    if (gain > bestGain) { bestGain = gain; best = { name, patch, r, cfg }; }
  });
  if (!best) break;
  used[best.name] = 1;
  cur = best.cfg;
  curScore = best.r;
  console.log(`+ ${best.name.padEnd(10)} → 国考 ${best.r.grade.toFixed(1)} 资金 ${Math.round(best.r.money)} 存活 ${best.r.alive}/3`);
}
console.log('\n最终组合:', JSON.stringify(cur));
