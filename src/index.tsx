import React from 'react'
import './index.css'
import App from './App'
import 'primereact/resources/themes/lara-light-indigo/theme.css' //theme
import 'primereact/resources/primereact.min.css' //core css
import 'primeicons/primeicons.css' //icons
import 'primeflex/primeflex.css'
import { MagicProvider } from './context/magic.context'
import { createRoot } from 'react-dom/client'

const root = createRoot(document.getElementById('root')!)
root.render(
    <React.StrictMode>
        <MagicProvider>
            <App />
        </MagicProvider>
    </React.StrictMode>,
)

