import React, { useMemo, useState } from 'react'
import { ViryaTag, slotLabel } from './tags.jsx'

const FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'nut', label: '🌰 Nuts' },
  { id: 'seed', label: '🌱 Seeds' },
  { id: 'dryfruit', label: '🍇 Dry fruits' },
  { id: 'supplement', label: '💊 Supplements' },
]

export default function ItemPicker({
  items,
  nutrients,
  slots,
  targetDayLabel,
  addedItemIds = [],
  onAdd,
  onRemoveItem,
  onAddCustom,
  onDeleteCustom,
  onClose,
}) {
  const addedSet = new Set(addedItemIds)
  const [filter, setFilter] = useState('all')
  const [q, setQ] = useState('')
  const [showCustom, setShowCustom] = useState(false)

  const nutrientById = useMemo(() => Object.fromEntries(nutrients.map((n) => [n.id, n])), [nutrients])

  const list = useMemo(() => {
    const term = q.trim().toLowerCase()
    return items.filter((it) => {
      if (filter !== 'all' && it.type !== filter) return false
      if (term && !it.name.toLowerCase().includes(term)) return false
      return true
    })
  }, [items, filter, q])

  const nutrientSummary = (it) =>
    Object.entries(it.nutrients || {})
      .slice(0, 4)
      .map(([id, amt]) => `${nutrientById[id]?.label || id} ${amt}${nutrientById[id]?.unit || ''}`)
      .join(' · ')

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <h2>Add to {targetDayLabel || 'the week'}</h2>
          <button className="x" onClick={onClose}>
            ×
          </button>
        </div>

        <div className="picker-controls">
          <input
            className="search"
            placeholder="Search nuts, seeds, supplements…"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            autoFocus
          />
          <div className="filters">
            {FILTERS.map((f) => (
              <button
                key={f.id}
                className={`chip ${filter === f.id ? 'chip-on' : ''}`}
                onClick={() => setFilter(f.id)}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        <div className="picker-list">
          {list.map((it) => (
            <div key={it.id} className="picker-row">
              <span className="picker-emoji">{it.emoji}</span>
              <div className="picker-info">
                <div className="picker-name">
                  <strong>{it.name}</strong>
                  <ViryaTag virya={it.virya} />
                  {it.custom && <span className="tag tag-neutral">custom</span>}
                </div>
                <div className="picker-serving">🥄 Take {it.serving}</div>
                <div className="picker-meta">{nutrientSummary(it)}</div>
                <div className="picker-hint">💡 Best in the {slotLabel(slots, it.bestSlot)} — {it.timingReason}</div>
              </div>
              <div className="picker-actions">
                {addedSet.has(it.id) ? (
                  <button
                    className="added-pill"
                    onClick={() => onRemoveItem(it.id)}
                    title={`Already in ${targetDayLabel || 'this day'} — click to remove`}
                  >
                    ✓ Added
                  </button>
                ) : (
                  <button className="add-pill" onClick={() => onAdd(it.id)}>
                    Add
                  </button>
                )}
                {it.custom && (
                  <button className="link-danger" onClick={() => onDeleteCustom(it.id)}>
                    delete
                  </button>
                )}
              </div>
            </div>
          ))}
          {list.length === 0 && <p className="empty">No matches.</p>}
        </div>

        <div className="custom-zone">
          {!showCustom ? (
            <button className="ghost-btn" onClick={() => setShowCustom(true)}>
              ✨ Add a custom supplement
            </button>
          ) : (
            <CustomForm
              nutrients={nutrients}
              slots={slots}
              onCancel={() => setShowCustom(false)}
              onSave={async (payload) => {
                const item = await onAddCustom(payload)
                onAdd(item.id)
                setShowCustom(false)
              }}
            />
          )}
        </div>
      </div>
    </div>
  )
}

function CustomForm({ nutrients, slots, onSave, onCancel }) {
  const [name, setName] = useState('')
  const [bestSlot, setBestSlot] = useState('morning')
  const [rows, setRows] = useState([]) // {id, amount}
  const [pick, setPick] = useState(nutrients[0].id)
  const [amt, setAmt] = useState('')

  const nutrientById = Object.fromEntries(nutrients.map((n) => [n.id, n]))

  const addRow = () => {
    const a = Number(amt)
    if (!a || a <= 0) return
    setRows((r) => [...r.filter((x) => x.id !== pick), { id: pick, amount: a }])
    setAmt('')
  }

  const save = () => {
    if (!name.trim() || rows.length === 0) return
    const nutrientsObj = Object.fromEntries(rows.map((r) => [r.id, r.amount]))
    onSave({ name: name.trim(), bestSlot, nutrients: nutrientsObj })
  }

  return (
    <div className="custom-form">
      <div className="cf-row">
        <input placeholder="Supplement name" value={name} onChange={(e) => setName(e.target.value)} />
        <select value={bestSlot} onChange={(e) => setBestSlot(e.target.value)}>
          {slots.map((s) => (
            <option key={s.id} value={s.id}>
              Best: {s.label}
            </option>
          ))}
        </select>
      </div>
      <div className="cf-row">
        <select value={pick} onChange={(e) => setPick(e.target.value)}>
          {nutrients.map((n) => (
            <option key={n.id} value={n.id}>
              {n.label} ({n.unit})
            </option>
          ))}
        </select>
        <input
          type="number"
          placeholder="amount"
          value={amt}
          onChange={(e) => setAmt(e.target.value)}
          style={{ maxWidth: 110 }}
        />
        <button className="ghost-btn" onClick={addRow}>
          + nutrient
        </button>
      </div>
      {rows.length > 0 && (
        <div className="cf-tags">
          {rows.map((r) => (
            <span key={r.id} className="tag tag-neutral">
              {nutrientById[r.id]?.label} {r.amount}
              {nutrientById[r.id]?.unit}
              <button className="tag-x" onClick={() => setRows((x) => x.filter((y) => y.id !== r.id))}>
                ×
              </button>
            </span>
          ))}
        </div>
      )}
      <div className="cf-actions">
        <button className="add-pill" onClick={save} disabled={!name.trim() || rows.length === 0}>
          Save &amp; add
        </button>
        <button className="link-danger" onClick={onCancel}>
          cancel
        </button>
      </div>
    </div>
  )
}
