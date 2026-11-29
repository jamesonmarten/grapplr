// Printable launch materials with trackable QR codes.
//   node scripts/flyers.mjs [--lat 28.7031 --lng -81.3384 --radius 15 --area longwood --city "Longwood & Orlando"]
// Writes store/flyers/<area>/:
//   athlete-flyer.html    letter poster for gyms, coffee shops, supplement stores
//   athlete-cards.html    4 cut-apart handout cards per sheet
//   gym-poster.html       "Train here? Find partners" poster for gym bulletin boards
//   gym-letters.html      one personalized page per local gym with its own claim QR
//   route.csv             visit checklist ordered by city
// Open the HTML files in Chrome → Print → Save as PDF (or print directly). Every QR carries ?ref=… so
// signups show up by source:  select data->'joinedVia'->>'source', count(*) from profiles group by 1;
import fs from 'node:fs'
import path from 'node:path'
import QRCode from 'qrcode'
import { loadEnv } from 'vite'
import { DISCIPLINES, SITE, buildDirectory, milesBetween } from '../api/_lib/directory.js'

const args = Object.fromEntries(
  process.argv.slice(2).reduce((acc, a, i, all) => (a.startsWith('--') ? [...acc, [a.slice(2), all[i + 1]]] : acc), []),
)
const home = { lat: Number(args.lat ?? 28.7031), lng: Number(args.lng ?? -81.3384) }
const radius = Number(args.radius ?? 15)
const area = String(args.area ?? 'longwood').toLowerCase().replace(/[^a-z0-9-]/g, '')
const areaName = args.city ?? 'Longwood & Orlando'
const FOUNDING = 'March 1, 2027'
const SUPPORT = 'support@grapplr.org'
const out = path.join('store/flyers', area)
fs.mkdirSync(out, { recursive: true })

const dir = buildDirectory(JSON.parse(fs.readFileSync('public/data/gyms.json', 'utf8')))
const local = dir.gyms
  .filter((g) => g.discSlugs.length && g.address && milesBetween(home, g) <= radius)
  .map((g) => ({ ...g, miles: milesBetween(home, g) }))
  .sort((a, b) => (a.city ?? '').localeCompare(b.city ?? '') || a.miles - b.miles)

// Live member offers from claimed gyms (best effort; flyers still work without them).
const env = loadEnv('production', process.cwd(), '')
const sbUrl = env.VITE_SUPABASE_URL || env.NEXT_PUBLIC_SUPABASE_URL
const sbKey = env.VITE_SUPABASE_ANON_KEY || env.NEXT_PUBLIC_SUPABASE_ANON_KEY
let offers = []
if (sbUrl && sbKey) {
  const rows = await fetch(`${sbUrl}/rest/v1/gyms?select=id,data,owner_uid&owner_uid=not.is.null`, { headers: { apikey: sbKey } })
    .then((r) => (r.ok ? r.json() : []))
    .catch(() => [])
  const ids = new Set(local.map((g) => g.id))
  offers = rows
    .filter((r) => r.data?.memberPerk && ids.has(r.id))
    .map((r) => ({ gym: dir.byId.get(r.id), perk: String(r.data.memberPerk).slice(0, 60) }))
    .slice(0, 6)
}

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])
const qr = (url) => QRCode.toString(url, { type: 'svg', margin: 0, errorCorrectionLevel: 'M', color: { dark: '#0b1220', light: '#ffffff' } })

const BASE_CSS = `
@page{size:letter;margin:0}*{box-sizing:border-box}html,body{margin:0}
body{font-family:"Helvetica Neue",Arial,sans-serif;color:#0b1220;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.page{width:8.5in;height:11in;padding:.55in;position:relative;page-break-after:always;overflow:hidden}
.logo{display:flex;align-items:center;gap:10px;font-weight:900;letter-spacing:.06em;font-size:22px}
.logo b{display:grid;place-items:center;width:40px;height:40px;border-radius:10px;background:#2563eb;color:#fff;transform:skew(-8deg);font-size:24px}
.logo small{display:block;font-size:10px;letter-spacing:.3em;color:#2563eb}
h1{font-size:64px;line-height:.95;margin:.3in 0 .15in;font-weight:900;letter-spacing:-.02em;text-transform:uppercase}
h1 em{font-style:normal;color:#2563eb}
.lead{font-size:20px;color:#334155;margin:0 0 .25in;max-width:6.6in}
ul.ticks{list-style:none;padding:0;margin:0;font-size:18px}ul.ticks li{padding:7px 0 7px 34px;position:relative;border-bottom:1px solid #e2e8f0}
ul.ticks li:before{content:"✓";position:absolute;left:4px;top:5px;color:#2563eb;font-weight:900;font-size:20px}
.qrbox{display:flex;align-items:center;gap:.3in;border:3px solid #0b1220;border-radius:18px;padding:.22in}
.qrbox svg{width:1.9in;height:1.9in;flex:none}.qrbox p{margin:0}.big{font-size:30px;font-weight:900}.url{font-size:18px;color:#2563eb;font-weight:700}
.badge{display:inline-block;background:#fbbf24;color:#000;font-weight:900;border-radius:8px;padding:6px 12px;font-size:14px;letter-spacing:.04em}
.foot{position:absolute;left:.55in;right:.55in;bottom:.4in;font-size:10px;color:#64748b}
`
const page = (title, body, css = '') =>
  `<!doctype html><html><head><meta charset="utf-8"><title>${esc(title)}</title><style>${BASE_CSS}${css}</style></head><body>${body}</body></html>`
