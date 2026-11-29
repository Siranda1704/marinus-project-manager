import { useTranslation } from 'react-i18next'

import AppShell from '../components/AppShell.jsx'
import { ButtonLink } from '../components/Button.jsx'

export default function NotFoundPage() {
  const { t } = useTranslation()
  return (
    <AppShell title={t('notFound.title')} publicPage>
      <div className="flex flex-col items-start gap-8">
        <h1 className="text-4xl font-light tracking-tight">{t('notFound.heading')}</h1>
        <ButtonLink to="/">{t('notFound.home')}</ButtonLink>
      </div>
    </AppShell>
  )
}
