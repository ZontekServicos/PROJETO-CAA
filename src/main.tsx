import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import './index.css'
import { initSpeechConfiguration } from './services/speechConfigurationService'

// Apply the persisted voice rate/pitch and keep them in sync with the Profile.
initSpeechConfiguration()

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)