const logo = `<div class="logo"><b>G</b><div>GRAPPLR<small>MMA CONNECT</small></div></div>`

// Athlete flyer
const athleteUrl = `${SITE}/?ref=flyer-athlete-${area}`
const offerBlock = offers.length
  ? `<div style="margin-top:.2in;border:2px dashed #f59e0b;border-radius:14px;padding:.15in .2in"><p style="margin:0 0 6px;font-weight:900;color:#b45309">🎁 MEMBER OFFERS AT LOCAL GYMS</p>${offers
      .map((o) => `<p style="margin:2px 0;font-size:15px"><b>${esc(o.gym.name)}</b> — ${esc(o.perk)}</p>`)
      .join('')}</div>`
  : ''
fs.writeFileSync(
  path.join(out, 'athlete-flyer.html'),
  page(
    'Grapplr athlete flyer',
    `<div class="page">${logo}
<h1>Need<br><em>rounds?</em></h1>
<p class="lead">Find BJJ, MMA, Muay Thai &amp; wrestling training partners and open mats around ${esc(areaName)}. Free.</p>
<ul class="ticks">
<li>Match with partners by belt, weight class &amp; schedule</li>
<li>${Math.max(10, Math.floor(local.length / 10) * 10)}+ combat sports gyms within ${radius} miles, with directions &amp; drop-in info</li>
<li>Open mats, seminars &amp; drop-in requests in one place</li>
<li>Log every roll by voice and see what's working</li>
</ul>${offerBlock}
<div style="margin:.25in 0"><span class="badge">🏅 JOIN BEFORE ${FOUNDING.toUpperCase()} → FOUNDING MEMBER BADGE</span></div>
<div class="qrbox">${await qr(athleteUrl)}<div><p class="big">Scan to join free</p><p class="url">grapplr.org</p><p style="font-size:14px;color:#475569;margin-top:6px">iPhone · Android · Web. 18+.</p></div></div>
<p class="foot">Grapplr MMA Connect · grapplr.org · ${SUPPORT}${offers.length ? ' · Offers are set by each gym and may change; check the gym page.' : ''}</p></div>`,
  ),
)

// 4-up cut-apart cards
const card = async () => `<div class="card">${logo}<p class="h">NEED ROUNDS?</p><p class="s">Find training partners &amp; open mats near you. Free.</p><div class="row">${await qr(
  `${SITE}/?ref=card-athlete-${area}`,
)}<div><p class="cta">Scan to join</p><p class="u">grapplr.org</p><p class="f">🏅 Founding Member badge before ${FOUNDING}</p></div></div></div>`
fs.writeFileSync(
  path.join(out, 'athlete-cards.html'),
  page(
    'Grapplr handout cards',
    `<div class="page grid">${(await Promise.all([card(), card(), card(), card()])).join('')}</div>`,
    `.grid{display:grid;grid-template-columns:1fr 1fr;grid-template-rows:1fr 1fr;padding:.25in;gap:0}
.card{border:1px dashed #94a3b8;padding:.3in;display:flex;flex-direction:column;justify-content:space-between}
.card .h{font-size:34px;font-weight:900;margin:.15in 0 0}.card .s{font-size:15px;color:#334155;margin:4px 0}
.row{display:flex;gap:.18in;align-items:center}.row svg{width:1.35in;height:1.35in;flex:none}.cta{font-weight:900;font-size:18px;margin:0}
.u{color:#2563eb;font-weight:700;margin:2px 0}.f{font-size:11px;color:#b45309;margin:4px 0 0;font-weight:700}`,
  ),
)

