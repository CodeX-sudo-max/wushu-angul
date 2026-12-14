function HomePage() {
  return (
    <section className="hero">
      <div className="hero__image" aria-hidden="true">
        <img
          className="hero__image-light"
          src="/images/home_screen_background_image_light_theme.png"
          alt=""
        />
        <img
          className="hero__image-dark"
          src="/images/home_screen_background_image_dark_theme.png"
          alt=""
        />
      </div>
      <div className="hero__shade" />
      <div className="hero__content page-container">
        <div className="hero__copy">
          <h1>From Angul to the World,<br />Rising Through <span>Wushu</span></h1>
          <div className="hero__message-card">
            <p className="hero__kicker">Empowering champions, honoring tradition</p>
            <p>
              Fostering athletic excellence, martial discipline, and cultural heritage
              across Angul District, Odisha. Cultivating champions from grassroots to
              international glory through Taolu and combat Sanda.
            </p>
          </div>
          <div className="hero__actions">
            <a className="button button--secondary" href="#/news">Explore News</a>
            <a className="button" href="#/events">Explore Events</a>
            <a className="button button--outline" href="#/dojos">Explore Dojos</a>
          </div>
        </div>
      </div>
    </section>
  )
}

export default HomePage
