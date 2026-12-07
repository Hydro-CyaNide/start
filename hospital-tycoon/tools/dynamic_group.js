require('../js/data.js');
require('../js/content.js');
require('../js/engine.js');
const E = globalThis.HK_ENGINE;
const D = globalThis.HK_DATA;
const C = globalThis.HK_CONTENT;

function pickCase(c) {
  let best = 0, bs = -1e9;
  c.options.forEach((o, i) => {
    const sc = (o.rev || 0) - (o.cost || 0) + (o.cmi || 0) * 60 + (o.sat || 0) * 3;
    if (sc > bs) { bs = sc; best = i; }
  });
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
    if (E.applySpecialty(s, c.id, level).ok) return true;
  }
  return false;
}

/* schedule: 数组 [{week, tier}]，在对应周切换集团档位 */
function play(schedule, seed) {
  const s = E.newState(seed);
  E.genCases(s);
  E.collectProcurement(s);
  E.materialControl(s);
  E.setGroupTier(s, schedule[0].tier);
  let k = 0;
  while (!s.over && k++ < 170) {
    schedule.forEach(it => { if (s.week === it.week && it.tier != null) E.setGroupTier(s, it.tier); });
    (s.cases || []).forEach(c => E.resolveCase(s, c.uid, pickCase(c)));
    if (s.week % 8 === 0) {
      const running = ((s.research && s.research.projects) || []).map(p => p.id);
      const proj = C.RESEARCH.find(p => running.indexOf(p.id) < 0);
      if (proj) E.startResearch(s, proj.id);
    }
    if (s.week % 6 === 0) trySpecialty(s);
    if (s.week % 13 === 0 && s.money > 900) {
      let b = null, br = -1;
      Object.keys(s.depts).forEach(id => {
        const d = D.DEPTS.find(x => x.id === id);
        if (!d || s.depts[id].level >= 5) return;
        const r = E.deptOutput(s, d).rev;
        if (r > br) { br = r; b = id; }
      });
      if (b) E.upgradeDept(s, b);
    }
    if (s.week === 20 && (s.flags.salaryRaise || 0) < 1) E.raiseSalary(s);
    E.advance(s, 'quality');
    const ev = E.getEvent(s);
    if (ev) E.applyEvent(s, ev.options.length > 0 ? 0 : 0);
  }
  return s;
}

function avg(name, schedule, seeds) {
  const list = (seeds || [11, 42, 77]).map(sd => play(schedule, sd));
  const fin = list.filter(s => s.over && s.over.type === 'finish');
  const use = fin.length ? fin : list;
  const grade = use.reduce((a, s) => a + s.gradeScore, 0) / use.length;
  const money = use.reduce((a, s) => a + s.money, 0) / use.length;
  const specs = use.reduce((a, s) => a + Object.keys(s.spec || {}).length, 0) / use.length;
  const research = use.reduce((a, s) => a + ((s.research && s.research.score) || 0), 0) / use.length;
  console.log(
    name.padEnd(22),
    '分 ' + grade.toFixed(1).padStart(5),
    ' 资金 ' + Math.round(money).toString().padStart(6),
    ' 专科 ' + specs.toFixed(1),
    ' 科研 ' + Math.round(research),
    ' 存活 ' + fin.length + '/' + list.length
  );
}

console.log('=== 集团档位时序对比（其他操作相同：集采+控耗材+科研+升级+加薪+专科） ===');
avg('全程 0', [{ week: 1, tier: 0 }]);
avg('全程 1', [{ week: 1, tier: 1 }]);
avg('全程 2', [{ week: 1, tier: 2 }]);
avg('全程 3', [{ week: 1, tier: 3 }]);
avg('前0 → 52周转2', [{ week: 1, tier: 0 }, { week: 52, tier: 2 }]);
avg('前0 → 78周转2', [{ week: 1, tier: 0 }, { week: 78, tier: 2 }]);
avg('前0 → 104周转2', [{ week: 1, tier: 0 }, { week: 104, tier: 2 }]);
avg('前0 → 52周转3', [{ week: 1, tier: 0 }, { week: 52, tier: 3 }]);
avg('前0 → 78周转3', [{ week: 1, tier: 0 }, { week: 78, tier: 3 }]);
avg('前0 → 104转3 → 130转1', [{ week: 1, tier: 0 }, { week: 104, tier: 3 }, { week: 130, tier: 1 }]);
