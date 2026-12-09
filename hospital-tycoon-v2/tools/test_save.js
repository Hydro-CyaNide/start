require('../js/data.js');
require('../js/content.js');
require('../js/engine.js');
const E = globalThis.HK_ENGINE;

let s = E.newState(99);
E.genCases(s);
for (let i = 0; i < 30; i++) {
  (s.cases || []).forEach(c => E.resolveCase(s, c.uid, 0));
  E.advance(s, 'normal');
  const ev = E.getEvent(s);
  if (ev) E.applyEvent(s, 0);
}
// 留一个未处理病例，验证存档恢复
if (s.cases[0]) s.cases[0].choice = null;

const code = E.encode(s);
console.log('原始 JSON 长度', E.serialize(s).length);
console.log('存档码长度', code.length);
const s2 = E.decode(code);
console.log('周', s.week, '->', s2.week);
console.log('资金', Math.round(s.money), '->', Math.round(s2.money));
console.log('科室数', Object.keys(s2.depts).length);
console.log('病例', s2.cases.length, s2.cases[0] && s2.cases[0].dx, 'choice', s2.cases[0] && s2.cases[0].choice);
console.log('成就', s2.achievements.length);
console.log('日志', s2.log.length);
console.log('指标一致', s.four.toFixed(2) === s2.four.toFixed(2), s.ddd.toFixed(2) === s2.ddd.toFixed(2));
