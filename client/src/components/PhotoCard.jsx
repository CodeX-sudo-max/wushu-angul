function PhotoCard({ image, imageAlt, eyebrow, title, description, href, className = '' }) {
  const content = (
    <>
      <div className="photo-card__image">
        <img src={image} alt={imageAlt} loading="lazy" />
      </div>
      <div className="photo-card__body">
        {eyebrow && <span className="eyebrow">{eyebrow}</span>}
        <h3>{title}</h3>
        {description && <p>{description}</p>}
        {href && <span className="text-link">Explore <span aria-hidden="true">→</span></span>}
      </div>
    </>
  )

  return href ? (
    <a className={`photo-card ${className}`} href={href}>{content}</a>
  ) : (
    <article className={`photo-card ${className}`}>{content}</article>
  )
}

export default PhotoCard
