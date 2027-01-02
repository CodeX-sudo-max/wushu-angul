import { useState } from 'react';
import Icon from '../../components/Icon.jsx';
import AchievementHighlights from './AchievementHighlights.jsx';
import AchievementList from './AchievementList.jsx';
import ChampionshipResults from './ChampionshipResults.jsx';

function AchievementsPage({ data }) {
  const spotlight = data?.singletons?.achievementSpotlight || {};
  const archive = data?.collections?.achievements || [];
  const medalsByLevel = data?.collections?.medalsByLevel || [];
  const vis = data?.settings?.sectionVisibility || {};

  const [levelFilter, setLevelFilter] = useState('all');
  const [expandedRows, setExpandedRows] = useState({});
  const [collapsedLevels, setCollapsedLevels] = useState({});

  const visibleArchive =
    levelFilter === 'all' ? archive : archive.filter((item) => item.level === levelFilter);

  const totalSpotlightMedals =
    Number(spotlight.goldCount || 0) +
    Number(spotlight.silverCount || 0) +
    Number(spotlight.bronzeCount || 0);

  const hasSpotlight = Boolean(
    spotlight.headline ||
    spotlight.eventTitle ||
    totalSpotlightMedals > 0 ||
    (spotlight.medalists || []).length > 0,
  );

  return (
    <div className="curtain-page">
      {/* Section 1: Hero with Fixed Background Parallax */}
      <section className="parallax-hero parallax-hero--tall section-border-bottom">
        <div className="parallax-hero-bg" aria-hidden="true">
          <img
            src="/images/achievements_page_background.webp"
            alt="Wushu athletes competing in an indoor arena"
            className="hero-bg-img"
            width={1920}
            height={1080}
          />
          <div className="about-hero-overlay" />
        </div>

        <div
          className="page-container section-py parallax-hero-content"
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            textAlign: 'center',
          }}
        >
          <div
            className="light-frost-card light-frost-card--light-only"
            style={{ maxWidth: 768, alignItems: 'center', gap: 14 }}
          >
            <span className="pill-badge">01 / WUSHU IN ANGUL • HONORING CHAMPIONS</span>
            <h1 className="t-display" style={{ textTransform: 'uppercase' }}>
              HARD WORK. DISCIPLINE.
              <br />
              <span className="text-highlight">VICTORY.</span>
            </h1>
            <p className="t-title-md" style={{ margin: 0, textTransform: 'uppercase' }}>
              CELEBRATING THE SPIRIT OF CHAMPIONS.
            </p>
            <p className="t-body-md text-muted" style={{ margin: 0, maxWidth: 640 }}>
              Every medal represents determination, dedication, and countless hours of practice.
              Exploring the achievements of Wushu athletes and celebrating milestones across Angul
              and Odisha.
            </p>
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                justifyContent: 'center',
                gap: 12,
                paddingTop: 6,
              }}
            >
              <a
                href="#/achievements"
                onClick={(e) => {
                  e.preventDefault();
                  document.getElementById('spotlight')?.scrollIntoView({ behavior: 'smooth' });
                }}
                className="btn btn--primary"
              >
                <span>Explore Achievements</span>
                <Icon name="arrow_forward" size={18} />
              </a>
              <a
                href="#/achievements"
                onClick={(e) => {
                  e.preventDefault();
                  document.getElementById('archive')?.scrollIntoView({ behavior: 'smooth' });
                }}
                className="btn btn--surface"
              >
                <span>Championship Results</span>
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Following Content Sections Slide Up Like a Curtain */}
      <div className="curtain-sections">
        {vis.achievementsSpotlight !== false && (
          <AchievementHighlights
            spotlight={spotlight}
            totalSpotlightMedals={totalSpotlightMedals}
            hasSpotlight={hasSpotlight}
          />
        )}

        {vis.achievementsMedalsByLevel !== false && (
          <ChampionshipResults
            archive={archive}
            medalsByLevel={medalsByLevel}
            collapsedLevels={collapsedLevels}
            onToggleLevel={(level, isCollapsed) =>
              setCollapsedLevels((prev) => ({ ...prev, [level]: !isCollapsed }))
            }
          />
        )}

        <AchievementList
          archive={archive}
          visibleArchive={visibleArchive}
          levelFilter={levelFilter}
          onSelectLevel={setLevelFilter}
          expandedRows={expandedRows}
          onToggleRow={(id, isOpen) => setExpandedRows((prev) => ({ ...prev, [id]: !isOpen }))}
        />
      </div>
    </div>
  );
}

export default AchievementsPage;
