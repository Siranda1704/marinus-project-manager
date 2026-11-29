// One work order. Everyone sees Important Instructions first, then the signed scope by area,
// schedule, crew, photos and change notes. What else appears depends on what the server sent:
// office staff get financials and the forms to schedule, staff and note the job; a
// subcontractor gets their own budget and hours; employees get no prices at all.
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useParams } from 'react-router'

import { workOrders } from '../api/client.js'
import AppShell from '../components/AppShell.jsx'
import Button from '../components/Button.jsx'
import CopyLink from '../components/CopyLink.jsx'
import CrewForm from '../components/CrewForm.jsx'
import { ErrorMessage, Loading } from '../components/Feedback.jsx'
import Field from '../components/Field.jsx'
import PhotoGrid from '../components/PhotoGrid.jsx'
import ScheduleForm from '../components/ScheduleForm.jsx'
import ScheduleSummary, { Warnings } from '../components/ScheduleSummary.jsx'
import Section from '../components/Section.jsx'
import StatusLabel from '../components/StatusLabel.jsx'
import WorkOrderScope from '../components/WorkOrderScope.jsx'
import { formatDateTime, formatMoney } from '../format.js'

function Financials({ financials }) {
  const { t } = useTranslation()
  const rows = [
    ['contract_amount', formatMoney(financials.contract_amount)],
    [
      'labor',
      `${formatMoney(financials.estimated_labor)} (${financials.labor_allocation_percent}%)`,
    ],
    ['material', formatMoney(financials.estimated_material)],
    ['margin', formatMoney(financials.estimated_margin)],
  ]
  return (
    <dl className="grid gap-y-3 text-sm">
      {rows.map(([key, value]) => (
        <div key={key} className="flex justify-between gap-4 border-b border-line pb-2">
          <dt className="text-muted">{t(`workOrder.financials.${key}`)}</dt>
          <dd className={key === 'margin' ? 'font-bold' : ''}>{value}</dd>
        </div>
      ))}
    </dl>
  )
}

