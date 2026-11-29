// Intake form data: building an empty form, loading a saved project into it, turning it into
// the API's ProjectIn shape (see /api/docs) and checking it before saving.
// Every area and scope item keeps its database `id` once saved: Save Draft sends the whole
// form, and the server updates rows with an id, creates rows without one and deletes the rest.

let lastKey = 0
const newKey = () => `row-${++lastKey}` // React list key for rows not saved yet

export const SHEENS = ['flat', 'eggshell', 'satin', 'semi_gloss', 'gloss']

export function emptyItem() {
  return {
    key: newKey(),
    id: null,
    description: '',
    prep: '',
    products: '',
    color: '',
    sheen: '',
    dimensions: '',
    included: true,
    optional: false,
    unit: '',
    quantity: '',
  }
}

export function emptyArea() {
  return { key: newKey(), id: null, name: '', scope_items: [emptyItem()] }
}

export function emptyForm() {
  return {
    customer_id: null,
    customer: { name: '', email: '', phone: '' },
    title: '',
    site_address: '',
    project_type: 'interior',
    estimate_due_date: '',
    requested_start_date: '',
    requested_end_date: '',
    important_instructions: '',
    notes: '',
    areas: [emptyArea()],
  }
}

// API project (ProjectOut) -> form state. Empty dates become '' for the date inputs.
export function fromProject(project) {
  return {
    customer_id: project.customer.id,
    customer: {
      name: project.customer.name,
      email: project.customer.email,
      phone: project.customer.phone,
    },
    title: project.title,
    site_address: project.site_address,
    project_type: project.project_type,
    estimate_due_date: project.estimate_due_date || '',
    requested_start_date: project.requested_start_date || '',
    requested_end_date: project.requested_end_date || '',
    important_instructions: project.important_instructions,
    notes: project.notes,
    areas: project.areas.length
      ? project.areas.map((area) => ({
          key: `area-${area.id}`,
          id: area.id,
          name: area.name,
          scope_items: area.scope_items.map((item) => ({
            ...item,
            key: `item-${item.id}`,
            quantity: item.quantity ?? '',
          })),
        }))
      : [emptyArea()],
  }
}

const hasText = (value) => String(value ?? '').trim() !== ''
const itemHasText = (item) => hasText(item.description)
const areaHasContent = (area) => hasText(area.name) || area.scope_items.some(itemHasText)

// Form state -> ProjectIn. Blank rows are left out (and so removed if they were saved).
export function toPayload(form) {
  return {
    ...(form.customer_id
      ? { customer_id: form.customer_id }
      : {
          customer: {
            name: form.customer.name.trim(),
            email: form.customer.email.trim(),
            phone: form.customer.phone.trim(),
          },
        }),
    title: form.title.trim(),
    site_address: form.site_address.trim(),
    project_type: form.project_type,
    estimate_due_date: form.estimate_due_date || null,
    requested_start_date: form.requested_start_date || null,
    requested_end_date: form.requested_end_date || null,
    important_instructions: form.important_instructions,
    notes: form.notes,
    areas: form.areas.filter(areaHasContent).map((area) => ({
      id: area.id,
      name: area.name.trim(),
      scope_items: area.scope_items.filter(itemHasText).map((item) => ({
        id: item.id,
        description: item.description.trim(),
        prep: item.prep,
        products: item.products,
        color: item.color,
        sheen: item.sheen,
        dimensions: item.dimensions,
        included: item.included,
        optional: item.optional,
        unit: item.unit,
        quantity: hasText(item.quantity) ? String(item.quantity).trim() : null,
      })),
    })),
  }
}

// Returns translation keys for what is missing (empty list = ready to save).
export function problems(form) {
  const found = []
  if (!hasText(form.customer.name)) found.push('intake.problems.customerName')
  if (!hasText(form.title)) found.push('intake.problems.title')
  if (!hasText(form.site_address)) found.push('intake.problems.address')
  if (form.areas.some((area) => !hasText(area.name) && area.scope_items.some(itemHasText))) {
    found.push('intake.problems.areaName')
  }
  const badQuantity = form.areas.some((area) =>
    area.scope_items.some(
      (item) => hasText(item.quantity) && !/^\d+(\.\d{1,2})?$/.test(String(item.quantity).trim()),
    ),
  )
  if (badQuantity) found.push('intake.problems.quantity')
  return found
}
