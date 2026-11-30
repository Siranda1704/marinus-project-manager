// The one chart style in the app: horizontal bars in ink on a hairline track.
// Every row shows its label and its number as text, so the chart never relies on color
// or bar length alone. All bars in one chart share one scale (the biggest value).
//
// rows: [{ key, label, value, to? }]  `to` turns the label into a link.
import { Link } from 'react-router'

export default function BarChart({ title, rows }) {
  const max = Math.max(1, ...rows.map((row) => row.value))

  return (
    <figure className="flex flex-col gap-1">
      <figcaption className="sr-only">{title}</figcaption>
      <ul className="flex flex-col">
        {rows.map((row) => (
          <li
            key={row.key}
            className="grid grid-cols-[minmax(0,13rem)_1fr_2.5rem] items-center gap-4 border-b border-line py-3"
          >
            {row.to ? (
              <Link
                to={row.to}
                className="focus-ring truncate text-xs tracking-label uppercase underline-offset-4 hover:underline"
              >
                {row.label}
              </Link>
            ) : (
              <span className="truncate text-xs tracking-label uppercase">{row.label}</span>
            )}
            <span className="h-2 bg-line" aria-hidden="true">
              <span
                className="block h-full bg-ink"
                style={{ width: `${(row.value / max) * 100}%` }}
              />
            </span>
            <span className="text-right text-sm tabular-nums">{row.value}</span>
          </li>
        ))}
      </ul>
    </figure>
  )
}
