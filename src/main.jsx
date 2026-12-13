import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.jsx'
import { isComparePage } from './site.jsx'
import Versions from './Versions.jsx'
import './styles.css'

createRoot(document.getElementById('root')).render(<StrictMode>{isComparePage ? <Versions /> : <App />}</StrictMode>)
