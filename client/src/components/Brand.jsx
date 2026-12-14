function Brand({ compact = false }) {
  return (
    <a className={`brand${compact ? ' brand--compact' : ''}`} href="#/" aria-label="Angul Wushu Association home">
      <img
        className="brand__crest"
        src="/images/association-crest.webp"
        alt=""
        width="48"
        height="48"
      />
      <span className="brand__words">
        <strong>ANGUL WUSHU ASSOCIATION</strong>
        <span>Angul, Odisha, India</span>
      </span>
    </a>
  )
}

export default Brand
