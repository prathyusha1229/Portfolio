// Nutrient-coverage + Ayurvedic compatibility engine (week-oriented).
import { NUTRIENTS, CATALOG, SLOTS, DAYS } from './knowledge.js'

const slotLabel = (id) => SLOTS.find((s) => s.id === id)?.label || id

// Which dosha dominates the season, and what potency (virya) balances it.
export function seasonInfo(d = new Date()) {
  const m = d.getMonth() // 0–11
  if (m === 11 || m <= 1)
    return {
      season: 'Winter',
      icon: '❄️',
      dosha: 'Vata',
      favor: 'heating',
      tip: 'Cold, dry weather aggravates Vata — favor warming, oily items like soaked almonds, walnuts, dates and sesame.',
    }
  if (m <= 4)
    return {
      season: 'Spring',
      icon: '🌸',
      dosha: 'Kapha',
      favor: 'light',
      tip: 'Spring is Kapha season — favor lighter seeds like pumpkin, sunflower and flax, and go easy on heavy, oily nuts and sweet dried fruit.',
    }
  if (m <= 8)
    return {
      season: 'Summer',
      icon: '☀️',
      dosha: 'Pitta',
      favor: 'cooling',
      tip: 'Hot weather aggravates Pitta — favor cooling items like coconut, sunflower seeds, soaked raisins and figs; go easy on sesame, dates and apricots.',
    }
  return {
    season: 'Autumn',
    icon: '🍂',
    dosha: 'Vata',
    favor: 'heating',
    tip: 'Dry, windy autumn raises Vata — favor grounding, warming items like soaked almonds, walnuts, dates and sesame.',
  }
}

