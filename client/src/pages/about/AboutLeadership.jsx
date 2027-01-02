import Icon from '../../components/Icon.jsx';

function MemberCard({ member }) {
  return (
    <article className="org-card">
      <div className="avatar-circle">
        {member.photo ? (
          <img
            src={member.photo}
            alt={member.name}
            width={48}
            height={48}
            loading="lazy"
            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
          />
        ) : (
          <Icon name="person" size={24} />
        )}
      </div>
      <div>
        <span className="t-label-sm text-highlight" style={{ textTransform: 'uppercase' }}>
          {member.designation}
        </span>
        <h3 className="t-title-md">{member.name}</h3>
        <p className="t-body-md text-muted" style={{ margin: '4px 0 0' }}>
          {member.bio}
        </p>
      </div>
    </article>
  );
}

/**
 * Multi-tier leadership org chart ("Meet the Association").
 */
function AboutLeadership({ members, tier1, tier2, tier3 }) {
  return (
    <section className="section-border-top" style={{ position: 'relative', overflow: 'hidden' }}>
      <img
        src="/images/about_us_light_theme_leadership_section_background_image.webp"
        alt=""
        className="hero-bg-img"
        width={1500}
        height={844}
        loading="lazy"
      />
      <div className="about-hero-overlay" aria-hidden="true" />

      <div className="page-container section-py" style={{ position: 'relative', zIndex: 10 }}>
        <div className="bg-photo-copy" style={{ marginBottom: 40 }}>
          <span className="t-label-sm text-highlight" style={{ textTransform: 'uppercase' }}>
            05 / LEADERSHIP
          </span>
          <h2 className="t-headline-lg" style={{ marginTop: 6 }}>
            Meet the <span className="text-highlight">Association.</span>
          </h2>
          <p className="t-body-md" style={{ margin: '6px 0 0' }}>
            The dedicated team working together to promote and develop Wushu across Angul
          </p>
        </div>

        {members.length === 0 ? (
          <div className="org-card" style={{ justifyContent: 'center' }}>
            <p className="t-body-md text-muted" style={{ margin: 0 }}>
              Office-bearer and committee profiles will be published here once confirmed by the
              association.
            </p>
          </div>
        ) : (
          <div className="org-chart">
            {tier1.length > 0 && (
              <div className="org-tier-1">
                {tier1.map((member) => (
                  <MemberCard key={member.id} member={member} />
                ))}
              </div>
            )}

            {tier2.length > 0 && (
              <>
                <div className="org-connector org-connector--2" aria-hidden="true">
                  <div className="org-stem" />
                  <div className="org-bar" />
                  <div className="org-branches">
                    <div className="org-stem" />
                    <div className="org-stem" />
                  </div>
                </div>
                <div className="org-tier-2">
                  {tier2.map((member) => (
                    <MemberCard key={member.id} member={member} />
                  ))}
                </div>
              </>
            )}

            {tier3.length > 0 && (
              <>
                <div className="org-connector org-connector--3" aria-hidden="true">
                  <div className="org-stem" />
                  <div className="org-bar" />
                  <div className="org-branches">
                    <div className="org-stem" />
                    <div className="org-stem" />
                    <div className="org-stem" />
                  </div>
                </div>
                <div className="org-tier-3">
                  {tier3.map((member) => (
                    <MemberCard key={member.id} member={member} />
                  ))}
                </div>
              </>
            )}
          </div>
        )}
      </div>
    </section>
  );
}

export default AboutLeadership;
