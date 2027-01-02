import { DISCIPLINES, MIN_CITY, SITE, STATES, cityUrl, discPages, gymUrl, nearest, stateUrl } from './directory.js'

const FOUNDING_LABEL = 'March 1, 2027'

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])
const plural = (n, one, many = `${one}s`) => `${n.toLocaleString('en-US')} ${n === 1 ? one : many}`
const list = (items) => (items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} and ${items.at(-1)}`)
const join = (ref) => `/login?ref=${ref}`

const CSS = `
*{box-sizing:border-box}body{margin:0;background:#060a12;color:#cbd5e1;font:16px/1.6 Inter,system-ui,-apple-system,Segoe UI,Roboto,sans-serif}
a{color:#60a5fa;text-decoration:none}a:hover{text-decoration:underline}
.wrap{max-width:960px;margin:0 auto;padding:0 20px}
header{border-bottom:1px solid #1e293b;background:#0b1220}header .wrap{display:flex;align-items:center;justify-content:space-between;height:64px}
.logo{display:flex;align-items:center;gap:10px;color:#fff;font-weight:900;letter-spacing:.04em}.logo b{display:grid;place-items:center;width:34px;height:34px;border-radius:9px;background:#2563eb;transform:skew(-8deg)}
.btn{display:inline-block;border-radius:12px;padding:10px 18px;font-weight:700;background:#2563eb;color:#fff}.btn:hover{background:#1d4ed8;text-decoration:none}
.btn.ghost{background:transparent;border:1px solid #334155;color:#e2e8f0}
h1{color:#fff;font-size:clamp(28px,5vw,44px);line-height:1.1;margin:28px 0 8px}h2{color:#fff;font-size:22px;margin:36px 0 12px}h3{margin:0;font-size:17px}h3 a{color:#fff}
.crumbs{font-size:13px;color:#64748b;margin-top:20px}.crumbs a{color:#94a3b8}
.lead{color:#94a3b8;max-width:720px}
.grid{display:grid;gap:12px;grid-template-columns:repeat(auto-fill,minmax(260px,1fr))}
.card{background:#0d1422;border:1px solid #1e293b;border-radius:16px;padding:16px}
.tags{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0}.tag{font-size:12px;font-weight:700;border-radius:999px;padding:2px 10px;background:#172554;color:#93c5fd}
.chips{display:flex;flex-wrap:wrap;gap:8px}.chips a{border:1px solid #334155;border-radius:999px;padding:6px 14px;font-size:14px;color:#e2e8f0}.chips a.on{background:#2563eb;border-color:#2563eb}
.muted{color:#64748b;font-size:14px}.meta{font-size:14px;color:#94a3b8;margin:2px 0}
.cta{margin:32px 0;padding:24px;border-radius:20px;background:linear-gradient(135deg,#1e3a8a,#0d1422);border:1px solid #1d4ed8}.cta h2{margin-top:0}
.cols{columns:3 200px;column-gap:24px}.cols a{display:block;padding:3px 0;break-inside:avoid}
table{border-collapse:collapse;width:100%}td{padding:6px 8px;border-top:1px solid #1e293b;font-size:14px}
dl{display:grid;grid-template-columns:max-content 1fr;gap:6px 16px;margin:0}dt{color:#64748b}dd{margin:0;word-break:break-word}
footer{margin-top:56px;border-top:1px solid #1e293b;padding:28px 0;font-size:13px;color:#64748b}footer a{color:#94a3b8}
`

function page({ title, description, path, body, jsonLd = [], noindex = false }) {
  const url = SITE + path
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title><meta name="description" content="${esc(description)}"><link rel="canonical" href="${url}">
<meta name="robots" content="${noindex ? 'noindex,follow' : 'index,follow,max-image-preview:large'}">
<meta property="og:type" content="website"><meta property="og:site_name" content="Grapplr"><meta property="og:url" content="${url}">
<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(description)}"><meta property="og:image" content="${SITE}/og.png">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:image" content="${SITE}/og.png">
<meta name="theme-color" content="#060a12"><link rel="icon" href="/favicon.svg"><link rel="apple-touch-icon" href="/apple-touch-icon.png">
<style>${CSS}</style>
<script>try{if(!localStorage.getItem('grapplr.ref')){var h=document.referrer?new URL(document.referrer).hostname:'',q=new URLSearchParams(location.search);localStorage.setItem('grapplr.ref',JSON.stringify({ref:q.get('ref')||'seo',utm:q.get('utm_source'),referrer:h!==location.hostname?h:'',landing:location.pathname,at:Date.now()}))}}catch(e){}</script>
${jsonLd.map((j) => `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', ...j }).replace(/</g, '\\u003c')}</script>`).join('')}
<script defer src="/_vercel/insights/script.js"></script>
</head><body>
<header><div class="wrap"><a class="logo" href="/"><b>G</b>GRAPPLR</a><a class="btn" href="${join('seo-header')}">Join free</a></div></header>
<main class="wrap">${body}</main>
<footer><div class="wrap">
<p><a href="/martial-arts">Gym directory</a> · <a href="/claim">Claim your gym</a> · <a href="/">Find training partners</a> · <a href="/privacy">Privacy</a> · <a href="/terms">Terms</a></p>
<p>Gym listings include data © <a href="https://www.openstreetmap.org/copyright" rel="nofollow">OpenStreetMap contributors</a> (ODbL) and <a href="https://overturemaps.org" rel="nofollow">Overture Maps Foundation</a> (CDLA-Permissive-2.0). Listings may be out of date; gym owners can claim and correct them for free.</p>
<p>© ${new Date().getFullYear()} Grapplr MMA Connect</p>
</div></footer></body></html>`
}

const crumbs = (items) =>
  `<nav class="crumbs">${items.map(([label, href]) => (href ? `<a href="${href}">${esc(label)}</a>` : esc(label))).join(' › ')}</nav>`
const crumbLd = (items) => ({
  '@type': 'BreadcrumbList',
  itemListElement: items.map(([name, href], i) => ({ '@type': 'ListItem', position: i + 1, name, ...(href && { item: SITE + href }) })),
})

const cta = (title, text, ref) => `<section class="cta"><h2>${esc(title)}</h2><p>${esc(text)}</p>
<a class="btn" href="${join(ref)}">Join Grapplr free</a> <a class="btn ghost" href="/claim">Own a gym? Claim it free</a></section>`

const gymCard = (g, miles, featured) => `<article class="card"${featured ? ' style="border-color:#f59e0b;background:#1a1408"' : ''}><h3><a href="${gymUrl(g)}">${esc(g.name)}</a></h3>
${featured ? '<p style="margin:4px 0 0;color:#fbbf24;font-size:12px;font-weight:800;letter-spacing:.12em">★ FEATURED GYM</p>' : ''}
${g.disciplines.length ? `<div class="tags">${g.disciplines.map((d) => `<span class="tag">${esc(d)}</span>`).join('')}</div>` : ''}
${g.address ? `<p class="meta">${esc(g.address)}${g.city ? `, ${esc(g.city)}` : ''}</p>` : g.city ? `<p class="meta">${esc(g.city)}, ${g.st}</p>` : ''}
${g.phone ? `<p class="meta">${esc(g.phone)}</p>` : ''}${miles != null ? `<p class="muted">${miles < 1 ? '<1' : Math.round(miles)} mi away</p>` : ''}</article>`

function countsLine(gyms) {
  const counts = {}
  for (const g of gyms) for (const d of g.discSlugs) counts[d] = (counts[d] ?? 0) + 1
  return Object.entries(counts)
    .sort((a, b) => b[1] - a[1])
    .map(([d, n]) => `${n} ${DISCIPLINES[d].name}`)
}

const topDiscNames = (gyms) => {
  const top = countsLine(gyms).slice(0, 2).map((s) => s.replace(/^\d+ /, ''))
  return top.length ? `${top.join(', ')} & Martial Arts` : 'Martial Arts'
}

export function hubPage(dir) {
  const states = [...dir.states.values()].sort((a, b) => a.name.localeCompare(b.name))
  const cities = states.flatMap((s) => [...s.cities.values()]).sort((a, b) => b.gyms.length - a.gyms.length).slice(0, 60)
  const total = dir.gyms.length
  return page({
    title: 'BJJ, MMA & Martial Arts Gyms Near You — Every US State | Grapplr',
    description: `Browse ${total.toLocaleString('en-US')} BJJ, MMA, Muay Thai, boxing, wrestling, and judo gyms across all 50 states. Find open mats, drop-ins, and training partners free on Grapplr.`,
    path: '/martial-arts',
    jsonLd: [crumbLd([['Grapplr', '/'], ['Gym directory', '/martial-arts']])],
    body: `${crumbs([['Grapplr', '/'], ['Gym directory']])}
<h1>Martial arts gyms near you</h1>
<p class="lead">${total.toLocaleString('en-US')} Brazilian Jiu-Jitsu, MMA, Muay Thai, boxing, kickboxing, wrestling, and judo gyms in every US state. Pick a state or city to see gyms, contact info, and directions, then find training partners on Grapplr.</p>
<h2>Browse by state</h2><div class="cols">${states.map((s) => `<a href="${stateUrl(s.st)}">${esc(s.name)} <span class="muted">(${s.gyms.length})</span></a>`).join('')}</div>
<h2>Top cities</h2><div class="cols">${cities.map((c) => `<a href="${cityUrl(c.st, c.slug)}">${esc(c.name)}, ${c.st} <span class="muted">(${c.gyms.length})</span></a>`).join('')}</div>
${cta('Need training partners?', 'Grapplr matches you with athletes near you by belt, weight, discipline, and schedule. Free on web, iPhone, and Android.', 'seo-hub')}`,
  })
}

export function statePage(dir, st, featured = new Set()) {
  const state = dir.states.get(st)
  if (!state) return null
  const cities = [...state.cities.values()].sort((a, b) => b.gyms.length - a.gyms.length)
  const big = cities.filter((c) => c.gyms.length >= MIN_CITY)
  const small = cities.filter((c) => c.gyms.length < MIN_CITY).sort((a, b) => featured.has(b.gyms[0].id) - featured.has(a.gyms[0].id) || a.name.localeCompare(b.name))
  const loose = state.gyms.filter((g) => !g.city)
  const counts = countsLine(state.gyms)
  const path = stateUrl(st)
  const trail = [['Grapplr', '/'], ['Gym directory', '/martial-arts'], [state.name, path]]
  return page({
    title: `${topDiscNames(state.gyms)} Gyms in ${state.name} (${state.gyms.length.toLocaleString('en-US')}) | Grapplr`,
    description: `${plural(state.gyms.length, 'martial arts gym')} in ${plural(cities.length, 'city', 'cities')} across ${state.name}${counts.length ? `, including ${list(counts.slice(0, 4))}` : ''}. Find open mats and training partners near you.`,
    path,
    jsonLd: [crumbLd(trail)],
    body: `${crumbs(trail.slice(0, -1).concat([[state.name]]))}
<h1>Martial arts gyms in ${esc(state.name)}</h1>
<p class="lead">${plural(state.gyms.length, 'gym')} across ${plural(cities.length, 'city', 'cities')} in ${esc(state.name)}${counts.length ? `: ${esc(list(counts))}` : ''}. Choose a city to compare gyms and get directions.</p>
<h2>Cities in ${esc(state.name)}</h2><div class="cols">${big.map((c) => `<a href="${cityUrl(st, c.slug)}">${esc(c.name)} <span class="muted">(${c.gyms.length})</span></a>`).join('')}</div>
${small.length ? `<h2>More gyms in ${esc(state.name)}</h2><div class="cols">${small.map((c) => `<a href="${gymUrl(c.gyms[0])}">${featured.has(c.gyms[0].id) ? '★ ' : ''}${esc(c.gyms[0].name)} <span class="muted">· ${esc(c.name)}${featured.has(c.gyms[0].id) ? ' · Featured' : ''}</span></a>`).join('')}${loose.map((g) => `<a href="${gymUrl(g)}">${esc(g.name)}</a>`).join('')}</div>` : ''}
${cta(`Train in ${state.name}?`, `Find partners at your belt and weight in ${state.name}, RSVP to open mats, and log every round. Free.`, `seo-state-${st.toLowerCase()}`)}`,
  })
}

export function cityPage(dir, st, citySlug, disc, featured = new Set()) {
  const city = dir.states.get(st)?.cities.get(citySlug)
  if (!city) return null
  if (disc && !DISCIPLINES[disc]) return null
  const available = discPages(city)
  if (disc && !available.includes(disc)) return { redirect: cityUrl(st, citySlug) }
  const all = disc ? city.gyms.filter((g) => g.discSlugs.includes(disc)) : city.gyms
  const gyms = [...all.filter((g) => featured.has(g.id)), ...all.filter((g) => !featured.has(g.id))]
  const where = `${city.name}, ${st}`
  const d = disc && DISCIPLINES[disc]
  const noun = d ? d.noun : 'martial arts gyms'
  const path = cityUrl(st, citySlug, disc)
  const counts = countsLine(gyms)
  const trail = [['Grapplr', '/'], ['Gym directory', '/martial-arts'], [STATES[st], stateUrl(st)], [city.name, cityUrl(st, citySlug)], ...(d ? [[d.name, path]] : [])]
  const nearbyCities = nearest([...dir.states.get(st).cities.values()].filter((c) => c.gyms.length >= MIN_CITY), city, 12, city)
  const title = d
    ? `${d.long} Gyms in ${where} (${gyms.length}) — ${d.grappling ? 'Open Mats' : 'Classes'} & Drop-ins | Grapplr`
    : `${topDiscNames(gyms)} Gyms in ${where} (${gyms.length}) | Grapplr`
  return page({
    title,
    description: `Compare ${plural(gyms.length, d ? noun.replace(/s$/, '') : 'martial arts gym')} in ${where}${counts.length && !d ? ` (${list(counts.slice(0, 3))})` : ''}: addresses, phone numbers, websites, and directions. Find training partners near ${city.name} free on Grapplr.`,
    path,
    noindex: city.gyms.length < MIN_CITY,
    jsonLd: [
      crumbLd(trail),
      { '@type': 'ItemList', name: `${noun} in ${where}`, numberOfItems: gyms.length, itemListElement: gyms.slice(0, 100).map((g, i) => ({ '@type': 'ListItem', position: i + 1, url: SITE + gymUrl(g), name: g.name })) },
    ],
    body: `${crumbs(trail.slice(0, -1).concat([[trail.at(-1)[0]]]))}
<h1>${d ? esc(d.long) + ' gyms' : 'Martial arts gyms'} in ${esc(where)}</h1>
<p class="lead">${plural(gyms.length, d ? noun.replace(/s$/, '') : 'gym')} in ${esc(where)}${!d && counts.length ? `, including ${esc(list(counts))}` : ''}. Tap a gym for contact info, schedule, and drop-in details, or join Grapplr to find training partners nearby.</p>
${available.length ? `<div class="chips"><a href="${cityUrl(st, citySlug)}"${d ? '' : ' class="on"'}>All (${city.gyms.length})</a>${available.map((x) => `<a href="${cityUrl(st, citySlug, x)}"${x === disc ? ' class="on"' : ''}>${DISCIPLINES[x].name} (${city.discCounts[x]})</a>`).join('')}</div>` : ''}
<h2>${gyms.length} ${esc(noun)} in ${esc(city.name)}</h2>
<div class="grid">${gyms.map((g) => gymCard(g, null, featured.has(g.id))).join('')}</div>
${cta(`Looking for training partners in ${city.name}?`, `Grapplr shows athletes near ${city.name} by belt, weight class, and schedule, plus open mats and drop-in requests.`, `seo-city-${st.toLowerCase()}-${citySlug}`)}
${nearbyCities.length ? `<h2>Gyms near ${esc(city.name)}</h2><div class="cols">${nearbyCities.map(([c, mi]) => `<a href="${cityUrl(st, c.slug, disc && discPages(c).includes(disc) ? disc : undefined)}">${esc(c.name)} <span class="muted">(${c.gyms.length} · ${Math.round(mi)} mi)</span></a>`).join('')}</div>` : ''}`,
  })
}

const DAY_ORDER = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
const median = (xs) => {
  const v = xs.filter((x) => x != null && x !== '').map(Number).sort((a, b) => a - b)
  return v.length ? v[Math.floor(v.length / 2)] : null
}

// Website links carry UTM tags so gyms see Grapplr visits in their own analytics.
const utm = (url) => {
  try {
    const u = new URL(/^https?:\/\//i.test(url) ? url : `https://${url}`)
    if (!u.searchParams.has('utm_source')) {
      u.searchParams.set('utm_source', 'grapplr')
      u.searchParams.set('utm_medium', 'referral')
      u.searchParams.set('utm_campaign', 'gym_listing')
    }
    return u.toString()
  } catch {
    return url
  }
}
// Counts the page view and contact clicks for the gym owner's stats (daily counters only).
const trackScript = (id) =>
  `<script>(function(){var g=${JSON.stringify(String(id)).replace(/</g, '\\u003c')};function t(k){try{var b=JSON.stringify({gym:g,kind:k,src:'web'});if(!(navigator.sendBeacon&&navigator.sendBeacon('/api/track',new Blob([b],{type:'application/json'}))))fetch('/api/track',{method:'POST',body:b,headers:{'content-type':'application/json'},keepalive:true})}catch(e){}}t('view');document.addEventListener('click',function(e){var a=e.target.closest&&e.target.closest('a[data-track]');if(a)t(a.getAttribute('data-track'))})})()</script>`

export function gymPage(dir, g, extra = {}, featured = new Set()) {
  const where = g.city ? `${g.city}, ${g.st}` : g.st ? STATES[g.st] : 'the United States'
  const discs = g.disciplines.filter((d) => d !== 'Martial Arts')
  const kind = discs.length ? `${list(discs)} gym` : 'martial arts gym'
  // Featured gyms within ~50 miles lead the nearby list, even if a few plain listings are closer.
  const pool = nearest(dir.gyms, g, 60, g)
  const boosted = pool.filter(([n, mi]) => featured.has(n.id) && mi <= 50).slice(0, 4)
  const nearby = [...boosted, ...pool.filter(([n]) => !boosted.some(([b]) => b.id === n.id)).slice(0, 8 - boosted.length)]
  const claimed = extra.claimed
  const classes = (extra.classes ?? []).slice().sort((a, b) => DAY_ORDER.indexOf(a.day?.slice(0, 3)) - DAY_ORDER.indexOf(b.day?.slice(0, 3)))
  const prices = extra.prices ?? []
  const dropIn = median(prices.map((p) => p.drop_in))
  const monthly = median(prices.map((p) => p.monthly))
  const openMat = median(prices.map((p) => p.open_mat))
  const place = [g.address, g.city, g.st, g.zip].filter(Boolean).join(', ')
  const directions = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(g.address ? `${g.name} ${place}` : `${g.lat},${g.lng}`)}`
  const trail = [
    ['Grapplr', '/'],
    ['Gym directory', '/martial-arts'],
    ...(g.st ? [[STATES[g.st], stateUrl(g.st)]] : []),
    ...(g.city && g.st ? [[g.city, cityUrl(g.st, g.citySlug)]] : []),
    [g.name, gymUrl(g)],
  ]
  const rows = [
    place && ['Address', `<a href="${directions}" data-track="directions" rel="nofollow noopener" target="_blank">${esc(place)}</a>`],
    g.phone && ['Phone', `<a href="tel:${esc(g.phone.replace(/[^\d+]/g, ''))}" data-track="phone">${esc(g.phone)}</a>`],
    g.website && ['Website', `<a href="${esc(utm(g.website))}" data-track="website" rel="nofollow noopener" target="_blank">${esc(g.website.replace(/^https?:\/\/(www\.)?/i, '').replace(/\/$/, ''))}</a>`],
    g.instagram && ['Instagram', `<a href="${esc(g.instagram)}" rel="nofollow noopener" target="_blank">Instagram</a>`],
    g.facebook && ['Facebook', `<a href="${esc(g.facebook)}" rel="nofollow noopener" target="_blank">Facebook</a>`],
    g.hours && ['Hours', esc(g.hours)],
    discs.length && ['Disciplines', esc(discs.join(', '))],
  ].filter(Boolean)
  const ld = {
    '@type': 'ExerciseGym',
    '@id': SITE + gymUrl(g),
    name: g.name,
    url: SITE + gymUrl(g),
    ...(g.phone && { telephone: g.phone }),
    ...(g.address && { address: { '@type': 'PostalAddress', streetAddress: g.address, addressLocality: g.city ?? undefined, addressRegion: g.st ?? undefined, postalCode: g.zip || undefined, addressCountry: 'US' } }),
    ...(g.lat != null && { geo: { '@type': 'GeoCoordinates', latitude: g.lat, longitude: g.lng } }),
    ...([g.website, g.instagram, g.facebook].filter(Boolean).length && { sameAs: [g.website, g.instagram, g.facebook].filter(Boolean) }),
    ...(discs.length && { sport: discs }),
    ...(dropIn != null && { priceRange: `$${dropIn} drop-in` }),
  }
  return page({
    title: `${g.name} — ${kind[0].toUpperCase() + kind.slice(1)} in ${where} | Grapplr`,
    description: `${extra.perk ? `Grapplr member offer: ${extra.perk}. ` : ''}${g.name} is a ${kind} in ${where}${g.address ? ` at ${g.address}` : ''}. ${[g.phone && 'Phone', g.website && 'website', 'directions'].filter(Boolean).join(', ')}${classes.length ? ', class schedule' : ''}${dropIn != null ? ', drop-in prices' : ''}, and training partners who train nearby.`,
    path: gymUrl(g),
    jsonLd: [crumbLd(trail), ld],
    body: `${crumbs(trail.slice(0, -1).concat([[g.name]]))}
<h1>${esc(g.name)}</h1>
<p class="lead">${extra.featured ? '<span class="tag" style="background:#f59e0b;color:#000">★ Featured gym</span> ' : ''}${claimed ? '<span class="tag">✓ Verified by the gym</span> ' : ''}${esc(kind[0].toUpperCase() + kind.slice(1))} in ${esc(where)}.</p>
${extra.perk ? `<div class="card" style="border-color:#f59e0b;margin-bottom:12px"><p style="margin:0;color:#fbbf24;font-size:12px;font-weight:800;letter-spacing:.12em">🎁 GRAPPLR MEMBER OFFER</p><p style="margin:4px 0 0;color:#fff;font-weight:700">${esc(extra.perk)}</p><p class="muted" style="margin:4px 0 0">Join Grapplr free, then show your profile at the front desk. <a href="${join('seo-perk')}">Join free</a></p></div>` : ''}
<div class="card"><dl>${rows.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl>
<p style="margin:16px 0 0"><a class="btn" href="${directions}" data-track="directions" rel="nofollow noopener" target="_blank">Directions</a> <a class="btn ghost" href="/gyms/${encodeURIComponent(g.id)}?ref=seo-gym">Request a drop-in</a></p></div>
${classes.length ? `<h2>Class schedule</h2><div class="card"><table>${classes.map((c) => `<tr><td>${esc(c.day)}</td><td>${esc(c.time)}</td><td>${esc(c.title)}</td></tr>`).join('')}</table></div>` : ''}
${prices.length ? `<h2>Prices reported by members</h2><div class="card"><dl>${[['Drop-in', dropIn], ['Open mat', openMat], ['Monthly', monthly]].filter(([, v]) => v != null).map(([k, v]) => `<dt>${k}</dt><dd>$${v}</dd>`).join('')}</dl><p class="muted">Median of ${plural(prices.length, 'report')} from Grapplr members. Confirm with the gym before visiting.</p></div>` : ''}
${cta(`Train at ${g.name}?`, `Find training partners who train at ${g.name} and nearby, see open mats, and request drop-ins. Free on Grapplr.`, 'seo-gym')}
${claimed ? '' : `<p class="muted">Own or manage ${esc(g.name)}? <a href="/claim/${encodeURIComponent(g.id)}">Claim this listing free</a> to update details, post your schedule, and answer drop-in requests. Claims approved before ${FOUNDING_LABEL} get 90 days of Featured placement free, with no automatic charge.</p>`}
${trackScript(g.id)}
${nearby.length ? `<h2>Other gyms near ${esc(g.name)}</h2><div class="grid">${nearby.map(([n, mi]) => gymCard(n, mi, featured.has(n.id))).join('')}</div>` : ''}`,
  })
}

export function notFoundPage() {
  return page({
    title: 'Page not found | Grapplr',
    description: 'Browse martial arts gyms across the US on Grapplr.',
    path: '/martial-arts',
    noindex: true,
    body: `<h1>We couldn’t find that page</h1><p class="lead">The gym or city may have moved. <a href="/martial-arts">Browse the gym directory</a>.</p>`,
  })
}