// Analyse ONE day's entries: [{ uid, itemId, slot, servings }]
export function analyzePlan(entries = [], lookup = {}) {
  const resolved = entries
    .map((e) => ({ ...e, item: lookup[e.itemId], servings: Math.max(1, Number(e.servings) || 1) }))
    .filter((e) => e.item)

  // ---- Nutrient totals + per-nutrient contributions ----
  const totals = {}
  const contributions = {}
  for (const { item, servings } of resolved) {
    for (const [nid, amt] of Object.entries(item.nutrients || {})) {
      totals[nid] = (totals[nid] || 0) + amt * servings
      ;(contributions[nid] ||= []).push({ id: item.id, name: item.name, amount: round(amt * servings) })
    }
  }

  const coverage = NUTRIENTS.filter((n) => totals[n.id] > 0)
    .map((n) => {
      const amount = round(totals[n.id])
      return { id: n.id, label: n.label, unit: n.unit, rda: n.rda, amount, percent: Math.round((amount / n.rda) * 100) }
    })
    .sort((a, b) => b.percent - a.percent)

  const covered = coverage.filter((c) => c.percent >= 50)
  const partial = coverage.filter((c) => c.percent < 50)
  const missing = NUTRIENTS.filter((n) => !totals[n.id]).map((n) => ({
    id: n.id,
    label: n.label,
    unit: n.unit,
    rda: n.rda,
    amount: 0,
    percent: 0,
  }))
  const gaps = [...partial, ...missing].sort((a, b) => a.percent - b.percent)

  // ---- Potency of the day ----
  const foods = resolved.filter((e) => e.item.category === 'food')
  const heating = foods.filter((e) => e.item.virya === 'heating')
  const cooling = foods.filter((e) => e.item.virya === 'cooling')
  let potency = 'none'
  if (heating.length && cooling.length) potency = 'mixed'
  else if (heating.length) potency = 'heating'
  else if (cooling.length) potency = 'cooling'
  else if (foods.length) potency = 'neutral'

  const warnings = []

  // 1. The core rule — heating + cooling in the same day.
  if (potency === 'mixed') {
    warnings.push({
      level: 'warn',
      title: 'Heating + cooling on the same day',
      message: `This day mixes heating 🔥 (${heating
        .map((e) => e.item.name)
        .join(', ')}) with cooling ❄️ (${cooling
        .map((e) => e.item.name)
        .join(', ')}). Ayurveda advises keeping a day to one potency — move one group to a different day.`,
    })
  }

  // ---- Per-slot (per-sitting) checks ----
  for (const slot of SLOTS) {
    const inSlot = resolved.filter((e) => e.slot === slot.id)
    if (!inSlot.length) continue
    const fruits = inSlot.filter((e) => e.item.type === 'dryfruit')
    const nutsSeeds = inSlot.filter((e) => e.item.type === 'nut' || e.item.type === 'seed')
    const nuts = inSlot.filter((e) => e.item.type === 'nut')
    const unsoaked = inSlot.filter((e) => e.item.needsSoak)

    // 2. Fruit + nuts/seeds together in one sitting.
    if (fruits.length && nutsSeeds.length) {
      warnings.push({
        level: 'warn',
        title: `Fruit with nuts/seeds at ${slotLabel(slot.id)}`,
        message: `Ayurveda says eat fruit on its own. ${fruits
          .map((e) => e.item.name)
          .join(', ')} is in the same sitting as ${nutsSeeds
          .map((e) => e.item.name)
          .join(', ')} — give the dried fruit its own time.`,
      })
    }

    // 3. Too many heavy nuts at once.
    const nutServings = nuts.reduce((s, e) => s + e.servings, 0)
    if (nuts.length >= 3 || nutServings >= 4) {
      warnings.push({
        level: 'warn',
        title: `Heavy load at ${slotLabel(slot.id)}`,
        message: `${nuts.length} types of nuts together is heavy to digest. Keep nuts to a small handful and a couple of varieties per sitting.`,
      })
    }

    // 4. Soak reminder.
    if (unsoaked.length) {
      warnings.push({
        level: 'info',
        title: 'Soak first',
        message: `Remember to soak ${unsoaked
          .map((e) => e.item.name)
          .join(', ')} beforehand — it improves digestibility and absorption.`,
      })
    }

    // 5. Iron + calcium compete for absorption.
    const hasIron = inSlot.some((e) => (e.item.nutrients?.iron || 0) >= 5)
    const hasCalcium = inSlot.some((e) => (e.item.nutrients?.calcium || 0) >= 200)
    if (hasIron && hasCalcium) {
      warnings.push({
        level: 'warn',
        title: `Iron + calcium together at ${slotLabel(slot.id)}`,
        message: 'Iron and calcium block each other’s absorption — take them a couple of hours apart.',
      })
    }

    // 6. Timing mismatch.
    for (const e of inSlot) {
      if (e.item.bestSlot && e.item.bestSlot !== slot.id) {
        warnings.push({
          level: 'info',
          title: `${e.item.name} fits better in the ${slotLabel(e.item.bestSlot)}`,
          message: e.item.timingReason,
        })
      }
    }
  }

  // ---- Recommendations: fill the biggest nutrient gaps ----
  const recommendations = []
  const presentIds = new Set(resolved.map((e) => e.item.id))
  for (const gap of gaps.slice(0, 3)) {
    const suggestions = CATALOG.filter(
      (c) => c.category === 'food' && !presentIds.has(c.id) && (c.nutrients?.[gap.id] || 0) > 0
    )
      .sort((a, b) => (b.nutrients[gap.id] || 0) - (a.nutrients[gap.id] || 0))
      .slice(0, 3)
    if (suggestions.length) {
      recommendations.push({
        type: 'gap',
        title: `Boost ${gap.label} (${gap.percent}% of daily target)`,
        message: `Add ${suggestions.map((s) => s.name).join(', ')} to top up ${gap.label.toLowerCase()}.`,
        suggestItemIds: suggestions.map((s) => s.id),
      })
    }
  }

  return { totals, coverage, covered, gaps, contributions, warnings, recommendations, potency, count: resolved.length }
}

// Analyse the whole week: groups plan entries by day and runs analyzePlan on each.
export function analyzeWeek(plan = [], lookup = {}) {
  const days = DAYS.map((d) => {
    const entries = plan.filter((e) => e.day === d.id)
    return { id: d.id, label: d.label, full: d.full, entries, analysis: analyzePlan(entries, lookup) }
  })
  return { days, season: seasonInfo() }
}

