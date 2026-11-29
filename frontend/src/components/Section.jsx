// Numbered section with a black rule on top: no cards, no shadows.
// Moved here from IntakePage so every screen uses the same section style.
export default function Section({ number, title, action, children }) {
  return (
    <section className="border-t border-ink pt-6">
      <div className="mb-8 flex items-baseline justify-between gap-4">
        <h2 className="flex items-baseline gap-4 text-xs font-bold tracking-heading uppercase">
          {number && <span className="text-muted">{number}</span>}
          {title}
        </h2>
        {action}
      </div>
      {children}
    </section>
  )
}
