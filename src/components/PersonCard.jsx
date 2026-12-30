import { Building2, Clock, MapPin } from 'lucide-react'
import { beltById, isFounding } from '../lib/constants.js'
import { formatMiles } from '../lib/geo.js'
import { initials } from './Avatar.jsx'
import BeltBadge from './BeltBadge.jsx'
import FoundingBadge from './FoundingBadge.jsx'
import CoachBadge from './CoachBadge.jsx'
import ProfilePhoto from './ProfilePhoto.jsx'
import Stars from './Stars.jsx'

function Stat({ label, value }) {
  return (
    <div className="flex-1 px-2 py-2 text-center">
      <p className="font-display text-xl leading-none text-slate-900">{value}</p>
      <p className="mt-1 text-[10px] font-bold uppercase tracking-widest text-slate-400">{label}</p>
    </div>
  )
}

export default function PersonCard({ person, gym, miles, teammate, rating, featured = false, badges = [] }) {
  const belt = beltById(person.belt)
  const [first, ...rest] = (person.name ?? '').split(' ')
  return (
    <article className="flex h-full flex-col overflow-hidden rounded-3xl border border-slate-200 bg-surface shadow-2xl shadow-black/50">
      <div className="relative h-[56%] min-h-56 shrink-0 overflow-hidden bg-linear-to-br from-blue-600 to-blue-950">
        <ProfilePhoto
          src={person.photo}
          alt={person.name}
          draggable={false}
          className="h-full w-full object-cover"
          fallback={<span className="absolute inset-0 grid place-items-center font-display text-8xl text-white/90">{initials(person.name)}</span>}
        />
        <div className="absolute inset-0 bg-linear-to-t from-[#0d1422] via-[#0d1422]/30 to-transparent" />
        <div className="absolute left-4 top-4 flex flex-wrap gap-1.5">
          {person.role === 'instructor' && <CoachBadge />}
          {teammate && <span className="rounded-md bg-white px-2 py-1 text-xs font-bold uppercase tracking-wide text-blue-600">Teammate</span>}
          {featured && <span className="rounded-md bg-amber-400 px-2 py-1 text-xs font-bold uppercase tracking-wide text-black">⭐ Featured</span>}
          {badges.map((b) => <span key={b.id} className="rounded-md bg-black/50 px-2 py-1 text-xs font-bold text-white backdrop-blur" title="Grapplr Rewards badge">{b.icon} {b.title}</span>)}
        </div>
        {miles != null && (
          <span className="absolute right-4 top-4 inline-flex items-center gap-1 rounded-full bg-black/50 px-2.5 py-1 text-xs font-semibold text-white backdrop-blur">
            <MapPin className="h-3.5 w-3.5" />
            {formatMiles(miles)}
          </span>
        )}
        <div className="absolute inset-x-0 bottom-0 p-5">
          {person.nickname && <p className="text-sm font-bold uppercase tracking-widest text-blue-400">“{person.nickname}”</p>}
          <h3 className="display text-5xl text-white drop-shadow-lg">
            {first} <span className="text-blue-400">{rest.join(' ')}</span>
          </h3>
        </div>
        {person.photoCredit && (
          <a
            href={person.photoCredit.page}
            target="_blank"
            rel="noopener noreferrer"
            onPointerDown={(e) => e.stopPropagation()}
            className="absolute bottom-1 right-2 max-w-[60%] truncate text-[9px] text-white/50 hover:text-white"
          >
            Photo: {person.photoCredit.creator} · {person.photoCredit.license}
          </a>
        )}
      </div>
      <div className="flex h-2 shrink-0">
        <div className="flex-1" style={{ background: belt.border ?? belt.color }} />
        <div className="w-16" style={{ background: belt.id === 'black' ? '#dc2626' : '#000' }} />
      </div>

      <div className="flex flex-1 flex-col gap-3 overflow-y-auto p-5 pt-3">
        <div className="flex divide-x divide-slate-200 rounded-xl border border-slate-200 bg-slate-50">
          <Stat label="Belt" value={belt.label} />
          <Stat label="Weight" value={person.weight?.replace(' lb', '') ?? '—'} />
          <Stat label="Years" value={person.years ?? '—'} />
          {person.record ? <Stat label="Am. record" value={person.record} /> : rating?.count > 0 && <Stat label="Rating" value={rating.avg.toFixed(1)} />}
        </div>
        <p className="flex items-center gap-1.5 text-sm text-slate-500">
          <Building2 className="h-4 w-4 shrink-0 text-blue-500" />
          <span className="truncate">
            {gym ? `${gym.name}${person.city ? ` · ${person.city}` : ''}` : person.city || 'Looking for a home gym'}
          </span>
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <BeltBadge belt={person.belt} stripes={person.stripes} />
          {isFounding(person) && <FoundingBadge />}
          {person.disciplines?.map((d) => (
            <span key={d} className="rounded-md bg-blue-600 px-2 py-1 text-xs font-bold uppercase tracking-wide text-white">{d}</span>
          ))}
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
              <span key={f} className="rounded-full border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-600">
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
