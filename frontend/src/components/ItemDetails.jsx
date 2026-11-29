// The practical details of one scope item (prep, products, color, sheen, size, quantity),
// shown on the estimate, the customer's proposal and every work order. Empty details are skipped.
// Words typed by staff are shown exactly as written; only the sheen names are translated.
import { useTranslation } from 'react-i18next'

import { SHEENS } from '../intakeForm.js'

export default function ItemDetails({ item }) {
  const { t, i18n } = useTranslation()
  const quantity = item.quantity
    ? `${Number(item.quantity).toLocaleString(i18n.language)} ${item.unit || ''}`.trim()
    : ''
  const sheen = SHEENS.includes(item.sheen) ? t(`sheen.${item.sheen}`) : item.sheen

  const parts = [
    ['prep', item.prep],
    ['products', item.products],
    ['color', item.color],
    ['sheen', sheen],
    ['dimensions', item.dimensions],
    ['quantity', quantity],
  ].filter(([, value]) => value)

  if (parts.length === 0) return null
  return (
    <dl className="mt-2 grid gap-x-6 gap-y-1 text-sm sm:grid-cols-2">
      {parts.map(([label, value]) => (
        <div key={label} className="flex gap-2">
          <dt className="text-muted">{t(`item.${label}`)}:</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  )
}
