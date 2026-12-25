import { useEffect, useState } from 'react';
import GalleryCategories from './GalleryCategories.jsx';
import GalleryGrid from './GalleryGrid.jsx';
import GalleryLightbox from './GalleryLightbox.jsx';

function GalleryPage({ view = 'overview', theme, data }) {
  const albums = data?.collections?.galleryAlbums || [];
  const photos = data?.collections?.galleryPhotos || [];
  const videos = data?.collections?.galleryVideos || [];
  const allMedia = data?.collections?.galleryAllMedia || [];

  const [activeAlbumIdx, setActiveAlbumIdx] = useState(2);
  const [lightboxItem, setLightboxItem] = useState(null);
  const [selectedAlbumFilter, setSelectedAlbumFilter] = useState(null);

  useEffect(() => {
    function onKey(e) {
      if (e.key === 'Escape') setLightboxItem(null);
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  if (view === 'overview') {
    return <GalleryCategories theme={theme} />;
  }

  return (
    <>
      <GalleryGrid
        view={view}
        albums={albums}
        photos={photos}
        videos={videos}
        allMedia={allMedia}
        activeAlbumIdx={activeAlbumIdx}
        onChangeAlbumIdx={setActiveAlbumIdx}
        selectedAlbumFilter={selectedAlbumFilter}
        onSelectAlbumFilter={setSelectedAlbumFilter}
        onOpenLightbox={setLightboxItem}
      />
      <GalleryLightbox item={lightboxItem} onClose={() => setLightboxItem(null)} />
    </>
  );
}

export default GalleryPage;
