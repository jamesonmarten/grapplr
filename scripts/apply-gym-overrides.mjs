// Applies data/gym-overrides.json to public/data/gyms.json in place, without a full rebuild.
// Usage: node scripts/apply-gym-overrides.mjs   (safe to re-run)
import fs from 'node:fs'
import { applyGymOverrides } from './lib/gym-overrides.mjs'

const file = 'public/data/gyms.json'
const { json, applied, missing } = applyGymOverrides(JSON.parse(fs.readFileSync(file, 'utf8')))
fs.writeFileSync(file, JSON.stringify(json))
console.log(`gym overrides applied: ${applied}${missing.length ? `, not found: ${missing.join(', ')}` : ''}`)