export default function WorkOrderPage() {
  const { t } = useTranslation()
  const { workOrderId } = useParams()
  const queryClient = useQueryClient()
  const key = ['work-order', workOrderId]
  const query = useQuery({ queryKey: key, queryFn: () => workOrders.get(workOrderId) })
  const workOrder = query.data
  const office = Boolean(workOrder?.financials) // only office staff receive financials

  const [note, setNote] = useState('')
  const [customerLink, setCustomerLink] = useState(null)

  function refresh(updated) {
    queryClient.setQueryData(key, updated)
    queryClient.invalidateQueries({ queryKey: ['work-orders'] })
  }

  const addNote = useMutation({
    mutationFn: () => workOrders.addNote(workOrderId, note.trim()),
    onSuccess: (updated) => {
      refresh(updated)
      setNote('')
    },
  })
  const makeLink = useMutation({
    mutationFn: () => workOrders.newCustomerLink(workOrderId),
    onSuccess: (link) => setCustomerLink(link.url),
  })

  return (
    <AppShell title={t('workOrder.title')}>
      {query.isPending && <Loading />}
      <ErrorMessage error={query.error} />

      {workOrder && (
        <div className="flex flex-col gap-16">
          <header className="flex flex-col gap-3">
            <h1 className="text-4xl font-light tracking-tight sm:text-5xl">
              {workOrder.project.title}
            </h1>
            <p className="text-sm">{workOrder.project.site_address}</p>
            <p className="text-sm text-muted">
              {t('workOrder.customer', { name: workOrder.project.customer_name })} ·{' '}
              {t(`projectType.${workOrder.project.project_type}`)}
            </p>
            <StatusLabel kind="workOrder" value={workOrder.status} />
          </header>

          {workOrder.important_instructions && (
            <section className="border-l-4 border-ink py-2 pl-5" aria-labelledby="important">
              <h2 id="important" className="mb-2 text-xs font-bold tracking-heading uppercase">
                {t('workOrder.important')}
              </h2>
              <p className="text-lg whitespace-pre-line">{workOrder.important_instructions}</p>
            </section>
          )}

          {workOrder.my_assignment && (
            <Section title={t('workOrder.myAssignment')}>
              <p className="text-sm">
                {workOrder.my_assignment.is_person_in_charge
                  ? t('workOrder.youLead')
                  : t('workOrder.youWork')}
              </p>
              {workOrder.my_assignment.labor_budget && (
                <p className="mt-2 text-sm">
                  {t('workOrder.budget', {
                    amount: formatMoney(workOrder.my_assignment.labor_budget),
                    hours: workOrder.my_assignment.estimated_hours ?? '—',
                  })}
                </p>
              )}
            </Section>
          )}

          <Section number="01" title={t('workOrder.schedule')}>
            <div className="flex flex-col gap-6">
              <ScheduleSummary schedule={workOrder.schedule} />
              {office && <Warnings warnings={workOrder.warnings} />}
              {office && (
                <ScheduleForm key={workOrder.id} workOrder={workOrder} onSaved={refresh} />
              )}
            </div>
          </Section>

          <Section number="02" title={t('workOrder.crew')}>
            <div className="flex flex-col gap-6">
              <ul className="flex flex-col gap-1 text-sm">
                {workOrder.crew.length === 0 && (
                  <li className="text-muted">{t('workOrders.noCrew')}</li>
                )}
                {workOrder.crew.map((member) => (
                  <li key={member.name}>
                    {member.is_person_in_charge
                      ? t('workOrders.lead', { name: member.name })
                      : member.name}
                  </li>
                ))}
              </ul>
              {office && <CrewForm key={workOrder.id} workOrder={workOrder} onSaved={refresh} />}
            </div>
          </Section>

          <Section number="03" title={t('workOrder.scope', { tier: workOrder.tier.name })}>
            <div className="flex flex-col gap-8">
              <p className="text-sm whitespace-pre-line text-muted">{workOrder.tier.description}</p>
              <WorkOrderScope scope={workOrder.scope} exclusions={workOrder.exclusions} />
            </div>
          </Section>

          {workOrder.photos.length > 0 && (
            <Section number="04" title={t('workOrder.photos')}>
              <PhotoGrid photos={workOrder.photos} />
            </Section>
          )}

          <Section number="05" title={t('workOrder.notes')}>
            <div className="flex flex-col gap-6">
              {workOrder.change_notes.length === 0 && (
                <p className="text-sm text-muted">{t('workOrder.noNotes')}</p>
              )}
              <ul className="flex flex-col gap-4">
                {workOrder.change_notes.map((changeNote, index) => (
                  <li key={index} className="border-l border-line pl-4">
                    <p className="text-sm whitespace-pre-line">{changeNote.note}</p>
                    <p className="mt-1 text-xs text-muted">
                      {changeNote.author_name} · {formatDateTime(changeNote.created_at)}
                    </p>
                  </li>
                ))}
              </ul>
              {office && (
                <form
                  className="flex flex-col gap-4"
                  onSubmit={(event) => {
                    event.preventDefault()
                    if (note.trim()) addNote.mutate()
                  }}
                >
                  <Field
                    label={t('workOrder.addNote')}
                    name="note"
                    as="textarea"
                    rows={2}
                    value={note}
                    onChange={(event) => setNote(event.target.value)}
                  />
                  <ErrorMessage error={addNote.error} />
                  <Button
                    type="submit"
                    variant="secondary"
                    className="sm:self-end"
                    disabled={addNote.isPending || !note.trim()}
                  >
                    {t('workOrder.saveNote')}
                  </Button>
                </form>
              )}
            </div>
          </Section>

          {office && (
            <Section number="06" title={t('workOrder.financialsTitle')}>
              <Financials financials={workOrder.financials} />
            </Section>
          )}

          {office && (
            <Section number="07" title={t('workOrder.customerLink')}>
              <div className="flex flex-col gap-4">
                <p className="text-sm text-muted">{t('workOrder.customerLinkHelp')}</p>
                <ErrorMessage error={makeLink.error} />
                {customerLink ? (
                  <CopyLink url={customerLink} note={t('estimate.linkOnce')} />
                ) : (
                  <Button
                    variant="secondary"
                    className="sm:self-start"
                    onClick={() => makeLink.mutate()}
                    disabled={makeLink.isPending}
                  >
                    {t('workOrder.makeLink')}
                  </Button>
                )}
              </div>
            </Section>
          )}
        </div>
      )}
    </AppShell>
  )
}
