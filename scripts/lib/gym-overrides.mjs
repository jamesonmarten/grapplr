// Gym-requested corrections that must survive every directory rebuild.
// data/gym-overrides.json maps a directory id to the fields to replace. An empty string removes a field
// (for example a phone number the gym asked us to take down). "hidden": true leaves the gym out of the
// public directory without deleting it (delete the entry to bring it back). Keys starting with "_" are notes.
// Applied to the packed public/data/gyms.json format: [id, name, cityIdx, metroIdx, address, zip, phone,
// email, website, instagram, facebook, lat, lng, disciplineMask, hours].
import fs from 'node:fs'

const COLS = { name: 1, address: 4, zip: 5, phone: 6, email: 7, website: 8, instagram: 9, facebook: 10, lat: 11, lng: 12, hours: 14 }

const digits = (p) => {
  const d = String(p).replace(/[^\d]/g, '')
  return d.length === 10 ? d : d.length === 11 && d[0] === '1' ? d.slice(1) : String(p)
}

export function loadGymOverrides(path = 'data/gym-overrides.json') {
  return fs.existsSync(path) ? JSON.parse(fs.readFileSync(path, 'utf8')) : {}
}

export function applyGymOverrides(json, overrides = loadGymOverrides()) {
  const { disciplines, cities, metros, rows } = json
  const byId = new Map(rows.map((r) => [r[0], r]))
  const missing = []
  const hidden = new Set()
  for (const [id, patch] of Object.entries(overrides)) {
    const row = byId.get(id)
    if (!row) {
      if (!patch.hidden) missing.push(id)
      continue
    }
    if (patch.hidden) {
      hidden.add(id)
      continue
    }
    for (const [key, value] of Object.entries(patch)) {
      if (key.startsWith('_')) continue
      if (key === 'city') {
        let i = cities.indexOf(value)
        if (i < 0) i = cities.push(value) - 1
        row[2] = i
      } else if (key === 'metro') {
        let i = metros.indexOf(value)
        if (i < 0) i = metros.push(value) - 1
        row[3] = i
      } else if (key === 'disciplines') {
        row[13] = value.reduce((m, d) => m | (1 << Math.max(0, disciplines.indexOf(d))), 0)
      } else if (key === 'website') {
        row[8] = String(value).replace(/^https:\/\/(www\.)?/i, '')
      } else if (key === 'phone') {
        row[6] = value ? digits(value) : ''
      } else if (key in COLS) {
        row[COLS[key]] = value
      } else {
        throw new Error(`gym-overrides: unknown field "${key}" for ${id}`)
      }
    }
  }
  if (hidden.size) json.rows = rows.filter((r) => !hidden.has(r[0]))
  return { json, applied: Object.keys(overrides).length - missing.length, missing, hidden: [...hidden] }
}
