export default function Logo({ light = false }) {
  return (
    <span className="inline-flex items-center gap-2">
      <span className="grid h-9 w-9 place-items-center rounded-xl bg-blue-600 text-lg font-black text-white shadow-sm shadow-blue-600/30">
        G
      </span>
      <span className={`text-xl font-extrabold tracking-tight ${light ? 'text-white' : 'text-slate-900'}`}>grapplr</span>
    </span>
  )
}
