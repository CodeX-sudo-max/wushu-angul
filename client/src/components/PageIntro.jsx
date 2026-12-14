function PageIntro({ eyebrow, title, description }) {
  return (
    <section className="page-intro">
      <div className="page-intro__image" aria-hidden="true">
        <img
          className="page-intro__image-light"
          src="/images/home_screen_background_image_light_theme.png"
          alt=""
        />
        <img
          className="page-intro__image-dark"
          src="/images/home_screen_background_image_dark_theme.png"
          alt=""
        />
      </div>
      <div className="page-intro__shade" />
      <div className="page-intro__content">
        <span className="eyebrow">{eyebrow}</span>
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
    </section>
  )
}

export default PageIntro
