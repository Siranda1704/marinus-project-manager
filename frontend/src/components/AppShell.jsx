// App shell: the frame every page sits in (header on top, page content below).
// Minimal style: white background, black type, one hairline under the header.
// Mobile-first: full width on phones, centered and capped at max-w-3xl on desktop.
// Signed-in staff see navigation for their role, a language switch and Sign out.
// Customer pages (`publicPage`) show only the brand and the language switch.
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { NavLink, useNavigate } from 'react-router'

import { auth } from '../api/client.js'
import { CURRENT_USER_KEY, homePath, isOffice, useCurrentUser } from '../hooks/useCurrentUser.js'
import Logo from './Logo.jsx'

const NAV_LINK =
  'focus-ring inline-flex min-h-11 items-center text-xs tracking-label uppercase underline-offset-8'

function navClass({ isActive }) {
  return `${NAV_LINK} ${isActive ? 'underline' : 'text-muted hover:text-ink'}`
}

export default function AppShell({ title, publicPage = false, children }) {
  const { t, i18n } = useTranslation()
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const { data: user } = useCurrentUser()
  const showStaffNav = !publicPage && user

  // Use the language saved on the user's account once we know who they are.
  useEffect(() => {
    if (user?.locale && user.locale !== i18n.language) i18n.changeLanguage(user.locale)
  }, [user?.locale, i18n])

  const saveLanguage = useMutation({
    mutationFn: (language) => auth.setLocale(language),
    onSuccess: (updated) => queryClient.setQueryData(CURRENT_USER_KEY, updated),
  })

  const signOut = useMutation({
    mutationFn: () => auth.logout(),
    onSettled: () => {
      queryClient.clear()
      queryClient.setQueryData(CURRENT_USER_KEY, null)
      navigate('/login', { replace: true })
    },
  })

  function switchLanguage() {
    const next = i18n.language === 'es' ? 'en' : 'es'
    i18n.changeLanguage(next)
    if (showStaffNav) saveLanguage.mutate(next)
  }

  return (
    <div className="flex min-h-dvh flex-col bg-white">
      <header className="sticky top-0 z-10 border-b border-ink bg-white">
        <div className="mx-auto flex max-w-3xl flex-wrap items-center justify-between gap-x-6 gap-y-2 px-5 py-3 sm:px-8">
          {showStaffNav ? (
            <NavLink to={homePath(user)} className="focus-ring" aria-label="Marinus">
              <Logo />
            </NavLink>
          ) : (
            <Logo />
          )}
          <span className="text-xs tracking-label text-muted uppercase">{title}</span>
        </div>
        <nav
          aria-label={t('nav.label')}
          className="mx-auto flex max-w-3xl flex-wrap items-center gap-x-6 px-5 pb-2 sm:px-8"
        >
          {showStaffNav && isOffice(user) && (
            <NavLink to="/dashboard" className={navClass}>
              {t('nav.dashboard')}
            </NavLink>
          )}
          {showStaffNav && isOffice(user) && (
            <NavLink to="/projects" className={navClass}>
              {t('nav.projects')}
            </NavLink>
          )}
          {showStaffNav && (
            <NavLink to="/work-orders" className={navClass}>
              {isOffice(user) ? t('nav.workOrders') : t('nav.myJobs')}
            </NavLink>
          )}
          <button
            type="button"
            onClick={switchLanguage}
            className={`${NAV_LINK} ml-auto text-muted hover:text-ink`}
            lang={i18n.language === 'es' ? 'en' : 'es'}
          >
            {t('nav.switchLanguage')}
          </button>
          {showStaffNav && (
            <button
              type="button"
              onClick={() => signOut.mutate()}
              className={`${NAV_LINK} text-muted hover:text-ink`}
            >
              {t('nav.signOut', { name: user.name })}
            </button>
          )}
        </nav>
      </header>

      <main className="mx-auto w-full max-w-3xl flex-1 px-5 py-10 sm:px-8 sm:py-16">
        {children}
      </main>
    </div>
  )
}
