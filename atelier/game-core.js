/* 造物馆 · 核心逻辑
 * 纯逻辑，不碰 DOM。浏览器挂 window.ATELIER，Node 下 module.exports。
 *
 * 生物由 8 个离散基因 + 2 个连续基因组成：
 *   身 / 脸 / 角 / 背 / 尾 / 眼 / 纹 / 足   ×   体型 size、颈长 neck
 * 离散组合 4^7 × 2 × 6 = 196,608 种基础形态，体型颈长再连续变化。
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.ATELIER = factory();
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  var STAT_KEYS = ['pow', 'agi', 'brave'];
  var STAT_LABELS = { pow: '力气', agi: '灵巧', brave: '胆量' };
  var BASE = 2;

  var PALETTES = [
    { id: 'mint',  adj: '薄荷', main: '#86D3BF', light: '#D9F1E9', deep: '#5FAF9C', accent: '#F29B9B' },
    { id: 'coral', adj: '落日', main: '#F4A69C', light: '#FBDAD3', deep: '#D97F76', accent: '#F6C453' },
    { id: 'honey', adj: '蜜糖', main: '#EDBE5C', light: '#F9E9C0', deep: '#C99A3C', accent: '#F29B9B' },
    { id: 'sky',   adj: '晴空', main: '#8CC4E6', light: '#D6EAF7', deep: '#679FC4', accent: '#F29B9B' },
    { id: 'lilac', adj: '葡萄', main: '#B2A0DE', light: '#E2DAF6', deep: '#8C79BE', accent: '#F6C453' },
    { id: 'moss',  adj: '青苔', main: '#A6C77E', light: '#DFEDC6', deep: '#83A45D', accent: '#F29B9B' }
  ];

  // w = 稀有度权重
  var PARTS = {
    body: [
      { id: 'round', name: '圆兽',   rx: 36, ry: 32, legH: 12, stats: { pow: 1, brave: 1 }, w: 0 },
      { id: 'slim',  name: '长足兽', rx: 24, ry: 40, legH: 20, stats: { agi: 2 }, w: 0 },
      { id: 'stout', name: '墩兽',   rx: 42, ry: 25, legH: 7,  stats: { pow: 2, agi: -1 }, w: 0 },
      { id: 'bean',  name: '豆兽',   rx: 30, ry: 33, legH: 9,  stats: { agi: 1, brave: 1 }, w: 0 }
    ],
    head: [
      { id: 'circle', name: '圆脸', hw: 58, hh: 58, stats: { brave: 1 }, w: 0 },
      { id: 'square', name: '方脸', hw: 56, hh: 52, stats: { pow: 1 }, w: 0 },
      { id: 'point',  name: '尖脸', hw: 60, hh: 66, stats: { agi: 1 }, w: 0 },
      { id: 'wide',   name: '宽脸', hw: 74, hh: 44, stats: { brave: 1, pow: 1 }, w: 0 }
    ],
    crown: [
      { id: 'ears',   name: '垂耳', stats: { agi: 1 }, w: 0 },
      { id: 'horn',   name: '独角', stats: { pow: 1, brave: 1 }, w: 1 },
      { id: 'antler', name: '双角', stats: { pow: 2 }, w: 1 },
      { id: 'sprout', name: '叶芽', stats: { brave: 1, agi: 1 }, w: 0 }
    ],
    back: [
      { id: 'none',   name: '光背', stats: { agi: 1 }, w: 0 },
      { id: 'fin',    name: '背鳍', stats: { agi: 1, brave: 1 }, w: 0 },
      { id: 'spikes', name: '背刺', stats: { pow: 1, brave: 1 }, w: 1 },
      { id: 'shell',  name: '甲壳', stats: { brave: 2, agi: -1 }, w: 2 }
    ],
    tail: [
      { id: 'curl',   name: '卷尾', stats: { agi: 1 }, w: 0 },
      { id: 'stripe', name: '纹尾', stats: { brave: 1 }, w: 0 },
      { id: 'puff',   name: '膨尾', stats: { pow: 1 }, w: 0 },
      { id: 'thin',   name: '细尾', stats: { agi: 1 }, w: 0 }
    ],
    eyes: [
      { id: 'dot',     name: '豆眼', stats: { agi: 1 }, w: 0 },
      { id: 'big',     name: '大眼', stats: { brave: 1 }, w: 0 },
      { id: 'cyclops', name: '独眼', stats: { pow: 1, brave: 1 }, w: 2 },
      { id: 'sleepy',  name: '眯眼', stats: { brave: 1 }, w: 0 }
    ],
    pattern: [
      { id: 'none',    name: '素色', stats: {}, w: 0 },
      { id: 'spots',   name: '斑点', stats: { agi: 1 }, w: 0 },
      { id: 'stripes', name: '条纹', stats: { brave: 1 }, w: 0 },
      { id: 'speckle', name: '碎斑', stats: { pow: 1 }, w: 0 }
    ],
    mouth: [
      { id: 'small', name: '小嘴', stats: { agi: 1 }, w: 0 },
      { id: 'smile', name: '微笑', stats: { brave: 1 }, w: 0 },
      { id: 'grin',  name: '咧嘴', stats: { pow: 1 }, w: 0 },
      { id: 'beak',  name: '鸟喙', stats: { pow: 1, brave: 1 }, w: 1 }
    ],
    legs: [
      { id: 'two',  name: '双足', stats: { agi: 1 }, w: 0 },
      { id: 'four', name: '四足', stats: { pow: 1, brave: 1, agi: -1 }, w: 1 }
    ]
  };

  var GENES = ['body', 'head', 'crown', 'back', 'tail', 'eyes', 'mouth', 'pattern', 'legs'];
  var GENE_LABELS = { body: '身', head: '脸', crown: '角', back: '背', tail: '尾', eyes: '眼', mouth: '口', pattern: '纹', legs: '足' };

  var LEXICON = {
    places: ['南岸温室', '旧钟楼顶', '洗衣房后巷', '三号渡口', '糖厂旧址', '社区活动中心', '图书馆负一层', '天桥下的花坛', '废品站后院', '冷库门口'],
    foods: ['蒸南瓜', '隔夜面包', '雨后的蚯蚓', '橘子皮', '电暖器烘热的袜子', '别人的剩饭（已获许可）', '三明治里的生菜', '便利店的关东煮汤', '打印机散热的暖风', '没吃完的生日蛋糕'],
    habits: ['每天午睡十一次', '见谁都先鞠一躬', '把袜子藏进沙发缝', '喜欢趴在打印机上取暖', '打雷时钻进衣柜', '对着镜子练习凶', '收集瓶盖并按颜色排队', '在电梯里假装自己是一只包', '听见音乐就原地转圈', '把拖鞋摆成一条直线', '替人看包，看完就忘', '把快递盒叠成城堡'],
    rumors: ['说它会在深夜替人关灯', '说它其实不会游泳', '说它认路全靠闻', '说它一年只叫一次', '说它记得每个喂过它的人', '说它怕痒', '说它偷偷上过电视', '说它跟楼下的猫有交情', '说它认字，但只认价签', '说它冬天会自己开暖气']
  };

  var PERSONALITY = {
    pow: '脾气一般，但讲道理。',
    agi: '手比嘴快，嘴比脑子快。',
    brave: '什么都不怕，除了吸尘器。'
  };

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
  function pickBy(arr, seed) { return arr[Math.abs(seed | 0) % arr.length]; }
  function byId(list, id) {
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return list[0];
  }
  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

  // ---------- 生物 ----------
  function statsOf(c) {
    var s = { pow: BASE, agi: BASE, brave: BASE };
    GENES.forEach(function (g) {
      var d = byId(PARTS[g], c[g]).stats || {};
      STAT_KEYS.forEach(function (k) { if (d[k]) s[k] += d[k]; });
    });
    var size = (c.size == null ? 1 : c.size);
    var neck = (c.neck == null ? 1 : c.neck);
    s.pow += Math.round((size - 1) * 6);
    s.agi += -Math.round((size - 1) * 4) + Math.round((neck - 1) * 3);
    STAT_KEYS.forEach(function (k) { s[k] = clamp(Math.round(s[k]), 1, 10); });
    return s;
  }

  function topStat(c) {
    var s = statsOf(c), best = 'pow';
    STAT_KEYS.forEach(function (k) { if (s[k] > s[best]) best = k; });
    return best;
  }

  function rarityOf(c) {
    var w = 0;
    GENES.forEach(function (g) { w += (byId(PARTS[g], c[g]).w || 0); });
    if (c.size > 1.15 || c.size < 0.88) w += 1;
    var stars = w <= 1 ? 1 : (w <= 3 ? 2 : 3);
    return { stars: stars, score: w, label: stars === 3 ? '稀有' : stars === 2 ? '少见' : '普通' };
  }

  function sizeWord(c) {
    if (c.size == null) return '中等';
    return c.size > 1.12 ? '大只' : c.size < 0.92 ? '小只' : '中等';
  }

  function nameOf(c) {
    return byId(PALETTES, c.palette).adj + byId(PARTS.crown, c.crown).name + byId(PARTS.body, c.body).name;
  }

  function entryOf(c) {
    var h = hash(String(c.id) + (c.palette || '') + (c.body || '') + (c.eyes || ''));
    return nameOf(c) + '，' + sizeWord(c) + '，育于' + pickBy(LEXICON.places, h) +
      '。以' + pickBy(LEXICON.foods, h >>> 3) + '为主食，' +
      pickBy(LEXICON.habits, h >>> 6) + '。邻里' + pickBy(LEXICON.rumors, h >>> 9) + '。';
  }

  function personalityOf(c) { return PERSONALITY[topStat(c)]; }

  function partsOf(c) {
    return GENES.map(function (g) {
      return { gene: g, label: GENE_LABELS[g], name: byId(PARTS[g], c[g]).name };
    });
  }

  function makeCreature(genes, id, gen, parents, extra) {
    var c = { id: id, gen: gen || 1, parents: parents || null, size: 1, neck: 1, inh: null, palette: genes.palette };
    GENES.forEach(function (g) { c[g] = genes[g]; });
    if (extra) { c.size = extra.size; c.neck = extra.neck; if (extra.inh) c.inh = extra.inh; }
    return c;
  }

  function randomCreature(rng, id) {
    var g = {};
    GENES.forEach(function (k) { g[k] = pick(PARTS[k], rng).id; });
    g.palette = pick(PALETTES, rng).id;
    return makeCreature(g, id, 1, null, {
      size: 0.86 + rng() * 0.34,
      neck: 0.66 + rng() * 0.84
    });
  }

  var MUTATE_GENE = 0.09;
  var MUTATE_PALETTE = 0.14;

  function breed(a, b, rng, id) {
    var g = {}, inh = {};
    GENES.forEach(function (k) {
      if (rng() < MUTATE_GENE) { g[k] = pick(PARTS[k], rng).id; inh[k] = 'mut'; }
      else { var from = rng() < 0.5 ? 0 : 1; g[k] = from === 0 ? a[k] : b[k]; inh[k] = from; }
    });
    if (rng() < MUTATE_PALETTE) { g.palette = pick(PALETTES, rng).id; inh.palette = 'mut'; }
    else { inh.palette = rng() < 0.5 ? 0 : 1; g.palette = inh.palette === 0 ? a.palette : b.palette; }

    var size = clamp((a.size + b.size) / 2 + (rng() - 0.5) * 0.12, 0.82, 1.24);
    var neck = clamp((a.neck + b.neck) / 2 + (rng() - 0.5) * 0.14, 0.62, 1.58);
    return makeCreature(g, id, Math.max(a.gen, b.gen) + 1, [a.id, b.id], { size: size, neck: neck, inh: inh });
  }

  // 给出"把哪个零件换成什么"的建议
  function suggestSwap(c, key) {
    var best = null;
    GENES.forEach(function (g) {
      var cur = byId(PARTS[g], c[g]);
      var curV = (cur.stats && cur.stats[key]) || 0;
      PARTS[g].forEach(function (p) {
        var v = (p.stats && p.stats[key]) || 0;
        if (v > curV && (!best || v - curV > best.gain)) {
          best = { gene: g, label: GENE_LABELS[g], from: cur.name, to: p.name, gain: v - curV };
        }
      });
    });
    return best;
  }

  // ---------- 试炼 ----------
  // 每位客人 1–2 条需求。三拍轮流考，赢两拍过关；属性 + d6 必须超过需求线。
  function trial(creature, guest, rng) {
    var s = statsOf(creature);
    var needs = guest.needs;
    var beats = [];
    for (var i = 0; i < 3; i++) {
      var n = needs[i % needs.length];
      var stat = s[n.stat];
      var die = 1 + Math.floor(rng() * 6);
      var roll = stat + die;
      beats.push({ stat: n.stat, min: n.min, statVal: stat, die: die, roll: roll, ok: roll > n.min });
    }
    var wins = beats.filter(function (x) { return x.ok; }).length;
    var qualified = needs.every(function (n) { return s[n.stat] >= n.min; });
    return { beats: beats, wins: wins, passed: wins >= 2, qualified: qualified, needs: needs, stats: s };
  }

  // 差得最多的那条需求
  function weakestNeed(creature, guest) {
    var s = statsOf(creature);
    var worst = guest.needs[0];
    guest.needs.forEach(function (n) {
      if (n.min - s[n.stat] > worst.min - s[worst.stat]) worst = n;
    });
    return worst;
  }

  // ---------- 客人 ----------
  var GUESTS = [
    {
      id: 'alan', name: '阿岚', job: '夜班保安', img: 'assets/guest-1.jpg',
      need: { stat: 'brave', min: 7 }, scene: 'corridor',
      greet: '3 号楼的楼道灯坏了三天，物业说下周。',
      ask: '我想要一只……不怕黑的。',
      why: '我值夜班，一个人巡逻到凌晨四点。',
      success: '昨晚它蹲在楼梯口，一动不动。我站在它后面，忽然就不慌了。',
      fail: '它刚才躲到我腿后面去了。比我还快。',
      beats: ['走廊的灯闪了两下，灭了。', '楼梯口有什么东西，慢慢站了起来。', '它回头看了你一眼，在等你的决定。']
    },
    {
      id: 'xiaoman', name: '小满', job: '外卖骑手', img: 'assets/guest-2.jpg',
      need: { stat: 'agi', min: 7 }, scene: 'street',
      greet: '晚高峰。我今天爬了一百二十层楼。',
      ask: '要能跑、腿脚利索的。最好别把汤洒了。',
      why: '单子超时一分钟，扣三块。',
      success: '它跑得比我快，汤一滴没洒。我怀疑它超速了。',
      fail: '它把汤洒了。然后自己喝了。',
      beats: ['电梯坏了。二十七楼。', '汤在箱子里晃。', '红灯还剩十秒。']
    },
    {
      id: 'laozhou', name: '老周', job: '麻将馆老板', img: 'assets/guest-3.jpg',
      need: { stat: 'pow', min: 7 }, scene: 'parlor',
      greet: '馆里总有人输钱摔牌。摔的还是我的牌。',
      ask: '要看着就不好惹的。别真咬人。',
      why: '这个月赔了三副牌。',
      success: '它往门口一坐，那帮人讲话都小声了。挺好。',
      fail: '它被人家一根火腿肠收买了。还摇尾巴。',
      beats: ['它被按在牌桌边坐下。', '对家把一张牌摔在桌上。', '整间屋子都在看它。']
    },
    {
      id: 'tutu', name: '图图', job: '小学三年级', img: 'assets/guest-4.jpg',
      need: { stat: 'brave', min: 7 }, scene: 'bedroom',
      greet: '一打雷我就睡不着。我妈说是我胆子小。',
      ask: '我想要一只……打雷的时候不会跑的。',
      why: '它不用很厉害，只要别先跑。',
      success: '昨天打雷，它先跑到我床上，然后才抖。我们扯平了。',
      fail: '雷一响，它钻进了我的书包。书包是我的。',
      beats: ['半夜，第一声雷。', '窗户被风吹得咣咣响。', '她把手伸出被子，等它。']
    },
    {
      id: 'chen', name: '陈医生', job: '急诊科', img: 'assets/guest-5.jpg',
      need: { stat: 'brave', min: 8 }, scene: 'corridor',
      greet: '我一晚上要签七张病危通知。',
      ask: '要一只……不发抖的。',
      why: '我不能在病人面前手抖。',
      success: '它站在我脚边，从头到尾没动。我今天手很稳。',
      fail: '它比我抖得还厉害。护士笑了。',
      beats: ['凌晨三点，走廊还是亮的。', '推床从你面前经过。', '有人在你身后喊了一声。']
    },
    {
      id: 'he', name: '何阿姨', job: '广场舞领队', img: 'assets/guest-6.jpg',
      need: { stat: 'agi', min: 8 }, scene: 'street',
      greet: '我们队要参加街道比赛，差一个领舞。',
      ask: '要灵活的，能跟得上拍子。',
      why: '音响也坏了，一并解决最好。',
      success: '它跳得比我还夸张。评委给了满分。',
      fail: '它踩了我三次脚，还踩错了拍。',
      beats: ['音响里放出第一拍。', '队形要往左移两步。', '后面的大姐踩到了你的尾巴。']
    },
    {
      id: 'wei', name: '老魏', job: '修表匠', img: 'assets/guest-7.jpg',
      needs: [{ stat: 'agi', min: 7 }, { stat: 'brave', min: 5 }], scene: 'parlor',
      greet: '我这手啊，抖了。以前能夹起一根头发。',
      ask: '要手稳的，能帮我递零件。',
      why: '我不想关门。',
      success: '它递镊子比我稳。今天修好了三只表。',
      fail: '它把一盒游丝打翻了。我们找了两个小时。',
      beats: ['桌上摊着十七个零件。', '最小那颗滚到了桌边。', '你的手开始抖。']
    },
    {
      id: 'du', name: '小杜', job: '便利店夜班', img: 'assets/guest-8.jpg',
      needs: [{ stat: 'brave', min: 7 }, { stat: 'agi', min: 5 }], scene: 'street',
      greet: '凌晨两点的店，只有我和关东煮。',
      ask: '要一个……能陪我站到天亮的。',
      why: '不是怕，就是……太安静了。',
      success: '它蹲在收银台上打呼。我居然觉得安心。',
      fail: '它对着自动门叫了一整晚。',
      beats: ['凌晨两点，自动门响了一声。', '没有人进来。', '关东煮的汤在咕嘟。']
    },
    {
      id: 'ami', name: '阿米', job: '乐队鼓手', img: 'assets/guest-9.jpg',
      needs: [{ stat: 'agi', min: 8 }, { stat: 'brave', min: 6 }], scene: 'parlor',
      greet: '我们鼓手跑了，明天有演出。',
      ask: '要节奏感好的，能打拍子的。',
      why: '票都卖出去了。',
      success: '它打的是四四拍，但加了花。观众疯了。',
      fail: '它把军鼓敲漏了。我们赔了钱。',
      beats: ['第一小节。', '第二小节，吉他手跟丢了。', '所有人都在等鼓点。']
    },
    {
      id: 'jin', name: '老金', job: '废品站老板', img: 'assets/guest-10.jpg',
      needs: [{ stat: 'pow', min: 8 }, { stat: 'brave', min: 5 }], scene: 'street',
      greet: '我这院子，堆了三十年的东西。',
      ask: '要能扛的，帮我搬铁。',
      why: '腰不行了。',
      success: '它一趟顶我三趟。今天清出半亩地。',
      fail: '它被一台旧洗衣机吓跑了。',
      beats: ['一捆角铁，两百斤。', '三轮车陷进了泥里。', '旁边还有半吨废纸。']
    },
    {
      id: 'mili', name: '米粒', job: '幼师', img: 'assets/guest-11.jpg',
      needs: [{ stat: 'brave', min: 7 }, { stat: 'agi', min: 6 }], scene: 'bedroom',
      greet: '班里二十个孩子，午睡时间只有我一个大人。',
      ask: '要温柔一点的，别吓着孩子。',
      why: '但它得能镇住场子。',
      success: '它往地毯上一趴，二十个孩子全睡了。',
      fail: '它把最胆小的那个吓哭了。',
      beats: ['午睡时间。', '有个孩子做噩梦，在哭。', '另外十九个正在看你。']
    },
    {
      id: 'taotao', name: '陶陶', job: '分拣员', img: 'assets/guest-12.jpg',
      needs: [{ stat: 'pow', min: 8 }, { stat: 'agi', min: 6 }], scene: 'street',
      greet: '双十一，我们站点一天三十万件。',
      ask: '要快、要能扛，最好不知疲倦。',
      why: '我这胳膊已经抬不起来了。',
      success: '它一个小时分完了一条线。站长给它发了工牌。',
      fail: '它把两个件分错了城市。',
      beats: ['传送带不停。', '上面堆了半人高的包裹。', '下一车还有十分钟到。']
    }
  ];

  // 只写了一条需求的客人，统一成数组
  GUESTS.forEach(function (g) { if (!g.needs) g.needs = [g.need]; });

  var OPENING = [
    { t: '造物馆', s: '城郊，一家修表铺改的店。' },
    { t: '配种机', s: '柜台上只有一台配种机。投两只进去，出来一只新的。' },
    { t: '零件', s: '零件从哪儿来，馆长从不解释。客人也不问。' },
    { t: '规矩', s: '客人带一句话来，带走一只刚好的。试炼不过，就再配一只——零件是免费的。' }
  ];

  var ENDING = {
    t: '打烊',
    s: '钥匙留在了柜台上。',
    note: '零件不知来处，客人不问归途。'
  };

  return {
    STAT_KEYS: STAT_KEYS, STAT_LABELS: STAT_LABELS, BASE: BASE,
    PALETTES: PALETTES, PARTS: PARTS, GENES: GENES, GENE_LABELS: GENE_LABELS,
    LEXICON: LEXICON, GUESTS: GUESTS, OPENING: OPENING, ENDING: ENDING,
    mulberry32: mulberry32, hash: hash, byId: byId, clamp: clamp,
    statsOf: statsOf, topStat: topStat, rarityOf: rarityOf, sizeWord: sizeWord,
    nameOf: nameOf, entryOf: entryOf, personalityOf: personalityOf, partsOf: partsOf,
    randomCreature: randomCreature, breed: breed, trial: trial, suggestSwap: suggestSwap,
    weakestNeed: weakestNeed, makeCreature: makeCreature
  };
});
