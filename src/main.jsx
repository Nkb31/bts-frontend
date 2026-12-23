import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/geist'
import './index.css'
import './home.css'
import './experience.css'
import './workspace.css'
import App from './App.jsx'

const savedTheme = localStorage.getItem('theme')
const initialTheme = savedTheme || 'dark'
document.documentElement.classList.toggle('dark', initialTheme === 'dark')
document.documentElement.style.colorScheme = initialTheme

// Touch browsers can delay :active until after the finger lifts.
document.addEventListener('pointerdown', (event) => {
  if (event.pointerType !== 'touch' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const button = event.target.closest('button:enabled, .btn-primary:not(:disabled), .open-link')
  button?.animate(
    [{ scale: 1 }, { scale: 0.955, offset: 0.35 }, { scale: 1 }],
    { duration: 260, easing: 'ease-out' },
  )
})

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
