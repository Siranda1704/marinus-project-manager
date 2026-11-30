// The Marinus logo: the basket-weave diamond mark and the MARINUS wordmark.
// Drawn as SVG so it stays sharp at any size and takes the text color (currentColor).
// Redrawn from marinus.llc; swap in the official file from Ivan if he has one.

export function LogoMark({ className = 'size-6' }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <g transform="rotate(45 12 12)">
        <rect x="3.50" y="3.50" width="2.25" height="8.15" rx="1.12" />
        <rect x="6.45" y="3.50" width="2.25" height="8.15" rx="1.12" />
        <rect x="9.40" y="3.50" width="2.25" height="8.15" rx="1.12" />
        <rect x="12.35" y="3.50" width="8.15" height="2.25" rx="1.12" />
        <rect x="12.35" y="6.45" width="8.15" height="2.25" rx="1.12" />
        <rect x="12.35" y="9.40" width="8.15" height="2.25" rx="1.12" />
        <rect x="3.50" y="12.35" width="8.15" height="2.25" rx="1.12" />
        <rect x="3.50" y="15.30" width="8.15" height="2.25" rx="1.12" />
        <rect x="3.50" y="18.25" width="8.15" height="2.25" rx="1.12" />
        <rect x="12.35" y="12.35" width="2.25" height="8.15" rx="1.12" />
        <rect x="15.30" y="12.35" width="2.25" height="8.15" rx="1.12" />
        <rect x="18.25" y="12.35" width="2.25" height="8.15" rx="1.12" />
      </g>
    </svg>
  )
}

export default function Logo({ className = '' }) {
  return (
    <span className={`inline-flex items-center gap-3 ${className}`}>
      <LogoMark />
      <span className="text-base font-bold tracking-heading uppercase">Marinus</span>
    </span>
  )
}
