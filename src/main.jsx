import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.jsx'
import { isComparePage, isTwinPage } from './site.jsx'
import TwinPage from './TwinPage.jsx'
import Versions from './Versions.jsx'
import './styles.css'

const Page = isComparePage ? Versions : isTwinPage ? TwinPage : App

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <Page />
  </StrictMode>,
)
