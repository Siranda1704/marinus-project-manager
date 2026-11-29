// Shows its page only to a signed-in user with one of `roles` (any role when omitted).
// Not signed in -> /login (and back here after). Wrong role -> that role's home screen.
// This only picks screens; the server still checks every request.
import { Navigate, useLocation } from 'react-router'

import { homePath, useCurrentUser } from '../hooks/useCurrentUser.js'
import { ErrorMessage, Loading } from './Feedback.jsx'

export default function RequireRole({ roles, children }) {
  const { data: user, isPending, error } = useCurrentUser()
  const location = useLocation()

  if (isPending) return <Loading />
  if (error) return <ErrorMessage error={error} className="m-8" />
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />
  if (roles && !roles.includes(user.role)) return <Navigate to={homePath(user)} replace />
  return children
}
