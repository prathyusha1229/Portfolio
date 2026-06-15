import React, { useState } from 'react'

export default function NutrientCoverage({ dayLabel, coverage, covered, gaps, contributions }) {
  const [open, setOpen] = useState(null)
  const title = `Nutrient coverage${dayLabel ? ` · ${dayLabel}` : ''}`

  if (!coverage.length) {
    return (
      <div className="card">
        <div className="card-head">
          <h2>{title}</h2>
        </div>
        <p className="empty">Add items to see the vitamins &amp; minerals you’re getting that day.</p>
      </div>
    )
  }

  return (
    <div className="card">
      <div className="card-head">
        <h2>{title}</h2>
        <span className="muted">vs. general daily target</span>
      </div>

      <div className="bars">
        {coverage.map((c) => {
          const pct = Math.min(100, c.percent)
          const level = c.percent >= 100 ? 'full' : c.percent >= 50 ? 'mid' : 'low'
          const contribs = contributions[c.id] || []
          return (
            <div key={c.id} className="bar-row">
              <button className="bar-label" onClick={() => setOpen(open === c.id ? null : c.id)}>
                <span>{c.label}</span>
                <span className="bar-val">
                  {c.amount}
                  {c.unit} · {c.percent}%
                </span>
              </button>
              <div className="bar-track">
                <div className={`bar-fill bar-${level}`} style={{ width: `${pct}%` }} />
              </div>
              {open === c.id && contribs.length > 0 && (
                <div className="bar-detail">
                  from {contribs.map((x) => `${x.name} (${x.amount}${c.unit})`).join(', ')}
                </div>
              )}
            </div>
          )
        })}
      </div>

      <div className="cov-summary">
        <div>
          <h3>✅ Well covered</h3>
          {covered.length ? (
            <p>{covered.map((c) => c.label).join(', ')}</p>
          ) : (
            <p className="muted">Nothing above 50% yet.</p>
          )}
        </div>
        <div>
          <h3>⚠️ Gaps</h3>
          {gaps.length ? (
            <p>{gaps.slice(0, 6).map((c) => c.label).join(', ')}</p>
          ) : (
            <p className="muted">No major gaps — nice balance!</p>
          )}
        </div>
      </div>
    </div>
  )
}
