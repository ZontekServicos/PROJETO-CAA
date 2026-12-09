import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import './index.css'
import { initSpeechConfiguration } from './services/speechConfigurationService'
import { initAppearance } from './services/appearanceService'

// Apply the persisted settings and keep them in sync with Ajustes.
// Before the first render: no flash of the wrong theme or card size.
initSpeechConfiguration()
initAppearance()

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)

// Installable + offline (production only; dev keeps hot reload uncached).
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).catch(() => {
      // Offline support is a bonus: the app works without it.
    })
  })
}
