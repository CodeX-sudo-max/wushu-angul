import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { getClientContentSchema } from '../../../../server/src/config/contentSchema.js';
import { api } from '../../services/api.js';
import { PUBLIC_ROUTE_LABELS, VALID_PUBLIC_ROUTES } from '../../utils/navigation.js';
import ContentPanel from './ContentPanel.jsx';

const FULL_USER = {
  id: 'user-platform',
  name: 'Platform Admin',
  permissions: [
    'public.view',
    'home.view',
    'home.edit',
    'buttons.view',
    'buttons.create',
    'buttons.edit',
    'announcements.view',
    'announcements.create',
    'announcements.edit',
    'media.view',
    'media.create',
    'media.edit',
    'events.view',
    'events.create',
    'events.edit',
    'gallery.view',
    'gallery.create',
    'gallery.edit',
  ],
};

describe('ContentPanel UX controls for dates, album dropdown, and route dropdown', () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('renders <input type="date" /> for events, announcements, and media and preserves edited values', async () => {
    const schema = getClientContentSchema();
    vi.spyOn(api, 'listCollection').mockImplementation(async (name) => {
      if (name === 'announcements') {
        return {
          items: [{ id: 'ann-1', title: 'Notice One', date: '2026-12-25', isVisible: true }],
        };
      }
      if (name === 'mediaCoverage') {
        return {
          items: [
            {
              id: 'med-1',
              title: 'Broadcast Clip',
              outlet: 'OTV',
              date: '2026-11-28',
              isVisible: true,
            },
          ],
        };
      }
      return { items: [{ id: 'ev-1', title: 'Cup', iso: '2027-02-14', venue: 'Angul' }] };
    });
    const createSpy = vi.spyOn(api, 'createItem').mockResolvedValue({ item: { id: 'new-1' } });
    const updateSpy = vi.spyOn(api, 'updateItem').mockResolvedValue({ item: { id: 'ann-1' } });
    const refreshPublic = vi.fn().mockResolvedValue(undefined);

    render(
      <ContentPanel
        user={FULL_USER}
        contentSchema={schema}
        initialMode="col:announcements"
        onRefreshPublic={refreshPublic}
      />,
    );

    await waitFor(() => {
      expect(screen.getByText('Notice One')).toBeTruthy();
    });

    // Editing preserves existing date in <input type="date" />
    fireEvent.click(screen.getByRole('button', { name: /Edit/i }));
    const annDateInput = screen.getByLabelText(/Publish Date/i);
    expect(annDateInput.getAttribute('type')).toBe('date');
    expect(annDateInput.value).toBe('2026-12-25');
    fireEvent.click(screen.getByRole('button', { name: /Save Entry/i }));
    await waitFor(() => {
      expect(updateSpy).toHaveBeenCalledWith(
        'announcements',
        'ann-1',
        expect.objectContaining({ date: '2026-12-25' }),
      );
    });

    // Creating an announcement via date picker
    fireEvent.click(screen.getByRole('button', { name: /Add New/i }));
    fireEvent.change(screen.getByLabelText(/Announcement Title/i), {
      target: { value: 'Winter Trial' },
    });
    fireEvent.change(screen.getByLabelText(/Publish Date/i), {
      target: { value: '2026-12-25' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Save Entry/i }));
    await waitFor(() => {
      expect(createSpy).toHaveBeenCalledWith(
        'announcements',
        expect.objectContaining({ title: 'Winter Trial', date: '2026-12-25' }),
      );
    });

    // Events date picker
    fireEvent.change(screen.getByLabelText('Select CMS section'), {
      target: { value: 'col:events' },
    });
    await waitFor(() => expect(screen.getByText('Cup')).toBeTruthy());
    fireEvent.click(screen.getByRole('button', { name: /Add New/i }));
    const eventDateInput = screen.getByLabelText(/Event Date/i);
    expect(eventDateInput.getAttribute('type')).toBe('date');
    fireEvent.change(screen.getByLabelText(/Event Name/i), { target: { value: 'District Meet' } });
    fireEvent.change(eventDateInput, { target: { value: '2027-03-10' } });
    fireEvent.change(screen.getByLabelText(/Venue/i), { target: { value: 'Indoor Stadium' } });
    fireEvent.click(screen.getByRole('button', { name: /Save Entry/i }));
    await waitFor(() => {
      expect(createSpy).toHaveBeenCalledWith(
        'events',
        expect.objectContaining({ iso: '2027-03-10' }),
      );
    });

    // Media Coverage date picker
    fireEvent.change(screen.getByLabelText('Select CMS section'), {
      target: { value: 'col:mediaCoverage' },
    });
    await waitFor(() => expect(screen.getByText('Broadcast Clip')).toBeTruthy());
    fireEvent.click(screen.getByRole('button', { name: /Edit/i }));
    const mediaDateInput = screen.getByLabelText(/Publish Date/i);
    expect(mediaDateInput.getAttribute('type')).toBe('date');
    expect(mediaDateInput.value).toBe('2026-11-28');
  });

  it('loads galleryAlbums into a readable dropdown with error/retry and saves albumId', async () => {
    const schema = getClientContentSchema();
    let albumFetchAttempt = 0;
    vi.spyOn(api, 'listCollection').mockImplementation(async (name) => {
      if (name === 'galleryAlbums') {
        albumFetchAttempt += 1;
        if (albumFetchAttempt === 1) {
          throw new Error('Album service unreachable');
        }
        return {
          items: [
            { id: 'alb-state-2026', title: 'State Championship Album' },
            { id: 'alb-camp', title: 'Summer Camp Album' },
          ],
        };
      }
      if (name === 'galleryPhotos') {
        return {
          items: [
            {
              id: 'pho-1',
              title: 'Medal Ceremony',
              image: '/images/association-crest.webp',
              albumId: 'alb-camp',
              isVisible: true,
            },
          ],
        };
      }
      return { items: [] };
    });
    const createSpy = vi.spyOn(api, 'createItem').mockResolvedValue({ item: { id: 'pho-new' } });
    const refreshPublic = vi.fn().mockResolvedValue(undefined);

    render(
      <ContentPanel
        user={FULL_USER}
        contentSchema={schema}
        initialMode="col:galleryPhotos"
        onRefreshPublic={refreshPublic}
      />,
    );

    await waitFor(() => {
      expect(screen.getByText('Medal Ceremony')).toBeTruthy();
    });

    fireEvent.click(screen.getByRole('button', { name: /Edit/i }));
    expect(screen.getByText(/Failed to load albums: Album service unreachable/i)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    await waitFor(() => {
      expect(screen.getByRole('option', { name: 'State Championship Album' })).toBeTruthy();
    });

    const albumSelect = screen.getByLabelText(/Album \(optional\)/i);
    expect(albumSelect.value).toBe('alb-camp');

    fireEvent.click(screen.getByRole('button', { name: /Add New/i }));
    fireEvent.change(screen.getByLabelText(/Photo Title/i), {
      target: { value: 'Opening March' },
    });
    fireEvent.change(screen.getByLabelText(/Photo Image/i), {
      target: { value: '/images/association-crest.webp' },
    });
    fireEvent.change(screen.getByLabelText(/Album \(optional\)/i), {
      target: { value: 'alb-state-2026' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Save Entry/i }));

    await waitFor(() => {
      expect(createSpy).toHaveBeenCalledWith(
        'galleryPhotos',
        expect.objectContaining({
          title: 'Opening March',
          albumId: 'alb-state-2026',
        }),
      );
    });
  });

  it('populates homeButtons route dropdown from VALID_PUBLIC_ROUTES with readable labels', async () => {
    const schema = getClientContentSchema();
    vi.spyOn(api, 'listCollection').mockResolvedValue({
      items: [{ id: 'btn-1', label: 'Explore Dojos', route: 'dojos', isVisible: true }],
    });
    const createSpy = vi.spyOn(api, 'createItem').mockResolvedValue({ item: { id: 'btn-2' } });
    const refreshPublic = vi.fn().mockResolvedValue(undefined);

    render(
      <ContentPanel
        user={FULL_USER}
        contentSchema={schema}
        initialMode="col:homeButtons"
        onRefreshPublic={refreshPublic}
      />,
    );

    await waitFor(() => {
      expect(screen.getByText('Explore Dojos')).toBeTruthy();
    });

    fireEvent.click(screen.getByRole('button', { name: /Add New/i }));
    const routeSelect = screen.getByLabelText(/Target Page/i);
    const optionValues = [...routeSelect.querySelectorAll('option')].map((o) => o.value);
    expect(optionValues).toEqual([...VALID_PUBLIC_ROUTES]);
    expect(screen.getByRole('option', { name: PUBLIC_ROUTE_LABELS['gallery/albums'] }).value).toBe(
      'gallery/albums',
    );

    fireEvent.change(screen.getByLabelText(/Button Label/i), {
      target: { value: 'View Albums' },
    });
    fireEvent.change(routeSelect, { target: { value: 'gallery/albums' } });
    fireEvent.click(screen.getByRole('button', { name: /Save Entry/i }));

    await waitFor(() => {
      expect(createSpy).toHaveBeenCalledWith(
        'homeButtons',
        expect.objectContaining({ label: 'View Albums', route: 'gallery/albums' }),
      );
    });
  });
});
