export const PERMISSION_SCREENS = [
  { key: 'home', label: 'Home — Hero', group: 'Home', actions: ['view', 'edit'] },
  {
    key: 'buttons',
    label: 'Home — Action Buttons',
    group: 'Home',
    actions: ['view', 'create', 'edit', 'hide', 'delete'],
  },
  {
    key: 'about',
    label: 'About Us — Hero & Community',
    group: 'About Us',
    actions: ['view', 'edit'],
  },
  {
    key: 'history',
    label: 'About Us — History Timeline',
    group: 'About Us',
    actions: ['view', 'create', 'edit', 'hide', 'delete'],
  },
  {
    key: 'members',
    label: 'About Us — Leadership',
    group: 'About Us',
    actions: ['view', 'create', 'edit', 'hide', 'delete'],
  },
  {
    key: 'testimonials',
    label: 'About Us — Testimonials',
    group: 'About Us',
    actions: ['view', 'create', 'edit', 'hide', 'delete'],
  },
  {
    key: 'affiliations',
    label: 'About Us — Affiliations',
    group: 'About Us',
    actions: ['view', 'create', 'edit', 'hide', 'delete'],
  },
  {
    key: 'announcements',
    label: 'News — Announcements',
    group: 'News',
    actions: ['view', 'create', 'edit', 'hide', 'delete'],
  },
  {
    key: 'media',
    label: 'News — Media Coverage',
    group: 'News',
    actions: ['view', 'create', 'edit', 'hide', 'delete'],
  },
  {
    key: 'events',
    label: 'Events & Calendar',
    group: 'Events',
    actions: ['view', 'create', 'edit', 'hide', 'delete'],
  },
  {
    key: 'gallery',
    label: 'Gallery (Albums, Photos, Videos)',
    group: 'Gallery',
    actions: ['view', 'create', 'edit', 'hide', 'delete'],
  },
  {
    key: 'spotlight',
    label: 'Achievements — Spotlight',
    group: 'Achievements',
    actions: ['view', 'edit'],
  },
  {
    key: 'achievements',
    label: 'Achievements — Archive',
    group: 'Achievements',
    actions: ['view', 'create', 'edit', 'hide', 'delete'],
  },
  {
    key: 'dojos',
    label: 'Dojos — Training Centres',
    group: 'Explore Dojos',
    actions: ['view', 'create', 'edit', 'hide', 'delete'],
  },
  {
    key: 'coaches',
    label: 'Dojos — Coaches',
    group: 'Explore Dojos',
    actions: ['view', 'create', 'edit', 'hide', 'delete'],
  },
  {
    key: 'pillars',
    label: 'Dojos — Why Train Pillars',
    group: 'Explore Dojos',
    actions: ['view', 'create', 'edit', 'hide', 'delete'],
  },
  {
    key: 'faqs',
    label: 'FAQs',
    group: 'FAQ',
    actions: ['view', 'create', 'edit', 'hide', 'delete'],
  },
  {
    key: 'contact',
    label: 'Contact Details & Map',
    group: 'Contact Us',
    actions: ['view', 'edit'],
  },
  {
    key: 'enquiries',
    label: 'Contact — Enquiry Types',
    group: 'Contact Us',
    actions: ['view', 'create', 'edit', 'hide', 'delete'],
  },
  { key: 'footer', label: 'Global — Footer', group: 'Global', actions: ['view', 'edit'] },
  {
    key: 'messages',
    label: 'Visitor Messages & Newsletter',
    group: 'Visitor Messages',
    actions: ['view', 'delete'],
  },
  {
    key: 'users',
    label: 'Staff & Admin Users',
    group: 'Administration',
    actions: ['view', 'create', 'edit', 'hide', 'delete'],
  },
  {
    key: 'roles',
    label: 'Roles & Permissions',
    group: 'Administration',
    actions: ['view', 'create', 'edit', 'delete'],
  },
  { key: 'audit', label: 'Append-Only Audit Log', group: 'Administration', actions: ['view'] },
  {
    key: 'navbar',
    label: 'Navbar Menu Labels',
    group: 'Platform Settings',
    actions: ['view', 'edit'],
    platformOnly: true,
  },
  {
    key: 'look',
    label: 'Website Look, Logo, Colors & Fonts',
    group: 'Platform Settings',
    actions: ['view', 'edit'],
    platformOnly: true,
  },
  {
    key: 'settings',
    label: 'System Limits & Settings',
    group: 'Platform Settings',
    actions: ['view', 'edit'],
    platformOnly: true,
  },
];

