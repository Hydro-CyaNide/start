import { createRequire } from 'node:module';
import assert from 'node:assert';
const require = createRequire(import.meta.url);
const A = require('./game-core.js');

let pass = 0;
function ok(name, fn) { fn(); pass++; console.log('  ✓ ' + name); }

console.log('造物馆 core tests');

ok('随机生物数值在 1..10', () => {
  const rng = A.mulberry32(7);
  for (let i = 0; i < 3000; i++) {
    const c = A.randomCreature(rng, i);
    const s = A.statsOf(c);
    for (const k of A.STAT_KEYS) assert.ok(s[k] >= 1 && s[k] <= 10, `${k}=${s[k]}`);
  }
});

ok('同种子结果确定', () => {
  const a = A.randomCreature(A.mulberry32(42), 1);
  const b = A.randomCreature(A.mulberry32(42), 1);
  assert.deepStrictEqual(a, b);
});

ok('名字与词条稳定且包含名字', () => {
  const c = A.randomCreature(A.mulberry32(3), 9);
  assert.strictEqual(A.entryOf(c), A.entryOf(c));
  assert.ok(A.entryOf(c).startsWith(A.nameOf(c)));
  assert.ok(A.entryOf(c).endsWith('。'));
  // 大样本：词条里不能出现 undefined / NaN
  const rng = A.mulberry32(99);
  for (let i = 0; i < 800; i++) {
    const t = A.entryOf(A.randomCreature(rng, i));
    assert.ok(!/undefined|NaN/.test(t), t);
  }
});

ok('配种：每个基因都来自父母或突变，且记录来源', () => {
  const rng = A.mulberry32(11);
  for (let i = 0; i < 400; i++) {
    const a = A.randomCreature(rng, 1000 + i * 2);
    const b = A.randomCreature(rng, 1001 + i * 2);
    const kid = A.breed(a, b, rng, 5000 + i);
    for (const g of A.GENES) {
      assert.ok(A.PARTS[g].some(p => p.id === kid[g]), `${g} 非法`);
      const src = kid.inh[g];
      if (src === 'mut') {
        // 突变也必须是合法零件
        assert.ok(A.PARTS[g].some(p => p.id === kid[g]));
      } else {
        assert.strictEqual(kid[g], (src === 0 ? a : b)[g], `${g} 来源不符`);
      }
    }
    assert.ok(A.PALETTES.some(p => p.id === kid.palette));
    assert.strictEqual(kid.gen, Math.max(a.gen, b.gen) + 1);
    assert.ok(kid.size >= 0.8 && kid.size <= 1.25, 'size ' + kid.size);
    assert.ok(kid.neck >= 0.6 && kid.neck <= 1.6, 'neck ' + kid.neck);
  }
});

ok('组合数量足够多（不是假随机）', () => {
  const rng = A.mulberry32(5);
  const seen = new Set();
  for (let i = 0; i < 6000; i++) {
    const c = A.randomCreature(rng, i);
    seen.add(A.GENES.map(g => c[g]).join('/') + '/' + c.palette);
  }
  assert.ok(seen.size > 4000, 'only ' + seen.size);
});

ok('每个属性都能练到 7 以上（客人可达成）', () => {
  const rng = A.mulberry32(23);
  const best = { pow: 0, agi: 0, brave: 0 };
  let a = A.randomCreature(rng, 1), b = A.randomCreature(rng, 2);
  for (let i = 0; i < 6000; i++) {
    const kid = A.breed(a, b, rng, 100 + i);
    const s = A.statsOf(kid);
    for (const k of A.STAT_KEYS) best[k] = Math.max(best[k], s[k]);
    if (rng() < 0.5) a = kid; else b = kid;
  }
  for (const k of A.STAT_KEYS) assert.ok(best[k] >= 8, `${k} max ${best[k]}`);
});

ok('试炼：三拍、点数 1..6、按需求轮流考', () => {
  const rng = A.mulberry32(31);
  for (let i = 0; i < 500; i++) {
    const c = A.randomCreature(rng, i);
    const g = A.GUESTS[i % A.GUESTS.length];
    const r = A.trial(c, g, rng);
    assert.strictEqual(r.beats.length, 3);
    assert.strictEqual(r.passed, r.wins >= 2);
    r.beats.forEach((b, k) => {
      assert.ok(b.die >= 1 && b.die <= 6);
      assert.strictEqual(b.roll, b.statVal + b.die);
      assert.strictEqual(b.ok, b.roll > b.min);
      assert.strictEqual(b.stat, g.needs[k % g.needs.length].stat);
    });
  }
});

ok('试炼通过率随属性单调上升', () => {
  const rng = A.mulberry32(77);
  const buckets = {};
  for (let i = 0; i < 24000; i++) {
    const c = A.randomCreature(rng, i);
    const s = A.statsOf(c).brave;
    buckets[s] = buckets[s] || { n: 0, w: 0 };
    buckets[s].n++;
    if (A.trial(c, A.GUESTS[0], rng).passed) buckets[s].w++;
  }
  const rate = s => (buckets[s] ? buckets[s].w / buckets[s].n : null);
  const r6 = rate(6), r7 = rate(7), r8 = rate(8);
  assert.ok(r6 !== null && r7 !== null && r8 !== null);
  assert.ok(r7 > 0.99, 'r7=' + r7);
  assert.ok(r6 < 0.95 && r6 > 0.75, 'r6=' + r6);
  assert.ok(r7 <= r8);
});

ok('稀有度只落在 1..3 星', () => {
  const rng = A.mulberry32(13);
  for (let i = 0; i < 2000; i++) {
    const r = A.rarityOf(A.randomCreature(rng, i));
    assert.ok(r.stars >= 1 && r.stars <= 3);
    assert.ok(['普通', '少见', '稀有'].includes(r.label));
  }
});

ok('12 位客人需求合法：前 6 位单条、后 6 位双条', () => {
  assert.strictEqual(A.GUESTS.length, 12);
  const used = new Set();
  A.GUESTS.forEach((g, i) => {
    assert.ok(Array.isArray(g.needs) && g.needs.length >= 1 && g.needs.length <= 2);
    assert.strictEqual(g.needs.length, i < 6 ? 1 : 2, g.id);
    for (const n of g.needs) {
      assert.ok(A.STAT_KEYS.includes(n.stat));
      assert.ok(n.min >= 5 && n.min <= 9);
      used.add(n.stat);
    }
    assert.strictEqual(g.beats.length, 3);
    assert.ok(g.img && g.greet && g.ask && g.success && g.fail);
  });
  assert.deepStrictEqual([...used].sort(), ['agi', 'brave', 'pow']);
});

ok('配种建议指向能提升目标属性的零件', () => {
  const c = { id: 1, body: 'round', head: 'circle', crown: 'ears', back: 'none', tail: 'curl', eyes: 'dot', pattern: 'none', legs: 'two', palette: 'mint', gen: 1, size: 1, neck: 1 };
  const s = A.statsOf(c);
  const sug = A.suggestSwap(c, 'pow');
  assert.ok(sug, 'neng gei chu jian yi');
  assert.ok(sug.to && sug.label && sug.gain >= 1);
});

console.log(`\n全部通过：${pass} 项`);
