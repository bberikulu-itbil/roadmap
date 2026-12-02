import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import { loadLang } from './ktl/lib/i18n'

// the dictionary first, then the app: labels built at module load (Key To Life screens) are translated too
const root = createRoot(document.getElementById('root')!)
loadLang().catch(() => {}).then(() => import('./App')).then(({ default: App }) => root.render(<StrictMode><App /></StrictMode>),
  // a cached page asking for files of an older version: load the current one
  () => { if (!sessionStorage.getItem('reloaded')) { sessionStorage.setItem('reloaded', '1'); location.reload() } })
