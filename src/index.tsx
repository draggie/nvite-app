import React from 'react'
import './index.css'
import App from './App'
import 'primereact/resources/themes/lara-light-indigo/theme.css' //theme
import 'primereact/resources/primereact.min.css' //core css
import 'primeicons/primeicons.css' //icons
import 'primeflex/primeflex.css'
import { createRoot } from 'react-dom/client'
import { track } from './utils/track'

window.addEventListener('error', e =>
    track('JS_ERROR', `${e.message} | ${e.error?.name}: ${e.error?.message} | ${e.filename}:${e.lineno}`),
)
window.addEventListener('unhandledrejection', e => track('JS_ERROR', String(e.reason)))

const root = createRoot(document.getElementById('root')!)
root.render(
    <React.StrictMode>
        <App />
    </React.StrictMode>,
)

