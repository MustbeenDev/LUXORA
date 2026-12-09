import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { LoaderCircle } from 'lucide-react'
import './index.css'
import { loadStartupData } from './services/startup'

const root = createRoot(document.getElementById('root'))

// Shown for a moment while the store settings, products and login load (usually well under a second).
root.render(
  <div className="flex min-h-screen items-center justify-center bg-page" role="status" aria-label="Loading">
    <LoaderCircle className="h-6 w-6 animate-spin text-muted" />
  </div>,
)

// The data and the rest of the site's code load at the same time. (The store settings file waits for the data,
// because the settings are read once when the site's files load.)
Promise.all([import('./App.jsx'), loadStartupData()])
  .then(([{ default: App }]) =>
    root.render(
      <StrictMode>
        <App />
      </StrictMode>,
    ),
  )
  .catch(() =>
    root.render(
      <p className="flex min-h-screen items-center justify-center bg-page px-6 text-center text-[14px] text-muted">
        The store couldn’t load. Please refresh the page.
      </p>,
    ),
  )