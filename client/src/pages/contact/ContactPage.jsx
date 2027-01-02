import ContactDetailsCard from './ContactDetailsCard.jsx';
import ContactEnquiryForm from './ContactEnquiryForm.jsx';

function ContactPage({ data }) {
  const details = data?.singletons?.contactDetails || {};
  const enquiryOptions = data?.collections?.enquiryOptions || [];

  return (
    <section
      className="page-container page-container--narrow-5xl section-py"
      style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 40 }}
    >
      <div
        style={{
          textAlign: 'center',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 10,
        }}
      >
        <span className="pill-badge">01 / CONTACT</span>
        <h1 className="t-display" style={{ textTransform: 'uppercase' }}>
          CONTACT US
        </h1>
        <p className="t-body-md text-muted" style={{ margin: 0, maxWidth: 560 }}>
          Get in touch with Wushu Association of Angul for athlete registration, competitions, and
          training.
        </p>
      </div>

      <div className="grid-2" style={{ gap: 32, alignItems: 'stretch' }}>
        <ContactDetailsCard details={details} />
        <ContactEnquiryForm enquiryOptions={enquiryOptions} />
      </div>
    </section>
  );
}

export default ContactPage;
