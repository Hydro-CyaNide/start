/* 从数据层导出事件与病例清单为 Markdown */
require('../js/data.js');
require('../js/content.js');

const E = global.HK_DATA;
const C = global.HK_CONTENT;

const label = {
  money: '资金', rep: '声誉', staff: '员工满意度', pat: '患者满意度', comp: '合规',
  ddd: 'DDDs', four: '四级占比', cmi: 'CMI', ins: '医保额度', beds: '床位',
  docs: '医生', nurses: '护士', risk: '后续风险', alos: '住院日'
};

function effText(eff) {
  if (!eff) return '—';
  const parts = [];
  Object.keys(eff).forEach(k => {
    const v = eff[k];
    if (v == null) return;
    const name = label[k] || k;
    const sign = (typeof v === 'number' && v > 0 && k !== 'risk') ? '+' : '';
    parts.push(name + ' ' + sign + v + (k === 'money' ? ' 万' : ''));
  });
  return parts.length ? parts.join('，') : '—';
}

const deptName = id => (E.DEPTS.find(d => d.id === id) || {}).name || id;

let md = '# 《仁心与 KPI》内容清单\n\n';
md += '> 从 `js/data.js` 与 `js/content.js` 直接导出，数值为游戏内生效值（事件效果已按规则放大）。\n\n';

md += '## 一、事件（' + C.EVENTS.length + ' 个）\n\n';
C.EVENTS.forEach((e, i) => {
  md += '### ' + (i + 1) + '. ' + e.title + '（' + e.tag + '）\n\n';
  if (e.who) md += '**说话人**：' + e.who + '\n\n';
  md += '> ' + e.text.replace(/\n/g, ' ') + '\n\n';
  if (e.special) md += '**特殊判定**：`' + e.special + '`（结果由合规度/随机数决定，不完全按选项数值）\n\n';
  md += '| 选项 | 说明 | 效果 |\n|---|---|---|\n';
  e.options.forEach(o => {
    md += '| ' + o.label + ' | ' + (o.desc || '') + ' | ' + effText(o.eff) + ' |\n';
  });
  md += '\n';
});

md += '## 二、重点病例与手术（' + E.CASES.length + ' 个）\n\n';
E.CASES.forEach((c, i) => {
  md += '### ' + (i + 1) + '. ' + c.dx + '\n\n';
  md += '- **科室**：' + deptName(c.dept) + '\n';
  md += '- **DRG**：' + c.drg + '\n';
  md += '- **权重** ' + c.weight + ' · **住院** ' + c.los + ' 天 · **费用** ' + c.cost + ' 万 · **风险** ' + Math.round(c.risk * 100) + '%' + (c.four ? ' · **四级手术**' : '') + '\n';
  if (c.note) md += '- **病例**：' + c.note + '\n';
  md += '\n| 方案 | 说明 | 收入 | 成本 | 净收益 | CMI | 满意度 | 风险 | 占用产能 |\n|---|---|---|---|---|---|---|---|---|\n';
  c.options.forEach(o => {
    const net = ((o.rev || 0) - (o.cost || 0)).toFixed(1);
    const load = o.k === 'ref' ? 0 : (c.four ? 8 : 4);
    md += '| ' + o.label + ' | ' + (o.desc || '') + ' | ' + (o.rev || 0) + ' 万 | ' + (o.cost || 0) + ' 万 | ' + net + ' 万 | '
      + (o.cmi ? (o.cmi > 0 ? '+' : '') + o.cmi : '—') + ' | ' + (o.sat ? (o.sat > 0 ? '+' : '') + o.sat : '—') + ' | '
      + (o.risk != null ? Math.round(o.risk * 100) + '%' : '—') + ' | ' + (load ? '-' + load + '%' : '不占用') + ' |\n';
  });
  md += '\n';
});

md += '## 三、政策事件（按周固定触发）\n\n';
md += '| 周次 | 标题 | 效果 |\n|---|---|---|\n';
C.POLICIES.forEach(p => {
  md += '| 第 ' + p.week + ' 周 | ' + p.title + ' | ' + effText(p.eff) + ' |\n';
});
md += '\n';

md += '## 四、科研项目\n\n';
md += '| 项目 | 成本 | 周期 | 成功率 | 成功科研分 | 失败科研分 | 额外收入 |\n|---|---|---|---|---|---|---|\n';
C.RESEARCH.forEach(r => {
  md += '| ' + r.name + ' | ' + r.cost + ' 万 | ' + r.weeks + ' 周 | ' + Math.round(r.p * 100) + '% | +' + r.win + ' | +' + r.lose + ' | ' + (r.money || 0) + ' 万 |\n';
});
md += '\n';

md += '## 五、重点专科与医疗集团\n\n';
md += '| 等级 | 门槛 | 成本 | 收入加成 | 声誉 |\n|---|---|---|---|---|\n';
C.SPECIALTY.forEach(s => {
  md += '| ' + s.name + ' | ' + s.score + ' | ' + s.cost + ' 万 | +' + Math.round(s.rev * 100) + '% | +' + s.rep + ' |\n';
});
md += '\n| 档位 | 客流 | 产出 | 员工满意度 |\n|---|---|---|---|\n';
C.GROUP.forEach(g => {
  md += '| ' + g.name + ' | ' + (g.flow ? '+' + Math.round(g.flow * 100) + '%' : '0') + ' | ' + (g.out ? '-' + Math.round(g.out * 100) + '%' : '0') + ' | ' + (g.staff || 0) + '/周 |\n';
});

require('fs').writeFileSync(process.argv[2] || 'content.md', md, 'utf8');
console.log('written', md.length, 'chars');
