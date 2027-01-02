import bcrypt from 'bcryptjs';
import { env } from '../config/env.js';
import { DEFAULT_ROLES } from '../config/permissions.js';
import { cleanString, isValidEmail } from '../middleware/validate.js';
import { getDemoSeedContent, getDemoUsers } from './demoSeed.js';

function buildUsersForEnvironment(options = {}, isProduction, loadDemo) {
  if (loadDemo || (!isProduction && options.includeTestUsers)) {
    const devPassword =
      options.defaultPassword || process.env.DEMO_DEFAULT_PASSWORD || 'Wushu@2026';
    const passwordHash = bcrypt.hashSync(devPassword, 10);
    return getDemoUsers(passwordHash);
  }

  const rawEmail =
    options.adminEmail !== undefined
      ? options.adminEmail
      : process.env.ADMIN_EMAIL || env.adminEmail;
  const rawPassword =
    options.adminPassword !== undefined
      ? options.adminPassword
      : process.env.ADMIN_PASSWORD || env.adminPassword;
  const adminEmail = cleanString(rawEmail, { maxLength: 160 }).toLowerCase();
  const adminPassword = typeof rawPassword === 'string' ? rawPassword : String(rawPassword ?? '');

  if (!adminEmail || !adminPassword.trim()) {
    if (options.allowEmptyUsersOnExistingDb) {
      return [];
    }
    throw new Error(
      isProduction
        ? 'ADMIN_EMAIL and ADMIN_PASSWORD are required in production and must not be empty.'
        : 'ADMIN_EMAIL and ADMIN_PASSWORD are required when the users collection is empty and SEED_DEMO_CONTENT is not enabled.',
    );
  }
  if (!isValidEmail(adminEmail)) {
    throw new Error('ADMIN_EMAIL must be a valid email address.');
  }

  return [
    {
      id: 'user-platform-admin',
      name: 'Platform Admin',
      email: adminEmail,
      roleId: 'role-platform-admin',
      roleIds: ['role-platform-admin'],
      passwordHash: bcrypt.hashSync(adminPassword, 10),
      isActive: true,
      mustChangePassword: false,
      passwordChangedAt: new Date(0).toISOString(),
    },
  ];
}

export function buildSeedData(options = {}) {
  const nodeEnv = options.nodeEnv !== undefined ? options.nodeEnv : process.env.NODE_ENV;
  const isProduction = nodeEnv === 'production';
  const seedDemoRaw =
    options.seedDemoContent !== undefined ? options.seedDemoContent : process.env.SEED_DEMO_CONTENT;
  const loadDemo =
    !isProduction && (seedDemoRaw === true || String(seedDemoRaw).toLowerCase() === 'true');
  const users = buildUsersForEnvironment(options, isProduction, loadDemo);

  const seed = {
    settings: {
      id: 'site-settings',
      siteName: 'ANGUL WUSHU ASSOCIATION',
      siteLocation: 'Angul, Odisha, India',
      crestUrl: '/images/association-crest.webp',
      faviconUrl: '/images/favicon.png',
      brandOrange: '#F96822',
      lightPrimary: '#C44400',
      darkPrimary: '#C44400',
      fontFamily: 'Poppins',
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
    users,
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
        {
          id: 'btn-1',
          label: 'Explore News',
          route: 'news',
          variant: 'primary',
          isVisible: true,
          order: 1,
        },
        {
          id: 'btn-2',
          label: 'Explore Events',
          route: 'events',
          variant: 'primary',
          isVisible: true,
          order: 2,
        },
        {
          id: 'btn-3',
          label: 'Explore Dojos',
          route: 'dojos',
          variant: 'primary',
          isVisible: true,
          order: 3,
        },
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
        {
          id: 'enq-opt-1',
          value: 'athlete-registration',
          label: 'Athlete Registration & Membership',
          isVisible: true,
        },
        {
          id: 'enq-opt-2',
          value: 'join-dojo',
          label: 'Join a Training Center / Dojo',
          isVisible: true,
        },
        {
          id: 'enq-opt-3',
          value: 'tournaments',
          label: 'Tournaments, Trials & Championships',
          isVisible: true,
        },
        {
          id: 'enq-opt-4',
          value: 'affiliate-dojo',
          label: 'Affiliate a New Dojo / Club',
          isVisible: true,
        },
        { id: 'enq-opt-5', value: 'feature-dojo', label: 'Get My Dojo Featured', isVisible: true },
        {
          id: 'enq-opt-6',
          value: 'belt-grading',
          label: 'Belt Grading & Certification',
          isVisible: true,
        },
        {
          id: 'enq-opt-7',
          value: 'coaching-seminars',
          label: 'Coaching & Referee Seminars',
          isVisible: true,
        },
        {
          id: 'enq-opt-8',
          value: 'school-programs',
          label: 'School / College Self-Defense Programs',
          isVisible: true,
        },
        {
          id: 'enq-opt-9',
          value: 'sponsorship-media',
          label: 'Sponsorship & Media Inquiries',
          isVisible: true,
        },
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
