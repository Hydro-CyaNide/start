/**
 * 《星轨回响 / Astral Echo》战斗内核。
 *
 * 纯逻辑：不碰 DOM、不碰音频、不读时钟，所有随机走可复现的种子随机数。
 * 浏览器里挂在 window.AstralCore，Node 里可以直接加载来做平衡性模拟。
 */
;(function (global) {
  'use strict'

  // ---------------------------------------------------------------- 元素

  var ELEMENTS = {
    pyro: { id: 'pyro', name: '火', glyph: '火', color: '#ff7250', soft: 'rgba(255,114,80,.18)' },
    cryo: { id: 'cryo', name: '冰', glyph: '冰', color: '#69d4ff', soft: 'rgba(105,212,255,.18)' },
    electro: { id: 'electro', name: '雷', glyph: '雷', color: '#b98cff', soft: 'rgba(185,140,255,.18)' },
    anemo: { id: 'anemo', name: '风', glyph: '风', color: '#74e3bd', soft: 'rgba(116,227,189,.18)' }
  }

  // ---------------------------------------------------------------- 角色

  var CAST = {
    yanli: {
      id: 'yanli',
      name: '焰璃',
      title: '赤羽的剑锋',
      element: 'pyro',
      maxHp: 320,
      atk: 44,
      portrait: 'assets/char-pyro.jpg',
      basic: { name: '燎刃', mult: 1, targeting: 'single', brief: '单体 100% · +1 战技点', desc: '单体 100% 攻击，火元素附着，回复 1 点战技点' },
      skill: { name: '焚风斩', mult: 2, targeting: 'single', cost: 1, brief: '单体 200% · 火附着', desc: '单体 200% 攻击，火元素附着' },
      ult: { name: '天火·烬灭', mult: 3.2, splash: 0.8, targeting: 'single', brief: '单体 320% + 80% 溅射', desc: '单体 320% 攻击，其余敌人受到 80% 溅射' }
    },
    shuangjian: {
      id: 'shuangjian',
      name: '霜见',
      title: '寂雪的弦音',
      element: 'cryo',
      maxHp: 285,
      atk: 47,
      portrait: 'assets/char-cryo.jpg',
      basic: { name: '弦月', mult: 1, targeting: 'single', brief: '单体 100% · +1 战技点', desc: '单体 100% 攻击，冰元素附着，回复 1 点战技点' },
      skill: { name: '霜棱箭', mult: 1.75, targeting: 'single', cost: 1, debuff: 'chill', brief: '单体 175% · 冰附着 · 减攻', desc: '单体 175% 攻击，冰元素附着，并使其攻击力降低 25%（2 回合）' },
      ult: { name: '凛冬·终矢', mult: 4.3, targeting: 'single', brief: '单体 430% · 冰附着', desc: '单体 430% 攻击，冰元素附着' }
    },
    tingyu: {
      id: 'tingyu',
      name: '霆羽',
      title: '紫电的囚笼',
      element: 'electro',
      maxHp: 265,
      atk: 41,
      portrait: 'assets/char-electro.jpg',
      basic: { name: '电棘', mult: 0.95, targeting: 'single', brief: '单体 95% · +1 战技点', desc: '单体 95% 攻击，雷元素附着，回复 1 点战技点' },
      skill: { name: '雷网', mult: 1.45, targeting: 'all', cost: 1, brief: '全体 145% · 雷附着', desc: '对全体敌人造成 145% 攻击，雷元素附着' },
      ult: { name: '万雷天牢', mult: 1.95, targeting: 'all', brief: '全体 195% · 雷附着', desc: '对全体敌人造成 195% 攻击，雷元素附着' }
    }
  }

  var PARTY_ORDER = ['yanli', 'shuangjian', 'tingyu']

  // ---------------------------------------------------------------- 敌人

  var FOES = {
    puppet: {
      id: 'puppet',
      name: '残响傀儡',
      art: 'assets/enemy-drone.jpg',
      maxHp: 420,
      atk: 45,
      moves: ['strike', 'strike', 'heavy']
    },
    hunter: {
      id: 'hunter',
      name: '虚空游猎',
      art: 'assets/enemy-drone.jpg',
      maxHp: 540,
      atk: 52,
      moves: ['strike', 'sweep', 'charge']
    },
    boss: {
      id: 'boss',
      name: '星核·蚀',
      art: 'assets/enemy-boss.jpg',
      maxHp: 3000,
      atk: 66,
      moves: ['strike', 'heavy', 'sweep'],
      enrageAt: 0.5
    }
  }

  var MOVES = {
    strike: { kind: 'strike', label: '挥击', mult: 1, targeting: 'single' },
    heavy: { kind: 'heavy', label: '蓄力重击', mult: 1.85, targeting: 'single' },
    sweep: { kind: 'sweep', label: '横扫', mult: 0.62, targeting: 'all' },
    charge: { kind: 'charge', label: '蓄能', mult: 0, targeting: 'self' }
  }

  var WAVES = [
    { name: '第一波 · 残响回廊', foes: ['puppet', 'puppet'] },
    { name: '第二波 · 游猎群', foes: ['hunter', 'hunter', 'puppet'] },
    { name: '第三波 · 星核之蚀', foes: ['boss'] }
  ]

  // ---------------------------------------------------------------- 祝福

  var BLESSINGS = [
    {
      id: 'edge', name: '星轨·锋芒', detail: '全队攻击力 +14%',
      apply: function (state) { state.mods.atkPct += 0.14 }
    },
    {
      id: 'bulwark', name: '星轨·坚壁', detail: '全队最大生命 +18%，并回复 35% 生命',
      apply: function (state) {
        state.mods.hpPct += 0.18
        state.party.forEach(function (member) {
          member.maxHp = Math.round(member.baseMaxHp * (1 + state.mods.hpPct))
          member.hp = Math.min(member.maxHp, member.hp + Math.round(member.maxHp * 0.35))
        })
      }
    },
    {
      id: 'flow', name: '星轨·疾奏', detail: '战技点上限 +1，立即回满',
      apply: function (state) {
        state.spMax += 1
        state.sp = state.spMax
      }
    },
    {
      id: 'reso', name: '星轨·共鸣', detail: '元素反应伤害 +35%',
      apply: function (state) { state.mods.reactionPct += 0.35 }
    },
    {
      id: 'surge', name: '星轨·起势', detail: '之后每场战斗开始时全队能量 +35',
      apply: function (state) { state.mods.ultStart += 35 }
    },
    {
      id: 'regen', name: '星轨·治愈', detail: '每回合结束回复全队 3% 最大生命',
      apply: function (state) { state.mods.regenPct += 0.03 }
    }
  ]

  // ---------------------------------------------------------------- 工具

  function mulberry32(seed) {
    var a = seed >>> 0
    return function () {
      a |= 0
      a = (a + 0x6D2B79F5) | 0
      var t = Math.imul(a ^ (a >>> 15), 1 | a)
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296
    }
  }

  function uid(prefix, index) {
    return prefix + '-' + index
  }

  function clamp(value, min, max) {
    return value < min ? min : value > max ? max : value
  }

  function aliveMembers(state) {
    return state.party.filter(function (member) { return member.alive })
  }

  function aliveFoes(state) {
    return state.enemies.filter(function (foe) { return foe.alive })
  }

  function foeByUid(state, targetUid) {
    for (var i = 0; i < state.enemies.length; i++) {
      if (state.enemies[i].uid === targetUid) return state.enemies[i]
    }
    return null
  }

  function memberByUid(state, targetUid) {
    for (var i = 0; i < state.party.length; i++) {
      if (state.party[i].uid === targetUid) return state.party[i]
    }
    return null
  }

  function push(state, events, event) {
    events.push(event)
    return event
  }

  function say(state, events, text, tone) {
    state.log.push({ round: state.round, text: text, tone: tone || 'normal' })
    if (state.log.length > 120) state.log.shift()
    events.push({ type: 'log', text: text, tone: tone || 'normal' })
  }

  // ---------------------------------------------------------------- 建局

  function createRun(seed) {
    var state = {
      seed: typeof seed === 'number' ? seed : Math.floor(Math.random() * 2147483647),
      rng: null,
      round: 1,
      wave: 0,
      phase: 'player',
      actorIndex: 0,
      enemyCursor: 0,
      sp: 3,
      spMax: 5,
      party: [],
      enemies: [],
      blessings: [],
      offers: [],
      mods: { atkPct: 0, hpPct: 0, reactionPct: 0, regenPct: 0, ultStart: 0, critRate: 0.12, critDmg: 0.6 },
      log: [],
      stats: { damage: 0, reactions: 0, rounds: 0, ults: 0, killed: 0 },
      result: null
    }
    state.rng = mulberry32(state.seed)

    PARTY_ORDER.forEach(function (id, index) {
      var def = CAST[id]
      state.party.push({
        uid: uid('p', index),
        id: def.id,
        name: def.name,
        title: def.title,
        element: def.element,
        portrait: def.portrait,
        baseMaxHp: def.maxHp,
        maxHp: def.maxHp,
        hp: def.maxHp,
        baseAtk: def.atk,
        energy: 0,
        alive: true,
        atkBuff: 0,
        def: def
      })
    })

    startWave(state, 0)
    return state
  }

  function memberAtk(state, member) {
    return Math.round(member.baseAtk * (1 + state.mods.atkPct + member.atkBuff))
  }

  function foeAtk(state, foe) {
    return Math.round(foe.baseAtk * (1 + (foe.atkBuff || 0)) * (foe.enraged ? 1.3 : 1))
  }

  function startWave(state, waveIndex) {
    state.wave = waveIndex
    state.phase = 'player'
    state.enemyCursor = 0
    state.round = 1
    state.enemies = WAVES[waveIndex].foes.map(function (foeId, index) {
      var def = FOES[foeId]
      return {
        uid: uid('e' + waveIndex, index),
        id: def.id,
        name: def.name,
        art: def.art,
        baseMaxHp: def.maxHp,
        maxHp: def.maxHp,
        hp: def.maxHp,
        baseAtk: def.atk,
        aura: null,
        auraTurns: 0,
        dots: [],
        intent: null,
        alive: true,
        atkBuff: 0,
        chill: 0,
        enraged: false,
        def: def
      }
    })
    state.sp = state.spMax
    state.party.forEach(function (member) {
      if (!member.alive) return
      member.energy = clamp(member.energy + state.mods.ultStart, 0, 100)
      if (waveIndex > 0) member.hp = Math.min(member.maxHp, member.hp + Math.round(member.maxHp * 0.18))
    })
    rollIntents(state)
    state.actorIndex = firstAliveActor(state)
  }

  function firstAliveActor(state) {
    for (var i = 0; i < state.party.length; i++) {
      if (state.party[i].alive) return i
    }
    return -1
  }

  function nextAliveActor(state, from) {
    for (var i = from + 1; i < state.party.length; i++) {
      if (state.party[i].alive) return i
    }
    return -1
  }

  function rollIntents(state) {
    state.enemies.forEach(function (foe) {
      if (!foe.alive) return
      var pool = foe.def.moves
      var kind = pool[Math.floor(state.rng() * pool.length)]
      if (foe.enraged && kind === 'strike' && state.rng() < 0.5) kind = 'heavy'
      var move = MOVES[kind]
      foe.intent = { kind: kind, label: move.label, mult: move.mult, targeting: move.targeting }
    })
  }

  // ---------------------------------------------------------------- 伤害

  function rollDamage(state, atk, mult) {
    var amount = atk * mult
    var crit = state.rng() < state.mods.critRate
    if (crit) amount *= 1 + state.mods.critDmg
    amount *= 0.94 + state.rng() * 0.12
    return { amount: Math.max(1, Math.round(amount)), crit: crit }
  }

  function damageFoe(state, events, foe, rawAmount, element, sourceAtk, crit) {
    if (!foe || !foe.alive) return 0
    var amount = rawAmount
    var reaction = null

    if (element) {
      if (foe.aura && foe.aura !== element) {
        reaction = resolveReaction(state, events, foe, element, sourceAtk)
        if (reaction && reaction.mult) amount = Math.round(amount * reaction.mult)
      }
      if (!reaction || reaction.keepAura !== true) {
        foe.aura = element
        foe.auraTurns = 2
      }
    }

    foe.hp = Math.max(0, foe.hp - amount)
    state.stats.damage += amount
    push(state, events, {
      type: 'damage', side: 'foe', uid: foe.uid, amount: amount, crit: !!crit,
      element: element || null, reaction: reaction ? reaction.name : null, hpAfter: foe.hp
    })
    if (reaction && reaction.name) state.stats.reactions += 1
    if (foe.hp <= 0 && foe.alive) {
      foe.alive = false
      state.stats.killed += 1
      push(state, events, { type: 'death', side: 'foe', uid: foe.uid, name: foe.name })
      say(state, events, foe.name + ' 被击溃', 'good')
    }
    return amount
  }

  function resolveReaction(state, events, foe, element, sourceAtk) {
    var pair = [foe.aura, element].sort().join('+')
    var boost = 1 + state.mods.reactionPct

    if (pair === 'cryo+pyro') {
      say(state, events, '融化！伤害大幅提升', 'reaction')
      push(state, events, { type: 'reaction', name: '融化', uid: foe.uid })
      return { name: '融化', mult: 1 + 0.7 * boost, keepAura: false }
    }

    if (pair === 'electro+pyro') {
      var burst = Math.round(sourceAtk * 0.7 * boost)
      say(state, events, '超载！全场爆炸', 'reaction')
      push(state, events, { type: 'reaction', name: '超载', uid: foe.uid })
      aliveFoes(state).forEach(function (other) {
        if (other.uid === foe.uid) return
        var splashed = Math.max(1, Math.round(burst * 0.55))
        other.hp = Math.max(0, other.hp - splashed)
        state.stats.damage += splashed
        push(state, events, { type: 'damage', side: 'foe', uid: other.uid, amount: splashed, crit: false, element: null, reaction: '超载', hpAfter: other.hp })
        if (other.hp <= 0 && other.alive) {
          other.alive = false
          state.stats.killed += 1
          push(state, events, { type: 'death', side: 'foe', uid: other.uid, name: other.name })
        }
      })
      foe.hp = Math.max(0, foe.hp - burst)
      state.stats.damage += burst
      push(state, events, { type: 'damage', side: 'foe', uid: foe.uid, amount: burst, crit: false, element: null, reaction: '超载', hpAfter: foe.hp })
      if (foe.hp <= 0 && foe.alive) {
        foe.alive = false
        state.stats.killed += 1
        push(state, events, { type: 'death', side: 'foe', uid: foe.uid, name: foe.name })
      }
      return { name: '超载', mult: 1 + 0.2 * boost, keepAura: false }
    }

    if (pair === 'cryo+electro') {
      var dot = Math.max(1, Math.round(sourceAtk * 0.34 * boost))
      foe.dots.push({ element: 'electro', amount: dot, turns: 3 })
      say(state, events, '感电！目标陷入持续雷伤', 'reaction')
      push(state, events, { type: 'reaction', name: '感电', uid: foe.uid })
      return { name: '感电', mult: 1 + 0.1 * boost, keepAura: false }
    }

    var spread = Math.max(1, Math.round(sourceAtk * 0.45 * boost))
    say(state, events, '扩散！元素被吹向四周', 'reaction')
    push(state, events, { type: 'reaction', name: '扩散', uid: foe.uid })
    aliveFoes(state).forEach(function (other) {
      if (other.uid === foe.uid) return
      var keptAura = foe.aura
      other.aura = keptAura
      other.auraTurns = 2
      other.hp = Math.max(0, other.hp - spread)
      state.stats.damage += spread
      push(state, events, { type: 'damage', side: 'foe', uid: other.uid, amount: spread, crit: false, element: null, reaction: '扩散', hpAfter: other.hp })
      if (other.hp <= 0) {
        other.alive = false
        state.stats.killed += 1
        push(state, events, { type: 'death', side: 'foe', uid: other.uid, name: other.name })
      }
    })
    return { name: '扩散', mult: 1 + 0.15 * boost, keepAura: true }
  }

  function damageParty(state, events, member, rawAmount) {
    if (!member || !member.alive) return 0
    var amount = Math.max(1, Math.round(rawAmount))
    member.hp = Math.max(0, member.hp - amount)
    member.energy = clamp(member.energy + 10, 0, 100)
    push(state, events, {
      type: 'damage', side: 'party', uid: member.uid, amount: amount,
      crit: false, element: null, reaction: null, hpAfter: member.hp
    })
    if (member.hp <= 0) {
      member.alive = false
      member.energy = 0
      push(state, events, { type: 'death', side: 'party', uid: member.uid, name: member.name })
      say(state, events, member.name + ' 倒下了', 'bad')
    }
    return amount
  }

  // ---------------------------------------------------------------- 玩家行动

  function currentActor(state) {
    if (state.actorIndex < 0) return null
    return state.party[state.actorIndex] || null
  }

  function actionsFor(state) {
    var actor = currentActor(state)
    if (!actor) return []
    var canUlt = actor.energy >= 100
    var canSkill = state.sp > 0
    return [
      { id: 'basic', name: actor.def.basic.name, mult: actor.def.basic.mult, targeting: actor.def.basic.targeting, enabled: true, note: '+1 战技点' },
      { id: 'skill', name: actor.def.skill.name, mult: actor.def.skill.mult, targeting: actor.def.skill.targeting, enabled: canSkill, note: canSkill ? '-1 战技点' : '战技点不足' },
      { id: 'ult', name: actor.def.ult.name, mult: actor.def.ult.mult, targeting: actor.def.ult.targeting, enabled: canUlt, note: canUlt ? '终结技' : (100 - actor.energy) + ' 能量' }
    ]
  }

  function act(state, actionId, targetUid) {
    var events = []
    if (state.phase !== 'player') return events
    var actor = currentActor(state)
    if (!actor || !actor.alive) return events
    var kit = actor.def[actionId]
    if (!kit) return events
    if (actionId === 'skill' && state.sp <= 0) return events
    if (actionId === 'ult' && actor.energy < 100) return events

    var atk = memberAtk(state, actor)
    var targeting = kit.targeting

    if (actionId === 'skill') state.sp = Math.max(0, state.sp - 1)
    if (actionId === 'basic') state.sp = Math.min(state.spMax, state.sp + 1)
    if (actionId === 'ult') {
      actor.energy = 0
      state.stats.ults += 1
      push(state, events, { type: 'ultimate', uid: actor.uid, name: actor.name, skill: kit.name })
      say(state, events, actor.name + ' 施展终结技「' + kit.name + '」', 'ult')
    }

    if (targeting === 'all') {
      aliveFoes(state).forEach(function (foe) {
        var roll = rollDamage(state, atk, kit.mult)
        damageFoe(state, events, foe, roll.amount, actor.element, atk, roll.crit)
      })
    } else {
      var target = foeByUid(state, targetUid)
      if (!target || !target.alive) {
        var list = aliveFoes(state)
        target = list[0] || null
      }
      if (target) {
        var roll = rollDamage(state, atk, kit.mult)
        damageFoe(state, events, target, roll.amount, actor.element, atk, roll.crit)
        if (kit.splash) {
          aliveFoes(state).forEach(function (foe) {
            if (foe.uid === target.uid) return
            var splashRoll = rollDamage(state, atk, kit.splash)
            damageFoe(state, events, foe, splashRoll.amount, null, atk, splashRoll.crit)
          })
        }
        if (kit.debuff === 'chill' && target.alive) {
          target.chill = 2
          say(state, events, target.name + ' 被冰缓，攻击力下降', 'good')
          push(state, events, { type: 'debuff', uid: target.uid, name: '冰缓' })
        }
      }
    }

    if (actionId === 'basic') actor.energy = clamp(actor.energy + 20, 0, 100)
    if (actionId === 'skill') actor.energy = clamp(actor.energy + 30, 0, 100)

    push(state, events, { type: 'sp', value: state.sp, max: state.spMax })
    push(state, events, { type: 'energy', uid: actor.uid, value: actor.energy })

    afterPlayerAction(state, events)
    return events
  }

  function afterPlayerAction(state, events) {
    if (aliveFoes(state).length === 0) {
      if (state.wave >= WAVES.length - 1) {
        state.phase = 'victory'
        state.result = 'victory'
        say(state, events, '星核熄灭，回响止息。', 'ult')
        push(state, events, { type: 'victory' })
      } else {
        state.phase = 'blessing'
        state.offers = offerBlessings(state, 3)
        say(state, events, '战斗结束，拾取一枚星轨祝福', 'good')
        push(state, events, { type: 'blessing' })
      }
      return
    }
    var next = nextAliveActor(state, state.actorIndex)
    if (next === -1) {
      state.phase = 'enemy'
      state.enemyCursor = 0
      beginEnemyPhase(state, events)
      push(state, events, { type: 'enemyPhase' })
    } else {
      state.actorIndex = next
      push(state, events, { type: 'actor', index: next })
    }
  }

  function offerBlessings(state, count) {
    var pool = BLESSINGS.filter(function (item) {
      return state.blessings.indexOf(item.id) === -1
    })
    var picks = []
    while (picks.length < count && pool.length > 0) {
      var index = Math.floor(state.rng() * pool.length)
      picks.push(pool[index])
      pool.splice(index, 1)
    }
    return picks
  }

  function chooseBlessing(state, blessingId) {
    var events = []
    var offer = null
    state.offers.forEach(function (item) { if (item.id === blessingId) offer = item })
    if (!offer) return events
    offer.apply(state)
    state.blessings.push(offer.id)
    state.offers = []
    say(state, events, '获得祝福：' + offer.name, 'good')
    startWave(state, state.wave + 1)
    push(state, events, { type: 'waveStart', wave: state.wave })
    push(state, events, { type: 'actor', index: state.actorIndex })
    return events
  }

  // ---------------------------------------------------------------- 敌方回合

  function beginEnemyPhase(state, events) {
    // 持续伤害先结算
    state.enemies.forEach(function (foe) {
      if (!foe.alive || foe.dots.length === 0) return
      var total = 0
      foe.dots.forEach(function (dot) { total += dot.amount })
      foe.hp = Math.max(0, foe.hp - total)
      state.stats.damage += total
      push(state, events, { type: 'damage', side: 'foe', uid: foe.uid, amount: total, crit: false, element: 'electro', reaction: '感电', hpAfter: foe.hp })
      foe.dots.forEach(function (dot) { dot.turns -= 1 })
      foe.dots = foe.dots.filter(function (dot) { return dot.turns > 0 })
      if (foe.hp <= 0) {
        foe.alive = false
        state.stats.killed += 1
        push(state, events, { type: 'death', side: 'foe', uid: foe.uid, name: foe.name })
      }
    })
    if (aliveFoes(state).length === 0) {
      state.phase = state.wave >= WAVES.length - 1 ? 'victory' : 'blessing'
      state.result = state.phase === 'victory' ? 'victory' : null
      if (state.phase === 'blessing') state.offers = offerBlessings(state, 3)
      push(state, events, { type: state.phase })
    }
  }

  function enemyStep(state) {
    var events = []
    if (state.phase !== 'enemy') return events
    if (aliveFoes(state).length === 0) {
      endRound(state, events)
      return events
    }
    var foe = null
    while (state.enemyCursor < state.enemies.length) {
      var candidate = state.enemies[state.enemyCursor]
      if (candidate.alive) { foe = candidate; break }
      state.enemyCursor += 1
    }
    if (!foe) {
      endRound(state, events)
      return events
    }
    state.enemyCursor += 1

    var intent = foe.intent || { kind: 'strike', mult: 1, targeting: 'single' }
    var atk = foeAtk(state, foe)
    if (foe.chill > 0) atk = Math.round(atk * 0.75)

    if (intent.kind === 'charge') {
      foe.atkBuff = (foe.atkBuff || 0) + 0.3
      push(state, events, { type: 'buff', uid: foe.uid, name: '蓄能' })
      say(state, events, foe.name + ' 蓄积能量，攻击力提升', 'bad')
    } else if (intent.targeting === 'all') {
      var members = aliveMembers(state)
      push(state, events, { type: 'enemyAct', uid: foe.uid, label: intent.label })
      members.forEach(function (member) {
        var roll = rollDamage(state, atk, intent.mult)
        damageParty(state, events, member, roll.amount)
      })
    } else {
      var targets = aliveMembers(state)
      if (targets.length > 0) {
        var target = targets[Math.floor(state.rng() * targets.length)]
        var roll2 = rollDamage(state, atk, intent.mult)
        push(state, events, { type: 'enemyAct', uid: foe.uid, label: intent.label, targetUid: target.uid })
        damageParty(state, events, target, roll2.amount)
      }
    }

    if (foe.chill > 0) foe.chill -= 1

    if (aliveMembers(state).length === 0) {
      state.phase = 'defeat'
      state.result = 'defeat'
      push(state, events, { type: 'defeat' })
      return events
    }
    if (state.enemyCursor >= state.enemies.length || aliveFoes(state).length === 0) {
      endRound(state, events)
    }
    return events
  }

  function endRound(state, events) {
    state.stats.rounds += 1
    if (state.mods.regenPct > 0) {
      state.party.forEach(function (member) {
        if (!member.alive) return
        var heal = Math.round(member.maxHp * state.mods.regenPct)
        member.hp = Math.min(member.maxHp, member.hp + heal)
      })
    }
    if (state.phase === 'defeat' || state.phase === 'victory') return
    state.round += 1
    state.phase = 'player'
    state.actorIndex = firstAliveActor(state)
    state.enemyCursor = 0
    rollIntents(state)
    state.enemies.forEach(function (foe) {
      if (foe.auraTurns > 0) {
        foe.auraTurns -= 1
        if (foe.auraTurns === 0) foe.aura = null
      }
    })
    push(state, events, { type: 'roundStart', round: state.round })
    push(state, events, { type: 'intents' })
    push(state, events, { type: 'actor', index: state.actorIndex })
  }

  // ---------------------------------------------------------------- 查询

  function describeIntent(foe) {
    if (!foe || !foe.intent) return { label: '待机', detail: '', danger: 0 }
    var atk = foe.baseAtk * (1 + (foe.atkBuff || 0)) * (foe.enraged ? 1.3 : 1)
    var estimate = Math.round(atk * foe.intent.mult)
    if (foe.intent.kind === 'charge') return { label: '蓄能', detail: '攻击力提升', danger: 1 }
    if (foe.intent.targeting === 'all') return { label: foe.intent.label, detail: '全体约 ' + estimate, danger: 3 }
    return { label: foe.intent.label, detail: '约 ' + estimate + ' 伤害', danger: foe.intent.mult >= 1.5 ? 3 : 1 }
  }

  function score(state) {
    if (state.phase !== 'victory') return null
    var survivors = aliveMembers(state).length
    var hpLeft = state.party.reduce(function (sum, member) { return sum + member.hp }, 0)
    var hpMax = state.party.reduce(function (sum, member) { return sum + member.maxHp }, 0)
    var ratio = hpMax > 0 ? hpLeft / hpMax : 0
    var grade = 'C'
    if (state.stats.rounds <= 12 && survivors === 3 && ratio >= 0.5) grade = 'S'
    else if (state.stats.rounds <= 15 && survivors >= 2) grade = 'A'
    else if (survivors >= 1) grade = 'B'
    return { grade: grade, rounds: state.stats.rounds, survivors: survivors, hpRatio: ratio }
  }

  global.AstralCore = {
    ELEMENTS: ELEMENTS,
    CAST: CAST,
    PARTY_ORDER: PARTY_ORDER,
    FOES: FOES,
    WAVES: WAVES,
    BLESSINGS: BLESSINGS,
    MOVES: MOVES,
    createRun: createRun,
    actionsFor: actionsFor,
    currentActor: currentActor,
    act: act,
    enemyStep: enemyStep,
    chooseBlessing: chooseBlessing,
    describeIntent: describeIntent,
    aliveFoes: aliveFoes,
    aliveMembers: aliveMembers,
    memberAtk: memberAtk,
    foeAtk: foeAtk,
    score: score
  }
})(typeof window !== 'undefined' ? window : globalThis)
