export const isLive = Boolean(import.meta.env.VITE_SUPABASE_URL && import.meta.env.VITE_SUPABASE_ANON_KEY)

const base = isLive ? await import('./supabase.js') : await import('./demo.js')

// Public directory of real gyms (OpenStreetMap + Overture Maps), loaded on demand and merged with user-created gyms.
// Compact row format written by scripts/import-overture.mjs.
const phone = (p) => (/^\d{10}$/.test(p) ? `+1 ${p.slice(0, 3)}-${p.slice(3, 6)}-${p.slice(6)}` : p)
const decode = ({ disciplines, metros, cities, rows }) =>
  rows.map(([id, name, city, metro, address, zip, tel, email, website, instagram, facebook, lat, lng, mask, hours]) => ({
    id,
    name,
    city: cities[city],
    metro: metros[metro],
    address,
    zip,
    phone: phone(tel),
    email,
    website: website && !/^https?:\/\//i.test(website) ? `https://${website}` : website,
    instagram: instagram && `https://www.instagram.com/${instagram}`,
    facebook: facebook && `https://www.facebook.com/${facebook}`,
    hours,
    lat,
    lng,
    disciplines: disciplines.filter((_, i) => mask & (1 << i)),
    source: id.startsWith('ov-') ? 'overture' : 'osm',
  }))
let directory
export const loadDirectory = () =>
  (directory ??= fetch(`${import.meta.env.BASE_URL}data/gyms.json`)
    .then((r) => {
      if (!r.ok) throw new Error(`Gym directory unavailable (${r.status})`)
      return r.json()
    })
    .then(decode)
    .catch((err) => {
      directory = undefined
      throw err
    }))
const isDirectoryId = (id) => /^(osm|ov)-/.test(id ?? '')

const api = {
  ...base,
  async listGyms() {
    const [own, dir] = await Promise.all([base.listGyms(), loadDirectory()])
    // Claimed directory gyms are stored as small overlay docs keyed by the directory id.
    const claimed = new Map(own.filter((g) => isDirectoryId(g.id)).map((g) => [g.id, g]))
    return [
      ...own.filter((g) => !claimed.has(g.id)),
      ...dir.map((g) => (claimed.has(g.id) ? { ...g, ...claimed.get(g.id), source: 'claimed' } : g)),
    ]
  },
  async getGym(id) {
    if (!isDirectoryId(id)) return base.getGym(id)
    const [own, dir] = await Promise.all([base.getGym(id), loadDirectory()])
    const listing = dir.find((g) => g.id === id)
    return listing && own ? { ...listing, ...own, source: 'claimed' } : listing ?? own
  },
}

export default api

export const threadIdFor = (a, b) => [a, b].sort().join('_')
