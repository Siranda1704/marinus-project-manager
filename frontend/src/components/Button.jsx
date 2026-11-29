// Buttons and button-looking links in the app's minimal style.
// Variants: primary (filled ink), secondary (ink outline), quiet (text only).
// Every one is at least 44px tall and shows a keyboard focus ring.
import { Link } from 'react-router'

const BASE =
  'focus-ring inline-flex min-h-11 items-center justify-center gap-2 px-6 py-3 text-xs tracking-heading uppercase transition-colors disabled:cursor-not-allowed disabled:opacity-50'

const VARIANTS = {
  primary: 'bg-ink text-white hover:opacity-80',
  secondary: 'border border-ink hover:bg-ink hover:text-white',
  quiet: 'px-2 underline-offset-4 hover:underline',
  danger: 'px-2 text-danger underline-offset-4 hover:underline',
}

export function buttonClass(variant = 'primary', className = '') {
  return `${BASE} ${VARIANTS[variant]} ${className}`
}

export default function Button({ variant = 'primary', className = '', type = 'button', ...props }) {
  return <button type={type} className={buttonClass(variant, className)} {...props} />
}

export function ButtonLink({ variant = 'secondary', className = '', ...props }) {
  return <Link className={buttonClass(variant, className)} {...props} />
}
