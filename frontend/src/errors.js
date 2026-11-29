// Turns an API error into a sentence for the screen.
// The backend sends a readable `detail` for business rules (409, 410...); Ninja sends a list
// of field problems for invalid input (422), which we summarise.
export function errorMessage(error, t) {
  if (!error) return ''
  if (error.status === undefined) return t('errors.network')
  if (typeof error.detail === 'string') return error.detail
  if (error.status === 401) return t('errors.signIn')
  if (error.status === 403) return t('errors.forbidden')
  if (error.status === 404) return t('errors.notFound')
  if (error.status === 422) return t('errors.invalid')
  return t('errors.generic')
}
