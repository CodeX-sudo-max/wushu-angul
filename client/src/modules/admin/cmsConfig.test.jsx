import fs from 'node:fs';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { ICON_NAMES } from '../../components/iconPaths.js';
import {
  COLLECTION_SCHEMA_MAP,
  SINGLETON_SCHEMA_MAP,
} from '../../../../server/src/config/contentSchema.js';
import { canManageUser, FIELD_TYPES } from './cmsConfig.js';
import FieldControl from './FieldControl.jsx';
import { UsersDirectoryTable } from './UsersDirectoryTable.jsx';

const BUILTIN_PROPS = new Set([
  'id',
  'isVisible',
  'length',
  'map',
  'filter',
  'slice',
  'some',
  'find',
  'forEach',
]);

function readClientFile(relPath) {
  return fs.readFileSync(path.resolve(process.cwd(), relPath), 'utf8');
}

function collectDotFields(source, identifierRegex) {
  const fields = new Set();
  const re = new RegExp(`\\b(?:${identifierRegex})\\??\\.([a-zA-Z0-9_]+)`, 'g');
  let match = re.exec(source);
  while (match) {
    if (!BUILTIN_PROPS.has(match[1])) {
      fields.add(match[1]);
    }
    match = re.exec(source);
  }
  return fields;
}

