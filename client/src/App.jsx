import { useEffect, useState } from 'react'
import SiteFooter from './components/SiteFooter.jsx'
import SiteHeader from './components/SiteHeader.jsx'
import AboutPage from './pages/AboutPage.jsx'
import AchievementsPage from './pages/AchievementsPage.jsx'
import ContactPage from './pages/ContactPage.jsx'
import DojosPage from './pages/DojosPage.jsx'
import EventsPage from './pages/EventsPage.jsx'
import FaqPage from './pages/FaqPage.jsx'
import GalleryPage from './pages/GalleryPage.jsx'
import HomePage from './pages/HomePage.jsx'
import NewsPage from './pages/NewsPage.jsx'
import './App.css'

const pages = {
  home: HomePage,
  about: AboutPage,
  news: NewsPage,
  events: EventsPage,
  gallery: GalleryPage,
  dojos: DojosPage,
  achievements: AchievementsPage,
  faq: FaqPage,
  contact: ContactPage,
}

function getRoute() {
  const route = window.location.hash.replace(/^#\/?/, '').split('/')[0]
  return pages[route] ? route : 'home'
}

function App() {
  const [route, setRoute] = useState(getRoute)
  const [theme, setTheme] = useState(() => {
    const savedTheme = window.localStorage.getItem('wushu-theme')
    return savedTheme === 'dark' || savedTheme === 'light'
      ? savedTheme
      : window.matchMedia('(prefers-color-scheme: dark)').matches
        ? 'dark'
        : 'light'
  })
  const [apiStatus, setApiStatus] = useState('checking')
  const Page = pages[route]

  useEffect(() => {
    const handleRouteChange = () => {
      setRoute(getRoute())
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }

    window.addEventListener('hashchange', handleRouteChange)
    return () => window.removeEventListener('hashchange', handleRouteChange)
  }, [])

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    window.localStorage.setItem('wushu-theme', theme)
  }, [theme])

  useEffect(() => {
    let active = true

    fetch('/api/health')
      .then((response) => {
        if (!response.ok) throw new Error(`API returned ${response.status}`)
        return response.json()
      })
      .then((health) => {
        if (active) setApiStatus(health.status === 'ok' ? 'online' : 'offline')
      })
      .catch(() => {
        if (active) setApiStatus('offline')
      })

    return () => {
      active = false
    }
  }, [])

  return (
    <div className="site-shell">
      <SiteHeader
        activeRoute={route}
        theme={theme}
        onToggleTheme={() => setTheme((current) => current === 'light' ? 'dark' : 'light')}
      />
      <main id="main-content">
        <Page />
      </main>
      <SiteFooter apiStatus={apiStatus} />
    </div>
  )
}

export default App
