// Writes dist/<route>/index.html for public SPA routes so crawlers get each page's own
// title, description, canonical and a short HTML summary, instead of the homepage shell.
// Vercel serves these files before the catch-all rewrite to /index.html in vercel.json.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { LEARN_DISCIPLINES, TECHNIQUES, learnPath, techniquesFor } from '../src/lib/techniques.js'

const SITE = 'https://grapplr.org'
const shell = readFileSync('dist/index.html', 'utf8')
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])

function render({ path, title, description, body }) {
  const url = SITE + path
  const swaps = [
    [/<title>[^<]*<\/title>/, `<title>${esc(title)}</title>`],
    [/(<meta name="description" content=")[^"]*/, `$1${esc(description)}`],
    [/(<link rel="canonical" href=")[^"]*/, `$1${url}`],
    [/(<meta property="og:url" content=")[^"]*/, `$1${url}`],
    [/(<meta property="og:title" content=")[^"]*/, `$1${esc(title)}`],
    [/(<meta property="og:description" content=")[^"]*/, `$1${esc(description)}`],
    [/(<meta name="twitter:title" content=")[^"]*/, `$1${esc(title)}`],
    [/(<meta name="twitter:description" content=")[^"]*/, `$1${esc(description)}`],
    // Homepage FAQ schema belongs to "/" only.
    [/<script type="application\/ld\+json">[\s\S]*?<\/script>/, ''],
    [/<div id="root">\s*<main>[\s\S]*?<\/main>\s*<\/div>/, `<div id="root"><main>${body}</main></div>`],
  ]
  let html = shell
  for (const [re, to] of swaps) {
    if (!re.test(html)) throw new Error(`prerender: pattern not found in dist/index.html: ${re}`)
    html = html.replace(re, to)
  }
  mkdirSync(`dist${path}`, { recursive: true })
  writeFileSync(`dist${path}/index.html`, html)
}

const link = (href, text) => `<a href="${href}">${esc(text)}</a>`
const pages = [
  {
    path: '/learn',
    title: 'Martial Arts Technique Library: BJJ, Wrestling, Judo, Muay Thai, Boxing & MMA | Grapplr',
    description: `Learn ${TECHNIQUES.length} fundamental techniques across ${LEARN_DISCIPLINES.length} martial arts from respected coaches, with key details, common mistakes, drills, and quick checks.`,
    body: `<h1>Martial arts technique library</h1><ul>${LEARN_DISCIPLINES.map((d) => `<li>${link(learnPath(d.slug), d.name)}</li>`).join('')}</ul>`,
  },
]
for (const disc of LEARN_DISCIPLINES) {
  const list = techniquesFor(disc.slug)
  pages.push({
    path: learnPath(disc.slug),
    title: `Learn ${disc.name}: ${list.length} Fundamental Techniques with Video | Grapplr`,
    description: `${disc.tagline} Step-by-step ${disc.short} lessons with coach videos, key details, common mistakes, and drills: ${list.map((t) => t.title).slice(0, 4).join(', ')} and more.`,
    body: `<h1>Learn ${esc(disc.name)}</h1><p>${esc(disc.tagline)}</p><ul>${list.map((t) => `<li>${link(learnPath(disc.slug, t.id), t.title)}</li>`).join('')}</ul>`,
  })
  for (const t of list) {
    pages.push({
      path: learnPath(disc.slug, t.id),
      title: `${t.title} — ${disc.short} Lesson with ${t.video.coach} | Grapplr`,
      description: `${t.why} ${disc.short} lesson: key details, common mistakes, a timed drill, and a quick check.`,
      body: `<h1>${esc(t.title)}</h1><p>${esc(t.why)}</p>${t.cues?.length ? `<h2>Key details</h2><ul>${t.cues.map((c) => `<li>${esc(c)}</li>`).join('')}</ul>` : ''}${t.mistakes?.length ? `<h2>Common mistakes</h2><ul>${t.mistakes.map((m) => `<li>${esc(m)}</li>`).join('')}</ul>` : ''}<p>${link(learnPath(disc.slug), `More ${disc.short} lessons`)}</p>`,
    })
  }
}
pages.push(
  { path: '/claim', title: 'Claim Your Gym Page Free | Grapplr', description: 'Gym owners: claim your free Grapplr listing to update details, post your schedule, and answer drop-in requests from athletes nearby.', body: '<h1>Claim your gym page</h1><p>Claim your free Grapplr listing to update details, post your schedule, and answer drop-in requests.</p>' },
  { path: '/terms', title: 'Terms of Service | Grapplr', description: 'Grapplr terms of service.', body: '<h1>Terms of Service</h1>' },
  { path: '/privacy', title: 'Privacy Policy | Grapplr', description: 'How Grapplr collects, uses, and protects your data.', body: '<h1>Privacy Policy</h1>' },
)
for (const p of pages) render(p)
console.log(`Prerendered ${pages.length} public pages`)
