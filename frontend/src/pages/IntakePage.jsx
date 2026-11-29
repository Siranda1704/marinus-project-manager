// SCRUM-9 job intake, connected to the API. A field lead fills it in on site:
// - /projects/new creates the customer and project on the first Save Draft.
// - /projects/<id> reopens a saved draft; Save Draft sends the whole form again.
// - Photos can be added per area once the area is saved (it needs an id).
// - Submit for Estimate moves the project into the estimator's queue.
// Signed-off projects (approved, cancelled) are read-only.
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useLocation, useNavigate, useParams } from 'react-router'

import { customers, projects } from '../api/client.js'
import AppShell from '../components/AppShell.jsx'
import AreaFields from '../components/AreaFields.jsx'
import Button, { ButtonLink } from '../components/Button.jsx'
import { ErrorMessage, Loading, Notice } from '../components/Feedback.jsx'
import Field from '../components/Field.jsx'
import PhotoGrid from '../components/PhotoGrid.jsx'
import PhotoUpload from '../components/PhotoUpload.jsx'
import Section from '../components/Section.jsx'
import StatusLabel from '../components/StatusLabel.jsx'
import { emptyArea, emptyForm, emptyItem, fromProject, problems, toPayload } from '../intakeForm.js'

const EDITABLE = ['draft', 'waiting_for_estimate', 'estimating', 'proposal_sent']

