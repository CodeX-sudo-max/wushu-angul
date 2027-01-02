import { useEffect, useRef, useState } from 'react';
import AboutHero from './AboutHero.jsx';
import AboutHistory from './AboutHistory.jsx';
import AboutLeadership from './AboutLeadership.jsx';
import { AboutCommunitySection, AboutMissionFooter } from './AboutMission.jsx';

function AboutPage({ data }) {
  const [timelineExpanded, setTimelineExpanded] = useState(false);
  const [timelineProgress, setTimelineProgress] = useState(40);
  const [testimonialOffset, setTestimonialOffset] = useState(0);
  const timelineRef = useRef(null);

  const hero = data?.singletons?.aboutHero || {};
  const community = data?.singletons?.aboutCommunity || {};
  const milestones = data?.collections?.historyMilestones || [];
  const members = data?.collections?.leadershipMembers || [];
  const testimonials = data?.collections?.testimonials || [];
  const affiliations = data?.collections?.affiliations || [];
  const vis = data?.settings?.sectionVisibility || {};

  const tier1 = members.filter((m) => m.tier === 'Tier 1');
  const tier2 = members.filter((m) => m.tier === 'Tier 2');
  const tier3 = members.filter((m) => m.tier === 'Tier 3');

  const initialMilestones = milestones.slice(0, 2);
  const extraMilestones = milestones.slice(2);

  useEffect(() => {
    function onScroll() {
      const el = timelineRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const trigger = window.innerHeight * 0.65;
      const pct = Math.min(
        100,
        Math.max(15, Math.round(((trigger - rect.top) / Math.max(1, rect.height - 64)) * 100)),
      );
      setTimelineProgress(pct);
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    onScroll();
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [timelineExpanded]);

  const rotatedTestimonials =
    testimonials.length > 0
      ? testimonials
          .map((_, idx) => testimonials[(idx + testimonialOffset) % testimonials.length])
          .slice(0, 3)
      : [];

  return (
    <div className="curtain-page">
      <AboutHero hero={hero} vis={vis} />

      <div className="curtain-sections">
        {vis.aboutCommunity !== false && <AboutCommunitySection community={community} />}

        {vis.aboutHistory !== false && (
          <AboutHistory
            timelineRef={timelineRef}
            timelineProgress={timelineProgress}
            milestones={milestones}
            initialMilestones={initialMilestones}
            extraMilestones={extraMilestones}
            timelineExpanded={timelineExpanded}
            onToggleTimeline={() => setTimelineExpanded((v) => !v)}
          />
        )}

        {vis.aboutLeadership !== false && (
          <AboutLeadership members={members} tier1={tier1} tier2={tier2} tier3={tier3} />
        )}

        <AboutMissionFooter
          vis={vis}
          testimonials={testimonials}
          rotatedTestimonials={rotatedTestimonials}
          onPrevTestimonial={() =>
            setTestimonialOffset((prev) =>
              testimonials.length ? (prev - 1 + testimonials.length) % testimonials.length : 0,
            )
          }
          onNextTestimonial={() =>
            setTestimonialOffset((prev) =>
              testimonials.length ? (prev + 1) % testimonials.length : 0,
            )
          }
          affiliations={affiliations}
        />
      </div>
    </div>
  );
}

export default AboutPage;
