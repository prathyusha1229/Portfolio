// Tiny JSON-file persistence. Single local user, no auth.
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const DATA_DIR = join(__dirname, '..', 'data')
const DB_PATH = join(DATA_DIR, 'db.json')

const DEFAULT_DB = {
  // each entry: { uid, itemId, day:'mon'..'sun', slot:'morning'|'evening', servings }
  plan: [],
  // custom supplements added by the user: { id, name, category:'supplement', ... , nutrients:{} }
  customSupplements: [],
  // daily reminder time per slot + master toggle (fires for the current weekday's items)
  reminders: {
    enabled: true,
    times: { morning: '08:00', evening: '19:00' },
  },
}

function ensure() {
  if (!existsSync(DATA_DIR)) mkdirSync(DATA_DIR, { recursive: true })
  if (!existsSync(DB_PATH)) writeFileSync(DB_PATH, JSON.stringify(DEFAULT_DB, null, 2))
}

export function readDb() {
  ensure()
  try {
    const raw = JSON.parse(readFileSync(DB_PATH, 'utf8'))
    return { ...DEFAULT_DB, ...raw, reminders: { ...DEFAULT_DB.reminders, ...raw.reminders } }
  } catch {
    return structuredClone(DEFAULT_DB)
  }
}

export function writeDb(db) {
  ensure()
  writeFileSync(DB_PATH, JSON.stringify(db, null, 2))
  return db
}
