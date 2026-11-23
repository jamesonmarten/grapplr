// Builds the Featured-listing cold email campaign: a CSV for Instantly/Smartlead plus the email sequence.
// Usage: node scripts/featured-campaign.mjs [--states FL,WI,IL,NC,TX] [--base https://grapplr.org] [--address "PO Box 1, Longwood, FL 32779"]
// Unsubscribes: add one email per line to data/outreach/suppressed.txt and rerun before every send.
import fs from 'node:fs'
import { parseArgs } from 'node:util'

const { values } = parseArgs({
  options: {
    states: { type: 'string', default: 'FL,WI,IL,NC,TX' },
    base: { type: 'string', default: 'https://grapplr.org' },
    address: { type: 'string', default: '' },
    campaign: { type: 'string', default: 'featured-launch' },
  },
})
const states = values.states.toUpperCase().split(',').map((s) => s.trim())
const { disciplines, cities, rows } = JSON.parse(fs.readFileSync('public/data/gyms.json', 'utf8'))
const suppressedFile = 'data/outreach/suppressed.txt'
const suppressed = new Set(
  fs.existsSync(suppressedFile) ? fs.readFileSync(suppressedFile, 'utf8').split(/\s+/).map((e) => e.trim().toLowerCase()).filter(Boolean) : [],
)
const EMAIL_RE = /^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/i
const JUNK = /example\.|sentry|wixpress|domain\.com|yourdomain|@email\.com|noreply|no-reply|godaddy|squarespace\.com$/i
const csv = (v) => (/[",\n]/.test(String(v ?? '')) ? `"${String(v).replace(/"/g, '""')}"` : String(v ?? ''))
const phone = (p) => (/^\d{10}$/.test(p) ? `(${p.slice(0, 3)}) ${p.slice(3, 6)}-${p.slice(6)}` : p)
const link = (path, id) => `${values.base}/${path}/${encodeURIComponent(id)}?utm_source=email&utm_campaign=${values.campaign}`

const seen = new Set()
const leads = []
for (const [id, name, cityIdx, , , , tel, rawEmail, website, , , , , mask] of rows) {
  const styles = disciplines.filter((_, i) => mask & (1 << i))
  if (!styles.includes('BJJ') && !styles.includes('MMA')) continue
  const [city, state] = cities[cityIdx].split(', ')
  if (!states.includes(state)) continue
  const email = rawEmail.trim().toLowerCase()
  if (!EMAIL_RE.test(email) || JUNK.test(email) || suppressed.has(email) || seen.has(email)) continue
  seen.add(email)
  leads.push({
    email,
    company_name: name,
    city,
    state,
    styles: styles.join(' / '),
    phone: phone(tel),
    website: website && !/^https?:/.test(website) ? `https://${website}` : website,
    feature_url: link('feature', id),
    claim_url: link('claim', id),
  })
}
leads.sort((a, b) => a.state.localeCompare(b.state) || a.city.localeCompare(b.city))

fs.mkdirSync('data/outreach', { recursive: true })
const header = Object.keys(leads[0] ?? { email: '' })
fs.writeFileSync('data/outreach/featured-campaign.csv', [header.join(','), ...leads.map((l) => header.map((k) => csv(l[k])).join(','))].join('\n'))

const address = values.address || '[YOUR MAILING ADDRESS — REQUIRED BY LAW BEFORE SENDING]'
const footer = `—
You're getting this because {{companyName}} is publicly listed as a martial arts gym. Not interested? Reply "no" and we won't email again, or unsubscribe here: {{unsubscribe_link}}
Grapplr MMA Connect · ${address}`

fs.writeFileSync(
  'data/outreach/featured-email.txt',
  `CAMPAIGN: ${values.campaign} · ${leads.length} leads · ${states.join(', ')}
Variables match the CSV columns: {{companyName}} = company_name, {{city}}, {{feature_url}}, {{claim_url}}.
Replace {{unsubscribe_link}} with your platform's unsubscribe tag. Send from a separate warmed-up domain, max ~30-50/day per inbox.

==================== EMAIL 1 (day 0) ====================
Subject: {{companyName}} on Grapplr MMA Connect
Alt subject: Featured spot for {{companyName}} in {{city}}

Hi {{companyName}} team,

Your gym is listed on Grapplr MMA Connect (grapplr.org) — a free app where BJJ and MMA athletes find training partners, open mats, and gyms to drop in at.

Your standard listing is free and always will be. Claim it to update your info and answer drop-in requests:
{{claim_url}}

Want athletes in {{city}} to find you first? A Featured listing is $4.99/month:
• Shown first in gym search results near you
• Gold pin on the map
• Featured badge on your listing
Cancel anytime.
{{feature_url}}

Oss,
[Your name]
Grapplr MMA Connect

${footer}

==================== EMAIL 2 (day 3, same thread) ====================
Subject: re: {{companyName}} on Grapplr MMA Connect

Quick follow-up — here's your listing if you'd like to claim it (free) or feature it ($4.99/mo, cancel anytime):
{{feature_url}}

[Your name]

${footer}

==================== EMAIL 3 (day 8, same thread) ====================
Subject: re: {{companyName}} on Grapplr MMA Connect

Last note from me. Your free listing stays up either way — if you ever want it Featured near the top for {{city}}, it's here:
{{feature_url}}

Oss,
[Your name]

${footer}
`,
)

const byState = Object.fromEntries(states.map((s) => [s, leads.filter((l) => l.state === s).length]))
console.log(`data/outreach/featured-campaign.csv: ${leads.length} unique BJJ/MMA gym emails`, byState)
console.log('data/outreach/featured-email.txt: 3-step sequence')
if (!values.address) console.warn('\n!! No --address given. CAN-SPAM requires a physical postal address in every email; rerun with --address before sending.')
