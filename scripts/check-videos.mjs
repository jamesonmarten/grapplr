// Verifies every technique-library video still exists and allows embedding (YouTube oEmbed returns 401/404 otherwise).
// Usage: npm run videos:check
import { TECHNIQUES } from '../src/lib/techniques.js'

const results = await Promise.all(
  TECHNIQUES.map(async (t) => {
    const url = `https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(`https://www.youtube.com/watch?v=${t.video.id}`)}`
    try {
      const res = await fetch(url)
      return { t, ok: res.ok, status: res.status }
    } catch (err) {
      return { t, ok: false, status: err.message }
    }
  }),
)

const failed = results.filter((r) => !r.ok)
for (const { t, status } of failed) console.error(`✗ ${t.disc}/${t.id} (${t.video.id}): ${status}`)
console.log(`${results.length - failed.length}/${results.length} technique videos are embeddable.`)
const ids = TECHNIQUES.map((t) => `${t.disc}/${t.id}`)
const dupes = ids.filter((id, i) => ids.indexOf(id) !== i)
if (dupes.length) console.error(`Duplicate technique ids: ${dupes.join(', ')}`)
process.exit(failed.length || dupes.length ? 1 : 0)
