import { lazy, StrictMode, Suspense } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { startCounting } from './lib/analytics'

startCounting()

// Development-only: /#types shows the shareable image for every reader type.
const TypeGallery = import.meta.env.DEV && location.hash === '#types' ? lazy(() => import('./dev/TypeGallery.tsx')) : null

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {TypeGallery ? (
      <Suspense>
        <TypeGallery />
      </Suspense>
    ) : (
      <App />
    )}
  </StrictMode>,
)
