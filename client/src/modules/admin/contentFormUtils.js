export function validateSchemaForm(fields, values) {
  for (const field of fields) {
    const val = values[field.name];
    const str = val === undefined || val === null ? '' : String(val).trim();
    if (field.required) {
      if (field.type === 'boolean' && typeof val !== 'boolean') {
        return `${field.label} is required.`;
      }
      if (field.type === 'list' && (!Array.isArray(val) || val.length === 0)) {
        return `${field.label} is required.`;
      }
      if (field.type !== 'boolean' && field.type !== 'list' && !str) {
        return `${field.label} is required.`;
      }
    }
    if (
      field.maxLength &&
      field.type !== 'number' &&
      field.type !== 'list' &&
      typeof val === 'string' &&
      val.length > field.maxLength
    ) {
      return `${field.label} must not exceed ${field.maxLength} characters.`;
    }
    if ((field.type === 'upload' || field.format === 'url') && str) {
      if (!str.startsWith('/') && !str.startsWith('#')) {
        try {
          const parsed = new URL(str);
          if (!['http:', 'https:'].includes(parsed.protocol)) {
            return `${field.label} must use http:// or https://.`;
          }
        } catch {
          return `${field.label} must be a valid URL starting with https://.`;
        }
      }
    }
    if (field.format === 'email' && str && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(str)) {
      return `${field.label} must be a valid email address.`;
    }
    if (field.type === 'number' && str !== '') {
      const num = Number(val);
      if (Number.isNaN(num)) return `${field.label} must be a number.`;
      if (field.min !== undefined && num < field.min) {
        return `${field.label} must be at least ${field.min}.`;
      }
      if (field.max !== undefined && num > field.max) {
        return `${field.label} must be at most ${field.max}.`;
      }
    }
  }
  return '';
}

export function filterAndSortItems(
  items,
  activeCollection,
  { search, visibilityFilter, categoryFilter, sortBy },
) {
  if (!activeCollection) return [];
  const q = search.trim().toLowerCase();
  const list = items.filter((item) => {
    if (visibilityFilter === 'visible' && item.isVisible === false) return false;
    if (visibilityFilter === 'hidden' && item.isVisible !== false) return false;

    if (categoryFilter !== 'all' && activeCollection.filterField) {
      if ((item[activeCollection.filterField] || '') !== categoryFilter) return false;
    }

    if (!q) return true;
    return Object.values(item).some((v) => typeof v === 'string' && v.toLowerCase().includes(q));
  });

  if (sortBy === 'title') {
    return [...list].sort((a, b) =>
      String(a[activeCollection.titleField] || '').localeCompare(
        String(b[activeCollection.titleField] || ''),
      ),
    );
  }
  if (sortBy === 'date') {
    return [...list].sort((a, b) =>
      String(b.iso || b.date || b.year || '').localeCompare(
        String(a.iso || a.date || a.year || ''),
      ),
    );
  }
  if (sortBy === 'order') {
    return [...list].sort(
      (a, b) => Number(a.order ?? a.number ?? 999) - Number(b.order ?? b.number ?? 999),
    );
  }
  return list;
}
