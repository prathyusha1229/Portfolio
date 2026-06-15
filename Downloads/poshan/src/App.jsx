import React, { useEffect, useMemo, useRef, useState } from 'react'
import { api } from './api.js'
import MyWeek from './components/MyWeek.jsx'
import ItemPicker from './components/ItemPicker.jsx'
import NutrientCoverage from './components/NutrientCoverage.jsx'
import AyurvedaInsights from './components/AyurvedaInsights.jsx'
import ReminderSettings from './components/ReminderSettings.jsx'
import Glossary from './components/Glossary.jsx'

const JS_DAY_TO_ID = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat']
const todayId = () => JS_DAY_TO_ID[new Date().getDay()]

export default function App() {
  const [catalog, setCatalog] = useState(null) // { nutrients, slots, days, items, glossary }
  const [state, setState] = useState(null) // { plan, customSupplements, reminders, week }
  const [selectedDay, setSelectedDay] = useState(todayId())
  const [pickerDay, setPickerDay] = useState(null) // day id when picker open
  const [showGlossary, setShowGlossary] = useState(false)
  const [dueFlash, setDueFlash] = useState(null) // { title, body } — in-app banner at intake time
  const firedRef = useRef(new Set())

  useEffect(() => {
    Promise.all([api.getCatalog(), api.getState()]).then(([cat, st]) => {
      setCatalog(cat)
      setState(st)
    })
  }, [])

  const lookup = useMemo(() => {
    const m = {}
    for (const it of catalog?.items || []) m[it.id] = it
    return m
  }, [catalog])

  // ---- in-app banner at intake time ----
  // Desktop notifications now come from the LOCAL SERVER (native Windows
  // toasts), so they fire even when this tab is in the background or the
  // browser is closed. This effect only handles the in-app banner.
  useEffect(() => {
    if (!state || !catalog) return
    const GRACE_MIN = 30
    const tick = () => {
      const r = state.reminders
      if (!r?.enabled) return
      const now = new Date()
      const nowMin = now.getHours() * 60 + now.getMinutes()
      const dayKey = now.toDateString()
      const tid = todayId()
      for (const slot of catalog.slots) {
        const t = r.times[slot.id]
        if (!t) continue
        const [h, m] = t.split(':').map(Number)
        const targetMin = h * 60 + m
        if (nowMin < targetMin || nowMin - targetMin > GRACE_MIN) continue
        const key = `${dayKey}-${slot.id}-${t}`
        if (firedRef.current.has(key)) continue
        firedRef.current.add(key)
        const items = state.plan
          .filter((e) => e.day === tid && e.slot === slot.id)
          .map((e) => `${e.servings > 1 ? e.servings + '× ' : ''}${lookup[e.itemId]?.name || ''}`)
          .filter(Boolean)
        setDueFlash({
          title: `${slot.icon} ${slot.label} intake time!`,
          body: items.length
            ? `Time to take: ${items.join(', ')}`
            : `Nothing planned for today's ${slot.label.toLowerCase()} yet.`,
        })
      }
    }
    const id = setInterval(tick, 15000)
    tick()
    const onWake = () => tick()
    document.addEventListener('visibilitychange', onWake)
    window.addEventListener('focus', onWake)
    return () => {
      clearInterval(id)
      document.removeEventListener('visibilitychange', onWake)
      window.removeEventListener('focus', onWake)
    }
  }, [state, catalog, lookup])

  if (!catalog || !state) {
    return (
      <div className="loading">
        <div className="leaf">🌿</div>
        <p>Loading Poshan…</p>
      </div>
    )
  }

  const week = state.week
  const selected = week.days.find((d) => d.id === selectedDay) || week.days[0]
  const season = week.season

  // ---- mutations ----
  const addItem = async (itemId, day, slot) => {
    const item = lookup[itemId]
    const targetDay = day || selectedDay
    const targetSlot = slot || item?.bestSlot || 'morning'
    const plan = [...state.plan, { uid: crypto.randomUUID(), itemId, day: targetDay, slot: targetSlot, servings: 1 }]
    setState((s) => ({ ...s, plan }))
    setState(await api.savePlan(plan))
  }
  const removeEntry = async (uid) => {
    const plan = state.plan.filter((e) => e.uid !== uid)
    setState((s) => ({ ...s, plan }))
    setState(await api.savePlan(plan))
  }
  const addCustom = async (payload) => {
    const { item, ...st } = await api.addCustom(payload)
    setCatalog((c) => ({ ...c, items: [...c.items, item] }))
    setState(st)
    return item
  }
  const saveReminders = async (reminders) => setState(await api.saveReminders(reminders))
  const autofill = async () => setState(await api.autofill())
  const clearWeek = async () => setState(await api.savePlan([]))
  const testReminder = () => api.testNotification()

  const totalItems = state.plan.length

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <span className="brand-mark">🌿</span>
          <div>
            <h1>Poshan</h1>
            <p>Ayurvedic weekly nuts, seeds, dry fruits &amp; supplements</p>
          </div>
        </div>
        <div className="topbar-stats">
          <span className="pill">{totalItems} item{totalItems === 1 ? '' : 's'} this week</span>
          <button className="pill pill-btn" onClick={() => setShowGlossary(true)}>
            📖 Ayurveda terms
          </button>
        </div>
      </header>

      <div className="season-strip season-banner">
        <span className="season-icon">{season.icon}</span>
        <div>
          <strong>
            {season.season} · {season.dosha} season
          </strong>
          <p>{season.tip}</p>
        </div>
        <div className="week-actions">
          <button className="primary-btn slim" onClick={autofill}>
            ✨ Auto-fill week
          </button>
          <button className="ghost-btn" onClick={clearWeek} disabled={!totalItems}>
            Clear
          </button>
        </div>
      </div>

      {dueFlash && (
        <div className="card due-banner">
          <div className="due-left">
            <div className="due-clock">⏰</div>
            <div>
              <h2>{dueFlash.title}</h2>
              <p className="muted">{dueFlash.body}</p>
            </div>
          </div>
          <button className="x" onClick={() => setDueFlash(null)} title="Dismiss">
            ×
          </button>
        </div>
      )}

      <main className="stack">
        <MyWeek
          week={week}
          slots={catalog.slots}
          lookup={lookup}
          selectedDay={selectedDay}
          todayId={todayId()}
          onSelectDay={setSelectedDay}
          onAddToDay={(day) => {
            setSelectedDay(day)
            setPickerDay(day)
          }}
          onRemove={removeEntry}
        />
        <AyurvedaInsights
          dayLabel={selected.full}
          warnings={selected.analysis.warnings}
          recommendations={selected.analysis.recommendations}
          lookup={lookup}
          onAdd={(id) => addItem(id, selectedDay, lookup[id]?.bestSlot)}
        />
        <div className="panel-grid">
          <NutrientCoverage
            dayLabel={selected.full}
            coverage={selected.analysis.coverage}
            covered={selected.analysis.covered}
            gaps={selected.analysis.gaps}
            contributions={selected.analysis.contributions}
          />
          <ReminderSettings
            slots={catalog.slots}
            reminders={state.reminders}
            onSave={saveReminders}
            onTest={testReminder}
          />
        </div>
      </main>

      <footer className="disclaimer">
        Educational guidance only — Ayurvedic notes and reference daily intakes are general and not
        medical advice. Check with a professional for your personal needs.
      </footer>

      {pickerDay && (
        <ItemPicker
          items={catalog.items}
          nutrients={catalog.nutrients}
          slots={catalog.slots}
          targetDayLabel={(catalog.days.find((d) => d.id === pickerDay) || {}).full}
          addedItemIds={state.plan.filter((e) => e.day === pickerDay).map((e) => e.itemId)}
          onAdd={(itemId) => addItem(itemId, pickerDay, lookup[itemId]?.bestSlot)}
          onRemoveItem={(itemId) => {
            const entry = state.plan.find((e) => e.day === pickerDay && e.itemId === itemId)
            if (entry) removeEntry(entry.uid)
          }}
          onAddCustom={addCustom}
          onDeleteCustom={async (id) => setState(await api.deleteCustom(id))}
          onClose={() => setPickerDay(null)}
        />
      )}

      {showGlossary && <Glossary glossary={catalog.glossary} onClose={() => setShowGlossary(false)} />}
    </div>
  )
}
