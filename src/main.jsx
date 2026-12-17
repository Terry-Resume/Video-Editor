import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { StudioShell } from '../studio/react.jsx'
import './app.css'
import App from './App.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <StudioShell app="video">
      <App />
    </StudioShell>
  </StrictMode>,
)
