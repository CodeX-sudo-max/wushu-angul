import bcrypt from 'bcryptjs';
import { DEFAULT_ROLES } from '../config/permissions.js';
import { getDemoSeedContent } from './demoSeed.js';

export function buildSeedData(options = {}) {
  const passwordHash = bcrypt.hashSync(options.defaultPassword || 'Wushu@2026', 10);
  const nodeEnv = options.nodeEnv !== undefined ? options.nodeEnv : process.env.NODE_ENV;
  const seedDemoRaw =
    options.seedDemoContent !== undefined
      ? options.seedDemoContent
      : process.env.SEED_DEMO_CONTENT;
  const loadDemo =
    nodeEnv !== 'production' && (seedDemoRaw === true || String(seedDemoRaw).toLowerCase() === 'true');

  const seed = {
    settings: {
      id: 'site-settings',
      siteName: 'ANGUL WUSHU ASSOCIATION',
      siteLocation: 'Angul, Odisha, India',
      crestUrl: '/images/association-crest.webp',
      brandOrange: '#F96822',
      lightPrimary: '#C44400',
      darkPrimary: '#C44400',
      defaultTheme: 'dark',
      announcementsPreviewCount: 5,
      faqsPreviewCount: 6,
      maxUploadMb: 5,
      auditRetentionDays: 365,
      sectionVisibility: {
        homeActionButtons: true,
        aboutStats: true,
        aboutCommunity: true,
        aboutHistory: true,
        aboutLeadership: true,
        aboutTestimonials: true,
        aboutAffiliations: true,
        newsMediaCoverage: true,
        eventsSpotlight: true,
        achievementsSpotlight: true,
        achievementsMedalsByLevel: true,
        dojosCoaches: true,
        dojosWhyTrain: true,
        dojosOwnerForm: true,
        footerNewsletter: true,
      },
      navbarItems: [
        { route: 'home', label: 'Home', location: 'primary' },
        { route: 'about', label: 'About Us', location: 'primary' },
        { route: 'news', label: 'News', location: 'primary' },
        { route: 'events', label: 'Events', location: 'primary' },
        { route: 'gallery', label: 'Gallery', location: 'primary' },
        { route: 'dojos', label: 'Explore Dojos', location: 'primary' },
        { route: 'achievements', label: 'Achievements', location: 'more' },
        { route: 'faq', label: 'FAQ', location: 'more' },
        { route: 'contact', label: 'Contact Us', location: 'more' },
      ],
    },
    roles: DEFAULT_ROLES.map((r) => ({ ...r, permissions: [...r.permissions] })),
    users: [
      {
        id: 'user-platform-admin',
        name: 'Platform Admin',
        email: 'platform@angulwushu.org',
        roleId: 'role-platform-admin',
        passwordHash,
        isActive: true,
        passwordChangedAt: new Date(0).toISOString(),
      },
      {
        id: 'user-assoc-admin',
        name: 'Association Admin',
        email: 'admin@angulwushu.org',
        roleId: 'role-association-admin',
        passwordHash,
        isActive: true,
        passwordChangedAt: new Date(0).toISOString(),
      },
      {
        id: 'user-media-volunteer',
        name: 'Media Volunteer',
        email: 'media@angulwushu.org',
        roleId: 'role-media-volunteer',
        passwordHash,
        isActive: true,
        passwordChangedAt: new Date(0).toISOString(),
      },
      {
        id: 'user-coach',
        name: 'Coach Account',
        email: 'coach@angulwushu.org',
        roleId: 'role-coach',
        passwordHash,
        isActive: true,
        passwordChangedAt: new Date(0).toISOString(),
      },
      {
        id: 'user-office-helper',
        name: 'Office Helper',
        email: 'office@angulwushu.org',
        roleId: 'role-office-helper',
        passwordHash,
        isActive: true,
        passwordChangedAt: new Date(0).toISOString(),
      },
    ],
    singletons: {
      homeHero: {
        headingLine1: '',
        headingLine2Prefix: '',
        headingHighlight: '',
        tagline: '',
        description: '',
        darkBgImage: '',
        lightBgImage: '',
      },
      aboutHero: {
        badge: '',
        headingLine1: '',
        headingLine2: '',
        headingHighlightPrefix: '',
        headingHighlight: '',
        paragraph1: '',
        paragraph2: '',
        heroBgImage: '',
        featurePhoto: '',
        featureCaption: '',
        stats: [],
      },
      aboutCommunity: {
        caption: '',
        heading: '',
        paragraph1: '',
        paragraph2: '',
        image: '',
        pillars: [],
      },
      achievementSpotlight: {
        sectionTag: '',
        headline: '',
        eventTitle: '',
        eventDates: '',
        venue: '',
        organisedBy: '',
        contingent: '',
        goldCount: 0,
        silverCount: 0,
        bronzeCount: 0,
        medalists: [],
        photo: '',
        photoCaption: '',
      },
      contactDetails: {
        officeAddress: '',
        email: '',
        phone: '',
        district: '',
        officeHours: '',
        mapsLink: '',
        mapEmbedUrl: '',
      },
      footer: {
        affiliationSubtitle: '',
        copyrightLine: '',
        recognitionLine: '',
        facebookUrl: '',
        xUrl: '',
        instagramUrl: '',
        youtubeUrl: '',
      },
    },
    collections: {
      homeButtons: [
        { id: 'btn-1', label: 'Explore News', route: 'news', variant: 'secondary', isVisible: true, order: 1 },
        { id: 'btn-2', label: 'Explore Events', route: 'events', variant: 'primary', isVisible: true, order: 2 },
        { id: 'btn-3', label: 'Explore Dojos', route: 'dojos', variant: 'secondary', isVisible: true, order: 3 },
      ],
      historyMilestones: [],
      leadershipMembers: [],
      testimonials: [],
      affiliations: [],
      announcements: [],
      mediaCoverage: [],
      events: [],
      galleryAlbums: [],
      galleryPhotos: [],
      galleryVideos: [],
      achievements: [],
      dojos: [],
      coaches: [],
      whyTrainPillars: [],
      faqs: [],
      enquiryOptions: [
        { id: 'enq-opt-1', value: 'athlete-registration', label: 'Athlete Registration & Membership', isVisible: true },
        { id: 'enq-opt-2', value: 'join-dojo', label: 'Join a Training Center / Dojo', isVisible: true },
        { id: 'enq-opt-3', value: 'tournaments', label: 'Tournaments, Trials & Championships', isVisible: true },
        { id: 'enq-opt-4', value: 'affiliate-dojo', label: 'Affiliate a New Dojo / Club', isVisible: true },
        { id: 'enq-opt-5', value: 'feature-dojo', label: 'Get My Dojo Featured', isVisible: true },
        { id: 'enq-opt-6', value: 'belt-grading', label: 'Belt Grading & Certification', isVisible: true },
        { id: 'enq-opt-7', value: 'coaching-seminars', label: 'Coaching & Referee Seminars', isVisible: true },
        { id: 'enq-opt-8', value: 'school-programs', label: 'School / College Self-Defense Programs', isVisible: true },
        { id: 'enq-opt-9', value: 'sponsorship-media', label: 'Sponsorship & Media Inquiries', isVisible: true },
        { id: 'enq-opt-10', value: 'general', label: 'General Inquiry & Support', isVisible: true },
      ],
      messages: [],
      newsletterSubscribers: [],
    },
    auditLogs: [],
  };

  if (loadDemo) {
    const demo = getDemoSeedContent();
    seed.singletons = { ...seed.singletons, ...demo.singletons };
    seed.collections = { ...seed.collections, ...demo.collections };
  }

  return seed;
}