const ACTION_LABELS = {
  view: 'View',
  create: 'Create',
  edit: 'Edit',
  hide: 'Hide / Show',
  delete: 'Delete',
};

export const PERMISSION_CATALOG = [
  {
    key: 'public.view',
    group: 'Public',
    screen: 'public',
    action: 'view',
    label: 'View public website',
  },
  {
    key: 'enquiry.submit',
    group: 'Public',
    screen: 'enquiry',
    action: 'submit',
    label: 'Submit enquiries, questions & newsletter',
  },
  ...PERMISSION_SCREENS.flatMap((screen) =>
    screen.actions.map((action) => ({
      key: `${screen.key}.${action}`,
      group: screen.group,
      screen: screen.key,
      action,
      label: `${ACTION_LABELS[action] || action} ${screen.label}`,
      platformOnly: Boolean(screen.platformOnly),
    })),
  ),
];

export const ALL_PERMISSIONS = PERMISSION_CATALOG.map((item) => item.key);

export const PLATFORM_ONLY_PERMISSIONS = new Set(
  PERMISSION_CATALOG.filter((item) => item.platformOnly).map((item) => item.key),
);

export const ASSOCIATION_ADMIN_PERMISSIONS = ALL_PERMISSIONS.filter(
  (key) => !PLATFORM_ONLY_PERMISSIONS.has(key),
);

export const DEFAULT_ROLES = [
  {
    id: 'role-platform-admin',
    name: 'Platform Admin',
    description:
      'Top-level platform administrator with all permissions including website look, settings, navbar, and admin governance.',
    isSystem: true,
    permissions: [...ALL_PERMISSIONS],
  },
  {
    id: 'role-association-admin',
    name: 'Association Admin',
    description:
      'Angul district association administrator managing all district content, visitor messages, custom roles, and district staff.',
    isSystem: true,
    permissions: [...ASSOCIATION_ADMIN_PERMISSIONS],
  },
  {
    id: 'role-media-volunteer',
    name: 'Media Volunteer',
    description: 'Uploads tournament photos, videos, albums, and press coverage.',
    isSystem: false,
    permissions: [
      'public.view',
      'gallery.view',
      'gallery.create',
      'gallery.edit',
      'gallery.hide',
      'media.view',
      'media.create',
      'media.edit',
      'media.hide',
    ],
  },
  {
    id: 'role-coach',
    name: 'Coach',
    description:
      'Updates events, athlete achievements, spotlight, training centres, and coach profiles.',
    isSystem: false,
    permissions: [
      'public.view',
      'events.view',
      'events.create',
      'events.edit',
      'achievements.view',
      'achievements.create',
      'achievements.edit',
      'spotlight.view',
      'spotlight.edit',
      'dojos.view',
      'dojos.edit',
      'coaches.view',
      'coaches.edit',
    ],
  },
  {
    id: 'role-office-helper',
    name: 'Office Helper',
    description:
      'Drafts announcements, updates FAQs, and reads incoming visitor enquiries without delete rights.',
    isSystem: false,
    permissions: [
      'public.view',
      'announcements.view',
      'announcements.create',
      'announcements.edit',
      'faqs.view',
      'faqs.create',
      'faqs.edit',
      'messages.view',
    ],
  },
];