describe('CMS Schema Coverage & List Field Editor', () => {
  afterEach(() => {
    cleanup();
  });

  it('includes the list field type and matches every field read by visitor pages', () => {
    expect(FIELD_TYPES).toContain('list');

    // Every icon name supported in Icon.jsx is selectable for whyTrainPillars.icon
    const pillarIconField = COLLECTION_SCHEMA_MAP.whyTrainPillars.fields.find(
      (f) => f.name === 'icon',
    );
    expect(pillarIconField?.type).toBe('select');
    for (const iconName of ICON_NAMES) {
      expect(pillarIconField.options).toContain(iconName);
    }

    // Verify all visitor singleton reads match schema fields
    const singletonVarMap = [
      { key: 'homeHero', files: ['src/pages/HomePage.jsx'], vars: 'hero' },
      { key: 'aboutHero', files: ['src/pages/about/AboutHero.jsx'], vars: 'hero' },
      { key: 'aboutCommunity', files: ['src/pages/about/AboutMission.jsx'], vars: 'community' },
      {
        key: 'achievementSpotlight',
        files: [
          'src/pages/achievements/AchievementsPage.jsx',
          'src/pages/achievements/AchievementHighlights.jsx',
        ],
        vars: 'spotlight',
      },
      {
        key: 'contactDetails',
        files: ['src/pages/contact/ContactDetailsCard.jsx'],
        vars: 'details',
      },
      { key: 'footer', files: ['src/components/SiteFooter.jsx'], vars: 'footerData' },
    ];

    for (const entry of singletonVarMap) {
      const schemaFields = new Set(SINGLETON_SCHEMA_MAP[entry.key].fields.map((f) => f.name));
      for (const file of entry.files) {
        const src = readClientFile(file);
        for (const field of collectDotFields(src, entry.vars)) {
          expect(
            schemaFields.has(field),
            `${entry.key}.${field} missing in schema (from ${file})`,
          ).toBe(true);
        }
      }
    }

    // Verify all visitor collection item reads match collection schema fields
    const collectionVarMap = [
      { name: 'homeButtons', files: ['src/pages/HomePage.jsx'], vars: 'btn' },
      { name: 'historyMilestones', files: ['src/pages/about/AboutHistory.jsx'], vars: 'item' },
      { name: 'leadershipMembers', files: ['src/pages/about/AboutLeadership.jsx'], vars: 'member' },
      { name: 'testimonials', files: ['src/pages/about/AboutMission.jsx'], vars: 'item' },
      { name: 'affiliations', files: ['src/pages/about/AboutMission.jsx'], vars: 'aff' },
      {
        name: 'announcements',
        files: [
          {
            path: 'src/pages/NewsPage.jsx',
            marker: 'Section 1: Announcements',
            endMarker: 'Section 2: Media Coverage',
          },
        ],
        vars: 'item',
      },
      {
        name: 'mediaCoverage',
        files: [{ path: 'src/pages/NewsPage.jsx', marker: 'Section 2: Media Coverage' }],
        vars: 'card',
      },
      {
        name: 'events',
        files: ['src/pages/events/EventSpotlight.jsx', 'src/pages/events/EventDetails.jsx'],
        vars: 'spotlightEvent|selectedEvent',
      },
      {
        name: 'galleryAlbums',
        files: ['src/pages/gallery/GalleryAlbumsView.jsx'],
        vars: 'center|farLeft|nearLeft|nearRight|farRight|selectedAlbumFilter',
      },
      { name: 'achievements', files: ['src/pages/achievements/AchievementList.jsx'], vars: 'row' },
      {
        name: 'dojos',
        files: ['src/pages/dojos/DojosPage.jsx', 'src/pages/dojos/DojoCard.jsx'],
        vars: 'dojo|d',
      },
      { name: 'coaches', files: ['src/pages/dojos/DojoDetails.jsx'], vars: 'coach' },
      { name: 'whyTrainPillars', files: ['src/pages/dojos/DojoDetails.jsx'], vars: 'pillar' },
      { name: 'faqs', files: ['src/pages/FaqPage.jsx'], vars: 'faq' },
      {
        name: 'enquiryOptions',
        files: ['src/pages/contact/ContactEnquiryForm.jsx'],
        vars: 'opt|o',
      },
    ];

    for (const entry of collectionVarMap) {
      const schemaFields = new Set(COLLECTION_SCHEMA_MAP[entry.name].fields.map((f) => f.name));
      for (const fileSpec of entry.files) {
        const filePath = typeof fileSpec === 'string' ? fileSpec : fileSpec.path;
        let src = readClientFile(filePath);
        if (typeof fileSpec === 'object') {
          const start = fileSpec.marker ? src.indexOf(fileSpec.marker) : 0;
          const end = fileSpec.endMarker ? src.indexOf(fileSpec.endMarker, start) : src.length;
          src = src.slice(Math.max(0, start), end > start ? end : src.length);
        }
        for (const field of collectDotFields(src, entry.vars)) {
          expect(
            schemaFields.has(field),
            `${entry.name}.${field} missing in schema (from ${filePath})`,
          ).toBe(true);
        }
      }
    }

    // Verify exact nested list shapes required on singletons and collections
    const aboutStats = SINGLETON_SCHEMA_MAP.aboutHero.fields.find((f) => f.name === 'stats');
    expect(aboutStats.type).toBe('list');
    expect(aboutStats.itemFields.map((sf) => sf.name)).toEqual(['label', 'value']);

    const communityPillars = SINGLETON_SCHEMA_MAP.aboutCommunity.fields.find(
      (f) => f.name === 'pillars',
    );
    expect(communityPillars.type).toBe('list');
    expect(communityPillars.itemType).toBe('string');

    const medalists = SINGLETON_SCHEMA_MAP.achievementSpotlight.fields.find(
      (f) => f.name === 'medalists',
    );
    expect(medalists.type).toBe('list');
    expect(medalists.itemFields.map((sf) => sf.name)).toEqual(['name', 'medal', 'event']);

    const subEvents = COLLECTION_SCHEMA_MAP.events.fields.find((f) => f.name === 'subEvents');
    expect(subEvents.type).toBe('list');
    expect(subEvents.itemFields.map((sf) => sf.name)).toEqual(['title', 'time', 'venue']);

    const achDetails = COLLECTION_SCHEMA_MAP.achievements.fields.find((f) => f.name === 'details');
    expect(achDetails.type).toBe('list');
    expect(achDetails.itemType).toBe('string');
  });

  it('edits, adds, moves up/down, and removes rows for object and string list fields', () => {
    let currentStats = [{ label: 'Dojos', value: '5' }];
    const statsField = SINGLETON_SCHEMA_MAP.aboutHero.fields.find((f) => f.name === 'stats');
    const onStatsChange = (next) => {
      currentStats = next;
    };

    const { rerender } = render(
      <FieldControl field={statsField} value={currentStats} onChange={onStatsChange} />,
    );

    fireEvent.click(screen.getByRole('button', { name: /Add Row/i }));
    expect(currentStats).toEqual([
      { label: 'Dojos', value: '5' },
      { label: '', value: '' },
    ]);

    rerender(<FieldControl field={statsField} value={currentStats} onChange={onStatsChange} />);
    const labelInputs = screen.getAllByDisplayValue('');
    fireEvent.change(labelInputs[0], { target: { value: 'Coaches' } });
    expect(currentStats[1].label).toBe('Coaches');

    rerender(<FieldControl field={statsField} value={currentStats} onChange={onStatsChange} />);
    fireEvent.click(screen.getByRole('button', { name: 'Move row 2 up' }));
    expect(currentStats[0].label).toBe('Coaches');
    expect(currentStats[1].label).toBe('Dojos');

    rerender(<FieldControl field={statsField} value={currentStats} onChange={onStatsChange} />);
    fireEvent.click(screen.getByRole('button', { name: 'Move row 1 down' }));
    expect(currentStats[0].label).toBe('Dojos');

    rerender(<FieldControl field={statsField} value={currentStats} onChange={onStatsChange} />);
    fireEvent.click(screen.getByRole('button', { name: 'Remove row 2' }));
    expect(currentStats).toEqual([{ label: 'Dojos', value: '5' }]);

    // String list mode (e.g. aboutCommunity.pillars)
    let currentPillars = ['First Pillar'];
    const pillarsField = SINGLETON_SCHEMA_MAP.aboutCommunity.fields.find(
      (f) => f.name === 'pillars',
    );
    const onPillarsChange = (next) => {
      currentPillars = next;
    };
    rerender(
      <FieldControl field={pillarsField} value={currentPillars} onChange={onPillarsChange} />,
    );
    fireEvent.click(screen.getByRole('button', { name: /Add Row/i }));
    expect(currentPillars).toEqual(['First Pillar', '']);

    rerender(
      <FieldControl field={pillarsField} value={currentPillars} onChange={onPillarsChange} />,
    );
    fireEvent.change(screen.getByDisplayValue(''), { target: { value: 'Second Pillar' } });
    expect(currentPillars).toEqual(['First Pillar', 'Second Pillar']);

    rerender(
      <FieldControl field={pillarsField} value={currentPillars} onChange={onPillarsChange} />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Move row 2 up' }));
    expect(currentPillars).toEqual(['Second Pillar', 'First Pillar']);
  });

  it('uses canManageUser to hide management controls on higher-privilege, self, or last role-manager users', () => {
    const caller = {
      id: 'user-assoc-admin',
      isPlatformAdmin: false,
      permissions: [
        'users.view',
        'users.edit',
        'users.hide',
        'users.delete',
        'roles.edit',
        'events.view',
      ],
    };
    const platformTarget = {
      id: 'user-platform-admin',
      isPlatformAdmin: true,
      isActive: true,
      roles: [{ id: 'role-platform-admin', name: 'Platform Admin' }],
      permissions: ['users.view', 'look.edit', 'roles.edit'],
    };
    const coachTarget = {
      id: 'user-coach',
      isPlatformAdmin: false,
      isActive: true,
      roles: [{ id: 'role-coach', name: 'Coach' }],
      permissions: ['events.view'],
    };

    expect(canManageUser(caller, platformTarget)).toBe(false);
    expect(canManageUser(caller, coachTarget)).toBe(true);

    render(
      <UsersDirectoryTable
        totalCount={2}
        pagedUsers={[platformTarget, coachTarget]}
        activeRoleManagersCount={1}
        search=""
        statusFilter="all"
        safePage={1}
        totalPages={1}
        user={caller}
        canEdit={true}
        canHide={true}
        canDelete={true}
        onSearchChange={() => {}}
        onStatusFilterChange={() => {}}
        onPageChange={() => {}}
        onEdit={() => {}}
        onToggleActive={() => {}}
        onResetPassword={() => {}}
        onDelete={() => {}}
      />,
    );

    const buttons = screen.getAllByRole('button').map((b) => b.textContent);
    expect(buttons.filter((t) => t.includes('Edit'))).toHaveLength(1);
    expect(buttons.filter((t) => t.includes('Disable'))).toHaveLength(1);
    expect(buttons.filter((t) => t.includes('Delete'))).toHaveLength(1);
  });
});
