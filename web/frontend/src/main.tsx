import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import 'katex/dist/katex.min.css'
import 'highlight.js/styles/github-dark-dimmed.css'
import './App.css'
import App from './App.tsx'
import { ThemeProvider } from './contexts/ThemeContext'
import { BrowserRouter } from 'react-router-dom'
import { ProtectedRoute } from './components/ProtectedRoute'
import { TooltipProvider } from '@/components/ui/tooltip'
import { ToastProvider } from '@/components/ui/toast'
import { ChatEventsProvider } from './contexts/ChatEventsContext'
import { GlobalUploadProvider } from './contexts/GlobalUploadContext'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { guardFetch } from '@/lib/sessionGuard'
import { useAuthStore } from '@/features/auth/store/authStore'
import { SESSION_PROBE_URL, SessionExpiredBanner } from '@/components/SessionExpiredBanner'

// Installed once, underneath useAuth's own fetch wrapper.
window.fetch = guardFetch(window.fetch.bind(window), {
  probeUrl: SESSION_PROBE_URL,
  onSignedOut: () => useAuthStore.setState({ gatewaySignedOut: true }),
  onReachable: () => {
    if (useAuthStore.getState().gatewaySignedOut) {
      useAuthStore.setState({ gatewaySignedOut: false })
    }
  },
})

const queryClient = new QueryClient()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <SessionExpiredBanner />
        <BrowserRouter>
          <TooltipProvider>
            <ToastProvider>
              <ChatEventsProvider>
                <ProtectedRoute>
                  <GlobalUploadProvider>
                    <App />
                  </GlobalUploadProvider>
                </ProtectedRoute>
              </ChatEventsProvider>
            </ToastProvider>
          </TooltipProvider>
        </BrowserRouter>
      </ThemeProvider>
    </QueryClientProvider>
  </StrictMode>,
)
