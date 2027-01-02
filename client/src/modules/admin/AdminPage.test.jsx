import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import { api } from '../../services/api.js';
import AdminPage from './AdminPage.jsx';

const MOCK_CONTENT_SCHEMA = {
  singletons: [
    {
      key: 'homeHero',
      label: 'Home — Hero Section',
      pageGroup: 'Home',
      prefix: 'home',
      viewPerm: 'home.view',
      editPerm: 'home.edit',
      fields: [],
    },
  ],
  collections: [
    {
      name: 'announcements',
      label: 'News — Announcements',
      pageGroup: 'News',
      prefix: 'announcements',
      titleField: 'title',
      fields: [],
    },
    {
      name: 'galleryPhotos',
      label: 'Gallery — Photos',
      pageGroup: 'Gallery',
      prefix: 'gallery',
      titleField: 'title',
      fields: [],
    },
  ],
  uploadPermissions: ['gallery.create', 'gallery.edit'],
};

function stubAdminApis() {
  vi.spyOn(api, 'getAdminSummary').mockResolvedValue({
    storageMode: 'local',
    collections: {},
  });
  vi.spyOn(api, 'getContentSchema').mockResolvedValue(MOCK_CONTENT_SCHEMA);
}

describe('AdminPage tab visibility by permission', () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('shows staff login prompt when signed out', () => {
    render(
      <AdminPage
        user={null}
        apiStatus="online"
        theme="dark"
        onToggleTheme={() => {}}
        onRefreshPublic={() => {}}
        onRefreshUser={() => {}}
        onOpenLogin={() => {}}
      />,
    );
    expect(screen.getByRole('button', { name: /Open Staff Login/i })).toBeTruthy();
  });

  it('shows only Dashboard, Content Management, Visitor Messages, and My Account for Office Helper permissions', async () => {
    stubAdminApis();
    const user = {
      id: 'user-office-helper',
      name: 'Office Helper',
      email: 'office@angulwushu.org',
      roleName: 'Office Helper',
      permissions: ['public.view', 'announcements.view', 'messages.view'],
    };

    render(
      <AdminPage
        user={user}
        apiStatus="online"
        theme="dark"
        onToggleTheme={() => {}}
        onRefreshPublic={() => {}}
        onRefreshUser={() => {}}
        onOpenLogin={() => {}}
      />,
    );

    await waitFor(() => {
      expect(api.getContentSchema).toHaveBeenCalled();
    });

    const sidebar = screen.getByLabelText('Admin sections');
    expect(sidebar.textContent).toContain('Dashboard');
    expect(sidebar.textContent).toContain('Content Management');
    expect(sidebar.textContent).toContain('Visitor Messages');
    expect(sidebar.textContent).toContain('My Account');
    expect(sidebar.textContent).not.toContain('Users');
    expect(sidebar.textContent).not.toContain('Roles & Permissions');
    expect(sidebar.textContent).not.toContain('Website Settings');
    expect(sidebar.textContent).not.toContain('Audit Log');
  });

  it('hides Visitor Messages and Content Management when user lacks those view permissions', async () => {
    stubAdminApis();
    const user = {
      id: 'user-custom',
      name: 'Auditor',
      email: 'auditor@angulwushu.org',
      roleName: 'Auditor',
      permissions: ['audit.view'],
    };

    render(
      <AdminPage
        user={user}
        apiStatus="online"
        theme="dark"
        onToggleTheme={() => {}}
        onRefreshPublic={() => {}}
        onRefreshUser={() => {}}
        onOpenLogin={() => {}}
      />,
    );

    await waitFor(() => {
      expect(api.getContentSchema).toHaveBeenCalled();
    });

    const sidebar = screen.getByLabelText('Admin sections');
    expect(sidebar.textContent).toContain('Dashboard');
    expect(sidebar.textContent).toContain('My Account');
    expect(sidebar.textContent).toContain('Audit Log');
    expect(sidebar.textContent).not.toContain('Content Management');
    expect(sidebar.textContent).not.toContain('Visitor Messages');
    expect(sidebar.textContent).not.toContain('Users');
    expect(sidebar.textContent).not.toContain('Website Settings');
  });

  it('shows all administrative tabs including Website Settings when full permissions are held', async () => {
    stubAdminApis();
    const user = {
      id: 'user-platform-admin',
      name: 'Platform Admin',
      email: 'platform@angulwushu.org',
      roleName: 'Platform Admin',
      permissions: [
        'home.view',
        'announcements.view',
        'messages.view',
        'users.view',
        'roles.view',
        'look.edit',
        'audit.view',
      ],
    };

    render(
      <AdminPage
        user={user}
        apiStatus="online"
        theme="dark"
        onToggleTheme={() => {}}
        onRefreshPublic={() => {}}
        onRefreshUser={() => {}}
        onOpenLogin={() => {}}
      />,
    );

    await waitFor(() => {
      expect(api.getContentSchema).toHaveBeenCalled();
    });

    const sidebar = screen.getByLabelText('Admin sections');
    for (const tabLabel of [
      'Dashboard',
      'Content Management',
      'Visitor Messages',
      'Users',
      'Roles & Permissions',
      'My Account',
      'Website Settings',
      'Audit Log',
    ]) {
      expect(sidebar.textContent).toContain(tabLabel);
    }
  });

  it('locks navigation to My Account and displays forced password change banner when mustChangePassword is true', () => {
    const user = {
      id: 'user-reset',
      name: 'Reset Coach',
      email: 'coach@angulwushu.org',
      roleName: 'Coach',
      mustChangePassword: true,
      permissions: ['events.view', 'events.edit'],
    };

    render(
      <AdminPage
        user={user}
        apiStatus="online"
        theme="dark"
        onToggleTheme={() => {}}
        onRefreshPublic={() => {}}
        onRefreshUser={() => {}}
        onOpenLogin={() => {}}
      />,
    );

    const sidebar = screen.getByLabelText('Admin sections');
    expect(sidebar.textContent).toContain('My Account');
    expect(sidebar.textContent).not.toContain('Content Management');
    expect(sidebar.textContent).not.toContain('Dashboard');
    expect(screen.getByText(/must set a new password in My Account/i)).toBeTruthy();
  });
});
