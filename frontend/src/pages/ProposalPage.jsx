// The customer's private proposal link (/p/<token>), no account needed.
// They read the scope, tier, exclusions and terms, choose optional items, and sign.
// The total shown before signing is a preview added up in whole cents; the server calculates
// the amount that is actually signed and creates the work order.
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useParams } from 'react-router'

import { publicLinks } from '../api/client.js'
import AppShell from '../components/AppShell.jsx'
import Button from '../components/Button.jsx'
import { ErrorMessage, Loading, Notice } from '../components/Feedback.jsx'
import Field from '../components/Field.jsx'
import ItemDetails from '../components/ItemDetails.jsx'
import Section from '../components/Section.jsx'
import { centsToString, formatDate, formatDateTime, formatMoney, toCents } from '../format.js'

function groupByArea(items, fallback) {
  const groups = new Map()
  for (const item of items) {
    const area = item.area || fallback
    if (!groups.has(area)) groups.set(area, [])
    groups.get(area).push(item)
  }
  return [...groups.entries()]
}

export default function ProposalPage() {
  const { t } = useTranslation()
  const { token } = useParams()
  const queryClient = useQueryClient()
  const proposalKey = ['public-proposal', token]
  const proposalQuery = useQuery({
    queryKey: proposalKey,
    queryFn: () => publicLinks.proposal(token),
    retry: false,
  })

  const [chosen, setChosen] = useState(() => new Set())
  const [name, setName] = useState('')
  const [accepted, setAccepted] = useState(false)
  const [result, setResult] = useState(null)

  const approve = useMutation({
    mutationFn: () =>
      publicLinks.approve(token, {
        signer_name: name.trim(),
        signature: name.trim(),
        selected_optional_item_ids: [...chosen],
        accept_terms: accepted,
      }),
    onSuccess: (approval) => {
      setResult(approval)
      queryClient.invalidateQueries({ queryKey: proposalKey })
    },
  })

  if (proposalQuery.isPending) {
    return (
      <AppShell title={t('proposal.title')} publicPage>
        <Loading />
      </AppShell>
    )
  }
  if (proposalQuery.error) {
    return (
      <AppShell title={t('proposal.title')} publicPage>
        <ErrorMessage error={proposalQuery.error} />
      </AppShell>
    )
  }

  const { snapshot, approval } = proposalQuery.data
  const signed = Boolean(approval)
  const isChosen = (item) =>
    signed ? approval.selected_item_ids.includes(item.id) : chosen.has(item.id)
  const previewCents =
    toCents(snapshot.base_total) +
    snapshot.items
      .filter((item) => item.optional && isChosen(item))
      .reduce((sum, item) => sum + toCents(item.line_total), 0)

  function toggle(itemId) {
    setChosen((current) => {
      const next = new Set(current)
      if (next.has(itemId)) next.delete(itemId)
      else next.add(itemId)
      return next
    })
  }

  return (
    <AppShell title={t('proposal.title')} publicPage>
      <div className="flex flex-col gap-16">
        <header className="flex flex-col gap-3">
          <p className="text-xs tracking-label text-muted uppercase">
            {t('proposal.preparedFor', { name: snapshot.project.customer_name })}
          </p>
          <h1 className="text-4xl font-light tracking-tight sm:text-5xl">
            {snapshot.project.title}
          </h1>
          <p className="text-sm">{snapshot.project.site_address}</p>
          <p className="text-sm text-muted">
            {t('proposal.version', { number: snapshot.version })}
            {proposalQuery.data.expires_at &&
              !signed &&
              ` · ${t('proposal.validUntil', { date: formatDate(proposalQuery.data.expires_at) })}`}
          </p>
        </header>

        <Section number="01" title={t('proposal.tier', { name: snapshot.tier.name })}>
          <p className="text-sm whitespace-pre-line">{snapshot.tier.description}</p>
        </Section>

        <Section number="02" title={t('proposal.scope')}>
          <div className="flex flex-col gap-10">
            {groupByArea(snapshot.items, t('proposal.general')).map(([area, items]) => (
              <div key={area} className="flex flex-col gap-6">
                <h3 className="text-lg font-light">{area}</h3>
                {items.map((item) => (
                  <div key={item.id} className="border-l border-line pl-5 sm:pl-8">
                    <div className="flex items-start justify-between gap-4">
                      {item.optional ? (
                        <label className="flex min-h-11 items-start gap-3">
                          <input
                            type="checkbox"
                            className="mt-1 size-4 accent-ink"
                            checked={isChosen(item)}
                            disabled={signed}
                            onChange={() => toggle(item.id)}
                          />
                          <span>
                            {item.description}{' '}
                            <span className="text-xs tracking-label text-muted uppercase">
                              {t('proposal.optional')}
                            </span>
                          </span>
                        </label>
                      ) : (
                        <span>{item.description}</span>
                      )}
                      <span className="whitespace-nowrap">{formatMoney(item.line_total)}</span>
                    </div>
                    <ItemDetails item={item} />
                  </div>
                ))}
              </div>
            ))}
          </div>
        </Section>

        {snapshot.exclusions.length > 0 && (
          <Section number="03" title={t('proposal.exclusions')}>
            <ul className="flex flex-col gap-2 text-sm">
              {snapshot.exclusions.map((exclusion, index) => (
                <li key={index}>
                  {exclusion.area}: {exclusion.description}
                </li>
              ))}
            </ul>
          </Section>
        )}

        {snapshot.terms && (
          <Section number="04" title={t('proposal.terms')}>
            <p className="text-sm whitespace-pre-line">{snapshot.terms}</p>
          </Section>
        )}

        <Section number="05" title={signed ? t('proposal.signedTitle') : t('proposal.signTitle')}>
          <div className="flex flex-col gap-8">
            <div className="flex items-baseline justify-between border-y border-ink py-4">
              <span className="text-xs tracking-heading uppercase">
                {signed ? t('proposal.signedTotal') : t('proposal.yourTotal')}
              </span>
              <span className="text-2xl font-light">
                {formatMoney(signed ? approval.final_amount : centsToString(previewCents))}
              </span>
            </div>

            {signed ? (
              <div className="flex flex-col gap-4">
                <Notice>
                  {t('proposal.signedBy', {
                    name: approval.signer_name,
                    date: formatDateTime(approval.signed_at),
                  })}
                </Notice>
                {result?.work_order_path ? (
                  <Link
                    to={result.work_order_path}
                    className="focus-ring inline-flex min-h-11 w-fit items-center bg-ink px-6 text-xs tracking-heading text-white uppercase"
                  >
                    {t('proposal.followJob')}
                  </Link>
                ) : (
                  <p className="text-sm text-muted">{t('proposal.linkComing')}</p>
                )}
              </div>
            ) : (
              <form
                className="flex flex-col gap-8"
                onSubmit={(event) => {
                  event.preventDefault()
                  approve.mutate()
                }}
              >
                <p className="text-sm text-muted">{t('proposal.previewNote')}</p>
                <Field
                  label={t('proposal.fullName')}
                  name="signer_name"
                  required
                  autoComplete="name"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                />
                <label className="flex min-h-11 items-start gap-3 text-sm">
                  <input
                    type="checkbox"
                    required
                    className="mt-1 size-4 accent-ink"
                    checked={accepted}
                    onChange={(event) => setAccepted(event.target.checked)}
                  />
                  {t('proposal.accept')}
                </label>
                <ErrorMessage error={approve.error} />
                <Button type="submit" disabled={approve.isPending || !name.trim() || !accepted}>
                  {approve.isPending ? t('proposal.signing') : t('proposal.sign')}
                </Button>
              </form>
            )}
          </div>
        </Section>
      </div>
    </AppShell>
  )
}
