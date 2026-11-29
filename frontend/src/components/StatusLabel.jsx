// A status in words inside a thin outline, e.g. "Waiting for estimate".
// `kind` picks the word list: project, workOrder or proposal.
import { useTranslation } from 'react-i18next'

export default function StatusLabel({ kind, value }) {
  const { t } = useTranslation()
  return (
    <span className="inline-block border border-line-strong px-2 py-1 text-xs tracking-label whitespace-nowrap uppercase">
      {t(`status.${kind}.${value}`, { defaultValue: value })}
    </span>
  )
}
