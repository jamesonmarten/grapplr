import { Building2, Clock, MapPin, Scale } from 'lucide-react'
import { beltById } from '../lib/constants.js'
import { formatMiles } from '../lib/geo.js'
import { initials } from './Avatar.jsx'
import BeltBadge from './BeltBadge.jsx'
import CoachBadge from './CoachBadge.jsx'
import Stars from './Stars.jsx'

export default function PersonCard({ person, gym, miles, teammate, rating }) {
  const belt = beltById(person.belt)
  return (
    <article className="flex h-full flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-xl shadow-blue-950/5">
      <div className="relative flex h-52 shrink-0 items-center justify-center bg-linear-to-br from-blue-700 via-blue-600 to-sky-400">
        <div className="absolute inset-0 opacity-20 [background-image:radial-gradient(white_1px,transparent_1px)] [background-size:16px_16px]" />
        <span className="relative grid h-28 w-28 place-items-center rounded-full bg-white/15 text-4xl font-extrabold text-white ring-4 ring-white/30 backdrop-blur">
          {initials(person.name)}
        </span>
        {teammate && (
          <span className="absolute left-4 top-4 rounded-full bg-white px-3 py-1 text-xs font-semibold text-blue-700 shadow">
            Teammate
          </span>
        )}
        {miles != null && (
          <span className="absolute right-4 top-4 inline-flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-1 text-xs font-medium text-white backdrop-blur">
            <MapPin className="h-3.5 w-3.5" />
            {formatMiles(miles)}
          </span>
        )}
        <div className="absolute inset-x-0 bottom-0 flex h-2.5">
          <div className="flex-1" style={{ background: belt.border ?? belt.color }} />
          <div className="w-16" style={{ background: belt.id === 'black' ? '#dc2626' : '#0f172a' }} />
        </div>
      </div>

      <div className="flex flex-1 flex-col gap-3 overflow-y-auto p-5">
        <div>
          <h3 className="text-2xl font-bold tracking-tight text-slate-900">{person.name}</h3>
          <p className="mt-0.5 flex items-center gap-1.5 text-sm text-slate-500">
            <Building2 className="h-4 w-4 shrink-0" />
            <span className="truncate">
              {gym?.name ?? 'Looking for a home gym'}
              {person.city && ` · ${person.city}`}
            </span>
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {person.role === 'instructor' && <CoachBadge />}
          <BeltBadge belt={person.belt} stripes={person.stripes} />
          {person.weight && (
            <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-1 text-xs font-medium text-slate-600">
              <Scale className="h-3.5 w-3.5" />
              {person.weight}
            </span>
          )}
          {rating?.count > 0 && (
            <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500">
              <Stars value={rating.avg} size="h-3.5 w-3.5" /> {rating.avg.toFixed(1)} ({rating.count})
            </span>
          )}
        </div>
        {person.bio && <p className="text-sm leading-relaxed text-slate-600">{person.bio}</p>}
        {!!person.focus?.length && (
          <div className="flex flex-wrap gap-1.5">
            {person.focus.map((f) => (
              <span key={f} className="rounded-full bg-blue-50 px-2.5 py-1 text-xs font-medium text-blue-700">
                {f}
              </span>
            ))}
          </div>
        )}
        {!!person.availability?.length && (
          <p className="mt-auto flex items-center gap-1.5 pt-1 text-xs text-slate-500">
            <Clock className="h-3.5 w-3.5" />
            {person.availability.join(' · ')}
          </p>
        )}
      </div>
    </article>
  )
}
