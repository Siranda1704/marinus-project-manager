// The customer's private work-order link (/w/<token>), no account needed.
// Shows the agreed scope, tier, the latest schedule and the crew's names. The server sends no
// prices, budgets or internal notes on this link.
import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { useParams } from 'react-router'

import { publicLinks } from '../api/client.js'
import AppShell from '../components/AppShell.jsx'
import { ErrorMessage, Loading } from '../components/Feedback.jsx'
import ScheduleSummary from '../components/ScheduleSummary.jsx'
import Section from '../components/Section.jsx'
import StatusLabel from '../components/StatusLabel.jsx'
import WorkOrderScope from '../components/WorkOrderScope.jsx'

export default function CustomerWorkOrderPage() {
  const { t } = useTranslation()
  const { token } = useParams()
  const query = useQuery({
    queryKey: ['public-work-order', token],
    queryFn: () => publicLinks.workOrder(token),
    retry: false,
  })
  const workOrder = query.data

  return (
    <AppShell title={t('customerJob.title')} publicPage>
      {query.isPending && <Loading />}
      <ErrorMessage error={query.error} />

      {workOrder && (
        <div className="flex flex-col gap-16">
          <header className="flex flex-col gap-3">
            <p className="text-xs tracking-label text-muted uppercase">
              {t('proposal.preparedFor', { name: workOrder.project.customer_name })}
            </p>
            <h1 className="text-4xl font-light tracking-tight sm:text-5xl">
              {workOrder.project.title}
            </h1>
            <p className="text-sm">{workOrder.project.site_address}</p>
            <StatusLabel kind="workOrder" value={workOrder.status} />
          </header>

          <Section number="01" title={t('workOrder.schedule')}>
            <div className="flex flex-col gap-4">
              <ScheduleSummary schedule={workOrder.schedule} />
              <p className="text-sm text-muted">{t('customerJob.scheduleNote')}</p>
            </div>
          </Section>

          <Section number="02" title={t('workOrder.crew')}>
            <ul className="flex flex-col gap-1 text-sm">
              {workOrder.crew.length === 0 && (
                <li className="text-muted">{t('customerJob.crewSoon')}</li>
              )}
              {workOrder.crew.map((member) => (
                <li key={member.name}>
                  {member.is_person_in_charge
                    ? t('workOrders.lead', { name: member.name })
                    : member.name}
                </li>
              ))}
            </ul>
          </Section>

          <Section number="03" title={t('workOrder.scope', { tier: workOrder.tier.name })}>
            <div className="flex flex-col gap-8">
              <p className="text-sm whitespace-pre-line text-muted">{workOrder.tier.description}</p>
              <WorkOrderScope scope={workOrder.scope} exclusions={workOrder.exclusions} />
            </div>
          </Section>
        </div>
      )}
    </AppShell>
  )
}
