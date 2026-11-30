// Sign in with email and password (Django session cookie + CSRF, see client.js).
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Navigate, useLocation, useNavigate } from 'react-router'

import { auth } from '../api/client.js'
import house from '../assets/marinus-house.jpg'
import AppShell from '../components/AppShell.jsx'
import Button from '../components/Button.jsx'
import { ErrorMessage } from '../components/Feedback.jsx'
import Field from '../components/Field.jsx'
import { CURRENT_USER_KEY, homePath, useCurrentUser } from '../hooks/useCurrentUser.js'

export default function LoginPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const location = useLocation()
  const queryClient = useQueryClient()
  const { data: currentUser } = useCurrentUser()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')

  const signIn = useMutation({
    mutationFn: () => auth.login(email, password),
    onSuccess: (user) => {
      queryClient.setQueryData(CURRENT_USER_KEY, user)
      navigate(location.state?.from || homePath(user), { replace: true })
    },
  })

  if (currentUser) return <Navigate to={homePath(currentUser)} replace />

  return (
    <AppShell title={t('login.title')} publicPage>
      <div className="grid items-center gap-12 md:grid-cols-2">
        <img src={house} alt={t('login.photoAlt')} className="aspect-[5/4] w-full object-cover" />
        <form
          className="flex w-full max-w-sm flex-col gap-10"
          onSubmit={(event) => {
            event.preventDefault()
            signIn.mutate()
          }}
        >
          <div className="flex flex-col gap-3">
            <p className="text-xs tracking-label text-muted uppercase">{t('login.eyebrow')}</p>
            <h1 className="text-4xl font-light tracking-tight">{t('login.heading')}</h1>
          </div>
          <Field
            label={t('login.email')}
            name="email"
            type="email"
            autoComplete="username"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
          <Field
            label={t('login.password')}
            name="password"
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
          <ErrorMessage error={signIn.error} />
          <Button type="submit" disabled={signIn.isPending}>
            {signIn.isPending ? t('login.signingIn') : t('login.signIn')}
          </Button>
        </form>
      </div>
    </AppShell>
  )
}
