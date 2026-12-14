import PageIntro from '../components/PageIntro.jsx'
import { faqs } from '../data/siteContent.js'

function FaqPage() {
  return (
    <>
      <PageIntro
        eyebrow="Angul Wushu Association"
        title="Frequently Asked Questions"
        description="Find answers to common questions about Wushu, training and the association."
      />
      <section className="section page-container faq-layout">
        <div className="faq-intro">
          <span className="eyebrow">Submit your question</span>
          <h2>Need more information?</h2>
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
