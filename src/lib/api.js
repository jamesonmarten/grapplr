export const isFirebase = Boolean(import.meta.env.VITE_FIREBASE_API_KEY)

const base = isFirebase ? await import('./firebase.js') : await import('./demo.js')

// Public directory of real gyms (OpenStreetMap), loaded on demand and merged with user-created gyms.
let directory
export const loadDirectory = () => (directory ??= import('../data/gyms.json').then((m) => m.default))

const api = {
  ...base,
  async listGyms() {
    const [own, dir] = await Promise.all([base.listGyms(), loadDirectory()])
    return [...own, ...dir]
  },
  async getGym(id) {
    if (id?.startsWith('osm-')) return (await loadDirectory()).find((g) => g.id === id) ?? null
    return base.getGym(id)
  },
}

export default api

export const threadIdFor = (a, b) => [a, b].sort().join('_')
