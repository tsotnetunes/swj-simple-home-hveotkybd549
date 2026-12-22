import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.jsx'
import HomePage from './HomePage.jsx'
import { isComparePage, isHomePage, isTwinPage, ready } from './site.jsx'
import TwinPage from './TwinPage.jsx'
import './styles.css'

const draw = (Page) =>
  createRoot(document.getElementById('root')).render(
    <StrictMode>
      <Page />
    </StrictMode>,
  )

// The compare page is the only one that needs every page's words: it comes in its own
// file. Every other page draws at once (`ready` is set only for a page named with ?v=).
const start = () => {
  // A page with a 3D model will need the 3D file: ask for it now, while the page is drawn, and not
  // after. (It is asked for here and not in the HTML, where on a slow connection it would
  // share the line with this script and hold back the first paint.)
  if (isTwinPage() || isHomePage()) import('./twin/scene.js').catch(() => {})
  draw(isHomePage() ? HomePage : isTwinPage() ? TwinPage : App)
}
if (!__LIVE__ && isComparePage) import('./Versions.jsx').then((page) => draw(page.default))
else if (ready) ready.then(start)
else start()
