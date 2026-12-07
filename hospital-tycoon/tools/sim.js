/* Node 数值模拟：跑 156 周，观察曲线 */
require('../js/data.js');
require('../js/content.js');
require('../js/engine.js');
const E = globalThis.HK_ENGINE;

function play(seed, strategy, autoCase, autoEvent, active) {
  const s = E.newState(seed);
  E.genCases(s);
  const rows = [];
  for (let i = 0; i < 160 && !s.over; i++) {
    if (active) {
      if (s.week === 1) { E.collectProcurement(s); E.materialControl(s); E.setGroupTier(s, 3); }
      if (s.week % 13 === 0 && s.money > 2500) {
        const D = global.HK_DATA;
        const best = Object.keys(s.depts).sort((a, b) => {
          const da = D.DEPTS.find(d => d.id === a), db = D.DEPTS.find(d => d.id === b);
          return E.deptOutput(s, db).rev - E.deptOutput(s, da).rev;
        })[0];
        E.upgradeDept(s, best);
      }
      if (s.week % 26 === 0 && s.money > 1500) E.hire(s, 'doc', 10);
      if (s.ddd > 41 && s.money > 100 && s.week % 3 === 0) E.antibioticCampaign(s);
      if (s.week % 20 === 0 && (s.flags.salaryRaise || 0) < 2) E.raiseSalary(s);
    }
    (s.cases || []).forEach(c => {
      const idx = autoCase(c, s);
      E.resolveCase(s, c.uid, idx);
    });
    const rep = E.advance(s, strategy);
    const ev = E.getEvent(s);
    if (ev) {
      const idx = autoEvent ? autoEvent(ev, s) : 1;
      E.applyEvent(s, idx);
    }
    if (rep && (s.week % 8 === 0 || s.week <= 2)) {
      rows.push(`${String(rep.week).padStart(3)}周 收${String(Math.round(rep.rev)).padStart(5)} 支${String(Math.round(rep.cost)).padStart(5)} 余${String(rep.profit).padStart(6)} 余率${String(rep.margin).padStart(5)}% 钱${String(Math.round(s.money)).padStart(6)} 四级${String(rep.four).padStart(4)} DDD${String(rep.ddd).padStart(4)} CMI${rep.cmi} ALOS${rep.alos} 服务${rep.serviceRatio} 患${rep.patSat} 员${rep.staffSat} 分${rep.gradeScore} ${rep.grade}`);
    }
  }
  return { s, rows };
}

function report(name, r) {
  console.log(`\n=== ${name} ===`);
  r.rows.forEach(x => console.log(x));
  console.log('结局:', r.s.over ? r.s.over.title : '进行中', '| 周', r.s.week, '| 资金', Math.round(r.s.money), '| 国考', r.s.grade, Math.round(r.s.gradeScore));
  console.log('成就:', r.s.achievements.join(','));
}

report('基线（常规，保守选择，不操作）', play(42, 'normal', () => 1, () => 1, false));
report('积极玩家（集采+控耗+升级+质量）', play(7, 'quality', () => 0, () => 0, true));
report('冲量玩家（不控费）', play(11, 'volume', () => 0, () => 1, false));
