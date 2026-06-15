import React from 'react'

export const VIRYA = {
  heating: { label: 'Heating', icon: '🔥', cls: 'tag-heating' },
  cooling: { label: 'Cooling', icon: '❄️', cls: 'tag-cooling' },
  neutral: { label: 'Neutral', icon: '⚪', cls: 'tag-neutral' },
}

export function ViryaTag({ virya }) {
  const v = VIRYA[virya] || VIRYA.neutral
  return (
    <span className={`tag ${v.cls}`} title={`${v.label} potency (virya)`}>
      {v.icon} {v.label}
    </span>
  )
}

export function DoshaTags({ doshas }) {
  if (!doshas) return null
  const pacifies = ['vata', 'pitta', 'kapha'].filter((d) => doshas[d] === 'pacify')
  const aggravates = ['vata', 'pitta', 'kapha'].filter((d) => doshas[d] === 'aggravate')
  return (
    <span className="dosha-tags">
      {pacifies.map((d) => (
        <span key={d} className="dosha dosha-good" title={`Balances ${cap(d)}`}>
          {cap(d)} ↓
        </span>
      ))}
      {aggravates.map((d) => (
        <span key={d} className="dosha dosha-warn" title={`May aggravate ${cap(d)}`}>
          {cap(d)} ↑
        </span>
      ))}
    </span>
  )
}

export function slotLabel(slots, id) {
  return slots.find((s) => s.id === id)?.label || id
}

function cap(s) {
  return s.charAt(0).toUpperCase() + s.slice(1)
}
