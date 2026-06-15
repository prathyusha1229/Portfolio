import React from 'react'

export default function AyurvedaInsights({ dayLabel, warnings, recommendations, lookup, onAdd }) {
  const hasContent = warnings.length || recommendations.length
  return (
    <div className="card insights">
      <div className="card-head">
        <h2>Ayurveda insights{dayLabel ? ` · ${dayLabel}` : ''}</h2>
        <span className="muted">Combining &amp; timing guidance</span>
      </div>

      {!hasContent && (
        <p className="empty">
          Add a few items and we’ll check how they combine (heating vs cooling), whether they suit
          the time of day, and what would round out your nutrition.
        </p>
      )}

      {warnings.length > 0 && (
        <div className="insight-group">
          {warnings.map((w, i) => (
            <div key={i} className={`insight insight-${w.level}`}>
              <span className="insight-icon">{w.level === 'warn' ? '⚠️' : '💡'}</span>
              <div>
                <strong>{w.title}</strong>
                <p>{w.message}</p>
              </div>
            </div>
          ))}
        </div>
      )}

      {recommendations.length > 0 && (
        <div className="insight-group">
          <h3 className="rec-head">Recommendations</h3>
          {recommendations.map((r, i) => (
            <div key={i} className="insight insight-rec">
              <span className="insight-icon">🌱</span>
              <div>
                <strong>{r.title}</strong>
                <p>{r.message}</p>
                {r.suggestItemIds?.length > 0 && (
                  <div className="rec-chips">
                    {r.suggestItemIds.map((id) => {
                      const it = lookup[id]
                      if (!it) return null
                      return (
                        <button key={id} className="rec-chip" onClick={() => onAdd(id)}>
                          {it.emoji} {it.name} +
                        </button>
                      )
                    })}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
