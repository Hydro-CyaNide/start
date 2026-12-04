/* 造物馆 · 核心逻辑
 * 纯逻辑，不碰 DOM。浏览器挂到 window.ATELIER，Node 下 module.exports。
 * 生物 = 5 个槽位（身/脸/角耳/尾）+ 1 套色板，全部随机组合。
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.ATELIER = factory();
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const STAT_KEYS = ['pow', 'agi', 'brave'];
  const STAT_LABELS = { pow: '力气', agi: '灵巧', brave: '胆量' };
  const BASE = 3;

  const PALETTES = [
    { id: 'mint',  adj: '薄荷', main: '#86D3BF', light: '#D9F1E9', deep: '#5FAF9C', accent: '#F29B9B' },
    { id: 'coral', adj: '落日', main: '#F4A69C', light: '#FBDAD3', deep: '#D97F76', accent: '#F6C453' },
    { id: 'honey', adj: '蜜糖', main: '#EDBE5C', light: '#F9E9C0', deep: '#C99A3C', accent: '#F29B9B' },
    { id: 'sky',   adj: '晴空', main: '#8CC4E6', light: '#D6EAF7', deep: '#679FC4', accent: '#F29B9B' },
    { id: 'lilac', adj: '葡萄', main: '#B2A0DE', light: '#E2DAF6', deep: '#8C79BE', accent: '#F6C453' },
    { id: 'moss',  adj: '青苔', main: '#A6C77E', light: '#DFEDC6', deep: '#83A45D', accent: '#F29B9B' }
  ];

  const BODIES = [
    { id: 'round', name: '圆兽',   rx: 36, ry: 32, legH: 12, stats: { pow: 1, brave: 1 } },
    { id: 'slim',  name: '长足兽', rx: 26, ry: 38, legH: 18, stats: { agi: 2 } },
    { id: 'stout', name: '墩兽',   rx: 40, ry: 26, legH: 8,  stats: { pow: 2, agi: -1 } },
    { id: 'bean',  name: '豆兽',   rx: 32, ry: 30, legH: 10, stats: { agi: 1, brave: 1 } }
  ];

  const HEADS = [
    { id: 'circle', name: '圆脸', hw: 60, hh: 60, stats: { brave: 1 } },
    { id: 'square', name: '方脸', hw: 58, hh: 54, stats: { pow: 1 } },
    { id: 'point',  name: '尖脸', hw: 62, hh: 66, stats: { agi: 1 } },
    { id: 'wide',   name: '宽脸', hw: 72, hh: 48, stats: { brave: 2 } }
  ];

  const CROWNS = [
    { id: 'ears',   name: '垂耳', stats: { agi: 1 } },
    { id: 'horn',   name: '独角', stats: { pow: 1, brave: 1 } },
    { id: 'antler', name: '双角', stats: { pow: 2 } },
    { id: 'sprout', name: '叶芽', stats: { brave: 1, agi: 1 } }
  ];

  const TAILS = [
    { id: 'curl',   name: '卷尾', stats: { agi: 1 } },
    { id: 'stripe', name: '纹尾', stats: { brave: 1 } },
    { id: 'puff',   name: '膨尾', stats: { pow: 1 } },
    { id: 'thin',   name: '细尾', stats: { agi: 1 } }
  ];

  const LEXICON = {
    places: ['南岸温室', '旧钟楼顶', '洗衣房后巷', '三号渡口', '糖厂旧址', '社区活动中心', '图书馆负一层', '天桥下的花坛'],
    foods: ['蒸南瓜', '隔夜面包', '雨后的蚯蚓', '橘子皮', '电暖器烘热的袜子', '别人的剩饭（已获许可）', '三明治里的生菜', '便利店的关东煮汤'],
    habits: ['每天午睡十一次', '见谁都先鞠一躬', '把袜子藏进沙发缝', '喜欢趴在打印机上取暖', '打雷时钻进衣柜', '对着镜子练习凶', '收集瓶盖并按颜色排队', '在电梯里假装自己是一只包', '听见音乐就原地转圈', '把拖鞋摆成一条直线'],
    rumors: ['说它会在深夜替人关灯', '说它其实不会游泳', '说它认路全靠闻', '说它一年只叫一次', '说它记得每个喂过它的人', '说它怕痒', '说它偷偷上过电视', '说它跟楼下的猫有交情']
  };

  const PERSONALITY = {
    pow: '脾气一般，但讲道理。',
    agi: '手比嘴快，嘴比脑子快。',
    brave: '什么都不怕，除了吸尘器。'
  };

  const GUESTS = [
    {
      id: 'alan', name: '阿岚', job: '夜班保安', img: 'assets/guest-1.jpg',
      need: { stat: 'brave', min: 7 },
      greet: '3 号楼的楼道灯坏了三天，物业说下周。',
      ask: '我想要一只……不怕黑的。',
      success: '昨晚它蹲在楼梯口，一动不动。我站在它后面，忽然就不慌了。',
      fail: '它刚才躲到我腿后面去了。比我还快。',
      scene: 'corridor',
      beats: ['走廊的灯闪了两下，灭了。', '楼梯口有什么东西，慢慢站了起来。', '它回头看了你一眼，在等你的决定。']
    },
    {
      id: 'xiaoman', name: '小满', job: '外卖骑手', img: 'assets/guest-2.jpg',
      need: { stat: 'agi', min: 7 },
      greet: '晚高峰。我今天爬了一百二十层楼。',
      ask: '要能跑、腿脚利索的。最好别把汤洒了。',
      success: '它跑得比我快，汤一滴没洒。我怀疑它超速了。',
      fail: '它把汤洒了。然后自己喝了。',
      scene: 'street',
      beats: ['电梯坏了。二十七楼。', '汤在箱子里晃。', '红灯还剩十秒。']
    },
    {
      id: 'laozhou', name: '老周', job: '麻将馆老板', img: 'assets/guest-3.jpg',
      need: { stat: 'pow', min: 7 },
      greet: '馆里总有人输钱摔牌。摔的还是我的牌。',
      ask: '要看着就不好惹的。别真咬人。',
      success: '它往门口一坐，那帮人讲话都小声了。挺好。',
      fail: '它被人家一根火腿肠收买了。还摇尾巴。',
      scene: 'parlor',
      beats: ['它被按在牌桌边坐下。', '对家把一张牌摔在桌上。', '整间屋子都在看它。']
    },
    {
      id: 'tutu', name: '图图', job: '小学三年级', img: 'assets/guest-4.jpg',
      need: { stat: 'brave', min: 7 },
      greet: '一打雷我就睡不着。我妈说是我胆子小。',
      ask: '我想要一只……打雷的时候不会跑的。',
      success: '昨天打雷，它先跑到我床上，然后才抖。我们扯平了。',
      fail: '雷一响，它钻进了我的书包。书包是我的。',
      scene: 'bedroom',
      beats: ['半夜，第一声雷。', '窗户被风吹得咣咣响。', '她把手伸出被子，等它。']
    }
  ];

  // ---------- 随机 ----------
  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function pick(arr, rng) { return arr[Math.floor(rng() * arr.length)]; }
  function hash(str) {
    var h = 2166136261;
    for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return (h >>> 0);
  }
  function pickBy(arr, seed) { return arr[seed % arr.length]; }

  // ---------- 生物 ----------
  function byId(list, id) {
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return list[0];
  }

  function statsOf(c) {
    var s = { pow: BASE, agi: BASE, brave: BASE };
    var parts = [byId(BODIES, c.body), byId(HEADS, c.head), byId(CROWNS, c.crown), byId(TAILS, c.tail)];
    parts.forEach(function (part) {
      var d = part.stats || {};
      STAT_KEYS.forEach(function (k) { if (d[k]) s[k] += d[k]; });
    });
    STAT_KEYS.forEach(function (k) { s[k] = Math.max(1, Math.min(10, s[k])); });
    return s;
  }

  function nameOf(c) {
    return byId(PALETTES, c.palette).adj + byId(CROWNS, c.crown).name + byId(BODIES, c.body).name;
  }

  function entryOf(c) {
    var h = hash(String(c.id) + (c.palette || '') + (c.body || ''));
    return nameOf(c) + '，育于' + pickBy(LEXICON.places, h) +
      '。以' + pickBy(LEXICON.foods, h >> 3) + '为主食，' +
      pickBy(LEXICON.habits, h >> 6) + '。邻里' + pickBy(LEXICON.rumors, h >> 9) + '。';
  }

  function personalityOf(c) {
    var s = statsOf(c);
    var best = 'pow';
    STAT_KEYS.forEach(function (k) { if (s[k] > s[best]) best = k; });
    return PERSONALITY[best];
  }

  function makeCreature(parts, id, gen, parents) {
    return {
      id: id,
      body: parts.body, head: parts.head, crown: parts.crown, tail: parts.tail,
      palette: parts.palette,
      gen: gen || 1,
      parents: parents || null
    };
  }

  function randomCreature(rng, id) {
    return makeCreature({
      body: pick(BODIES, rng).id,
      head: pick(HEADS, rng).id,
      crown: pick(CROWNS, rng).id,
      tail: pick(TAILS, rng).id,
      palette: pick(PALETTES, rng).id
    }, id, 1, null);
  }

  var MUTATE_PART = 0.09;
  var MUTATE_PALETTE = 0.14;

  function breed(a, b, rng, id) {
    var slots = ['body', 'head', 'crown', 'tail'];
    var lists = { body: BODIES, head: HEADS, crown: CROWNS, tail: TAILS };
    var out = {};
    slots.forEach(function (k) {
      out[k] = (rng() < MUTATE_PART) ? pick(lists[k], rng).id : (rng() < 0.5 ? a : b)[k];
    });
    out.palette = (rng() < MUTATE_PALETTE) ? pick(PALETTES, rng).id : (rng() < 0.5 ? a : b).palette;
    return makeCreature(out, id, Math.max(a.gen, b.gen) + 1, [a.id, b.id]);
  }

  // ---------- 试炼 ----------
  function trial(creature, guest, rng) {
    var stat = statsOf(creature)[guest.need.stat];
    var beats = [];
    for (var i = 0; i < 3; i++) {
      var roll = stat + Math.floor(rng() * 6);
      beats.push({ roll: roll, need: guest.need.min, ok: roll >= guest.need.min });
    }
    var win = beats.filter(function (b) { return b.ok; }).length;
    return { beats: beats, wins: win, passed: win >= 2, stat: stat, qualified: stat >= guest.need.min };
  }

  return {
    STAT_KEYS: STAT_KEYS, STAT_LABELS: STAT_LABELS, BASE: BASE,
    PALETTES: PALETTES, BODIES: BODIES, HEADS: HEADS, CROWNS: CROWNS, TAILS: TAILS,
    LEXICON: LEXICON, GUESTS: GUESTS,
    mulberry32: mulberry32, hash: hash, statsOf: statsOf, nameOf: nameOf,
    entryOf: entryOf, personalityOf: personalityOf, randomCreature: randomCreature,
    breed: breed, trial: trial, makeCreature: makeCreature
  };
});
