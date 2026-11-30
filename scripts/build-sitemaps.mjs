// Writes dist/sitemap.xml (index) + dist/sitemaps/*.xml for every public directory page.
// Runs after `vite build` (web only) so native app bundles don't carry them.
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { MIN_CITY, SITE, buildDirectory, cityUrl, discPages, gymUrl, stateUrl } from '../api/_lib/directory.js'
import { learnPaths } from '../src/lib/techniques.js'

const dir = buildDirectory(JSON.parse(readFileSync('public/data/gyms.json', 'utf8')))
const today = new Date().toISOString().slice(0, 10)
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;')
const urlset = (urls) =>
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls
    .map((u) => `<url><loc>${esc(SITE + u)}</loc><lastmod>${today}</lastmod></url>`)
    .join('\n')}\n</urlset>\n`

const core = ['/', '/martial-arts', '/claim', '/terms', '/privacy', ...learnPaths()]
const places = []
for (const s of dir.states.values()) {
  places.push(stateUrl(s.st))
  for (const c of s.cities.values()) {
    if (c.gyms.length < MIN_CITY) continue
    places.push(cityUrl(s.st, c.slug), ...discPages(c).map((d) => cityUrl(s.st, c.slug, d)))
  }
}
const gyms = dir.gyms.map(gymUrl)

const files = { 'core.xml': core, 'places.xml': places }
const PER = 25000
for (let i = 0; i < gyms.length; i += PER) files[`gyms-${i / PER + 1}.xml`] = gyms.slice(i, i + PER)

rmSync('dist/sitemaps', { recursive: true, force: true })
mkdirSync('dist/sitemaps', { recursive: true })
for (const [name, urls] of Object.entries(files)) writeFileSync(`dist/sitemaps/${name}`, urlset(urls))
writeFileSync(
  'dist/sitemap.xml',
  `<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${Object.keys(files)
    .map((f) => `<sitemap><loc>${SITE}/sitemaps/${f}</loc><lastmod>${today}</lastmod></sitemap>`)
    .join('\n')}\n</sitemapindex>\n`,
)
console.log(`Sitemaps: ${core.length} core, ${places.length} state/city pages, ${gyms.length} gym pages`)
