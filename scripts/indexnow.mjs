// Submits every URL in the live sitemap to IndexNow (Bing, Yandex, Naver, Seznam; Bing also feeds DuckDuckGo, Yahoo, and ChatGPT search).
// Run after a production deploy: npm run indexnow
const SITE = 'https://grapplr.org'
const KEY = '4c39dd85bc43cba0f26636edf8a3de8d'

const locs = (xml) => [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1])
const index = await (await fetch(`${SITE}/sitemap.xml`)).text()
const urls = []
for (const sitemap of locs(index)) urls.push(...locs(await (await fetch(sitemap)).text()))
console.log(`Submitting ${urls.length} URLs…`)

for (let i = 0; i < urls.length; i += 10000) {
  const r = await fetch('https://api.indexnow.org/indexnow', {
    method: 'POST',
    headers: { 'content-type': 'application/json; charset=utf-8' },
    body: JSON.stringify({ host: 'grapplr.org', key: KEY, keyLocation: `${SITE}/${KEY}.txt`, urlList: urls.slice(i, i + 10000) }),
  })
  console.log(`  batch ${i / 10000 + 1}: HTTP ${r.status}`)
}