function IntakeForm({ projectId }) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const location = useLocation()
  const queryClient = useQueryClient()
  const isNew = !projectId
  const projectKey = ['project', Number(projectId)]

  const projectQuery = useQuery({
    queryKey: projectKey,
    queryFn: () => projects.get(projectId),
    enabled: !isNew,
  })
  const project = projectQuery.data

  const [form, setForm] = useState(emptyForm)
  const [dirty, setDirty] = useState(false)
  const [missing, setMissing] = useState([])
  const [notice, setNotice] = useState(location.state?.notice ? t(location.state.notice) : '')

  // Load the saved project into the form, unless the person has unsaved edits.
  useEffect(() => {
    if (project && !dirty) setForm(fromProject(project))
  }, [project])

  // Warn before closing or reloading the tab with unsaved edits.
  useEffect(() => {
    if (!dirty) return undefined
    const warn = (event) => {
      event.preventDefault()
      event.returnValue = ''
    }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])

  const locked = Boolean(project) && !EDITABLE.includes(project.status)

  function change(updater) {
    setForm(updater)
    setDirty(true)
    setNotice('')
  }
  const setField = (name) => (event) => change((f) => ({ ...f, [name]: event.target.value }))
  const setCustomer = (name) => (event) =>
    change((f) => ({ ...f, customer: { ...f.customer, [name]: event.target.value } }))
  const updateArea = (key, update) =>
    change((f) => ({ ...f, areas: f.areas.map((a) => (a.key === key ? update(a) : a)) }))

  function refreshLists() {
    queryClient.invalidateQueries({ queryKey: ['projects'] })
    queryClient.invalidateQueries({ queryKey: ['projects-summary'] })
  }

  const save = useMutation({
    mutationFn: async () => {
      const payload = toPayload(form)
      if (isNew) return projects.create(payload)
      await customers.update(form.customer_id, payload.customer ?? form.customer)
      return projects.saveDraft(projectId, payload)
    },
    onSuccess: (saved) => {
      queryClient.setQueryData(['project', saved.id], saved)
      refreshLists()
      setForm(fromProject(saved)) // picks up the ids of new areas and items
      setDirty(false)
      if (isNew) {
        navigate(`/projects/${saved.id}`, { replace: true, state: { notice: 'intake.saved' } })
      } else {
        setNotice(t('intake.saved'))
      }
    },
  })

  const submit = useMutation({
    mutationFn: async () => {
      if (dirty) await save.mutateAsync()
      return projects.submitForEstimate(projectId)
    },
    onSuccess: (saved) => {
      queryClient.setQueryData(projectKey, saved)
      refreshLists()
      setNotice(t('intake.submitted'))
    },
  })

  const deletePhoto = useMutation({
    mutationFn: (photoId) => projects.deletePhoto(photoId),
    onSuccess: (_, photoId) =>
      queryClient.setQueryData(projectKey, (old) =>
        old ? { ...old, photos: old.photos.filter((p) => p.id !== photoId) } : old,
      ),
  })

  function addPhotos(newPhotos) {
    queryClient.setQueryData(projectKey, (old) =>
      old ? { ...old, photos: [...old.photos, ...newPhotos] } : old,
    )
  }

  function trySave(event) {
    event.preventDefault()
    const found = problems(form)
    setMissing(found)
    if (found.length === 0) save.mutate()
  }

  if (!isNew && projectQuery.isPending) return <Loading />
  if (!isNew && projectQuery.error) return <ErrorMessage error={projectQuery.error} />

  const photos = project?.photos ?? []
  const photosFor = (areaId) => photos.filter((photo) => photo.area_id === areaId)

  return (
    <form className="flex flex-col gap-16" onSubmit={trySave}>
      <header className="flex flex-col gap-4">
        <h1 className="text-4xl font-light tracking-tight sm:text-5xl">
          {isNew ? t('intake.newHeading') : project.title}
        </h1>
        <p className="text-sm text-muted">{t('intake.subheading')}</p>
        {project && (
          <div className="flex flex-wrap items-center gap-4">
            <StatusLabel kind="project" value={project.status} />
            {project.status !== 'draft' && project.status !== 'cancelled' && (
              <ButtonLink to={`/projects/${project.id}/estimate`} variant="quiet">
                {t('intake.openEstimate')}
              </ButtonLink>
            )}
          </div>
        )}
        {locked && <Notice>{t('intake.locked')}</Notice>}
      </header>

      <fieldset disabled={locked} className="flex flex-col gap-16">
        <Section number="01" title={t('intake.customer')}>
          {/* One column on phones, two from the sm breakpoint (640px) up */}
          <div className="grid gap-x-8 gap-y-8 sm:grid-cols-2">
            <Field
              label={t('intake.customerName')}
              name="name"
              className="sm:col-span-2"
              required
              autoComplete="off"
              value={form.customer.name}
              onChange={setCustomer('name')}
            />
            <Field
              label={t('intake.phone')}
              name="phone"
              type="tel"
              inputMode="tel"
              value={form.customer.phone}
              onChange={setCustomer('phone')}
            />
            <Field
              label={t('intake.email')}
              name="email"
              type="email"
              inputMode="email"
              value={form.customer.email}
              onChange={setCustomer('email')}
            />
          </div>
        </Section>

        <Section number="02" title={t('intake.jobSite')}>
          <div className="grid gap-x-8 gap-y-8 sm:grid-cols-2">
            <Field
              label={t('intake.jobTitle')}
              name="title"
              className="sm:col-span-2"
              required
              value={form.title}
              onChange={setField('title')}
            />
            <Field
              label={t('intake.siteAddress')}
              name="site_address"
              className="sm:col-span-2"
              required
              value={form.site_address}
              onChange={setField('site_address')}
            />
            <Field
              label={t('intake.type')}
              name="project_type"
              as="select"
              value={form.project_type}
              onChange={setField('project_type')}
            >
              <option value="interior">{t('projectType.interior')}</option>
              <option value="exterior">{t('projectType.exterior')}</option>
              <option value="both">{t('projectType.both')}</option>
            </Field>
            <Field
              label={t('intake.estimateDueDate')}
              name="estimate_due_date"
              type="date"
              value={form.estimate_due_date}
              onChange={setField('estimate_due_date')}
            />
            <Field
              label={t('intake.requestedStart')}
              name="requested_start_date"
              type="date"
              value={form.requested_start_date}
              onChange={setField('requested_start_date')}
            />
            <Field
              label={t('intake.requestedEnd')}
              name="requested_end_date"
              type="date"
              value={form.requested_end_date}
              onChange={setField('requested_end_date')}
            />
            <Field
              label={t('intake.importantInstructions')}
              name="important_instructions"
              as="textarea"
              rows={2}
              className="sm:col-span-2"
              value={form.important_instructions}
              onChange={setField('important_instructions')}
            />
            <Field
              label={t('intake.notes')}
              name="notes"
              as="textarea"
              rows={3}
              className="sm:col-span-2"
              value={form.notes}
              onChange={setField('notes')}
            />
          </div>
        </Section>
      </fieldset>

      <Section number="03" title={t('intake.areasAndScope')}>
        <div className="flex flex-col gap-12">
          {form.areas.map((area, areaIndex) => (
            <AreaFields
              key={area.key}
              area={area}
              number={areaIndex + 1}
              locked={locked}
              canRemove={form.areas.length > 1}
              onChange={(patch) => updateArea(area.key, (a) => ({ ...a, ...patch }))}
              onRemove={() =>
                change((f) => ({ ...f, areas: f.areas.filter((a) => a.key !== area.key) }))
              }
              onAddItem={() =>
                updateArea(area.key, (a) => ({
                  ...a,
                  scope_items: [...a.scope_items, emptyItem()],
                }))
              }
              onItemChange={(itemKey, patch) =>
                updateArea(area.key, (a) => ({
                  ...a,
                  scope_items: a.scope_items.map((i) =>
                    i.key === itemKey ? { ...i, ...patch } : i,
                  ),
                }))
              }
              onRemoveItem={(itemKey) =>
                updateArea(area.key, (a) => ({
                  ...a,
                  scope_items: a.scope_items.filter((i) => i.key !== itemKey),
                }))
              }
            >
              <PhotoGrid
                photos={area.id ? photosFor(area.id) : []}
                areaName={area.name}
                onDelete={locked ? undefined : (id) => deletePhoto.mutate(id)}
                deleting={deletePhoto.isPending}
              />
              {!locked &&
                (area.id ? (
                  <PhotoUpload projectId={project.id} areaId={area.id} onUploaded={addPhotos} />
                ) : (
                  <p className="text-sm text-muted">{t('photos.saveFirst')}</p>
                ))}
            </AreaFields>
          ))}

          {!locked && (
            <button
              type="button"
              onClick={() => change((f) => ({ ...f, areas: [...f.areas, emptyArea()] }))}
              className="focus-ring min-h-11 border border-ink px-4 py-4 text-xs tracking-heading uppercase transition-colors hover:bg-ink hover:text-white"
            >
              {t('intake.addArea')}
            </button>
          )}
        </div>
      </Section>

      {project && (
        <Section number="04" title={t('photos.general')}>
          <div className="flex flex-col gap-4">
            <PhotoGrid
              photos={photosFor(null)}
              onDelete={locked ? undefined : (id) => deletePhoto.mutate(id)}
              deleting={deletePhoto.isPending}
            />
            {!locked && <PhotoUpload projectId={project.id} onUploaded={addPhotos} />}
          </div>
        </Section>
      )}
      <ErrorMessage error={deletePhoto.error} />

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
      <ErrorMessage error={save.error || submit.error} />
      <Notice>{notice || (dirty ? t('intake.unsaved') : '')}</Notice>

      {!locked && (
        /* Full-width buttons on phones, normal size on desktop */
        <div className="flex flex-col gap-4 sm:flex-row sm:justify-end">
          <Button type="submit" variant="secondary" disabled={save.isPending || submit.isPending}>
            {save.isPending ? t('intake.saving') : t('intake.saveDraft')}
          </Button>
          {project?.status === 'draft' && (
            <Button
              onClick={() => {
                const found = problems(form)
                setMissing(found)
                if (found.length === 0) submit.mutate()
              }}
              disabled={save.isPending || submit.isPending}
            >
              {submit.isPending ? t('intake.submitting') : t('intake.submit')}
            </Button>
          )}
        </div>
      )}
    </form>
  )
}

// A new key per project resets the form when moving between /projects/new and a saved project.
export default function IntakePage() {
  const { t } = useTranslation()
  const { projectId } = useParams()
  return (
    <AppShell title={t('intake.title')}>
      <IntakeForm key={projectId || 'new'} projectId={projectId} />
    </AppShell>
  )
}
