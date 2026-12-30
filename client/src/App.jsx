import { useCallback, useEffect, useState } from 'react';
import LoginModal from './components/LoginModal.jsx';
import PageLoadError from './components/PageLoadError.jsx';
import SiteFooter from './components/SiteFooter.jsx';
import SiteHeader from './components/SiteHeader.jsx';
import AdminPage from './modules/admin/AdminPage.jsx';
import AboutPage from './pages/about/AboutPage.jsx';
import AchievementsPage from './pages/achievements/AchievementsPage.jsx';
import ContactPage from './pages/contact/ContactPage.jsx';
import DojosPage from './pages/dojos/DojosPage.jsx';
import EventsPage from './pages/events/EventsPage.jsx';
import FaqPage from './pages/FaqPage.jsx';
import GalleryPage from './pages/gallery/GalleryPage.jsx';
import HomePage from './pages/HomePage.jsx';
import NewsPage from './pages/NewsPage.jsx';
import { api } from './services/api.js';

const PAGES = {
  home: HomePage,
  about: AboutPage,
  news: NewsPage,
  events: EventsPage,
  gallery: GalleryPage,
  'gallery/albums': GalleryPage,
  'gallery/photos': GalleryPage,
  'gallery/videos': GalleryPage,
  'gallery/all': GalleryPage,
  dojos: DojosPage,
  achievements: AchievementsPage,
  faq: FaqPage,
  contact: ContactPage,
  admin: AdminPage,
};

function getRoute() {
  const cleaned = window.location.hash.replace(/^#\/?/, '').replace(/\/+$/, '');
  return PAGES[cleaned] ? cleaned : 'home';
}

function App() {
  const [route, setRoute] = useState(getRoute);
  const [theme, setTheme] = useState(() => {
    const saved = window.localStorage.getItem('wushu-theme');
    return saved === 'light' || saved === 'dark' ? saved : 'dark';
  });
  const [publicData, setPublicData] = useState(null);
  const [apiStatus, setApiStatus] = useState('checking');
  const [retrying, setRetrying] = useState(false);
  const [user, setUser] = useState(null);
  const [loginOpen, setLoginOpen] = useState(false);

  const loadBootstrapData = useCallback(async () => {
    setApiStatus('checking');
    const [boot, meRes] = await Promise.all([
      api.getBootstrap().catch(() => null),
      api.me().catch(() => null),
    ]);
    if (boot) {
      setPublicData(boot);
      setApiStatus('online');
      if (boot.settings && !window.localStorage.getItem('wushu-theme')) {
        setTheme(boot.settings.defaultTheme === 'light' ? 'light' : 'dark');
      }
    } else {
      setApiStatus('offline');
    }
    if (meRes) {
      setUser(meRes.user || null);
    }
    return Boolean(boot);
  }, []);

  const refreshPublic = useCallback(async () => {
    setApiStatus('checking');
    try {
      const boot = await api.getBootstrap();
      setPublicData(boot);
      setApiStatus('online');
      if (boot?.settings && !window.localStorage.getItem('wushu-theme')) {
        setTheme(boot.settings.defaultTheme === 'light' ? 'light' : 'dark');
      }
    } catch {
      setApiStatus('offline');
    }
  }, []);

  const refreshUser = useCallback(async () => {
    try {
      const res = await api.me();
      setUser(res.user || null);
    } catch {
      setUser(null);
    }
  }, []);

  async function handleRetryLoad() {
    setRetrying(true);
    try {
      await loadBootstrapData();
    } finally {
      setRetrying(false);
    }
  }

  useEffect(() => {
    let active = true;
    Promise.all([api.getBootstrap().catch(() => null), api.me().catch(() => null)]).then(
      ([boot, meRes]) => {
        if (!active) return;
        if (boot) {
          setPublicData(boot);
          setApiStatus('online');
          if (boot.settings && !window.localStorage.getItem('wushu-theme')) {
            setTheme(boot.settings.defaultTheme === 'light' ? 'light' : 'dark');
          }
        } else {
          setApiStatus('offline');
        }
        setUser(meRes?.user || null);
      },
    );
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const onHash = () => {
      setRoute(getRoute());
      window.scrollTo({ top: 0, behavior: 'smooth' });
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    window.localStorage.setItem('wushu-theme', theme);
  }, [theme]);

  useEffect(() => {
    const s = publicData?.settings;
    if (!s) return;
    const root = document.documentElement;
    if (s.brandOrange) root.style.setProperty('--brand-orange', s.brandOrange);
    if (s.lightPrimary) root.style.setProperty('--light-primary', s.lightPrimary);
    if (s.darkPrimary) root.style.setProperty('--dark-primary', s.darkPrimary);
    if (s.fontFamily) {
      document.body.style.fontFamily = `'${s.fontFamily}', 'Poppins', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif`;
    }
    if (s.faviconUrl) {
      const link = document.querySelector('link[rel="icon"]');
      if (link) link.setAttribute('href', s.faviconUrl);
    }
  }, [publicData]);

  async function handleLogout() {
    try {
      await api.logout();
    } finally {
      setUser(null);
      if (route === 'admin') window.location.hash = '#/';
    }
  }

  const Page = PAGES[route];
  const galleryView = route.startsWith('gallery/') ? route.slice('gallery/'.length) : 'overview';

  return (
    <div className="site-shell">
      <SiteHeader
        activeRoute={route}
        theme={theme}
        onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
        settings={publicData?.settings}
        user={user}
        onOpenLogin={() => setLoginOpen(true)}
        onLogout={handleLogout}
      />

      <main id="main-content" style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
        {route === 'admin' ? (
          <AdminPage
            user={user}
            apiStatus={apiStatus}
            settings={publicData?.settings}
            theme={theme}
            onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
            onRefreshPublic={refreshPublic}
            onRefreshUser={refreshUser}
            onOpenLogin={() => setLoginOpen(true)}
            onLogout={handleLogout}
          />
        ) : !publicData && apiStatus === 'checking' ? (
          <div className="page-container section-py" role="status" aria-live="polite">
            <div className="surface-card" style={{ textAlign: 'center', padding: 32 }}>
              Loading Angul Wushu Association...
            </div>
          </div>
        ) : !publicData && apiStatus === 'offline' ? (
          <PageLoadError retrying={retrying} onRetry={handleRetryLoad} />
        ) : (
          <Page key={route} theme={theme} view={galleryView} data={publicData} />
        )}
      </main>

      <SiteFooter
        settings={publicData?.settings}
        footerData={publicData?.singletons?.footer}
      />

      <LoginModal
        open={loginOpen}
        onClose={() => setLoginOpen(false)}
        onSuccess={(loggedInUser) => {
          setUser(loggedInUser);
          setLoginOpen(false);
          window.location.hash = '#/admin';
        }}
      />
    </div>
  );
}

export default App;
