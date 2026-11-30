// One headline number on the dashboard: small label, big light number, one line of context.
// No card, no shadow: tiles are separated by hairlines, like the rest of the app.
import { Link } from 'react-router'

export default function StatTile({ label, value, note, to }) {
  return (
    <div className="flex flex-col gap-3 border-t border-ink pt-4">
      <span className="text-xs tracking-label text-muted uppercase">{label}</span>
      {to ? (
        <Link
          to={to}
          className="focus-ring self-start text-5xl font-light tabular-nums underline-offset-8 hover:underline"
        >
          {value}
        </Link>
      ) : (
        <span className="text-5xl font-light tabular-nums">{value}</span>
      )}
      <span className="text-sm text-muted">{note}</span>
    </div>
  )
}
