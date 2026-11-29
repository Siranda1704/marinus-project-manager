// Office staff choose who works a job (PUT /work-orders/<id>/assignments sends the full crew).
// One person can be in charge; subcontractors also get a labor budget and estimated hours.
// Someone taken off the crew loses access to the job on their very next request.
import { useMutation, useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'

import { users, workOrders } from '../api/client.js'
import { CREW_ROLES } from '../hooks/useCurrentUser.js'
import Button from './Button.jsx'
import { ErrorMessage, Loading, Notice } from './Feedback.jsx'
import Field from './Field.jsx'

const MONEY = /^\d+(\.\d{1,2})?$/

function fromAssignments(assignments) {
  return Object.fromEntries(
    assignments.map((a) => [
      a.user_id,
      {
        is_person_in_charge: a.is_person_in_charge,
        labor_budget: a.labor_budget ?? '',
        estimated_hours: a.estimated_hours ?? '',
      },
    ]),
  )
}

export default function CrewForm({ workOrder, onSaved }) {
  const { t } = useTranslation()
  const people = useQuery({ queryKey: ['users'], queryFn: () => users.list() })
  const [crew, setCrew] = useState(() => fromAssignments(workOrder.assignments))
  const [saved, setSaved] = useState(false)

  const fieldPeople = (people.data ?? []).filter((person) => CREW_ROLES.includes(person.role))
  const valid = Object.values(crew).every(
    (c) =>
      (c.labor_budget === '' || MONEY.test(c.labor_budget)) &&
      (c.estimated_hours === '' || MONEY.test(c.estimated_hours)),
  )

  function update(next) {
    setCrew(next)
    setSaved(false)
  }
  function toggle(person) {
    const next = { ...crew }
    if (next[person.id]) delete next[person.id]
    else next[person.id] = { is_person_in_charge: false, labor_budget: '', estimated_hours: '' }
    update(next)
  }
  function setLead(personId) {
    update(
      Object.fromEntries(
        Object.entries(crew).map(([id, c]) => [
          id,
          { ...c, is_person_in_charge: Number(id) === personId },
        ]),
      ),
    )
  }
  const setValue = (personId, field) => (event) =>
    update({ ...crew, [personId]: { ...crew[personId], [field]: event.target.value } })

  const save = useMutation({
    mutationFn: () =>
      workOrders.setCrew(
        workOrder.id,
        fieldPeople
          .filter((person) => crew[person.id])
          .map((person) => {
            const c = crew[person.id]
            const isSub = person.role === 'subcontractor'
            return {
              user_id: person.id,
              is_person_in_charge: c.is_person_in_charge,
              labor_budget: isSub && c.labor_budget !== '' ? c.labor_budget : null,
              estimated_hours: isSub && c.estimated_hours !== '' ? c.estimated_hours : null,
            }
          }),
      ),
    onSuccess: (updated) => {
      onSaved(updated)
      setCrew(fromAssignments(updated.assignments))
      setSaved(true)
    },
  })

  if (people.isPending) return <Loading />
  if (people.error) return <ErrorMessage error={people.error} />

  return (
    <form
      className="flex flex-col gap-6"
      onSubmit={(event) => {
        event.preventDefault()
        if (valid) save.mutate()
      }}
    >
      {fieldPeople.length === 0 && <p className="text-sm text-muted">{t('crew.nobody')}</p>}
      <ul className="flex flex-col">
        {fieldPeople.map((person) => {
          const member = crew[person.id]
          return (
            <li key={person.id} className="flex flex-col gap-4 border-t border-line py-4">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <label className="flex min-h-11 items-center gap-3">
                  <input
                    type="checkbox"
                    className="size-4 accent-ink"
                    checked={Boolean(member)}
                    onChange={() => toggle(person)}
                  />
                  <span>
                    {person.name}{' '}
                    <span className="text-xs tracking-label text-muted uppercase">
                      {t(`role.${person.role}`)}
                    </span>
                  </span>
                </label>
                {member && (
                  <label className="flex min-h-11 items-center gap-3 text-sm">
                    <input
                      type="radio"
                      name="person_in_charge"
                      className="size-4 accent-ink"
                      checked={member.is_person_in_charge}
                      onChange={() => setLead(person.id)}
                    />
                    {t('crew.inCharge')}
                  </label>
                )}
              </div>
              {member && person.role === 'subcontractor' && (
                <div className="grid grid-cols-2 gap-6 pl-7">
                  <Field
                    label={t('crew.laborBudget')}
                    name="labor_budget"
                    inputMode="decimal"
                    value={member.labor_budget}
                    onChange={setValue(person.id, 'labor_budget')}
                  />
                  <Field
                    label={t('crew.hours')}
                    name="estimated_hours"
                    inputMode="decimal"
                    value={member.estimated_hours}
                    onChange={setValue(person.id, 'estimated_hours')}
                  />
                </div>
              )}
            </li>
          )
        })}
      </ul>
      {!valid && (
        <p role="alert" className="text-sm text-danger">
          {t('crew.numbersInvalid')}
        </p>
      )}
      <ErrorMessage error={save.error} />
      <Notice>{saved ? t('crew.saved') : ''}</Notice>
      <Button type="submit" variant="secondary" className="sm:self-end" disabled={save.isPending}>
        {save.isPending ? t('intake.saving') : t('crew.save')}
      </Button>
    </form>
  )
}
