// Office dashboard: the day at a glance for the owner and estimator.
// Headline numbers, projects and work orders by status (same chart style for both),
// the next jobs starting, and the newest projects. Numbers come from the API as they are;
// nothing is estimated in the browser.
import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'

import { projects, workOrders } from '../api/client.js'
import AppShell from '../components/AppShell.jsx'
import BarChart from '../components/BarChart.jsx'
import { ButtonLink } from '../components/Button.jsx'
import { ErrorMessage, Loading } from '../components/Feedback.jsx'
import { WORK_ORDER_STATUSES } from '../components/ScheduleForm.jsx'
import Section from '../components/Section.jsx'
import StatTile from '../components/StatTile.jsx'
import StatusLabel from '../components/StatusLabel.jsx'
import { formatDate, formatTime } from '../format.js'

const PROJECT_STATUSES = [
  'draft',
  'waiting_for_estimate',
  'estimating',
  'proposal_sent',
  'approved',
  'cancelled',
]
const ACTIVE = ['draft', 'waiting_for_estimate', 'estimating', 'proposal_sent']

function today() {
  const d = new Date()
  const pad = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

function ListLink({ to, children }) {
  return (
    <Link to={to} className="focus-ring text-lg font-light underline-offset-4 hover:underline">
      {children}
    </Link>
  )
}

export default function DashboardPage() {
  const { t } = useTranslation()
  const summary = useQuery({ queryKey: ['projects-summary'], queryFn: projects.summary })
  const jobs = useQuery({ queryKey: ['work-orders', ''], queryFn: () => workOrders.list() })
  const recent = useQuery({
    queryKey: ['projects', 'recent'],
    queryFn: () => projects.list({ ordering: 'newest' }),
  })

  const counts = summary.data ?? {}
  const jobList = jobs.data ?? []
  const count = (status) => counts[status] ?? 0
  const openJobs = jobList.filter((job) => job.status !== 'completed')
  const upcoming = openJobs
    .filter((job) => job.schedule.start_date && job.schedule.start_date >= today())
    .sort((a, b) => a.schedule.start_date.localeCompare(b.schedule.start_date))
    .slice(0, 5)
  const overdue = (recent.data ?? []).filter((project) => project.is_overdue).length

  const loading = summary.isPending || jobs.isPending
  const error = summary.error || jobs.error

  return (
    <AppShell title={t('dashboard.title')}>
      <div className="flex flex-col gap-16">
        <header className="flex flex-wrap items-end justify-between gap-6">
          <div className="flex flex-col gap-3">
            <p className="text-xs tracking-label text-muted uppercase">{t('dashboard.eyebrow')}</p>
            <h1 className="text-4xl font-light tracking-tight sm:text-5xl">
              {t('dashboard.heading')}
            </h1>
          </div>
          <ButtonLink to="/projects/new" variant="primary">
            {t('projects.newIntake')}
          </ButtonLink>
        </header>

        {loading && <Loading />}
        <ErrorMessage error={error} />

        {!loading && !error && (
          <>
            <Section number="01" title={t('dashboard.atAGlance')}>
              <div className="grid gap-x-8 gap-y-10 sm:grid-cols-2">
                <StatTile
                  label={t('dashboard.active')}
                  value={ACTIVE.reduce((sum, status) => sum + count(status), 0)}
                  note={t('dashboard.activeNote')}
                  to="/projects"
                />
                <StatTile
                  label={t('dashboard.waiting')}
                  value={count('waiting_for_estimate')}
                  note={
                    overdue
                      ? t('dashboard.overdue', { count: overdue })
                      : t('dashboard.waitingNote')
                  }
                  to="/projects?status=waiting_for_estimate"
                />
                <StatTile
                  label={t('dashboard.proposals')}
                  value={count('proposal_sent')}
                  note={t('dashboard.proposalsNote')}
                  to="/projects?status=proposal_sent"
                />
                <StatTile
                  label={t('dashboard.openJobs')}
                  value={openJobs.length}
                  note={t('dashboard.openJobsNote')}
                  to="/work-orders"
                />
              </div>
            </Section>

            <Section number="02" title={t('dashboard.projectsByStatus')}>
              <BarChart
                title={t('dashboard.projectsByStatus')}
                rows={PROJECT_STATUSES.map((status) => ({
                  key: status,
                  label: t(`status.project.${status}`),
                  value: count(status),
                  to: `/projects?status=${status}`,
                }))}
              />
            </Section>

            <Section number="03" title={t('dashboard.workOrdersByStatus')}>
              <BarChart
                title={t('dashboard.workOrdersByStatus')}
                rows={WORK_ORDER_STATUSES.map((status) => ({
                  key: status,
                  label: t(`status.workOrder.${status}`),
                  value: jobList.filter((job) => job.status === status).length,
                  to: `/work-orders?status=${status}`,
                }))}
              />
            </Section>

            <Section number="04" title={t('dashboard.upcoming')}>
              {upcoming.length === 0 && (
                <p className="text-sm text-muted">{t('dashboard.noUpcoming')}</p>
              )}
              <ul className="flex flex-col">
                {upcoming.map((job) => (
                  <li key={job.id} className="flex flex-col gap-2 border-b border-line py-4">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <ListLink to={`/work-orders/${job.id}`}>{job.project.title}</ListLink>
                      <StatusLabel kind="workOrder" value={job.status} />
                    </div>
                    <p className="text-sm text-muted">
                      {t('workOrders.startsOn', {
                        date: formatDate(job.schedule.start_date),
                        time: formatTime(job.schedule.arrival_time),
                      })}
                    </p>
                  </li>
                ))}
              </ul>
            </Section>

            <Section
              number="05"
              title={t('dashboard.recent')}
              action={
                <Link
                  to="/projects"
                  className="focus-ring text-xs tracking-label uppercase underline underline-offset-4"
                >
                  {t('dashboard.viewAll')}
                </Link>
              }
            >
              <ErrorMessage error={recent.error} />
              <ul className="flex flex-col">
                {(recent.data ?? []).slice(0, 5).map((project) => (
                  <li key={project.id} className="flex flex-col gap-2 border-b border-line py-4">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <ListLink to={`/projects/${project.id}`}>{project.title}</ListLink>
                      <StatusLabel kind="project" value={project.status} />
                    </div>
                    <p className="text-sm text-muted">
                      {project.customer_name} · {t(`projectType.${project.project_type}`)}
                    </p>
                  </li>
                ))}
              </ul>
            </Section>
          </>
        )}
      </div>
    </AppShell>
  )
}
