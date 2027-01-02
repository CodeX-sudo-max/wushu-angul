import { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react';
import ErrorBoundary from './components/ErrorBoundary.jsx';
import LoginModal from './components/LoginModal.jsx';
import PageLoadError from './components/PageLoadError.jsx';
import SiteFooter from './components/SiteFooter.jsx';
import SiteHeader from './components/SiteHeader.jsx';
import HomePage from './pages/HomePage.jsx';
import { api } from './services/api.js';

const THEME_STORAGE_KEY = 'wushu-theme';

function readSavedTheme() {
  const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
  return saved === 'light' || saved === 'dark' ? saved : null;
}

const AdminPage = lazy(() => import('./modules/admin/AdminPage.jsx'));
const AboutPage = lazy(() => import('./pages/about/AboutPage.jsx'));
const AchievementsPage = lazy(() => import('./pages/achievements/AchievementsPage.jsx'));
const ContactPage = lazy(() => import('./pages/contact/ContactPage.jsx'));
const DojosPage = lazy(() => import('./pages/dojos/DojosPage.jsx'));
const EventsPage = lazy(() => import('./pages/events/EventsPage.jsx'));
const FaqPage = lazy(() => import('./pages/FaqPage.jsx'));
const GalleryPage = lazy(() => import('./pages/gallery/GalleryPage.jsx'));
const NewsPage = lazy(() => import('./pages/NewsPage.jsx'));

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

async function fetchSiteData(includeUser) {
  const [boot, meRes] = await Promise.all([
    api.getBootstrap().catch(() => null),
    includeUser ? api.me().catch(() => null) : Promise.resolve(undefined),
  ]);
  return { boot, meRes };
}

function getRoute() {
  const cleaned = window.location.hash.replace(/^#\/?/, '').replace(/\/+$/, '');
  return PAGES[cleaned] ? cleaned : 'home';
}

function App() {
  const [route, setRoute] = useState(getRoute);
  const [theme, setTheme] = useState(() => readSavedTheme() || 'dark');
  const userToggledThemeRef = useRef(false);
  const [publicData, setPublicData] = useState(null);
  const [apiStatus, setApiStatus] = useState('checking');
  const [retrying, setRetrying] = useState(false);
  const [user, setUser] = useState(null);
  const [loginOpen, setLoginOpen] = useState(false);

  const applySiteData = useCallback(({ boot, meRes, includeUser, resetUserOnMiss }) => {
    if (boot) {
      setPublicData(boot);
      setApiStatus('online');
      if (boot.settings && !readSavedTheme() && !userToggledThemeRef.current) {
        setTheme(boot.settings.defaultTheme === 'light' ? 'light' : 'dark');
      }
    } else {
      setApiStatus('offline');
    }
    if (includeUser) {
      if (resetUserOnMiss) {
        setUser(meRes?.user || null);
      } else if (meRes) {
        setUser(meRes.user || null);
      }
    }
    return Boolean(boot);
  }, []);

  const executeBootstrapLoad = useCallback(
    async ({ includeUser = true, resetUserOnMiss = false } = {}) => {
      setApiStatus('checking');
      const { boot, meRes } = await fetchSiteData(includeUser);
      return applySiteData({ boot, meRes, includeUser, resetUserOnMiss });
    },
    [applySiteData],
  );

  const loadBootstrapData = useCallback(
    () => executeBootstrapLoad({ includeUser: true, resetUserOnMiss: false }),
    [executeBootstrapLoad],
  );

  const refreshPublic = useCallback(
    () => executeBootstrapLoad({ includeUser: false, resetUserOnMiss: false }),
    [executeBootstrapLoad],
  );

  const handleToggleTheme = useCallback(() => {
    const next = theme === 'dark' ? 'light' : 'dark';
    userToggledThemeRef.current = true;
    window.localStorage.setItem(THEME_STORAGE_KEY, next);
    setTheme(next);
  }, [theme]);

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
    fetchSiteData(true).then(({ boot, meRes }) => {
      if (!active) return;
      applySiteData({ boot, meRes, includeUser: true, resetUserOnMiss: true });
    });
    return () => {
      active = false;
    };
  }, [applySiteData]);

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
        onToggleTheme={handleToggleTheme}
        settings={publicData?.settings}
        user={user}
        onOpenLogin={() => setLoginOpen(true)}
        onLogout={handleLogout}
      />

      <main id="main-content" style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
        <ErrorBoundary key={route} onRetry={handleRetryLoad}>
          <Suspense
            fallback={
              <div className="page-container section-py" role="status" aria-live="polite">
                <div className="surface-card" style={{ textAlign: 'center', padding: 32 }}>
                  Loading page...
                </div>
              </div>
            }
          >
            {route === 'admin' ? (
              <AdminPage
                user={user}
                apiStatus={apiStatus}
                settings={publicData?.settings}
                theme={theme}
                onToggleTheme={handleToggleTheme}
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
          </Suspense>
        </ErrorBoundary>
      </main>

      <SiteFooter settings={publicData?.settings} footerData={publicData?.singletons?.footer} />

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