// Gym bulletin-board poster
fs.writeFileSync(
  path.join(out, 'gym-poster.html'),
  page(
    'Grapplr gym poster',
    `<div class="page">${logo}
<h1>Train here?<br><em>Find your crew.</em></h1>
<p class="lead">Find training partners from this gym and nearby, at your belt, weight, and schedule. Set up extra rounds and open mats on Grapplr.</p>
<ul class="ticks"><li>Partners matched by belt &amp; weight class</li><li>Open mats &amp; drop-ins around ${esc(areaName)}</li><li>Voice training log: track subs, positions &amp; rounds</li></ul>
<div style="margin:.3in 0"><span class="badge">🏅 FOUNDING MEMBER BADGE: JOIN BEFORE ${FOUNDING.toUpperCase()}</span></div>
<div class="qrbox">${await qr(`${SITE}/?ref=poster-${area}`)}<div><p class="big">Scan to join free</p><p class="url">grapplr.org</p></div></div>
<p class="foot">Grapplr MMA Connect · grapplr.org · ${SUPPORT}</p></div>`,
  ),
)

// Personalized gym letters
const discNames = (g) => g.discSlugs.map((d) => DISCIPLINES[d].name).join(', ')
const letters = []
for (const g of local) {
  const claim = `${SITE}/claim/${encodeURIComponent(g.id)}?ref=letter-${area}`
  letters.push(`<div class="page">${logo}
<p style="margin:.3in 0 0;color:#64748b;font-size:14px">To the owner or head instructor of</p>
<h2>${esc(g.name)}</h2>
<p style="margin:0;color:#475569">${esc([g.address, g.city, g.st].filter(Boolean).join(', '))}${g.discSlugs.length ? ` · ${esc(discNames(g))}` : ''}</p>
<p class="lead" style="margin-top:.25in">Your gym is already listed on <b>Grapplr</b>, a free app where local grapplers and fighters find training partners, open mats, and gyms to drop in at. Athletes searching for “${esc(g.discSlugs.includes('bjj') ? 'BJJ' : discNames(g).split(',')[0])} gyms near me” land on your page:</p>
<p class="url" style="margin:0 0 .25in">grapplr.org/gym/${esc(g.id)}</p>
<div class="offer"><p class="t">🏅 FOUNDING GYM OFFER, THROUGH ${FOUNDING.toUpperCase()}</p>
<p>Claim your page <b>free</b> and get <b>90 days of Featured placement free</b> ($15 value): first in local search, a gold map pin, and a Featured badge.</p></div>
<div class="cols"><div><p class="k">What you get, free forever</p><ul class="ticks small">
<li>Verified badge &amp; correct contact info</li><li>Your class schedule &amp; open mats</li><li>Drop-in requests sent straight to you</li><li>A <b>member offer</b> (e.g. free first class) to bring new students in</li></ul></div>
<div class="qrbox">${await qr(claim)}<div><p class="big" style="font-size:22px">Scan to claim</p><p style="font-size:13px;margin-top:4px">Takes 2 minutes.<br>No cost, no contract,<br>no card.</p></div></div></div>
<p class="foot">Questions? ${SUPPORT} · Jameson Marten, founder · Grapplr MMA Connect · Listing data © OpenStreetMap contributors / Overture Maps. Not your gym anymore or want it removed? Email us.</p></div>`)
}
fs.writeFileSync(
  path.join(out, 'gym-letters.html'),
  page(
    `Grapplr gym letters — ${areaName}`,
    letters.join(''),
    `h2{font-size:40px;font-weight:900;margin:4px 0 6px;line-height:1.05}
.offer{background:#fef3c7;border:2px solid #f59e0b;border-radius:14px;padding:.18in .22in;margin-bottom:.25in}.offer p{margin:0;font-size:16px}.offer .t{font-weight:900;color:#92400e;margin-bottom:4px;font-size:14px;letter-spacing:.04em}
.cols{display:grid;grid-template-columns:1fr 3.3in;gap:.3in;align-items:start}.k{font-weight:900;margin:0 0 4px}
ul.small{font-size:15px}.cols .qrbox svg{width:1.45in;height:1.45in}`,
  ),
)

// Route checklist
const csv = (v) => (/[",\n]/.test(String(v ?? '')) ? `"${String(v).replace(/"/g, '""')}"` : String(v ?? ''))
fs.writeFileSync(
  path.join(out, 'route.csv'),
  [
    ['city', 'gym', 'address', 'phone', 'disciplines', 'miles', 'claim_link', 'visited', 'spoke_with', 'claimed', 'member_offer', 'poster_hung', 'notes'].join(','),
    ...local.map((g) =>
      [g.city, g.name, g.address, g.phone, discNames(g), g.miles.toFixed(1), `${SITE}/claim/${encodeURIComponent(g.id)}`, '', '', '', '', '', ''].map(csv).join(','),
    ),
  ].join('\n') + '\n',
)

console.log(`Wrote ${out}: ${local.length} gym letters within ${radius} mi, ${offers.length} live member offers`)
