function PageIntro({ eyebrow, title, description, image, imageAlt }) {
  return (
    <section className="page-intro">
      <div className="page-intro__content">
        <span className="eyebrow">{eyebrow}</span>
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
      {image && (
        <div className="page-intro__image">
          <img src={image} alt={imageAlt} />
        </div>
      )}
    </section>
  )
}

export default PageIntro
