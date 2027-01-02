export const VALID_PUBLIC_ROUTES = new Set([
  'home',
  'about',
  'news',
  'events',
  'gallery',
  'gallery/albums',
  'gallery/photos',
  'gallery/videos',
  'gallery/all',
  'dojos',
  'achievements',
  'faq',
  'contact',
]);

export const PUBLIC_ROUTE_LABELS = {
  home: 'Home',
  about: 'About Us',
  news: 'News',
  events: 'Events',
  gallery: 'Gallery',
  'gallery/albums': 'Gallery — Albums',
  'gallery/photos': 'Gallery — Photos',
  'gallery/videos': 'Gallery — Videos',
  'gallery/all': 'Gallery — All Media',
  dojos: 'Explore Dojos',
  achievements: 'Achievements',
  faq: 'FAQ',
  contact: 'Contact Us',
};

export const DEFAULT_NAVBAR_ITEMS = [
  { route: 'home', label: 'Home', location: 'primary' },
  { route: 'about', label: 'About Us', location: 'primary' },
  { route: 'news', label: 'News', location: 'primary' },
  { route: 'events', label: 'Events', location: 'primary' },
  { route: 'gallery', label: 'Gallery', location: 'primary' },
  { route: 'dojos', label: 'Explore Dojos', location: 'primary' },
  { route: 'achievements', label: 'Achievements', location: 'more' },
  { route: 'faq', label: 'FAQ', location: 'more' },
  { route: 'contact', label: 'Contact Us', location: 'more' },
];

/**
 * Resolves navigation items from server settings with a deduplicated
 * client-side fallback when the backend cannot be reached.
 */
export function resolveNavbarItems(serverItems) {
  const source =
    Array.isArray(serverItems) && serverItems.length > 0 ? serverItems : DEFAULT_NAVBAR_ITEMS;
  const seen = new Set();
  const normalized = [];

  for (const item of source) {
    const route = String(item?.route || '').trim();
    const label = String(item?.label || '').trim();
    if (!route || !label || !VALID_PUBLIC_ROUTES.has(route) || seen.has(route)) {
      continue;
    }
    seen.add(route);
    normalized.push({
      route,
      label,
      location: item.location === 'more' ? 'more' : 'primary',
    });
  }

  return normalized.length > 0 ? normalized : DEFAULT_NAVBAR_ITEMS;
}
