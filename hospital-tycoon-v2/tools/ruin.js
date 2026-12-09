require('../js/data.js');
require('../js/content.js');
require('../js/engine.js');
const E = globalThis.HK_ENGINE;

function refIndex(c) {
  const i = c.options.findIndex(o => o.k === 'ref');
  return i >= 0 ? i : 2;
}

function run(name, opts) {
  const s = E.newState(opts.seed || 7);
  E.genCases(s);
  if (opts.setup) opts.setup(s);
  let w = 0;
  for (let i = 0; i < 200 && !s.over; i++) {
    (s.cases || []).forEach(c => {
      const idx = opts.casePick ? opts.casePick(c) : refIndex(c);
      E.resolveCase(s, c.uid, idx);
    });
    E.advance(s, opts.strategy || 'volume');
    const ev = E.getEvent(s);
    if (ev) E.applyEvent(s, opts.eventPick ? opts.eventPick(ev) : 0);
    w = s.week;
  }
  console.log(name);
  console.log('  结局:', s.over ? s.over.title : '未破产', '| 周', s.week, '| 资金', Math.round(s.money), '| 国考', s.grade);
}

// 1. 一上来砸 3200 万建妇儿中心，然后全转诊、事件选最贵
run('A. 先建妇儿中心 + 全转诊 + 事件选激进', {
  setup: s => { E.buildBuilding(s, 'maternal'); },
  casePick: c => refIndex(c),
  eventPick: () => 0
});

// 2. 不建楼，但疯狂升级科室（钱花光）
run('B. 全部资金滚进科室升级', {
  setup: s => {
    const ids = Object.keys(s.depts).slice(0, 8);
    ids.forEach(id => E.upgradeDept(s, id));
  },
  casePick: c => refIndex(c),
  eventPick: () => 0
});

// 3. 集采控耗也不做、病例全收（占用产能），但事件选最贵
run('C. 病例全收 + 不控费 + 事件选激进', {
  casePick: c => 0,
  eventPick: () => 0
});

// 5. 建楼 + 常规策略 + 全转诊
run('E. 建妇儿中心 + 常规策略 + 全转诊', {
  setup: s => { E.buildBuilding(s, 'maternal'); },
  strategy: 'normal',
  casePick: c => refIndex(c),
  eventPick: () => 0
});

// 6. 建楼 + 常规 + 病例全收
run('F. 建妇儿中心 + 常规 + 病例全收', {
  setup: s => { E.buildBuilding(s, 'maternal'); },
  strategy: 'normal',
  casePick: c => 0,
  eventPick: () => 0
});

// 4. 什么都不做
run('D. 什么都不做（对照）', {
  casePick: c => refIndex(c),
  eventPick: () => 1
});
