import { lazy, StrictMode, Suspense } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'

// Development-only: /#types shows every reader type's cards side by side.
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
