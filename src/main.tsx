import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { Toaster } from 'react-hot-toast'
import App from './App.tsx'
import { initAuthListener } from './store/authStore'
import { initAnalytics } from './lib/analytics/track'
import { initializeSiteTheme } from './lib/theme/themeService'
import './index.css'
import './styles/themes.css'

initAuthListener()
void initAnalytics()
void initializeSiteTheme()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
    <Toaster
      position="top-center"
      toastOptions={{
        duration: 2500,
        style: {
          fontFamily: 'var(--font-sans)',
          fontSize: '14px',
        },
        success: {
          iconTheme: {
            primary: 'var(--theme-primary)',
            secondary: 'var(--theme-button-text)',
          },
        },
      }}
      containerClassName="store-toaster"
    />
  </StrictMode>
)