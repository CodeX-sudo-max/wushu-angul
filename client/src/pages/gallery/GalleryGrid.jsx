import Icon from '../../components/Icon.jsx';
import { GalleryAlbumsView, MediaThumbnailCard } from './GalleryAlbumsView.jsx';

/**
 * Renders either the albums coverflow carousel + album items or a photo/video media grid.
 */
function GalleryGrid({
  view,
  albums,
  photos,
  videos,
  allMedia,
  activeAlbumIdx,
  onChangeAlbumIdx,
  selectedAlbumFilter,
  onSelectAlbumFilter,
  onOpenLightbox,
}) {
  if (view === 'albums') {
    return (
      <GalleryAlbumsView
        albums={albums}
        photos={photos}
        videos={videos}
        activeAlbumIdx={activeAlbumIdx}
        onChangeAlbumIdx={onChangeAlbumIdx}
        selectedAlbumFilter={selectedAlbumFilter}
        onSelectAlbumFilter={onSelectAlbumFilter}
        onOpenLightbox={onOpenLightbox}
      />
    );
  }

  const gridItems =
    view === 'photos'
      ? photos.map((p) => ({ ...p, kind: 'photo' }))
      : view === 'videos'
        ? videos.map((v) => ({ ...v, image: v.thumbnail, kind: 'video' }))
        : allMedia;

  const headingTitle = view === 'photos' ? 'PHOTOS' : view === 'videos' ? 'VIDEOS' : 'ALL';

  return (
    <section className="page-container section-py" style={{ flex: 1 }}>
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 16,
          marginBottom: 32,
        }}
      >
        <h1 className="t-headline-lg" style={{ textTransform: 'uppercase' }}>
          {headingTitle}
        </h1>
        <a href="#/gallery" className="btn btn--surface btn--sm">
          <Icon name="arrow_back" size={16} />
          <span>Back to Gallery</span>
        </a>
      </div>

      {gridItems.length === 0 ? (
        <div className="surface-card" style={{ textAlign: 'center', padding: 32 }}>
          <p className="t-body-md text-muted" style={{ margin: 0 }}>
            {view === 'photos'
              ? 'No gallery photos have been added yet.'
              : view === 'videos'
                ? 'No gallery videos have been added yet.'
                : 'No gallery media items have been added yet.'}
          </p>
        </div>
      ) : (
        <div className="grid-3">
          {gridItems.map((item) => (
            <MediaThumbnailCard key={item.id} item={item} onSelect={onOpenLightbox} />
          ))}
        </div>
      )}
    </section>
  );
}

export default GalleryGrid;
