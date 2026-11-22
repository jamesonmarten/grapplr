export default function Logo() {
  return (
    <span className="inline-flex items-center gap-2">
      <span className="grid h-9 w-9 -skew-x-12 place-items-center rounded-lg bg-blue-600 shadow-lg shadow-blue-600/40">
        <span className="skew-x-12 font-display text-2xl leading-none text-white">G</span>
      </span>
      <span className="flex flex-col leading-none">
        <span className="font-display text-3xl uppercase leading-none tracking-wider text-slate-900">Grapplr</span>
        <span className="mt-0.5 text-[9px] font-bold uppercase leading-none tracking-[0.32em] text-blue-500">MMA Connect</span>
      </span>
    </span>
  )
}
