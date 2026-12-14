import { useState } from 'react'
import { moreNavigation, navigation } from '../data/siteContent.js'
import Brand from './Brand.jsx'

function RouteLink({ item, activeRoute, onClick }) {
  return (
    <a
      className={`nav-link${activeRoute === item.route ? ' is-active' : ''}`}
      href={`#/${item.route === 'home' ? '' : item.route}`}
      aria-current={activeRoute === item.route ? 'page' : undefined}
      onClick={onClick}
    >
      {item.label}
    </a>
  )
}

function SiteHeader({ activeRoute, theme, onToggleTheme }) {
  const [menuOpen, setMenuOpen] = useState(false)
  const [shareMessage, setShareMessage] = useState('')

  async function sharePage() {
    const shareData = {
      title: 'Angul Wushu Association',
      text: 'Discover Wushu in Angul, Odisha.',
      url: window.location.href,
    }

    if (navigator.share) {
      try {
        await navigator.share(shareData)
        setShareMessage('Page shared.')
      } catch (error) {
        if (error.name !== 'AbortError') setShareMessage('Sharing is not available right now.')
      }
      return
    }

    if (!navigator.clipboard) {
      setShareMessage('Copy this page link from your browser address bar.')
      return
    }

    try {
      await navigator.clipboard.writeText(shareData.url)
      setShareMessage('Page link copied.')
    } catch {
      setShareMessage('Copy this page link from your browser address bar.')
    }
  }

  function closeMenu() {
    setMenuOpen(false)
  }

  return (
    <header className="site-header">
      <div className="header-inner">
        <Brand />
        <button
          className="menu-toggle"
          type="button"
          aria-expanded={menuOpen}
          aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
          onClick={() => setMenuOpen((open) => !open)}
        >
          <span />
          <span />
          <span />
        </button>
        <nav className={`main-nav${menuOpen ? ' main-nav--open' : ''}`} aria-label="Main navigation">
          {navigation.map((item) => (
            <RouteLink key={item.route} item={item} activeRoute={activeRoute} onClick={closeMenu} />
          ))}
          <details className="more-menu">
            <summary>More <span aria-hidden="true">⌄</span></summary>
            <div className="more-menu__items">
              {moreNavigation.map((item) => (
                <RouteLink key={item.route} item={item} activeRoute={activeRoute} onClick={closeMenu} />
              ))}
            </div>
          </details>
          <div className="nav-actions">
            <button
              className="icon-button"
              type="button"
              onClick={onToggleTheme}
              aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
              title={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
            >
              <span aria-hidden="true">{theme === 'light' ? '☾' : '☀'}</span>
            </button>
            <button className="share-button" type="button" onClick={sharePage}>
              Share
            </button>
            <a className="button button--small" href="#/contact" onClick={closeMenu}>
              Get in touch <span aria-hidden="true">↗</span>
            </a>
          </div>
        </nav>
      </div>
      <p className="sr-only" aria-live="polite">{shareMessage}</p>
    </header>
  )
}

export default SiteHeader
