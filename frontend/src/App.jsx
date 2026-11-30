// Every screen and who may open it. The server enforces the same rules on every request.
import { Navigate, Route, Routes } from 'react-router'

import RequireRole from './components/RequireRole.jsx'
import { homePath, OFFICE_ROLES, useCurrentUser } from './hooks/useCurrentUser.js'
import CustomerWorkOrderPage from './pages/CustomerWorkOrderPage.jsx'
import DashboardPage from './pages/DashboardPage.jsx'
import EstimatePage from './pages/EstimatePage.jsx'
import IntakePage from './pages/IntakePage.jsx'
import LoginPage from './pages/LoginPage.jsx'
import NotFoundPage from './pages/NotFoundPage.jsx'
import ProjectsPage from './pages/ProjectsPage.jsx'
import ProposalPage from './pages/ProposalPage.jsx'
import WorkOrderPage from './pages/WorkOrderPage.jsx'
import WorkOrdersPage from './pages/WorkOrdersPage.jsx'

function Home() {
  const { data: user } = useCurrentUser()
  return <Navigate to={homePath(user)} replace />
}

function office(page) {
  return <RequireRole roles={OFFICE_ROLES}>{page}</RequireRole>
}

function signedIn(page) {
  return <RequireRole>{page}</RequireRole>
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={signedIn(<Home />)} />
      <Route path="/login" element={<LoginPage />} />

      {/* Office staff (owner, estimator) */}
      <Route path="/dashboard" element={office(<DashboardPage />)} />
      <Route path="/projects" element={office(<ProjectsPage />)} />
      <Route path="/projects/new" element={office(<IntakePage />)} />
      <Route path="/projects/:projectId" element={office(<IntakePage />)} />
      <Route path="/projects/:projectId/estimate" element={office(<EstimatePage />)} />

      {/* Everyone signed in; employees and subcontractors see only their own jobs */}
      <Route path="/work-orders" element={signedIn(<WorkOrdersPage />)} />
      <Route path="/work-orders/:workOrderId" element={signedIn(<WorkOrderPage />)} />

      {/* Customers: private links, no account */}
      <Route path="/p/:token" element={<ProposalPage />} />
      <Route path="/w/:token" element={<CustomerWorkOrderPage />} />

      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  )
}
