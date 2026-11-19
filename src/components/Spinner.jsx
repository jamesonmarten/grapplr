export default function Spinner({ fullScreen = false }) {
  return (
    <div className={`grid place-items-center ${fullScreen ? 'min-h-dvh' : 'py-24'}`}>
      <span className="h-8 w-8 animate-spin rounded-full border-[3px] border-blue-100 border-t-blue-600" />
    </div>
  )
}
