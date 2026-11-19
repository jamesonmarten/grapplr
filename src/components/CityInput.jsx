import { useEffect, useRef, useState } from 'react'
import { Check, LocateFixed, MapPin } from 'lucide-react'
import { getPosition, reverseCity, searchCities } from '../lib/geo.js'

// Controlled "City, State" field that always resolves to coordinates.
export default function CityInput({ city, lat, onChange, locateLabel = 'Use my location' }) {
  const [results, setResults] = useState([])
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const typed = useRef(false)

  useEffect(() => {
    if (!typed.current || city.trim().length < 2) return setResults([])
    const t = setTimeout(() => {
      searchCities(city)
        .then((r) => {
          setResults(r)
          setOpen(true)
        })
        .catch(() => setResults([]))
    }, 250)
    return () => clearTimeout(t)
  }, [city])

  function choose(r) {
    typed.current = false
    setOpen(false)
    setError('')
    onChange({ city: r.label, lat: r.lat, lng: r.lng })
  }

  async function locate() {
    setBusy(true)
    setError('')
    try {
      const pos = await getPosition()
      const label = await reverseCity(pos).catch(() => '')
      typed.current = false
      onChange({ city: label || city, ...pos })
    } catch {
      setError('Couldn’t get your location. Type your city instead.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div>
      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <MapPin className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            className="input pl-10 pr-10"
            value={city}
            onChange={(e) => {
              typed.current = true
              onChange({ city: e.target.value, lat: null, lng: null })
            }}
            onFocus={() => results.length && setOpen(true)}
            onBlur={() => setTimeout(() => setOpen(false), 150)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && open && results[0]) {
                e.preventDefault()
                choose(results[0])
              }
            }}
            placeholder="Start typing your city — e.g. Longwood, FL"
            autoComplete="off"
            aria-label="City, State"
          />
          {lat != null && <Check className="absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-blue-500" aria-label="Location set" />}
          {open && results.length > 0 && (
            <ul className="absolute inset-x-0 top-full z-20 mt-1 overflow-hidden rounded-xl border border-slate-200 bg-surface shadow-2xl shadow-black/50">
              {results.map((r) => (
                <li key={r.label}>
                  <button
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => choose(r)}
                    className="flex w-full items-center gap-2 px-4 py-2.5 text-left text-sm text-slate-700 hover:bg-slate-100"
                  >
                    <MapPin className="h-4 w-4 text-blue-500" /> {r.label}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
        <button type="button" className="btn btn-outline shrink-0" onClick={locate} disabled={busy}>
          <LocateFixed className="h-4 w-4" />
          {busy ? 'Locating…' : locateLabel}
        </button>
      </div>
      {error && <p className="mt-2 text-sm text-red-500">{error}</p>}
    </div>
  )
}

// Fallback for when someone types a city but never picks a suggestion.
export async function resolveCity(text) {
  const [first] = await searchCities(text)
  return first ? { city: first.label, lat: first.lat, lng: first.lng } : null
}
