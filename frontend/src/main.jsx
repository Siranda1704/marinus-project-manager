import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router'

import { ensureCsrf } from './api/client.js'
import App from './App.jsx'
import './i18n.js'
import './index.css'

// Server data (TanStack Query). Errors the person caused (4xx) are not retried;
// network hiccups and server errors get one more try.
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: (failureCount, error) => !(error?.status < 500) && failureCount < 1,
      refetchOnWindowFocus: false,
    },
  },
})

ensureCsrf() // sets the csrftoken cookie before the first form is sent

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </QueryClientProvider>
  </StrictMode>,
)
