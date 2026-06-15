import express from 'express'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { existsSync } from 'node:fs'
import { randomUUID } from 'node:crypto'

import { NUTRIENTS, CATALOG, CATALOG_BY_ID, SLOTS, DAYS, GLOSSARY } from './knowledge.js'
import { analyzeWeek, generateWeeklyRotation } from './analysis.js'
import { readDb, writeDb } from './store.js'
import { notify, startScheduler } from './notify.js'

const __dirname = dirname(fileURLToPath(import.meta.url))
const PORT = process.env.PORT || 5180

const app = express()
app.use(express.json())

// Build an id -> item lookup that includes the user's custom supplements.
function buildLookup(db) {
  const lookup = { ...CATALOG_BY_ID }
  for (const c of db.customSupplements || []) lookup[c.id] = c
  return lookup
}

function fullState(db) {
  const lookup = buildLookup(db)
  return {
    plan: db.plan,
    customSupplements: db.customSupplements,
    reminders: db.reminders,
    week: analyzeWeek(db.plan, lookup),
  }
}

// Catalog (knowledge base) — static reference plus the user's customs.
app.get('/api/catalog', (req, res) => {
  const db = readDb()
  res.json({
    nutrients: NUTRIENTS,
    slots: SLOTS,
    days: DAYS,
    items: [...CATALOG, ...(db.customSupplements || [])],
    glossary: GLOSSARY,
  })
})

// Suggested 7-day rotation as ready-to-apply plan entries.
app.get('/api/weekly-plan', (req, res) => {
  res.json(generateWeeklyRotation())
})

// Fire a native desktop notification right now (test button).
app.post('/api/test-notification', async (req, res) => {
  const result = await notify(
    '🔔 Test reminder — Poshan',
    'This is how your intake reminders will look. They work even when the browser is closed.'
  )
  res.json(result)
})

// Auto-fill: replace the plan with a freshly generated weekly rotation.
app.post('/api/autofill', (req, res) => {
  const db = readDb()
  db.plan = generateWeeklyRotation().entries.map((e) => ({ ...e, uid: randomUUID() }))
  writeDb(db)
  res.json(fullState(db))
})

// Full app state incl. computed analysis.
app.get('/api/state', (req, res) => {
  res.json(fullState(readDb()))
})

// Replace the whole plan (list of { uid, itemId, day, slot, servings }).
const DAY_IDS = new Set(DAYS.map((d) => d.id))
const SLOT_IDS = new Set(SLOTS.map((s) => s.id))
app.put('/api/plan', (req, res) => {
  const db = readDb()
  const incoming = Array.isArray(req.body?.plan) ? req.body.plan : []
  db.plan = incoming
    .filter((e) => e && e.itemId && DAY_IDS.has(e.day) && SLOT_IDS.has(e.slot))
    .map((e) => ({
      uid: e.uid || randomUUID(),
      itemId: String(e.itemId),
      day: e.day,
      slot: e.slot,
      servings: Math.max(1, Number(e.servings) || 1),
    }))
  writeDb(db)
  res.json(fullState(db))
})

// Add a custom supplement: { name, nutrients: {id: amount}, bestSlot, timingReason? }
app.post('/api/custom-supplements', (req, res) => {
  const db = readDb()
  const { name, nutrients = {}, bestSlot = 'morning', timingReason } = req.body || {}
  if (!name || typeof name !== 'string') return res.status(400).json({ error: 'name required' })
  const clean = {}
  for (const [k, v] of Object.entries(nutrients)) {
    if (NUTRIENTS.some((n) => n.id === k) && Number(v) > 0) clean[k] = Number(v)
  }
  const item = {
    id: `custom-${randomUUID().slice(0, 8)}`,
    name: name.trim(),
    category: 'supplement',
    type: 'supplement',
    emoji: '✨',
    virya: 'neutral',
    doshas: { vata: 'neutral', pitta: 'neutral', kapha: 'neutral' },
    serving: '1 dose',
    needsSoak: false,
    custom: true,
    ayurNote: 'Your custom supplement.',
    bestSlot: SLOTS.some((s) => s.id === bestSlot) ? bestSlot : 'morning',
    timingReason: timingReason || 'Take as directed on the label.',
    nutrients: clean,
  }
  db.customSupplements = [...(db.customSupplements || []), item]
  writeDb(db)
  res.json({ item, ...fullState(db) })
})

app.delete('/api/custom-supplements/:id', (req, res) => {
  const db = readDb()
  const { id } = req.params
  db.customSupplements = (db.customSupplements || []).filter((c) => c.id !== id)
  db.plan = db.plan.filter((e) => e.itemId !== id)
  writeDb(db)
  res.json(fullState(db))
})

// Reminder settings: { enabled, times: {slot: 'HH:MM'} }
app.put('/api/reminders', (req, res) => {
  const db = readDb()
  const { enabled, times } = req.body || {}
  if (typeof enabled === 'boolean') db.reminders.enabled = enabled
  if (times && typeof times === 'object') {
    for (const s of SLOTS) {
      if (typeof times[s.id] === 'string' && /^\d{2}:\d{2}$/.test(times[s.id])) {
        db.reminders.times[s.id] = times[s.id]
      }
    }
  }
  writeDb(db)
  res.json(fullState(db))
})

// Serve the built client in production.
const dist = join(__dirname, '..', 'dist')
if (existsSync(dist)) {
  app.use(express.static(dist))
  app.get('*', (req, res) => res.sendFile(join(dist, 'index.html')))
}

startScheduler(buildLookup)

app.listen(PORT, () => {
  console.log(`Poshan API listening on http://localhost:${PORT}`)
})
