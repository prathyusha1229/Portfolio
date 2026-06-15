import React, { useEffect, useState } from 'react'

function nextReminder(slots, reminders) {
  if (!reminders.enabled) return null
  const now = new Date()
  const nowMin = now.getHours() * 60 + now.getMinutes()
  let best = null
  for (const s of slots) {
    const t = reminders.times[s.id]
    if (!t) continue
    const [h, m] = t.split(':').map(Number)
    const target = h * 60 + m
    const wait = target > nowMin ? target - nowMin : 24 * 60 - nowMin + target // today or tomorrow
    if (!best || wait < best.wait) best = { slot: s, time: t, wait, tomorrow: target <= nowMin }
  }
  return best
}

function fmtWait(min) {
  const h = Math.floor(min / 60)
  const m = min % 60
  if (h === 0) return `${m} min`
  return `${h}h ${String(m).padStart(2, '0')}m`
}

export default function ReminderSettings({ slots, reminders, onSave, onTest }) {
  const setTime = (slotId, value) =>
    onSave({ ...reminders, times: { ...reminders.times, [slotId]: value } })
  const toggle = () => onSave({ ...reminders, enabled: !reminders.enabled })

  // re-render every 30s so the countdown stays current
  const [, setNowTick] = useState(0)
  useEffect(() => {
    const id = setInterval(() => setNowTick((n) => n + 1), 30000)
    return () => clearInterval(id)
  }, [])
  const next = nextReminder(slots, reminders)

  const [testMsg, setTestMsg] = useState(null)
  const runTest = async () => {
    setTestMsg(null)
    try {
      const r = await onTest()
      if (r?.ok) {
        setTestMsg({
          cls: 'ok',
          text: 'Sent! A Windows notification should have popped near the clock. If not, open Windows Settings → System → Notifications and allow notifications (look for “Poshan” or “SnoreToast”), and turn off Do-not-disturb.',
        })
      } else {
        setTestMsg({ cls: 'bad', text: `Could not send: ${r?.error || 'unknown error'}` })
      }
    } catch (e) {
      setTestMsg({ cls: 'bad', text: `Could not reach the Poshan server: ${e.message}` })
    }
  }

  return (
    <div className="card reminders">
      <div className="card-head">
        <h2>Reminders</h2>
        <label className="switch" title="Enable reminders">
          <input type="checkbox" checked={reminders.enabled} onChange={toggle} />
          <span className="slider" />
        </label>
      </div>

      <div className={`notif-status ${reminders.enabled ? 'notif-ok' : 'notif-warn'}`}>
        {reminders.enabled
          ? '🖥️ Desktop notifications on — sent by the local Poshan server'
          : 'Reminders are switched off'}
      </div>

      {reminders.enabled && next && (
        <div className="next-reminder">
          ⏳ Next: {next.slot.icon} <strong>{next.slot.label}</strong> at {next.time}
          {next.tomorrow ? ' tomorrow' : ''} — in {fmtWait(next.wait)}
        </div>
      )}

      <div className="reminder-times" style={{ opacity: reminders.enabled ? 1 : 0.5 }}>
        {slots.map((s) => (
          <div key={s.id} className="reminder-row">
            <span>
              {s.icon} {s.label}
            </span>
            <input
              type="time"
              value={reminders.times[s.id]}
              disabled={!reminders.enabled}
              onChange={(e) => setTime(s.id, e.target.value)}
            />
          </div>
        ))}
      </div>

      <button className="ghost-btn full" onClick={runTest}>
        Send a test reminder
      </button>
      {testMsg && <div className={`test-result test-${testMsg.cls}`}>{testMsg.text}</div>}

      <p className="reminder-note">
        Reminders are real Windows notifications fired by Poshan’s local server — they appear no
        matter which tab or app you’re in, even with the browser closed, as long as Poshan is
        running (<code>npm run dev</code> or <code>npm start</code>).
      </p>
    </div>
  )
}
