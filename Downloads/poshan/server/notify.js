// Native desktop notifications from the local server (node-notifier → Windows
// toasts). Works no matter which tab — or whether the browser — is open, as
// long as the Poshan server is running. No external services involved.
import notifier from 'node-notifier'
import { readDb } from './store.js'
import { SLOTS } from './knowledge.js'

export function notify(title, message) {
  return new Promise((resolve) => {
    notifier.notify(
      {
        title,
        message,
        appID: 'Poshan',
        sound: true,
        wait: false,
      },
      (err) => resolve({ ok: !err, error: err ? String(err.message || err) : null })
    )
  })
}

// ---- server-side reminder scheduler ----
const GRACE_MIN = 30
const fired = new Set()
let firedDay = ''

const JS_DAY_TO_ID = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat']

export function startScheduler(buildLookup) {
  const check = () => {
    const db = readDb()
    if (!db.reminders?.enabled) return
    const now = new Date()
    const dayKey = now.toDateString()
    if (dayKey !== firedDay) {
      fired.clear()
      firedDay = dayKey
    }
    const nowMin = now.getHours() * 60 + now.getMinutes()
    const todayId = JS_DAY_TO_ID[now.getDay()]
    const lookup = buildLookup(db)

    for (const slot of SLOTS) {
      const t = db.reminders.times?.[slot.id]
      if (!t) continue
      const [h, m] = t.split(':').map(Number)
      const target = h * 60 + m
      if (nowMin < target || nowMin - target > GRACE_MIN) continue
      const key = `${slot.id}-${t}`
      if (fired.has(key)) continue
      fired.add(key)

      const items = db.plan
        .filter((e) => e.day === todayId && e.slot === slot.id)
        .map((e) => `${e.servings > 1 ? e.servings + '× ' : ''}${lookup[e.itemId]?.name || ''}`)
        .filter(Boolean)
      notify(
        `${slot.icon} ${slot.label} intake — Poshan`,
        items.length
          ? `Time to take: ${items.join(', ')}`
          : `It's your ${slot.label.toLowerCase()} intake time — nothing planned for today yet.`
      )
    }
  }
  setInterval(check, 20000)
  check()
}
