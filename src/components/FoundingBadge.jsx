import { Award } from 'lucide-react'

export default function FoundingBadge({ className = '' }) {
  return (
    <span className={`inline-flex items-center gap-1 rounded-md bg-amber-400 px-2 py-1 text-xs font-bold uppercase tracking-wide text-black ${className}`} title="Joined Grapplr during launch">
      <Award className="h-3.5 w-3.5" /> Founding Member
    </span>
  )
}
