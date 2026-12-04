import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'
import assert from 'node:assert/strict'

const here = dirname(fileURLToPath(import.meta.url))
const code = await readFile(join(here, 'game-core.js'), 'utf8')

function loadCore() {
  const sandbox = {}
  // game-core.js 是传统脚本，直接求值即可把它挂到 sandbox 上。
  const factory = new Function('window', 'globalThis', `${code}\nreturn window.AstralCore`)
  const core = factory(sandbox, sandbox)
  assert.ok(core, 'AstralCore 应当被导出')
  return core
}

const Core = loadCore()

/** 简单的可复现随机。 */
function makeRng(seed) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6D2B79F5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const STRATEGIES = {
  /** 优先终结技 → 能开战技就开 → 否则普攻；打血最少的敌人。 */
  greedy(state, rng) {
    const actor = Core.currentActor(state)
    const foes = Core.aliveFoes(state)
    if (!actor || foes.length === 0) return null
    const target = foes.slice().sort((a, b) => a.hp - b.hp)[0]
    if (actor.energy >= 100) return { action: 'ult', target: target.uid }
    const skill = actorsSkillElement(actor) === 'all' ? 'all' : 'single'
    if (state.sp > 0) return { action: 'skill', target: skill === 'all' ? null : target.uid }
    return { action: 'basic', target: target.uid }
  },
  /** 随机行动，用来测下限。 */
  random(state, rng) {
    const foes = Core.aliveFoes(state)
    if (foes.length === 0) return null
    const options = Core.actionsFor(state).filter(action => action.enabled)
    const pick = options[Math.floor(rng() * options.length)]
    const target = foes[Math.floor(rng() * foes.length)]
    return { action: pick.id, target: pick.targeting === 'all' ? null : target.uid }
  }
}

function actorsSkillElement(actor) {
  return actor.def.skill.targeting
}

function playBattle(seed, strategyName, chooseBlessing) {
  const rng = makeRng(seed * 7919 + 13)
  const state = Core.createRun(seed)
  let guard = 0

  while (state.phase !== 'victory' && state.phase !== 'defeat') {
    if (guard++ > 4000) throw new Error(`battle did not terminate (seed ${seed}, phase ${state.phase})`)

    if (state.phase === 'player') {
      const choice = STRATEGIES[strategyName](state, rng)
      if (choice === null) throw new Error('no choice in player phase')
      Core.act(state, choice.action, choice.target)
      assertInvariants(state)
      continue
    }

    if (state.phase === 'enemy') {
      Core.enemyStep(state)
      assertInvariants(state)
      continue
    }

    if (state.phase === 'blessing') {
      const offer = state.offers[chooseBlessing(state.offers, rng)]
      Core.chooseBlessing(state, offer.id)
      assertInvariants(state)
      continue
    }

    throw new Error(`unexpected phase ${state.phase}`)
  }

  return state
}

function assertInvariants(state) {
  for (const member of state.party) {
    assert.ok(Number.isFinite(member.hp) && member.hp >= 0 && member.hp <= member.maxHp,
      `party hp out of range: ${member.name} ${member.hp}/${member.maxHp}`)
    assert.ok(Number.isFinite(member.energy) && member.energy >= 0 && member.energy <= 100,
      `energy out of range: ${member.name} ${member.energy}`)
  }
  for (const foe of state.enemies) {
    assert.ok(Number.isFinite(foe.hp) && foe.hp >= 0 && foe.hp <= foe.maxHp,
      `foe hp out of range: ${foe.name} ${foe.hp}/${foe.maxHp}`)
  }
  assert.ok(Number.isFinite(state.sp) && state.sp >= 0 && state.sp <= state.spMax, 'sp out of range')
  assert.ok(Number.isFinite(state.stats.damage), 'damage must stay finite')
}

const BLESSING_POLICIES = {
  random: (offers, rng) => Math.floor(rng() * offers.length),
  first: () => 0,
  last: (offers) => offers.length - 1,
}

const RUNS = Number(process.env.RUNS ?? 400)

function report(name, strategy, policy) {
  const results = []
  let totalRounds = 0
  let totalHp = 0
  let totalReactions = 0
  let totalDamage = 0
  const grades = {}

  for (let seed = 1; seed <= RUNS; seed++) {
    const state = playBattle(seed, strategy, policy)
    results.push(state.phase)
    totalRounds += state.stats.rounds
    totalReactions += state.stats.reactions
    totalDamage += state.stats.damage
    totalHp += state.party.reduce((sum, member) => sum + member.hp, 0)
    if (state.phase === 'victory') {
      const grade = Core.score(state)
      grades[grade.grade] = (grades[grade.grade] ?? 0) + 1
    }
  }

  const wins = results.filter(phase => phase === 'victory').length
  const winRate = ((wins / RUNS) * 100).toFixed(1)
  console.log(
    `${name.padEnd(26)} 胜率 ${winRate.padStart(5)}%  平均回合 ${(totalRounds / RUNS).toFixed(1)}  `
    + `平均剩余HP ${(totalHp / RUNS).toFixed(0)}  反应 ${(totalReactions / RUNS).toFixed(1)}  `
    + `伤害 ${(totalDamage / RUNS).toFixed(0)}  评级 ${JSON.stringify(grades)}`,
  )
  return { winRate: Number(winRate) }
}

console.log(`== 平衡性模拟（每组 ${RUNS} 局）==`)
const greedy = report('greedy + random blessing', 'greedy', BLESSING_POLICIES.random)
report('greedy + first blessing', 'greedy', BLESSING_POLICIES.first)
report('random + random blessing', 'random', BLESSING_POLICIES.random)

// 同一局面必须可复现：同种子两次结果一致。
{
  const a = playBattle(42, 'greedy', BLESSING_POLICIES.random)
  const b = playBattle(42, 'greedy', BLESSING_POLICIES.random)
  assert.equal(a.stats.damage, b.stats.damage, '同种子伤害应一致')
  assert.equal(a.party.map(m => m.hp).join(), b.party.map(m => m.hp).join(), '同种子血量应一致')
}

console.log('core ok')