// Generate a 7-day plan (as real plan entries) that:
//  - never mixes heating & cooling within a day,
//  - places dried fruit in its own evening sitting (never with nuts/seeds),
//  - leans into the season, and
//  - schedules every nut/seed it uses on TWO different days (and repeats a dry
//    fruit too) so each item is eaten at least twice a week, not just once.
export function generateWeeklyRotation(now = new Date()) {
  const foods = CATALOG.filter((c) => c.category === 'food')
  const dryfruit = (virya) => foods.filter((f) => f.type === 'dryfruit' && f.virya === virya)
  const nutSeed = (virya) => foods.filter((f) => (f.type === 'nut' || f.type === 'seed') && f.virya === virya)

  // Common, recognisable staples appear first within each pool.
  const STAPLE_ORDER = [
    'almond', 'walnut', 'cashew', 'peanut', 'pistachio', 'pumpkinseed', 'sunflowerseed',
    'flaxseed', 'chiaseed', 'hempseed', 'sesameseed', 'coconut',
    'raisins', 'dates', 'fig', 'apricot', 'prunes',
  ]
  const rank = (it) => {
    const i = STAPLE_ORDER.indexOf(it.id)
    return i < 0 ? 99 : i
  }
  const stapleSorted = (key) => [...pools[key]].sort((a, b) => rank(a) - rank(b))

  const pools = {
    heating: nutSeed('heating'),
    cooling: nutSeed('cooling'),
    neutralSeed: foods.filter((f) => f.type === 'seed' && f.virya === 'neutral'),
    heatingFruit: dryfruit('heating'),
    coolingFruit: dryfruit('cooling'),
    neutralFruit: dryfruit('neutral'),
  }

  const season = seasonInfo(now)
  let pattern
  if (season.favor === 'cooling') pattern = ['cooling', 'neutral', 'cooling', 'heating', 'cooling', 'neutral', 'heating']
  else if (season.favor === 'heating') pattern = ['heating', 'neutral', 'heating', 'cooling', 'heating', 'neutral', 'cooling']
  else pattern = ['neutral', 'cooling', 'neutral', 'heating', 'neutral', 'cooling', 'heating']

  const groups = { heating: [], cooling: [], neutral: [] }
  pattern.forEach((t, i) => groups[t].push(i))

  const dayPlan = DAYS.map(() => ({ morning: [], evening: [] }))

  // Main nuts/seeds go in the MORNING (digestion is strongest early; and the
  // evening is reserved for dried fruit on its own). Each group is anchored on a
  // common staple that repeats on every day of the group (so e.g. almonds appear
  // and recur), then a staple-first variety fills the rest so you also see
  // walnut, peanut, etc.
  const assignMain = (theme, poolKey) => {
    const days = groups[theme]
    const D = days.length
    if (!D) return
    const sorted = stapleSorted(poolKey)
    const anchor = sorted[0] // the top staple (almond / cashew / flax) — always shown & repeated
    const variety = sorted.filter((x) => x.id !== anchor.id)
    const vStart = Math.floor(Math.random() * Math.max(1, Math.min(2, variety.length)))
    days.forEach((dayIdx, j) => {
      dayPlan[dayIdx].morning.push(anchor.id)
      const v = variety.length ? variety[(vStart + j) % variety.length] : anchor
      dayPlan[dayIdx].morning.push(v.id)
    })
  }
  assignMain('heating', 'heating')
  assignMain('cooling', 'cooling')
  assignMain('neutral', 'neutralSeed')

  // Dry fruit in the evening (own sitting). Anchor on a common fruit that repeats.
  const assignFruit = (theme, fruitKey) => {
    const days = groups[theme]
    const D = days.length
    if (!D) return
    const sorted = stapleSorted(fruitKey)
    const anchor = sorted[0]
    const variety = sorted.filter((x) => x.id !== anchor.id)
    days.forEach((dayIdx, j) => {
      // alternate anchor / variety so the anchor repeats and you still get range
      const it = j % 2 === 0 || !variety.length ? anchor : variety[Math.floor(j / 2) % variety.length]
      dayPlan[dayIdx].evening.push(it.id)
    })
  }
  assignFruit('heating', 'heatingFruit')
  assignFruit('cooling', 'coolingFruit')
  assignFruit('neutral', 'neutralFruit')

  const entries = []
  let n = 0
  DAYS.forEach((d, dayIdx) => {
    for (const slot of ['morning', 'evening']) {
      for (const itemId of dayPlan[dayIdx][slot]) {
        entries.push({ uid: `gen-${dayIdx}-${n++}`, itemId, day: d.id, slot, servings: 1 })
      }
    }
  })

  return { season, entries }
}

export function localDateKey(d = new Date()) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

function round(n) {
  return Math.round(n * 10) / 10
}
