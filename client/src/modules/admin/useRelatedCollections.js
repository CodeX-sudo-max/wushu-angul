import { useCallback, useEffect, useState } from 'react';
import { api } from '../../services/api.js';

/**
 * Loads lookup collections (such as galleryAlbums) for admin select fields.
 */
export function useRelatedCollections(fields, mode) {
  const [relatedCollections, setRelatedCollections] = useState({});

  const sourcesKey = (fields || [])
    .map((f) => f.optionsCollection)
    .filter(Boolean)
    .join(',');

  const loadRelatedCollection = useCallback(async (colName) => {
    setRelatedCollections((prev) => ({
      ...prev,
      [colName]: { items: prev[colName]?.items || [], loading: true, error: '' },
    }));
    try {
      const res = await api.listCollection(colName);
      setRelatedCollections((prev) => ({
        ...prev,
        [colName]: { items: res.items || [], loading: false, error: '' },
      }));
    } catch (err) {
      setRelatedCollections((prev) => ({
        ...prev,
        [colName]: {
          items: prev[colName]?.items || [],
          loading: false,
          error: err.message || 'Could not load options.',
        },
      }));
    }
  }, []);

  useEffect(() => {
    if (!sourcesKey) return;
    sourcesKey.split(',').forEach((colName) => {
      loadRelatedCollection(colName);
    });
  }, [sourcesKey, mode, loadRelatedCollection]);

  return { relatedCollections, loadRelatedCollection };
}
