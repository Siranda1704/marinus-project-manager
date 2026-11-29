// Office staff change the schedule and status of a work order (PATCH /work-orders/<id>).
// The signed scope never changes here; the server answers with any date warnings.
import { useMutation } from '@tanstack/react-query'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'

import { workOrders } from '../api/client.js'
import Button from './Button.jsx'
import { ErrorMessage, Notice } from './Feedback.jsx'
import Field from './Field.jsx'

export const WORK_ORDER_STATUSES = ['awaiting_assignment', 'scheduled', 'in_progress', 'completed']

function fromWorkOrder(workOrder) {
  const s = workOrder.schedule
  return {
    status: workOrder.status,
    start_date: s.start_date || '',
    arrival_time: s.arrival_time ? s.arrival_time.slice(0, 5) : '',
    estimated_working_days: s.estimated_working_days ?? '',
    allowed_work_window: s.allowed_work_window,
    completion_deadline: s.completion_deadline || '',
  }
}

export default function ScheduleForm({ workOrder, onSaved }) {
  const { t } = useTranslation()
  const [form, setForm] = useState(() => fromWorkOrder(workOrder))
  const [saved, setSaved] = useState(false)
  const set = (name) => (event) => {
    setForm((f) => ({ ...f, [name]: event.target.value }))
    setSaved(false)
  }
  const daysValid =
    form.estimated_working_days === '' || /^\d{1,3}$/.test(String(form.estimated_working_days))

  const save = useMutation({
    mutationFn: () =>
      workOrders.updateSchedule(workOrder.id, {
        status: form.status,
        start_date: form.start_date || null,
        arrival_time: form.arrival_time || null,
        estimated_working_days:
          form.estimated_working_days === '' ? null : Number(form.estimated_working_days),
        allowed_work_window: form.allowed_work_window,
        completion_deadline: form.completion_deadline || null,
      }),
    onSuccess: (updated) => {
      onSaved(updated)
      setForm(fromWorkOrder(updated))
      setSaved(true)
    },
  })

  return (
    <form
      className="flex flex-col gap-8"
      onSubmit={(event) => {
        event.preventDefault()
        if (daysValid) save.mutate()
      }}
    >
      <div className="grid gap-x-8 gap-y-8 sm:grid-cols-2">
        <Field
          label={t('schedule.status')}
          name="status"
          as="select"
          value={form.status}
          onChange={set('status')}
        >
          {WORK_ORDER_STATUSES.map((status) => (
            <option key={status} value={status}>
              {t(`status.workOrder.${status}`)}
            </option>
          ))}
        </Field>
        <Field
          label={t('schedule.start')}
          name="start_date"
          type="date"
          value={form.start_date}
          onChange={set('start_date')}
        />
        <Field
          label={t('schedule.arrival')}
          name="arrival_time"
          type="time"
          value={form.arrival_time}
          onChange={set('arrival_time')}
        />
        <Field
          label={t('schedule.days')}
          name="estimated_working_days"
          inputMode="numeric"
          value={form.estimated_working_days}
          onChange={set('estimated_working_days')}
        />
        <Field
          label={t('schedule.window')}
          name="allowed_work_window"
          placeholder={t('schedule.windowPlaceholder')}
          value={form.allowed_work_window}
          onChange={set('allowed_work_window')}
        />
        <Field
          label={t('schedule.deadline')}
          name="completion_deadline"
          type="date"
          value={form.completion_deadline}
          onChange={set('completion_deadline')}
        />
      </div>
      {!daysValid && (
        <p role="alert" className="text-sm text-danger">
          {t('schedule.daysInvalid')}
        </p>
      )}
      <ErrorMessage error={save.error} />
      <Notice>{saved ? t('schedule.saved') : ''}</Notice>
      <Button type="submit" variant="secondary" className="sm:self-end" disabled={save.isPending}>
        {save.isPending ? t('intake.saving') : t('schedule.save')}
      </Button>
    </form>
  )
}
