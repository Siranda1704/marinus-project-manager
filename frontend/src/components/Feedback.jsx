// Loading, error and success messages. Status is always said in words, never colour alone.
import { useTranslation } from 'react-i18next'

import { errorMessage } from '../errors.js'

export function Loading() {
  const { t } = useTranslation()
  return (
    <p role="status" className="py-10 text-sm text-muted">
      {t('common.loading')}
    </p>
  )
}

export function ErrorMessage({ error, className = '' }) {
  const { t } = useTranslation()
  if (!error) return null
  return (
    <p
      role="alert"
      className={`border-l-2 border-danger py-1 pl-4 text-sm text-danger ${className}`}
    >
      <span className="font-bold">{t('common.errorLabel')}</span> {errorMessage(error, t)}
    </p>
  )
}

export function Notice({ children, className = '' }) {
  if (!children) return null
  return (
    <p role="status" className={`border-l-2 border-brand py-1 pl-4 text-sm ${className}`}>
      {children}
    </p>
  )
}
