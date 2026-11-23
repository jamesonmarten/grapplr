// Exports a gym outreach list (CSV) with each gym's claim link, BJJ/MMA gyms with an email first.
// Usage: node scripts/outreach.mjs [baseUrl] [state]   e.g. node scripts/outreach.mjs https://grapplr.org FL
import fs from 'node:fs'

const [base = 'https://grapplr-bice.vercel.app', state] = process.argv.slice(2)
const { disciplines, metros, cities, rows } = JSON.parse(fs.readFileSync('public/data/gyms.json', 'utf8'))

const phone = (p) => (/^\d{10}$/.test(p) ? `(${p.slice(0, 3)}) ${p.slice(3, 6)}-${p.slice(6)}` : p)
const csv = (v) => (/[",\n]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : String(v ?? ''))
const score = (g) => (g.styles.includes('BJJ') ? 4 : g.styles.includes('MMA') ? 3 : g.styles.includes('Martial Arts') ? 0 : 2) + (g.email ? 2 : 0) + (g.phone ? 1 : 0)

const gyms = rows
  .map(([id, name, city, metro, address, zip, tel, email, website, instagram, facebook, , , mask]) => ({
    id,
    name,
    city: cities[city],
    metro: metros[metro],
    address,
    zip,
    phone: phone(tel),
    email,
    website: website && !/^https?:/.test(website) ? `https://${website}` : website,
    instagram: instagram && `https://www.instagram.com/${instagram}`,
    facebook: facebook && `https://www.facebook.com/${facebook}`,
    styles: disciplines.filter((_, i) => mask & (1 << i)),
  }))
  .filter((g) => !state || g.city.endsWith(`, ${state.toUpperCase()}`))
  .map((g) => ({ ...g, priority: score(g) }))
  .sort((a, b) => b.priority - a.priority || a.metro.localeCompare(b.metro) || a.name.localeCompare(b.name))

const header = ['priority', 'name', 'styles', 'address', 'city', 'zip', 'metro', 'phone', 'email', 'website', 'instagram', 'facebook', 'claim_url']
const lines = gyms.map((g) =>
  [g.priority, g.name, g.styles.join(' / '), g.address, g.city, g.zip, g.metro, g.phone, g.email, g.website, g.instagram, g.facebook, `${base}/claim/${g.id}`].map(csv).join(','),
)
fs.mkdirSync('data/outreach', { recursive: true })
const out = `data/outreach/gyms${state ? `-${state.toUpperCase()}` : ''}.csv`
fs.writeFileSync(out, [header.join(','), ...lines].join('\n'))
const count = (fn) => gyms.filter(fn).length.toLocaleString()
console.log(`${out}: ${gyms.length.toLocaleString()} gyms · ${count((g) => g.email)} with email · ${count((g) => g.phone)} with phone · ${count((g) => g.instagram)} with Instagram`)
