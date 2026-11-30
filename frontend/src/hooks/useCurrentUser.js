// Who is signed in. `data` is the user object, or null when nobody is signed in.
// The server is the real permission check; the app only uses the role to pick screens.
import { useQuery } from '@tanstack/react-query'

import { auth } from '../api/client.js'

export const CURRENT_USER_KEY = ['current-user']
export const OFFICE_ROLES = ['owner', 'estimator']
export const CREW_ROLES = ['employee', 'subcontractor']

export function isOffice(user) {
  return OFFICE_ROLES.includes(user?.role)
}

// Where each role lands after signing in.
export function homePath(user) {
  return isOffice(user) ? '/dashboard' : '/work-orders'
}

export function useCurrentUser() {
  return useQuery({
    queryKey: CURRENT_USER_KEY,
    queryFn: async () => {
      try {
        return await auth.me()
      } catch (error) {
        if (error.status === 401) return null // not signed in
        throw error
      }
    },
    staleTime: 5 * 60 * 1000,
  })
}
