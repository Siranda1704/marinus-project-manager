// Work orders. Office staff see every job (with contract amounts and date warnings) and can
// filter by status. Employees and subcontractors see only jobs assigned to them; finished
// jobs are hidden unless they ask for them. The server decides what each person receives.
import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { Link, useSearchParams } from 'react-router'

import { workOrders } from '../api/client.js'
import AppShell from '../components/AppShell.jsx'
import { ErrorMessage, Loading } from '../components/Feedback.jsx'
import Field from '../components/Field.jsx'
import { Warnings } from '../components/ScheduleSummary.jsx'
import { WORK_ORDER_STATUSES } from '../components/ScheduleForm.jsx'
import StatusLabel from '../components/StatusLabel.jsx'
import { formatDate, formatMoney, formatTime } from '../format.js'
import { isOffice, useCurrentUser } from '../hooks/useCurrentUser.js'

export default function WorkOrdersPage() {
  const { t } = useTranslation()
  const { data: user } = useCurrentUser()
  const office = isOffice(user)
  const [params, setParams] = useSearchParams()
  const status = params.get('status') || ''

  const list = useQuery({
    queryKey: ['work-orders', status],
    queryFn: () => workOrders.list(status || undefined),
  })

  function setStatus(value) {
    setParams(value ? { status: value } : {})
  }

  return (
    <AppShell title={office ? t('workOrders.title') : t('workOrders.myTitle')}>
      <div className="flex flex-col gap-12">
        <h1 className="text-4xl font-light tracking-tight sm:text-5xl">
          {office ? t('workOrders.heading') : t('workOrders.myHeading')}
        </h1>

        {office ? (
          <Field
            label={t('workOrders.filter')}
            name="status"
            as="select"
            className="sm:max-w-xs"
            value={status}
            onChange={(event) => setStatus(event.target.value)}
          >
            <option value="">{t('workOrders.allOpen')}</option>
            {WORK_ORDER_STATUSES.map((value) => (
              <option key={value} value={value}>
                {t(`status.workOrder.${value}`)}
              </option>
            ))}
          </Field>
        ) : (
          <label className="flex min-h-11 items-center gap-3 text-sm">
            <input
              type="checkbox"
              className="size-4 accent-ink"
              checked={status === 'completed'}
              onChange={(event) => setStatus(event.target.checked ? 'completed' : '')}
            />
            {t('workOrders.showCompleted')}
          </label>
        )}

        {list.isPending && <Loading />}
        <ErrorMessage error={list.error} />
        {list.data?.length === 0 && (
          <p className="text-sm text-muted">
            {office ? t('workOrders.empty') : t('workOrders.myEmpty')}
          </p>
        )}

        {list.data?.length > 0 && (
          <ul className="flex flex-col">
            {list.data.map((workOrder) => (
              <li key={workOrder.id} className="flex flex-col gap-3 border-t border-line py-6">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <Link
                    to={`/work-orders/${workOrder.id}`}
                    className="focus-ring text-xl font-light underline-offset-4 hover:underline"
                  >
                    {workOrder.project.title}
                  </Link>
                  <StatusLabel kind="workOrder" value={workOrder.status} />
                </div>
                <p className="text-sm">{workOrder.project.site_address}</p>
                <p className="text-sm text-muted">
                  {t('workOrders.startsOn', {
                    date: formatDate(workOrder.schedule.start_date),
                    time: formatTime(workOrder.schedule.arrival_time),
                  })}
                </p>
                <p className="text-sm text-muted">
                  {t('workOrders.crew')}:{' '}
                  {workOrder.crew.length
                    ? workOrder.crew
                        .map((member) =>
                          member.is_person_in_charge
                            ? t('workOrders.lead', { name: member.name })
                            : member.name,
                        )
                        .join(', ')
                    : t('workOrders.noCrew')}
                </p>
                {office && workOrder.contract_amount && (
                  <p className="text-sm">
                    {t('workOrders.contract')}: {formatMoney(workOrder.contract_amount)}
                  </p>
                )}
                {office && <Warnings warnings={workOrder.warnings} />}
              </li>
            ))}
          </ul>
        )}
      </div>
    </AppShell>
  )
}
