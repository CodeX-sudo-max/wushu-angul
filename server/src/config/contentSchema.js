export const EVENT_TYPES = [
  'Tournament',
  'Selection Trials',
  'Seminars',
  'Workshop',
  'Other',
];

export const SINGLETON_SCHEMAS = [
  {
    key: 'homeHero',
    label: 'Home — Hero Section',
    pageGroup: 'Home',
    prefix: 'home',
    viewPerm: 'home.view',
    editPerm: 'home.edit',
    description:
      'Controls the main hero headline, tagline, welcome paragraph, and light/dark hero backgrounds.',
    fields: [
      { name: 'headingLine1', label: 'Main Heading Line 1', type: 'text', required: false, maxLength: 80 },
      { name: 'headingLine2Prefix', label: 'Heading Line 2 Prefix', type: 'text', required: false, maxLength: 60 },
      { name: 'headingHighlight', label: 'Highlighted Word', type: 'text', required: false, maxLength: 40 },
      { name: 'tagline', label: 'Subtitle / Tagline', type: 'text', required: false, maxLength: 140 },
      { name: 'description', label: 'Welcome Description', type: 'textarea', required: false, maxLength: 500 },
      { name: 'darkBgImage', label: 'Hero Background (Dark Theme)', type: 'upload', uploadKind: 'image', required: false, maxLength: 400 },
      { name: 'lightBgImage', label: 'Hero Background (Light Theme)', type: 'upload', uploadKind: 'image', required: false, maxLength: 400 },
      { name: 'bgAlt', label: 'Hero Background Alt Text', type: 'text', required: false, maxLength: 160 },
    ],
  },
  {
    key: 'aboutHero',
    label: 'About Us — Hero Section',
    pageGroup: 'About Us',
    prefix: 'about',
    viewPerm: 'about.view',
    editPerm: 'about.edit',
    description:
      'About page hero copy and feature image. Dojo, Coach, and Championship counts update automatically from CMS records.',
    fields: [
      { name: 'badge', label: 'Top Badge', type: 'text', required: false, maxLength: 80 },
      { name: 'headingLine1', label: 'Heading Line 1', type: 'text', required: false, maxLength: 80 },
      { name: 'headingLine2', label: 'Heading Line 2', type: 'text', required: false, maxLength: 80 },
      { name: 'headingHighlightPrefix', label: 'Highlighted Prefix (e.g. AND)', type: 'text', required: false, maxLength: 40 },
      { name: 'headingHighlight', label: 'Highlighted Word', type: 'text', required: false, maxLength: 50 },
      { name: 'paragraph1', label: 'Intro Paragraph 1', type: 'textarea', required: false, maxLength: 700 },
      { name: 'paragraph2', label: 'Intro Paragraph 2', type: 'textarea', required: false, maxLength: 700 },
      { name: 'heroBgImage', label: 'About Hero Background', type: 'upload', uploadKind: 'image', required: false, maxLength: 400 },
      { name: 'featurePhoto', label: 'Feature Photo 01', type: 'upload', uploadKind: 'image', required: false, maxLength: 400 },
      { name: 'featureCaption', label: 'Feature Photo Caption', type: 'text', required: false, maxLength: 120 },
      { name: 'featureAlt', label: 'Feature Photo Alt Text', type: 'text', required: false, maxLength: 160 },
    ],
  },
  {
    key: 'aboutCommunity',
    label: 'About Us — Community Section',
    pageGroup: 'About Us',
    prefix: 'about',
    viewPerm: 'about.view',
    editPerm: 'about.edit',
    fields: [
      { name: 'caption', label: 'Section Caption', type: 'text', required: false, maxLength: 80 },
      { name: 'heading', label: 'Section Heading', type: 'text', required: false, maxLength: 100 },
      { name: 'paragraph1', label: 'Paragraph 1', type: 'textarea', required: false, maxLength: 700 },
      { name: 'paragraph2', label: 'Paragraph 2', type: 'textarea', required: false, maxLength: 700 },
      { name: 'image', label: 'Community Photo', type: 'upload', uploadKind: 'image', required: false, maxLength: 400 },
      { name: 'imageAlt', label: 'Community Photo Alt Text', type: 'text', required: false, maxLength: 160 },
      {
        name: 'pillars',
        label: 'Community Pillars',
        type: 'list',
        required: false,
        maxLength: 12,
        itemFields: [
          { name: 'title', label: 'Pillar Title', type: 'text', required: false, maxLength: 60 },
          { name: 'description', label: 'Pillar Description', type: 'text', required: false, maxLength: 180 },
        ],
      },
    ],
  },
  {
    key: 'achievementSpotlight',
    label: 'Achievements — Spotlight',
    pageGroup: 'Achievements',
    prefix: 'spotlight',
    viewPerm: 'spotlight.view',
    editPerm: 'spotlight.edit',
    fields: [
      { name: 'sectionTag', label: 'Section Eyebrow / Tag', type: 'text', required: false, maxLength: 80 },
      { name: 'headline', label: 'Spotlight Headline', type: 'text', required: false, maxLength: 120 },
      { name: 'eventTitle', label: 'Event Title', type: 'text', required: false, maxLength: 140 },
      { name: 'eventDates', label: 'Event Dates', type: 'text', required: false, maxLength: 80 },
      { name: 'venue', label: 'Venue', type: 'text', required: false, maxLength: 140 },
      { name: 'organisedBy', label: 'Organised By', type: 'text', required: false, maxLength: 140 },
      { name: 'contingent', label: 'Contingent Summary', type: 'text', required: false, maxLength: 160 },
      { name: 'goldCount', label: 'Gold Medals', type: 'number', required: false, min: 0, max: 1000, maxLength: 10 },
      { name: 'silverCount', label: 'Silver Medals', type: 'number', required: false, min: 0, max: 1000, maxLength: 10 },
      { name: 'bronzeCount', label: 'Bronze Medals', type: 'number', required: false, min: 0, max: 1000, maxLength: 10 },
      { name: 'photo', label: 'Spotlight Photo', type: 'upload', uploadKind: 'image', required: false, maxLength: 400 },
      { name: 'photoCaption', label: 'Spotlight Photo Caption', type: 'text', required: false, maxLength: 140 },
      { name: 'photoAlt', label: 'Spotlight Photo Alt Text', type: 'text', required: false, maxLength: 160 },
      {
        name: 'medalists',
        label: 'Highlighted Medalists',
        type: 'list',
        required: false,
        maxLength: 30,
        itemFields: [
          { name: 'name', label: 'Athlete Name', type: 'text', required: false, maxLength: 80 },
          { name: 'medal', label: 'Medal (Gold / Silver / Bronze)', type: 'text', required: false, maxLength: 30 },
          { name: 'event', label: 'Category / Event', type: 'text', required: false, maxLength: 80 },
        ],
      },
    ],
  },
  {
    key: 'contactDetails',
    label: 'Contact Us — Office & Map (Shared with Footer)',
    pageGroup: 'Contact Us',
    prefix: 'contact',
    viewPerm: 'contact.view',
    editPerm: 'contact.edit',
    description:
      'Single source of truth for office contact information used by both Contact Us and the global Footer.',
    fields: [
      { name: 'officeAddress', label: 'Office Address', type: 'textarea', required: false, maxLength: 400 },
      { name: 'email', label: 'Email Address', type: 'text', format: 'email', required: false, maxLength: 140 },
      { name: 'phone', label: 'Phone Number', type: 'text', required: false, maxLength: 40 },
      { name: 'district', label: 'District', type: 'text', required: false, maxLength: 80 },
      { name: 'officeHours', label: 'Office Hours', type: 'text', required: false, maxLength: 120 },
      { name: 'mapsLink', label: 'Google Maps Link (https://)', type: 'text', format: 'url', required: false, maxLength: 400 },
      { name: 'mapEmbedUrl', label: 'Google Maps Embed URL (optional)', type: 'text', format: 'url', required: false, maxLength: 500 },
    ],
  },
  {
    key: 'footer',
    label: 'Global — Footer Copy & Social Links',
    pageGroup: 'Global',
    prefix: 'footer',
    viewPerm: 'footer.view',
    editPerm: 'footer.edit',
    fields: [
      { name: 'affiliationSubtitle', label: 'Affiliation Subtitle', type: 'text', required: false, maxLength: 140 },
      { name: 'copyrightLine', label: 'Copyright Line', type: 'text', required: false, maxLength: 140 },
      { name: 'recognitionLine', label: 'Recognition Line', type: 'textarea', required: false, maxLength: 300 },
      { name: 'facebookUrl', label: 'Facebook URL (https://)', type: 'text', format: 'url', required: false, maxLength: 300 },
      { name: 'xUrl', label: 'X (Twitter) URL (https://)', type: 'text', format: 'url', required: false, maxLength: 300 },
      { name: 'instagramUrl', label: 'Instagram URL (https://)', type: 'text', format: 'url', required: false, maxLength: 300 },
      { name: 'youtubeUrl', label: 'YouTube URL (https://)', type: 'text', format: 'url', required: false, maxLength: 300 },
    ],
  },
];

