import { GraduationCap } from 'lucide-react'

export default function CoachBadge({ className = '' }) {
  return (
    <span className={`inline-flex items-center gap-1 rounded-md bg-blue-600 px-2 py-1 text-xs font-semibold text-white ${className}`}>
      <GraduationCap className="h-3.5 w-3.5" /> Coach
    </span>
  )
}
