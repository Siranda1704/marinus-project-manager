// When the crew works: start date, arrival time, days, the customer's allowed window, deadline.
import { useTranslation } from 'react-i18next'

import { formatDate, formatTime } from '../format.js'

export default function ScheduleSummary({ schedule }) {
  const { t } = useTranslation()
  const rows = [
    ['start', formatDate(schedule.start_date)],
    ['arrival', formatTime(schedule.arrival_time)],
    ['days', schedule.estimated_working_days ?? '—'],
    ['window', schedule.allowed_work_window || '—'],
    ['deadline', formatDate(schedule.completion_deadline)],
  ]
  return (
    <dl className="grid gap-x-8 gap-y-3 text-sm sm:grid-cols-2">
      {rows.map(([key, value]) => (
        <div key={key} className="flex justify-between gap-4 border-b border-line pb-2">
          <dt className="text-muted">{t(`schedule.${key}`)}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  )
}

export function Warnings({ warnings }) {
  const { t } = useTranslation()
  if (!warnings?.length) return null
  return (
    <ul className="flex flex-col gap-1 border-l-2 border-warning pl-4 text-sm text-warning">
      {warnings.map((code) => (
        <li key={code}>
          <span className="font-bold">{t('schedule.warning')}</span> {t(`warnings.${code}`)}
        </li>
      ))}
    </ul>
  )
}