export const COLLECTION_SCHEMAS = [
  {
    name: 'homeButtons',
    label: 'Home — Action Buttons',
    pageGroup: 'Home',
    prefix: 'buttons',
    titleField: 'label',
    fields: [
      { name: 'label', label: 'Button Label', type: 'text', required: true, maxLength: 40 },
      { name: 'route', label: 'Target Route (e.g. news, events, dojos)', type: 'text', required: true, maxLength: 40 },
      { name: 'variant', label: 'Style', type: 'select', options: ['primary', 'secondary'], required: false, maxLength: 20 },
      { name: 'order', label: 'Display Order', type: 'number', required: false, min: 1, max: 999, maxLength: 10 },
    ],
  },
  {
    name: 'historyMilestones',
    label: 'About — History Timeline',
    pageGroup: 'About Us',
    prefix: 'history',
    titleField: 'title',
    fields: [
      { name: 'period', label: 'Year / Period', type: 'text', required: true, maxLength: 40 },
      { name: 'title', label: 'Milestone Title', type: 'text', required: true, maxLength: 120 },
      { name: 'subLabel', label: 'Sub-label', type: 'text', required: false, maxLength: 80 },
      { name: 'details', label: 'Details', type: 'textarea', required: true, maxLength: 1000 },
      { name: 'order', label: 'Display Order', type: 'number', required: false, min: 1, max: 999, maxLength: 10 },
    ],
  },
  {
    name: 'leadershipMembers',
    label: 'About — Leadership Org Chart',
    pageGroup: 'About Us',
    prefix: 'members',
    titleField: 'name',
    filterField: 'tier',
    filterLabel: 'All Tiers',
    filterOptions: ['Tier 1', 'Tier 2', 'Tier 3'],
    fields: [
      { name: 'name', label: 'Member Name', type: 'text', required: true, maxLength: 100 },
      { name: 'designation', label: 'Designation', type: 'text', required: true, maxLength: 100 },
      { name: 'tier', label: 'Org Chart Tier', type: 'select', options: ['Tier 1', 'Tier 2', 'Tier 3'], required: true, maxLength: 20 },
      { name: 'bio', label: 'Short Bio', type: 'textarea', required: false, maxLength: 400 },
      { name: 'photo', label: 'Photo', type: 'upload', uploadKind: 'image', required: false, maxLength: 400 },
      { name: 'photoAlt', label: 'Photo Alt Text', type: 'text', required: false, maxLength: 160 },
      { name: 'order', label: 'Display Order', type: 'number', required: false, min: 1, max: 999, maxLength: 10 },
    ],
  },
  {
    name: 'testimonials',
    label: 'About — Testimonials',
    pageGroup: 'About Us',
    prefix: 'testimonials',
    titleField: 'author',
    fields: [
      { name: 'author', label: 'Person Name', type: 'text', required: true, maxLength: 100 },
      { name: 'role', label: 'Role / Relation', type: 'text', required: true, maxLength: 100 },
      { name: 'rating', label: 'Star Rating (1-5)', type: 'number', required: false, min: 1, max: 5, maxLength: 5 },
      { name: 'quote', label: 'Quote', type: 'textarea', required: true, maxLength: 600 },
    ],
  },
  {
    name: 'affiliations',
    label: 'About — Affiliations',
    pageGroup: 'About Us',
    prefix: 'affiliations',
    titleField: 'name',
    fields: [
      { name: 'name', label: 'Organisation Name', type: 'text', required: true, maxLength: 140 },
      { name: 'logo', label: 'Logo Image', type: 'upload', uploadKind: 'image', required: false, maxLength: 400 },
      { name: 'logoAlt', label: 'Logo Alt Text', type: 'text', required: false, maxLength: 160 },
      { name: 'website', label: 'Website Link (https://)', type: 'text', format: 'url', required: false, maxLength: 300 },
    ],
  },
  {
    name: 'announcements',
    label: 'News — Announcements',
    pageGroup: 'News',
    prefix: 'announcements',
    titleField: 'title',
    fields: [
      { name: 'title', label: 'Announcement Title', type: 'text', required: true, maxLength: 160 },
      { name: 'date', label: 'Publish Date (YYYY-MM-DD)', type: 'date', required: true, maxLength: 20 },
      { name: 'description', label: 'Description', type: 'textarea', required: false, maxLength: 1000 },
      { name: 'circularUrl', label: 'Circular PDF / Link', type: 'upload', uploadKind: 'document', required: false, maxLength: 400 },
    ],
  },
  {
    name: 'mediaCoverage',
    label: 'News — Media Coverage',
    pageGroup: 'News',
    prefix: 'media',
    titleField: 'title',
    filterField: 'mediaType',
    filterLabel: 'All Media Types',
    filterOptions: ['TV News', 'Newspaper', 'YouTube', 'Online'],
    fields: [
      { name: 'title', label: 'Headline / Title', type: 'text', required: true, maxLength: 160 },
      { name: 'mediaType', label: 'Media Type', type: 'select', options: ['TV News', 'Newspaper', 'YouTube', 'Online'], required: false, maxLength: 30 },
      { name: 'outlet', label: 'Media Outlet', type: 'text', required: true, maxLength: 80 },
      { name: 'label', label: 'Badge Label (e.g. TV NEWS • OTV)', type: 'text', required: false, maxLength: 80 },
      { name: 'date', label: 'Publish Date', type: 'date', required: false, maxLength: 20 },
      { name: 'thumbnail', label: 'Thumbnail Image', type: 'upload', uploadKind: 'image', required: false, maxLength: 400 },
      { name: 'thumbnailAlt', label: 'Thumbnail Alt Text', type: 'text', required: false, maxLength: 160 },
      { name: 'externalUrl', label: 'External Article / Video URL (https://)', type: 'text', format: 'url', required: false, maxLength: 400 },
      { name: 'actionLabel', label: 'Link Button Label (e.g. Watch Video)', type: 'text', required: false, maxLength: 40 },
      { name: 'isVideo', label: 'Video Coverage Indicator', type: 'boolean', checkboxLabel: 'Show play icon overlay on thumbnail', required: false, maxLength: null },
    ],
  },
  {
    name: 'events',
    label: 'Events & Calendar',
    pageGroup: 'Events',
    prefix: 'events',
    titleField: 'title',
    filterField: 'type',
    filterLabel: 'All Event Types',
    filterOptions: EVENT_TYPES,
    fields: [
      { name: 'title', label: 'Event Name', type: 'text', required: true, maxLength: 140 },
      { name: 'type', label: 'Event Type', type: 'select', options: EVENT_TYPES, required: false, maxLength: 40 },
      { name: 'iso', label: 'Event Date (YYYY-MM-DD)', type: 'date', required: true, maxLength: 20 },
      { name: 'dateLabel', label: 'Display Date Label (e.g. 14 FEB 2027)', type: 'text', required: false, maxLength: 40 },
      { name: 'venue', label: 'Venue', type: 'text', required: true, maxLength: 160 },
      { name: 'time', label: 'Time Window', type: 'text', required: false, maxLength: 80 },
      { name: 'description', label: 'Description', type: 'textarea', required: false, maxLength: 1500 },
      { name: 'featuredSpotlight', label: 'Feature in Spotlight', type: 'boolean', checkboxLabel: 'Eligible for upcoming Event Spotlight', required: false, maxLength: null },
      { name: 'spotlightHighlights', label: 'Spotlight Highlights', type: 'textarea', required: false, maxLength: 800 },
      { name: 'image', label: 'Cover Photo', type: 'upload', uploadKind: 'image', required: false, maxLength: 400 },
      { name: 'imageAlt', label: 'Cover Photo Alt Text', type: 'text', required: false, maxLength: 160 },
      {
        name: 'subEvents',
        label: 'Sub-Events Schedule',
        type: 'list',
        required: false,
        maxLength: 30,
        itemFields: [
          { name: 'title', label: 'Bout / Session Title', type: 'text', required: false, maxLength: 100 },
          { name: 'time', label: 'Time', type: 'text', required: false, maxLength: 40 },
          { name: 'category', label: 'Division / Category', type: 'text', required: false, maxLength: 60 },
        ],
      },
    ],
  },
  {
    name: 'galleryAlbums',
    label: 'Gallery — Albums',
    pageGroup: 'Gallery',
    prefix: 'gallery',
    titleField: 'title',
    fields: [
      { name: 'title', label: 'Album Name', type: 'text', required: true, maxLength: 120 },
      { name: 'meta', label: 'Full Meta Line', type: 'text', required: false, maxLength: 140 },
      { name: 'shortMeta', label: 'Short Meta Line', type: 'text', required: false, maxLength: 80 },
      { name: 'description', label: 'Description', type: 'textarea', required: false, maxLength: 600 },
      { name: 'coverImage', label: 'Cover Photo', type: 'upload', uploadKind: 'image', required: false, maxLength: 400 },
      { name: 'coverAlt', label: 'Cover Photo Alt Text', type: 'text', required: false, maxLength: 160 },
    ],
  },
  {
    name: 'galleryPhotos',
    label: 'Gallery — Photos',
    pageGroup: 'Gallery',
    prefix: 'gallery',
    titleField: 'title',
    fields: [
      { name: 'title', label: 'Photo Title', type: 'text', required: true, maxLength: 120 },
      { name: 'image', label: 'Photo Image', type: 'upload', uploadKind: 'image', required: true, maxLength: 400 },
      { name: 'alt', label: 'Alt Text', type: 'text', required: false, maxLength: 160 },
      { name: 'albumId', label: 'Linked Album ID (optional)', type: 'text', required: false, maxLength: 80 },
    ],
  },
  {
    name: 'galleryVideos',
    label: 'Gallery — Videos (External Links)',
    pageGroup: 'Gallery',
    prefix: 'gallery',
    titleField: 'title',
    description:
      'Uses external YouTube/video URLs and uploaded thumbnails (direct video file hosting is unresolved in spec).',
    fields: [
      { name: 'title', label: 'Video Title', type: 'text', required: true, maxLength: 120 },
      { name: 'videoUrl', label: 'YouTube / External Video URL (https://)', type: 'text', format: 'url', required: true, maxLength: 400 },
      { name: 'duration', label: 'Duration Badge (e.g. 03:45)', type: 'text', required: false, maxLength: 20 },
      { name: 'thumbnail', label: 'Thumbnail Image', type: 'upload', uploadKind: 'image', required: false, maxLength: 400 },
      { name: 'thumbnailAlt', label: 'Thumbnail Alt Text', type: 'text', required: false, maxLength: 160 },
      { name: 'description', label: 'Description', type: 'textarea', required: false, maxLength: 600 },
      { name: 'albumId', label: 'Linked Album ID (optional)', type: 'text', required: false, maxLength: 80 },
    ],
  },
  {
    name: 'achievements',
    label: 'Achievements — Archive',
    pageGroup: 'Achievements',
    prefix: 'achievements',
    titleField: 'title',
    filterField: 'level',
    filterLabel: 'All Levels',
    filterOptions: ['International', 'National', 'State', 'School'],
    fields: [
      { name: 'title', label: 'Championship Name', type: 'text', required: true, maxLength: 160 },
      { name: 'level', label: 'Level', type: 'select', options: ['International', 'National', 'State', 'School'], required: true, maxLength: 30 },
      { name: 'year', label: 'Year', type: 'number', required: true, min: 1990, max: 2100, maxLength: 6 },
      { name: 'gold', label: 'Gold Medals', type: 'number', required: false, min: 0, max: 1000, maxLength: 10 },
      { name: 'silver', label: 'Silver Medals', type: 'number', required: false, min: 0, max: 1000, maxLength: 10 },
      { name: 'bronze', label: 'Bronze Medals', type: 'number', required: false, min: 0, max: 1000, maxLength: 10 },
      { name: 'summary', label: 'Summary / Medalists', type: 'textarea', required: false, maxLength: 800 },
      { name: 'details', label: 'Extended Results Details', type: 'textarea', required: false, maxLength: 1500 },
    ],
  },
  {
    name: 'dojos',
    label: 'Dojos — Training Centres',
    pageGroup: 'Explore Dojos',
    prefix: 'dojos',
    titleField: 'name',
    fields: [
      { name: 'name', label: 'Centre Name', type: 'text', required: true, maxLength: 140 },
      { name: 'locality', label: 'Locality Key (for Finder filter)', type: 'text', required: true, maxLength: 80 },
      { name: 'localityLabel', label: 'Locality Display Label', type: 'text', required: false, maxLength: 100 },
      { name: 'statusBadge', label: 'Status Badge', type: 'text', required: false, maxLength: 60 },
      { name: 'address', label: 'Full Address', type: 'textarea', required: true, maxLength: 300 },
      { name: 'disciplines', label: 'Disciplines', type: 'text', required: false, maxLength: 160 },
      { name: 'batches', label: 'Training Timings', type: 'text', required: false, maxLength: 160 },
      { name: 'contactNumber', label: 'Contact Number', type: 'text', required: false, maxLength: 30 },
      { name: 'mapsLink', label: 'Google Maps Link (https://)', type: 'text', format: 'url', required: false, maxLength: 400 },
      { name: 'image', label: 'Centre Photo', type: 'upload', uploadKind: 'image', required: false, maxLength: 400 },
      { name: 'imageAlt', label: 'Centre Photo Alt Text', type: 'text', required: false, maxLength: 160 },
    ],
  },
  {
    name: 'coaches',
    label: 'Dojos — Coaches',
    pageGroup: 'Explore Dojos',
    prefix: 'coaches',
    titleField: 'name',
    fields: [
      { name: 'name', label: 'Coach Name', type: 'text', required: true, maxLength: 100 },
      { name: 'roleBadge', label: 'Role / Specialization', type: 'text', required: true, maxLength: 80 },
      { name: 'centreName', label: 'Training Centre', type: 'text', required: false, maxLength: 120 },
      { name: 'credentials', label: 'Credentials', type: 'text', required: false, maxLength: 160 },
      { name: 'experience', label: 'Experience', type: 'text', required: false, maxLength: 80 },
      { name: 'specialisation', label: 'Specialisation', type: 'text', required: false, maxLength: 160 },
      { name: 'achievements', label: 'Coaching Highlights', type: 'textarea', required: false, maxLength: 500 },
      { name: 'photo', label: 'Portrait Photo', type: 'upload', uploadKind: 'image', required: false, maxLength: 400 },
      { name: 'photoAlt', label: 'Portrait Alt Text', type: 'text', required: false, maxLength: 160 },
    ],
  },
  {
    name: 'whyTrainPillars',
    label: 'Dojos — Why Train Pillars',
    pageGroup: 'Explore Dojos',
    prefix: 'pillars',
    titleField: 'title',
    fields: [
      {
        name: 'icon',
        label: 'Icon',
        type: 'select',
        options: ['shield', 'emoji_events', 'directions_run', 'person_check', 'star', 'flag', 'military_tech'],
        required: false,
        maxLength: 40,
      },
      { name: 'title', label: 'Pillar Title', type: 'text', required: true, maxLength: 100 },
      { name: 'description', label: 'Description', type: 'textarea', required: true, maxLength: 500 },
    ],
  },
  {
    name: 'faqs',
    label: 'FAQ Items',
    pageGroup: 'FAQ',
    prefix: 'faqs',
    titleField: 'question',
    filterField: 'category',
    filterLabel: 'All Categories',
    filterOptions: ['General', 'Training', 'Competitions'],
    fields: [
      { name: 'number', label: 'Order / Number (e.g. 09)', type: 'text', required: false, maxLength: 10 },
      { name: 'category', label: 'Category', type: 'select', options: ['General', 'Training', 'Competitions'], required: false, maxLength: 30 },
      { name: 'question', label: 'Question', type: 'text', required: true, maxLength: 150 },
      { name: 'answer', label: 'Answer', type: 'textarea', required: true, maxLength: 2000 },
    ],
  },
  {
    name: 'enquiryOptions',
    label: 'Contact — Enquiry Types',
    pageGroup: 'Contact Us',
    prefix: 'enquiries',
    titleField: 'label',
    fields: [
      { name: 'label', label: 'Option Label', type: 'text', required: true, maxLength: 80 },
      { name: 'value', label: 'Option Key', type: 'text', required: false, maxLength: 60 },
    ],
  },
];

export const SINGLETON_SCHEMA_MAP = Object.fromEntries(
  SINGLETON_SCHEMAS.map((s) => [s.key, s]),
);

export const COLLECTION_SCHEMA_MAP = Object.fromEntries(
  COLLECTION_SCHEMAS.map((c) => [c.name, c]),
);

export const COLLECTION_PREFIXES = Object.fromEntries(
  COLLECTION_SCHEMAS.map((c) => [c.name, c.prefix]),
);

function computeUploadPermissions() {
  const perms = new Set(['look.edit']);
  for (const s of SINGLETON_SCHEMAS) {
    if (s.fields.some((f) => f.type === 'upload')) {
      perms.add(s.editPerm);
    }
  }
  for (const c of COLLECTION_SCHEMAS) {
    if (c.fields.some((f) => f.type === 'upload')) {
      perms.add(`${c.prefix}.create`);
      perms.add(`${c.prefix}.edit`);
    }
  }
  return [...perms];
}

export const UPLOAD_PERMISSIONS = computeUploadPermissions();

export function getClientContentSchema() {
  return {
    singletons: SINGLETON_SCHEMAS,
    collections: COLLECTION_SCHEMAS,
    uploadPermissions: UPLOAD_PERMISSIONS,
  };
}
