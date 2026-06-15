import React from 'react'

const POTENCY = {
  heating: { label: 'Heating', icon: '🔥', cls: 'pot-heating' },
  cooling: { label: 'Cooling', icon: '❄️', cls: 'pot-cooling' },
  neutral: { label: 'Light', icon: '🌿', cls: 'pot-neutral' },
  mixed: { label: 'Mixed!', icon: '⚠️', cls: 'pot-mixed' },
  none: { label: 'Empty', icon: '＋', cls: 'pot-none' },
}

export default function MyWeek({
  week,
  slots,
  lookup,
  selectedDay,
  todayId,
  onSelectDay,
  onAddToDay,
  onRemove,
}) {
  return (
    <div className="card myweek">
      <div className="card-head">
        <h2>My Week</h2>
        <span className="muted">A day stays one potency · fruit eaten on its own</span>
      </div>

      <div className="week-board">
        {week.days.map((d) => {
          const pot = POTENCY[d.analysis.potency] || POTENCY.none
          const isSel = d.id === selectedDay
          const warnCount = d.analysis.warnings.filter((w) => w.level === 'warn').length
          return (
            <div
              key={d.id}
              className={`day-col ${isSel ? 'day-sel' : ''} ${d.id === todayId ? 'day-today' : ''}`}
            >
              <button className="day-head" onClick={() => onSelectDay(d.id)}>
                <div className="day-name">
                  <strong>{d.label}</strong>
                  {d.id === todayId && <span className="today-dot">today</span>}
                </div>
                <span className={`pot-badge ${pot.cls}`}>
                  {pot.icon} {pot.label}
                </span>
              </button>

              {warnCount > 0 && <div className="day-warn">⚠️ {warnCount} to review</div>}

              <div className="day-items">
                {d.entries.length === 0 && <p className="empty">Tap + to add</p>}
                {slots.map((slot) => {
                  const items = d.entries.filter((e) => e.slot === slot.id)
                  if (!items.length) return null
                  return (
                    <div key={slot.id} className="day-slot">
                      <div className="day-slot-label">
                        {slot.icon} {slot.label}
                      </div>
                      {items.map((e) => {
                        const item = lookup[e.itemId]
                        if (!item) return null
                        return (
                          <div key={e.uid} className={`mini-entry mini-${item.virya}`}>
                            <span className="mini-emoji">{item.emoji}</span>
                            <div className="mini-body">
                              <span className="mini-name">{item.name}</span>
                              <span className="mini-serving">
                                {item.serving}
                                {e.servings > 1 ? ` ×${e.servings}` : ''}
                                {item.needsSoak ? ' · 💧 soak' : ''}
                              </span>
                            </div>
                            <button className="mini-x" onClick={() => onRemove(e.uid)} title="Remove">
                              ×
                            </button>
                          </div>
                        )
                      })}
                    </div>
                  )
                })}
              </div>

              <button className="day-add" onClick={() => onAddToDay(d.id)}>
                + Add
              </button>
            </div>
          )
        })}
      </div>
    </div>
  )
}
