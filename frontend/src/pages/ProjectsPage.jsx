// Owner/estimator dashboard. Filter by status (with counts), search, and the estimator's
// queue: "Waiting for estimate" is sorted by estimate due date, overdue ones marked.
import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useSearchParams } from 'react-router'

import { projects } from '../api/client.js'
import AppShell from '../components/AppShell.jsx'
import { ButtonLink } from '../components/Button.jsx'
import { ErrorMessage, Loading } from '../components/Feedback.jsx'
import StatusLabel from '../components/StatusLabel.jsx'
import { formatDate } from '../format.js'

const STATUSES = [
  'draft',
  'waiting_for_estimate',
  'estimating',
  'proposal_sent',
  'approved',
  'cancelled',
]
const QUEUE_STATUSES = ['waiting_for_estimate', 'estimating']

function FilterButton({ active, onClick, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`focus-ring min-h-11 border px-3 py-2 text-xs tracking-label uppercase ${
        active ? 'border-ink bg-ink text-white' : 'border-line-strong hover:border-ink'
      }`}
    >
      {children}
    </button>
  )
}

export default function ProjectsPage() {
  const { t } = useTranslation()
  const [params, setParams] = useSearchParams()
  const status = params.get('status') || ''
  const search = params.get('search') || ''
  const [searchText, setSearchText] = useState(search)

  const summary = useQuery({ queryKey: ['projects-summary'], queryFn: projects.summary })
  const list = useQuery({
    queryKey: ['projects', { status, search }],
    queryFn: () =>
      projects.list({
        ...(status && { status }),
        ...(search && { search }),
        ordering: QUEUE_STATUSES.includes(status) ? 'due_date' : 'newest',
      }),
  })

  function setFilter(next) {
    const updated = new URLSearchParams(params)
    for (const [key, value] of Object.entries(next)) {
      if (value) updated.set(key, value)
      else updated.delete(key)
    }
    setParams(updated)
  }

  return (
    <AppShell title={t('projects.title')}>
      <div className="flex flex-col gap-12">
        <header className="flex flex-wrap items-end justify-between gap-6">
          <h1 className="text-4xl font-light tracking-tight sm:text-5xl">
            {t('projects.heading')}
          </h1>
          <ButtonLink to="/projects/new" variant="primary">
            {t('projects.newIntake')}
          </ButtonLink>
        </header>

        <div className="flex flex-wrap gap-2" role="group" aria-label={t('projects.filterLabel')}>
          <FilterButton active={!status} onClick={() => setFilter({ status: '' })}>
            {t('projects.all')}
          </FilterButton>
          {STATUSES.map((value) => (
            <FilterButton
              key={value}
              active={status === value}
              onClick={() => setFilter({ status: value })}
            >
              {t(`status.project.${value}`)}
              {summary.data && ` · ${summary.data[value] ?? 0}`}
            </FilterButton>
          ))}
        </div>

        <form
          className="flex items-end gap-4"
          onSubmit={(event) => {
            event.preventDefault()
            setFilter({ search: searchText.trim() })
          }}
        >
          <label className="flex flex-1 flex-col gap-2">
            <span className="text-xs tracking-label text-muted uppercase">
              {t('projects.search')}
            </span>
            <input
              type="search"
              value={searchText}
              onChange={(event) => setSearchText(event.target.value)}
              placeholder={t('projects.searchPlaceholder')}
              className="focus-ring rounded-none border-0 border-b border-line-strong bg-transparent px-0 py-2 text-base placeholder:text-muted focus:border-ink"
            />
          </label>
          <button
            type="submit"
            className="focus-ring min-h-11 border border-ink px-4 text-xs tracking-label uppercase hover:bg-ink hover:text-white"
          >
            {t('projects.searchButton')}
          </button>
        </form>

        {list.isPending && <Loading />}
        <ErrorMessage error={list.error || summary.error} />

        {list.data && list.data.length === 0 && (
          <p className="text-sm text-muted">{t('projects.empty')}</p>
        )}

        {list.data && list.data.length > 0 && (
          <ul className="flex flex-col">
            {list.data.map((project) => (
              <li key={project.id} className="flex flex-col gap-3 border-t border-line py-6">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <Link
                    to={`/projects/${project.id}`}
                    className="focus-ring text-xl font-light underline-offset-4 hover:underline"
                  >
                    {project.title}
                  </Link>
                  <StatusLabel kind="project" value={project.status} />
                </div>
                <p className="text-sm">
                  {project.customer_name} · {project.site_address}
                </p>
                <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-muted">
                  <span>
                    {t('projects.estimateDue')}: {formatDate(project.estimate_due_date)}
                  </span>
                  {project.is_overdue && (
                    <span className="font-bold text-danger">{t('projects.overdue')}</span>
                  )}
                  {project.status !== 'draft' && project.status !== 'cancelled' && (
                    <Link
                      to={`/projects/${project.id}/estimate`}
                      className="focus-ring inline-flex min-h-11 items-center text-xs tracking-label text-ink uppercase underline underline-offset-4"
                    >
                      {t('projects.openEstimate')}
                    </Link>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </AppShell>
  )
}
