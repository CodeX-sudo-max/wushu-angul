export function validateSchemaForm(fields, values, relatedCollections = {}) {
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
    if (field.type === 'date' && str && !/^\d{4}-\d{2}-\d{2}$/.test(str)) {
      return `${field.label} must be a valid date (YYYY-MM-DD).`;
    }
    if (field.type === 'select' && str) {
      if (field.optionsCollection) {
        const rel = relatedCollections?.[field.optionsCollection];
        if (rel && !rel.loading && !rel.error) {
          const validIds = new Set((rel.items || []).map((item) => item.id));
          if (!validIds.has(str)) {
            return `${field.label} must reference an existing album.`;
          }
        }
      } else if (Array.isArray(field.options) && !field.options.includes(str)) {
        return `${field.label} must be a valid option.`;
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
      if (str.startsWith('/')) {
        if (str[1] === '/' || str[1] === '\\') {
          return `${field.label} cannot start with // or /\\.`;
        }
      } else if (!str.startsWith('#')) {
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
    if (field.type === 'list' && Array.isArray(val)) {
      if (field.maxLength && val.length > field.maxLength) {
        return `${field.label} allows at most ${field.maxLength} items.`;
      }
      if (field.itemType === 'string' || !(field.itemFields || []).length) {
        const itemMax = field.itemMaxLength || 300;
        for (const entry of val) {
          const text = typeof entry === 'string' ? entry.trim() : '';
          if (!text) return `Entries in ${field.label} cannot be empty.`;
          if (text.length > itemMax) {
            return `Entries in ${field.label} must not exceed ${itemMax} characters.`;
          }
        }
      } else {
        for (const row of val) {
          for (const sf of field.itemFields || []) {
            const subText = String(row?.[sf.name] ?? '').trim();
            if (sf.required && !subText) {
              return `${sf.label || sf.name} in ${field.label} is required.`;
            }
            if (sf.maxLength && subText.length > sf.maxLength) {
              return `${sf.label || sf.name} in ${field.label} must not exceed ${sf.maxLength} characters.`;
            }
          }
        }
      }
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
