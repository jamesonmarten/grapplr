import { useEffect, useMemo, useState } from 'react'
import { Building2, Search, X } from 'lucide-react'
import { distanceMiles, formatMiles } from '../lib/geo.js'

const STATES = {
  AL: 'Alabama', AK: 'Alaska', AZ: 'Arizona', AR: 'Arkansas', CA: 'California', CO: 'Colorado', CT: 'Connecticut', DE: 'Delaware',
  DC: 'District of Columbia', FL: 'Florida', GA: 'Georgia', HI: 'Hawaii', ID: 'Idaho', IL: 'Illinois', IN: 'Indiana', IA: 'Iowa',
  KS: 'Kansas', KY: 'Kentucky', LA: 'Louisiana', ME: 'Maine', MD: 'Maryland', MA: 'Massachusetts', MI: 'Michigan', MN: 'Minnesota',
  MS: 'Mississippi', MO: 'Missouri', MT: 'Montana', NE: 'Nebraska', NV: 'Nevada', NH: 'New Hampshire', NJ: 'New Jersey',
  NM: 'New Mexico', NY: 'New York', NC: 'North Carolina', ND: 'North Dakota', OH: 'Ohio', OK: 'Oklahoma', OR: 'Oregon',
  PA: 'Pennsylvania', RI: 'Rhode Island', SC: 'South Carolina', SD: 'South Dakota', TN: 'Tennessee', TX: 'Texas', UT: 'Utah',
  VT: 'Vermont', VA: 'Virginia', WA: 'Washington', WV: 'West Virginia', WI: 'Wisconsin', WY: 'Wyoming',
}
const BY_NAME = Object.fromEntries(Object.entries(STATES).map(([k, v]) => [v.toLowerCase(), k]))

export function stateOf(city) {
  const tail = String(city ?? '').split(',').pop().trim()
  return STATES[tail.toUpperCase()] ? tail.toUpperCase() : BY_NAME[tail.toLowerCase()] ?? ''
}

const MAX_RESULTS = 40

// Home gym picker: pick a state, then search by gym name or city. Nearest gyms first when we know where the athlete is.
export default function GymPicker({ gyms, value, onChange, city, lat, lng }) {
  const selected = gyms.find((g) => g.id === value)
  const [state, setState] = useState(() => stateOf(selected?.city) || stateOf(city))
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)

  // Gyms load async and the city may be filled in later; default the state once we know it.
  useEffect(() => {
    if (!state) setState(stateOf(selected?.city) || stateOf(city))
  }, [selected?.city, city, state])

  const states = useMemo(() => {
    const counts = {}
    for (const g of gyms) {
      const st = stateOf(g.city)
      if (st) counts[st] = (counts[st] ?? 0) + 1
    }
    return Object.keys(STATES).filter((st) => counts[st]).map((st) => [st, counts[st]])
  }, [gyms])

  const results = useMemo(() => {
    if (!state) return []
    const q = query.trim().toLowerCase()
    const here = lat != null && lng != null ? { lat, lng } : null
    return gyms
      .filter((g) => stateOf(g.city) === state && (!q || g.name.toLowerCase().includes(q) || (g.city ?? '').toLowerCase().includes(q)))
      .map((g) => ({ g, miles: here && g.lat != null ? distanceMiles(here, g) : null }))
      .sort((a, b) => (a.miles != null && b.miles != null ? a.miles - b.miles : a.g.name.localeCompare(b.g.name)))
      .slice(0, MAX_RESULTS)
  }, [gyms, state, query, lat, lng])

  function choose(id) {
    onChange(id)
    setOpen(false)
    setQuery('')
  }

  if (selected && !open) {
    return (
      <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
        <Building2 className="h-4 w-4 shrink-0 text-blue-500" />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold">{selected.name}</p>
          {selected.city && <p className="truncate text-xs text-slate-500">{selected.city}</p>}
        </div>
        <button type="button" className="btn btn-ghost px-2 py-1 text-xs" onClick={() => setOpen(true)}>Change</button>
        <button type="button" className="btn btn-ghost px-2 py-1" onClick={() => onChange('')} aria-label="Clear home gym"><X className="h-4 w-4" /></button>
      </div>
    )
  }

  return (
    <div className="min-w-0 space-y-2">
      <select id="gym-state" className="input" value={state} onChange={(e) => { setState(e.target.value); setQuery('') }} aria-label="Gym state">
        <option value="">Choose a state…</option>
        {states.map(([st, n]) => (
          <option key={st} value={st}>{STATES[st]} ({n.toLocaleString()})</option>
        ))}
      </select>
      {state && (
        <>
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input id="gym" className="input pl-9" placeholder="Search gym name or city" value={query} onChange={(e) => setQuery(e.target.value)} autoComplete="off" />
          </div>
          <ul className="max-h-64 overflow-y-auto rounded-xl border border-slate-200" role="listbox" aria-label="Gyms">
            {results.map(({ g, miles }) => (
              <li key={g.id}>
                <button type="button" role="option" aria-selected={g.id === value} onClick={() => choose(g.id)} className={`flex w-full items-center gap-2 px-3 py-2 text-left text-sm hover:bg-blue-50 ${g.id === value ? 'bg-blue-50' : ''}`}>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium">{g.name}</span>
                    <span className="block truncate text-xs text-slate-500">{g.city}{g.disciplines?.length ? ` · ${g.disciplines.slice(0, 3).join(', ')}` : ''}</span>
                  </span>
                  {miles != null && <span className="shrink-0 text-xs text-slate-400">{formatMiles(miles)}</span>}
                </button>
              </li>
            ))}
            {!results.length && <li className="px-3 py-3 text-sm text-slate-500">No gyms match. Try a different spelling or city.</li>}
          </ul>
          {results.length === MAX_RESULTS && <p className="text-xs text-slate-400">Showing the {MAX_RESULTS} {lat != null ? 'closest' : 'first'} matches. Type to narrow down.</p>}
        </>
      )}
      <button type="button" className="text-xs font-semibold text-slate-500 hover:text-blue-500" onClick={() => choose('')}>I’m looking for a gym</button>
    </div>
  )
}
