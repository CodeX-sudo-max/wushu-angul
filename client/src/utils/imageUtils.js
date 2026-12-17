const DEFAULT_CREST_URL = '/images/association-crest.webp';

/**
 * Resolves the association crest URL, falling back to the optimized WebP
 * asset when settings still reference the deleted legacy PNG or are empty.
 */
export function resolveCrestUrl(crestUrl) {
  if (!crestUrl || crestUrl === '/images/association-crest.png') {
    return DEFAULT_CREST_URL;
  }
  return crestUrl;
}

/**
 * Falls back to the bundled WebP crest if a stored crest URL fails to load.
 */
export function handleCrestError(event) {
  const img = event.currentTarget;
  if (!img.dataset.crestFallbackApplied) {
    img.dataset.crestFallbackApplied = '1';
    img.src = DEFAULT_CREST_URL;
  }
}
