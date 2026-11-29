// The estimator prices a submitted project: quality tier, a price per line, labor share and
// terms. Totals and margin are always calculated by the server (shown after each save).
// Send to Customer freezes a proposal version and shows its private link once.
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useParams } from 'react-router'

import { estimates } from '../api/client.js'
import AppShell from '../components/AppShell.jsx'
import Button, { ButtonLink } from '../components/Button.jsx'
import CopyLink from '../components/CopyLink.jsx'
import { ErrorMessage, Loading, Notice } from '../components/Feedback.jsx'
import Field from '../components/Field.jsx'
import Section from '../components/Section.jsx'
import StatusLabel from '../components/StatusLabel.jsx'
import { formatDate, formatDateTime, formatMoney } from '../format.js'

const MONEY = /^\d+(\.\d{1,2})?$/
let lastKey = 0

function toLines(estimate) {
  return estimate.items.map((item) => ({ ...item, key: `line-${item.id}` }))
}

function newLine() {
  return {
    key: `new-${++lastKey}`,
    id: null,
    scope_item_id: null,
    area_name: '',
    description: '',
    unit_price: '',
    quantity: '1',
    optional: false,
    estimated_material_cost: '',
    line_total: null,
  }
}

function Totals({ totals }) {
  const { t } = useTranslation()
  const rows = [
    ['base_total', totals.base_total],
    ['optional_total', totals.optional_total],
    ['contract_total', totals.contract_total],
    ['estimated_labor', totals.estimated_labor],
    ['estimated_material', totals.estimated_material],
    ['estimated_margin', totals.estimated_margin],
  ]
  return (
    <dl className="grid gap-y-3 text-sm">
      {rows.map(([key, value]) => (
        <div key={key} className="flex justify-between gap-4 border-b border-line pb-2">
          <dt className="text-muted">{t(`estimate.totals.${key}`)}</dt>
          <dd className={key === 'estimated_margin' ? 'font-bold' : ''}>{formatMoney(value)}</dd>
        </div>
      ))}
    </dl>
  )
}

