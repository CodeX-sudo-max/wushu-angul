import { useEffect, useRef, useState } from 'react';
import { handleCrestError, resolveCrestUrl } from '../utils/imageUtils.js';
import { resolveNavbarItems } from '../utils/navigation.js';
import Icon from './Icon.jsx';

function SiteHeader({ activeRoute, theme, onToggleTheme, settings, user, onOpenLogin, onLogout }) {
  const [moreOpen, setMoreOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [shareToast, setShareToast] = useState('');
  const moreRef = useRef(null);

  const navbarItems = resolveNavbarItems(settings?.navbarItems);
  const primaryNav = navbarItems.filter((item) => item.location === 'primary');
  const moreNav = navbarItems.filter((item) => item.location === 'more');

  const isRouteActive = (route) =>
    activeRoute === route || (route === 'gallery' && activeRoute.startsWith('gallery/'));

  const isMoreActive = moreNav.some((item) => isRouteActive(item.route));

  useEffect(() => {
    function handleOutside(e) {
      if (moreRef.current && !moreRef.current.contains(e.target)) {
        setMoreOpen(false);
      }
    }
    function handleEscape(e) {
      if (e.key === 'Escape') {
        setMoreOpen(false);
        setMobileOpen(false);
      }
    }
    document.addEventListener('click', handleOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('click', handleOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, []);

  async function handleShare() {
    const shareData = {
      title: settings?.siteName || 'Angul Wushu Association',
      text: 'Empowering Champions, Honoring Tradition — Angul Wushu Association',
      url: window.location.href,
    };

    try {
      if (navigator.share) {
        await navigator.share(shareData);
        setShareToast('Page shared.');
      } else if (navigator.clipboard) {
        await navigator.clipboard.writeText(shareData.url);
        setShareToast('Page link copied to clipboard.');
      } else {
        setShareToast('Copy the page link from your browser address bar.');
      }
    } catch {
      setShareToast('Share cancelled.');
    }
    setTimeout(() => setShareToast(''), 2800);
  }

  return (
    <header className="site-header">
      <div className="page-container header-inner">
        <a href="#/" className="brand-link" onClick={() => setMobileOpen(false)}>
          <img
            src={resolveCrestUrl(settings?.crestUrl)}
            alt="Angul Wushu Association Crest"
            className="brand-crest"
            width={44}
            height={44}
            onError={handleCrestError}
          />
          <div className="brand-text">
            <span className="brand-title">{settings?.siteName || 'ANGUL WUSHU ASSOCIATION'}</span>
            <span className="brand-subtitle">
              {settings?.siteLocation || 'Angul, Odisha, India'}
            </span>
          </div>
        </a>

        <nav aria-label="Main navigation" className="primary-nav">
          {primaryNav.map((item) => (
            <a
              key={item.route}
              href={`#/${item.route === 'home' ? '' : item.route}`}
              className={`nav-link${isRouteActive(item.route) ? ' is-active' : ''}`}
              aria-current={isRouteActive(item.route) ? 'page' : undefined}
            >
              {item.label}
            </a>
          ))}

          <div className="more-dropdown" ref={moreRef}>
            <button
              type="button"
              className={`more-trigger${isMoreActive ? ' is-active' : ''}`}
              aria-haspopup="true"
              aria-expanded={moreOpen}
              onClick={(e) => {
                e.stopPropagation();
                setMoreOpen((open) => !open);
              }}
            >
              <span>More</span>
              <Icon name="arrow_drop_down" size={18} />
            </button>

            {moreOpen && (
              <ul role="menu" className="more-menu-list">
                {moreNav.map((item) => (
                  <li role="menuitem" key={item.route}>
                    <a
                      href={`#/${item.route}`}
                      className={`more-menu-link${isRouteActive(item.route) ? ' is-active' : ''}`}
                      onClick={() => setMoreOpen(false)}
                    >
                      {item.label}
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </nav>

        <div className="header-controls">
          <button
            type="button"
            className="btn btn--icon"
            aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
            title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
            onClick={onToggleTheme}
          >
            <Icon name={theme === 'dark' ? 'dark_mode' : 'light_mode'} size={18} />
          </button>

          <button
            type="button"
            className="btn btn--icon hide-xs"
            aria-label="Share page"
            title="Share page"
            onClick={handleShare}
          >
            <Icon name="share" size={18} />
          </button>

          {user ? (
            <>
              <a
                href="#/admin"
                className="btn btn--primary btn--sm"
                title={`Signed in as ${user.name}`}
              >
                <Icon name="dashboard" size={16} />
                <span>Admin</span>
              </a>
              <button
                type="button"
                className="btn btn--icon"
                aria-label="Sign out"
                title="Sign out"
                onClick={onLogout}
              >
                <Icon name="logout" size={16} />
              </button>
            </>
          ) : (
            <button type="button" className="btn btn--primary btn--sm" onClick={onOpenLogin}>
              <span>Login</span>
            </button>
          )}

          <button
            type="button"
            className="btn btn--icon mobile-menu-btn"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((open) => !open)}
          >
            <Icon name={mobileOpen ? 'close' : 'menu'} size={20} />
          </button>
        </div>
      </div>

      {mobileOpen && (
        <nav aria-label="Mobile navigation" className="mobile-drawer">
          <div className="mobile-drawer-links">
            {primaryNav.map((item) => (
              <a
                key={item.route}
                href={`#/${item.route === 'home' ? '' : item.route}`}
                className={`mobile-drawer-link${isRouteActive(item.route) ? ' is-active' : ''}`}
                onClick={() => setMobileOpen(false)}
              >
                {item.label}
              </a>
            ))}
            <div className="mobile-drawer-divider">
              {moreNav.map((item) => (
                <a
                  key={item.route}
                  href={`#/${item.route}`}
                  className={`mobile-drawer-link${isRouteActive(item.route) ? ' is-active' : ''}`}
                  onClick={() => setMobileOpen(false)}
                >
                  {item.label}
                </a>
              ))}
              {user && (
                <a
                  href="#/admin"
                  className={`mobile-drawer-link${isRouteActive('admin') ? ' is-active' : ''}`}
                  onClick={() => setMobileOpen(false)}
                >
                  Admin Panel
                </a>
              )}
            </div>
          </div>
        </nav>
      )}

      {shareToast && (
        <div role="status" aria-live="polite" className="toast-banner">
          {shareToast}
        </div>
      )}
    </header>
  );
}

export default SiteHeader;
