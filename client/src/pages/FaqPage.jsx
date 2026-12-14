import PageIntro from '../components/PageIntro.jsx'
import { faqs } from '../data/siteContent.js'

function FaqPage() {
  return (
    <>
      <PageIntro
        eyebrow="Frequently asked questions"
        title={<>A few things<br /><span>to know.</span></>}
        description="Quick guidance for athletes, parents and anyone discovering Wushu in Angul."
        image="/images/hero-training.webp"
        imageAlt="Wushu athlete practising a form"
      />
      <section className="section page-container faq-layout">
        <div className="faq-intro">
          <span className="eyebrow">Need a little more?</span>
          <h2>We’re here to help you find your next step.</h2>
          <a className="button" href="#/contact">Contact the association <span aria-hidden="true">↗</span></a>
        </div>
        <div className="faq-list">
          {faqs.map((faq, index) => (
            <details className="faq-item" key={faq.question} open={index === 0}>
              <summary><span>{faq.question}</span><span className="faq-item__toggle" aria-hidden="true">+</span></summary>
              <p>{faq.answer}</p>
            </details>
          ))}
        </div>
      </section>
    </>
  )
}

export default FaqPage