export default function EstimatePage() {
  const { t } = useTranslation()
  const { projectId } = useParams()
  const queryClient = useQueryClient()
  const estimateKey = ['estimate', projectId]

  // POST /projects/<id>/estimate opens the estimate, creating it the first time (safe to repeat).
  const estimateQuery = useQuery({
    queryKey: estimateKey,
    queryFn: () => estimates.start(projectId),
    staleTime: Infinity,
  })
  const tiersQuery = useQuery({ queryKey: ['quality-tiers'], queryFn: estimates.tiers })
  const estimate = estimateQuery.data

  const [tierId, setTierId] = useState('')
  const [labor, setLabor] = useState('30')
  const [terms, setTerms] = useState('')
  const [lines, setLines] = useState([])
  const [dirty, setDirty] = useState(false)
  const [link, setLink] = useState(null)
  const [notice, setNotice] = useState('')
  const [missing, setMissing] = useState([])

  useEffect(() => {
    if (!estimate || dirty) return
    setTierId(estimate.tier ? String(estimate.tier.id) : '')
    setLabor(String(estimate.labor_allocation_percent))
    setTerms(estimate.terms)
    setLines(toLines(estimate))
  }, [estimate])

  const locked = ['approved', 'cancelled'].includes(estimate?.project_status)

  function edit(fn) {
    fn()
    setDirty(true)
    setNotice('')
  }
  const updateLine = (key, patch) =>
    edit(() => setLines((all) => all.map((l) => (l.key === key ? { ...l, ...patch } : l))))

  function check() {
    const found = []
    if (!tierId) found.push('estimate.problems.tier')
    if (!MONEY.test(labor) || Number(labor) > 100) found.push('estimate.problems.labor')
    if (lines.some((l) => !l.description.trim())) found.push('estimate.problems.description')
    if (
      lines.some(
        (l) => !MONEY.test(l.unit_price || '0') || !MONEY.test(l.estimated_material_cost || '0'),
      )
    )
      found.push('estimate.problems.money')
    if (lines.some((l) => !MONEY.test(l.quantity) || Number(l.quantity) <= 0))
      found.push('estimate.problems.quantity')
    setMissing(found)
    return found.length === 0
  }

  function afterChange(saved) {
    queryClient.setQueryData(estimateKey, saved)
    queryClient.invalidateQueries({ queryKey: ['projects'] })
    setTierId(saved.tier ? String(saved.tier.id) : '')
    setLabor(String(saved.labor_allocation_percent))
    setTerms(saved.terms)
    setLines(toLines(saved))
    setDirty(false)
  }

  const save = useMutation({
    mutationFn: () =>
      estimates.save(estimate.id, {
        tier_id: tierId ? Number(tierId) : null,
        labor_allocation_percent: labor,
        terms,
        items: lines.map((l) => ({
          id: l.id,
          scope_item_id: l.scope_item_id,
          description: l.description.trim(),
          unit_price: l.unit_price || '0',
          quantity: l.quantity,
          optional: l.optional,
          estimated_material_cost: l.estimated_material_cost || '0',
        })),
      }),
    onSuccess: (saved) => {
      afterChange(saved)
      setNotice(t('estimate.saved'))
    },
  })

  async function refresh() {
    const fresh = await estimates.get(estimate.id)
    afterChange(fresh)
  }

  const send = useMutation({
    mutationFn: async () => {
      if (dirty) await save.mutateAsync()
      return estimates.send(estimate.id)
    },
    onSuccess: async (result) => {
      setLink({ url: result.url, note: t('estimate.linkOnce') })
      await refresh()
    },
  })

  const proposalAction = useMutation({
    mutationFn: ({ action, id }) => estimates[action](id),
    onSuccess: async (result, { action }) => {
      if (action === 'newLink') setLink({ url: result.url, note: t('estimate.linkOnce') })
      if (action === 'email') setLink({ url: result.url, note: t('estimate.emailed') })
      if (action === 'revoke') setLink(null)
      await refresh()
    },
  })

  return (
    <AppShell title={t('estimate.title')}>
      {estimateQuery.isPending && <Loading />}
      {estimateQuery.error && (
        <div className="flex flex-col items-start gap-6">
          <ErrorMessage error={estimateQuery.error} />
          <ButtonLink to={`/projects/${projectId}`}>{t('estimate.backToIntake')}</ButtonLink>
        </div>
      )}

      {estimate && (
        <form
          className="flex flex-col gap-16"
          onSubmit={(event) => {
            event.preventDefault()
            if (check()) save.mutate()
          }}
        >
          <header className="flex flex-col gap-4">
            <h1 className="text-4xl font-light tracking-tight sm:text-5xl">
              {estimate.project_title}
            </h1>
            <div className="flex flex-wrap items-center gap-4">
              <StatusLabel kind="project" value={estimate.project_status} />
              <ButtonLink to={`/projects/${projectId}`} variant="quiet">
                {t('estimate.viewIntake')}
              </ButtonLink>
            </div>
            {locked && <Notice>{t('estimate.locked')}</Notice>}
          </header>

          <fieldset disabled={locked} className="flex flex-col gap-16">
            <Section number="01" title={t('estimate.tierAndTerms')}>
              <div className="grid gap-x-8 gap-y-8 sm:grid-cols-2">
                <Field
                  label={t('estimate.tier')}
                  name="tier_id"
                  as="select"
                  value={tierId}
                  onChange={(e) => edit(() => setTierId(e.target.value))}
                >
                  <option value="">{t('intake.select')}</option>
                  {tiersQuery.data?.map((tier) => (
                    <option key={tier.id} value={tier.id}>
                      {tier.name}
                    </option>
                  ))}
                </Field>
                <Field
                  label={t('estimate.laborPercent')}
                  name="labor_allocation_percent"
                  inputMode="decimal"
                  value={labor}
                  onChange={(e) => edit(() => setLabor(e.target.value))}
                />
                {tierId && (
                  <p className="text-sm whitespace-pre-line sm:col-span-2">
                    {tiersQuery.data?.find((tier) => String(tier.id) === tierId)?.description}
                  </p>
                )}
                <Field
                  label={t('estimate.terms')}
                  name="terms"
                  as="textarea"
                  rows={3}
                  className="sm:col-span-2"
                  value={terms}
                  onChange={(e) => edit(() => setTerms(e.target.value))}
                />
              </div>
            </Section>

            <Section number="02" title={t('estimate.lines')}>
              <div className="flex flex-col gap-10">
                {lines.map((line, index) => (
                  <div
                    key={line.key}
                    className="flex flex-col gap-6 border-l border-line pl-5 sm:pl-8"
                  >
                    <p className="text-xs tracking-label text-muted uppercase">
                      {line.area_name || t('estimate.groupedLine')} ·{' '}
                      {t('estimate.line', { number: index + 1 })}
                    </p>
                    <Field
                      label={t('intake.description')}
                      name="description"
                      value={line.description}
                      onChange={(e) => updateLine(line.key, { description: e.target.value })}
                    />
                    <div className="grid grid-cols-2 gap-x-8 gap-y-6 sm:grid-cols-3">
                      <Field
                        label={t('estimate.unitPrice')}
                        name="unit_price"
                        inputMode="decimal"
                        value={line.unit_price}
                        onChange={(e) => updateLine(line.key, { unit_price: e.target.value })}
                      />
                      <Field
                        label={t('intake.quantity')}
                        name="quantity"
                        inputMode="decimal"
                        value={line.quantity}
                        onChange={(e) => updateLine(line.key, { quantity: e.target.value })}
                      />
                      <Field
                        label={t('estimate.materialCost')}
                        name="estimated_material_cost"
                        inputMode="decimal"
                        value={line.estimated_material_cost}
                        onChange={(e) =>
                          updateLine(line.key, { estimated_material_cost: e.target.value })
                        }
                      />
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-4">
                      <label className="flex min-h-11 items-center gap-3 text-sm">
                        <input
                          type="checkbox"
                          checked={line.optional}
                          onChange={(e) => updateLine(line.key, { optional: e.target.checked })}
                          className="size-4 accent-ink"
                        />
                        {t('intake.optional')}
                      </label>
                      <span className="text-sm">
                        {t('estimate.lineTotal')}:{' '}
                        {line.id && !dirty ? formatMoney(line.line_total) : t('estimate.afterSave')}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          edit(() => setLines((all) => all.filter((l) => l.key !== line.key)))
                        }
                        className="focus-ring inline-flex min-h-11 items-center px-2 text-xs tracking-label text-muted uppercase hover:text-danger"
                      >
                        {t('intake.remove')}
                      </button>
                    </div>
                  </div>
                ))}
                <button
                  type="button"
                  onClick={() => edit(() => setLines((all) => [...all, newLine()]))}
                  className="focus-ring min-h-11 border border-ink px-4 py-4 text-xs tracking-heading uppercase transition-colors hover:bg-ink hover:text-white"
                >
                  {t('estimate.addLine')}
                </button>
              </div>
            </Section>
          </fieldset>

          <Section number="03" title={t('estimate.totalsTitle')}>
            <div className="flex flex-col gap-4">
              <Totals totals={estimate.totals} />
              <p className="text-sm text-muted">
                {dirty ? t('estimate.totalsStale') : t('estimate.totalsNote')}
              </p>
            </div>
          </Section>

          {missing.length > 0 && (
            <ul
              role="alert"
              className="flex flex-col gap-1 border-l-2 border-danger pl-4 text-sm text-danger"
            >
              {missing.map((key) => (
                <li key={key}>{t(key)}</li>
              ))}
            </ul>
          )}
          <ErrorMessage error={save.error || send.error || proposalAction.error} />
          <Notice>{notice || (dirty ? t('intake.unsaved') : '')}</Notice>
          {link && <CopyLink url={link.url} note={link.note} />}

          {!locked && (
            <div className="flex flex-col gap-4 sm:flex-row sm:justify-end">
              <Button type="submit" variant="secondary" disabled={save.isPending || send.isPending}>
                {save.isPending ? t('intake.saving') : t('estimate.save')}
              </Button>
              <Button
                onClick={() => {
                  if (check()) send.mutate()
                }}
                disabled={save.isPending || send.isPending}
              >
                {send.isPending ? t('estimate.sending') : t('estimate.send')}
              </Button>
            </div>
          )}

          {estimate.proposals.length > 0 && (
            <Section number="04" title={t('estimate.proposals')}>
              <ul className="flex flex-col">
                {estimate.proposals.map((proposal) => (
                  <li key={proposal.id} className="flex flex-col gap-3 border-t border-line py-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <span>
                        {t('estimate.version', { number: proposal.version })} ·{' '}
                        {formatMoney(proposal.base_total)}
                      </span>
                      <StatusLabel kind="proposal" value={proposal.status} />
                    </div>
                    <p className="text-sm text-muted">
                      {t('estimate.sentOn', { date: formatDateTime(proposal.created_at) })}
                      {proposal.expires_at &&
                        ` · ${t('estimate.expires', { date: formatDate(proposal.expires_at) })}`}
                    </p>
                    {proposal.approval && (
                      <p className="text-sm">
                        {t('estimate.signedBy', {
                          name: proposal.approval.signer_name,
                          date: formatDateTime(proposal.approval.signed_at),
                          amount: formatMoney(proposal.approval.final_amount),
                        })}
                      </p>
                    )}
                    {proposal.status === 'sent' && (
                      <div className="flex flex-wrap gap-2">
                        <Button
                          variant="quiet"
                          disabled={proposalAction.isPending}
                          onClick={() =>
                            proposalAction.mutate({ action: 'newLink', id: proposal.id })
                          }
                        >
                          {t('estimate.newLink')}
                        </Button>
                        <Button
                          variant="quiet"
                          disabled={proposalAction.isPending}
                          onClick={() =>
                            proposalAction.mutate({ action: 'email', id: proposal.id })
                          }
                        >
                          {t('estimate.email')}
                        </Button>
                        <Button
                          variant="danger"
                          disabled={proposalAction.isPending}
                          onClick={() =>
                            proposalAction.mutate({ action: 'revoke', id: proposal.id })
                          }
                        >
                          {t('estimate.revoke')}
                        </Button>
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            </Section>
          )}
        </form>
      )}
    </AppShell>
  )
}
