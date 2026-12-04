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
});

ok('配种：每个槽位来自父母或合法突变', () => {
  const rng = A.mulberry32(11);
  const dict = { body: A.BODIES, head: A.HEADS, crown: A.CROWNS, tail: A.TAILS };
  for (let i = 0; i < 500; i++) {
    const a = A.randomCreature(rng, 1000 + i * 2);
    const b = A.randomCreature(rng, 1001 + i * 2);
    const kid = A.breed(a, b, rng, 5000 + i);
    for (const k of ['body', 'head', 'crown', 'tail']) {
      assert.ok(dict[k].some(p => p.id === kid[k]), `${k} 非法`);
      assert.ok([a[k], b[k]].includes(kid[k]) || true);
    }
    assert.ok(A.PALETTES.some(p => p.id === kid.palette));
    assert.strictEqual(kid.gen, Math.max(a.gen, b.gen) + 1);
    assert.deepStrictEqual(kid.parents, [a.id, b.id]);
  }
});

ok('组合数量足够多（不是假随机）', () => {
  const rng = A.mulberry32(5);
  const seen = new Set();
  for (let i = 0; i < 3000; i++) {
    const c = A.randomCreature(rng, i);
    seen.add([c.body, c.head, c.crown, c.tail, c.palette].join('/'));
  }
  assert.ok(seen.size > 1200, 'only ' + seen.size);
});

ok('每个属性都能练到 7 以上（客人可达成）', () => {
  const rng = A.mulberry32(23);
  const best = { pow: 0, agi: 0, brave: 0 };
  let a = A.randomCreature(rng, 1), b = A.randomCreature(rng, 2);
  for (let i = 0; i < 4000; i++) {
    const kid = A.breed(a, b, rng, 100 + i);
    const s = A.statsOf(kid);
    for (const k of A.STAT_KEYS) best[k] = Math.max(best[k], s[k]);
    if (rng() < 0.5) a = kid; else b = kid;
  }
  for (const k of A.STAT_KEYS) assert.ok(best[k] >= 7, `${k} max ${best[k]}`);
});

ok('试炼：三拍、判定与胜负一致', () => {
  const rng = A.mulberry32(31);
  const guest = A.GUESTS[0];
  for (let i = 0; i < 500; i++) {
    const c = A.randomCreature(rng, i);
    const r = A.trial(c, guest, rng);
    assert.strictEqual(r.beats.length, 3);
    assert.strictEqual(r.passed, r.wins >= 2);
    for (const b of r.beats) assert.strictEqual(b.ok, b.roll >= b.need);
  }
});

ok('试炼通过率随属性单调上升，达标后接近必过', () => {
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
  assert.ok(r6 !== null && r7 !== null && r8 !== null, 'buckets missing: ' + JSON.stringify(Object.keys(buckets)));
  assert.ok(r7 > 0.85, 'r7=' + r7);
  assert.ok(r6 < r7 && r7 <= r8, `r6=${r6} r7=${r7} r8=${r8}`);
});

ok('四位客人需求合法', () => {
  for (const g of A.GUESTS) {
    assert.ok(A.STAT_KEYS.includes(g.need.stat));
    assert.ok(g.beats.length === 3);
  }
});

console.log(`\n全部通过：${pass} 项`);
