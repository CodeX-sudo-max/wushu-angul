import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import { createStore } from '../src/data/store.js';
import { createUsersService } from '../src/modules/users/service.js';
import { closeTestServer, loginAs, request, startTestServer } from './helpers.js';

describe('Users, Roles & Settings RBAC', () => {
  let ctx;

  before(async () => {
    ctx = await startTestServer();
  });

  after(async () => {
    await closeTestServer(ctx.server);
  });

  it('creates custom roles and enforces assigned permissions immediately', async () => {
    const platform = await loginAs(ctx.baseUrl, 'platform@angulwushu.org');

    const newRole = await request(ctx.baseUrl, '/api/admin/roles', {
      method: 'POST',
      cookie: platform.cookie,
      body: { name: 'FAQ Reviewer', permissions: ['faqs.view', 'faqs.edit'] },
    });
    assert.equal(newRole.status, 201);

    const newUser = await request(ctx.baseUrl, '/api/admin/users', {
      method: 'POST',
      cookie: platform.cookie,
      body: {
        name: 'Custom Staff',
        email: 'faqstaff@angulwushu.org',
        roleId: newRole.json.role.id,
        password: 'CustomUser@123',
      },
    });
    assert.equal(newUser.status, 201);

    const customAuth = await loginAs(ctx.baseUrl, 'faqstaff@angulwushu.org', 'CustomUser@123');
    const faqList = await request(ctx.baseUrl, '/api/content/faqs', { cookie: customAuth.cookie });
    assert.equal(faqList.status, 200);

    const faqCreateDenied = await request(ctx.baseUrl, '/api/content/faqs', {
      method: 'POST',
      cookie: customAuth.cookie,
      body: { question: 'Blocked?', answer: 'No create perm' },
    });
    assert.equal(faqCreateDenied.status, 403);
  });

  it('combines multi-role permissions and prevents privilege escalation', async () => {
    const assoc = await loginAs(ctx.baseUrl, 'admin@angulwushu.org');

    const multiUserRes = await request(ctx.baseUrl, '/api/admin/users', {
      method: 'POST',
      cookie: assoc.cookie,
      body: {
        name: 'Multi Role Staff',
        email: 'multi@angulwushu.org',
        roleIds: ['role-media-volunteer', 'role-coach'],
        password: 'MultiRole@2026',
      },
    });
    assert.equal(multiUserRes.status, 201);
    assert.deepEqual(multiUserRes.json.user.roleIds.sort(), ['role-coach', 'role-media-volunteer']);

    const multi = await loginAs(ctx.baseUrl, 'multi@angulwushu.org', 'MultiRole@2026');
    const createGallery = await request(ctx.baseUrl, '/api/content/galleryPhotos', {
      method: 'POST',
      cookie: multi.cookie,
      body: { title: 'Combined Perm Photo', image: '/images/association-crest.webp' },
    });
    assert.equal(createGallery.status, 201);

    const createEvent = await request(ctx.baseUrl, '/api/content/events', {
      method: 'POST',
      cookie: multi.cookie,
      body: { title: 'Combined Perm Event', iso: '2027-05-01', venue: 'Angul Stadium' },
    });
    assert.equal(createEvent.status, 201);

    const denyAnnouncements = await request(ctx.baseUrl, '/api/content/announcements', {
      method: 'POST',
      cookie: multi.cookie,
      body: { title: 'Not Permitted', date: '2027-05-01' },
    });
    assert.equal(denyAnnouncements.status, 403);

    const assocGrantLookRole = await request(ctx.baseUrl, '/api/admin/roles', {
      method: 'POST',
      cookie: assoc.cookie,
      body: { name: 'Escalated Role', permissions: ['look.edit', 'announcements.view'] },
    });
    assert.equal(assocGrantLookRole.status, 403);

    const assocCreatePlatformUser = await request(ctx.baseUrl, '/api/admin/users', {
      method: 'POST',
      cookie: assoc.cookie,
      body: {
        name: 'Spoofed Platform Admin',
        email: 'spoof@angulwushu.org',
        roleIds: ['role-platform-admin'],
        password: 'SpoofPass@2026',
      },
    });
    assert.equal(assocCreatePlatformUser.status, 403);
  });

  it('protects Platform Admin account and detaches users safely on role delete', async () => {
    const platform = await loginAs(ctx.baseUrl, 'platform@angulwushu.org');
    const assoc = await loginAs(ctx.baseUrl, 'admin@angulwushu.org');

    const modPlatformByAssoc = await request(ctx.baseUrl, '/api/admin/users/user-platform-admin', {
      method: 'PATCH',
      cookie: assoc.cookie,
      body: { name: 'Hacked', roleIds: ['role-office-helper'] },
    });
    assert.equal(modPlatformByAssoc.status, 403);

    const disablePlatformSelf = await request(
      ctx.baseUrl,
      '/api/admin/users/user-platform-admin/visibility',
      {
        method: 'PATCH',
        cookie: platform.cookie,
        body: { isActive: false },
      },
    );
    assert.equal(disablePlatformSelf.status, 403);

    const delPlatformRole = await request(ctx.baseUrl, '/api/admin/roles/role-platform-admin', {
      method: 'DELETE',
      cookie: platform.cookie,
    });
    assert.equal(delPlatformRole.status, 403);

    const tempRoleRes = await request(ctx.baseUrl, '/api/admin/roles', {
      method: 'POST',
      cookie: assoc.cookie,
      body: { name: 'Temporary FAQ Role', permissions: ['faqs.view', 'faqs.edit'] },
    });
    assert.equal(tempRoleRes.status, 201);

    const tempUserRes = await request(ctx.baseUrl, '/api/admin/users', {
      method: 'POST',
      cookie: assoc.cookie,
      body: {
        name: 'Temp Role User',
        email: 'tempuser@angulwushu.org',
        roleIds: [tempRoleRes.json.role.id],
        password: 'TempUser@2026',
      },
    });
    assert.equal(tempUserRes.status, 201);

    const delTempRole = await request(ctx.baseUrl, `/api/admin/roles/${tempRoleRes.json.role.id}`, {
      method: 'DELETE',
      cookie: assoc.cookie,
    });
    assert.equal(delTempRole.status, 200);
    assert.equal(delTempRole.json.affectedUsers, 1);

    const tempAuth = await loginAs(ctx.baseUrl, 'tempuser@angulwushu.org', 'TempUser@2026');
    assert.deepEqual(tempAuth.user.roleIds, []);
    assert.deepEqual(tempAuth.user.permissions, []);
    const revokedAccess = await request(ctx.baseUrl, '/api/content/faqs', {
      cookie: tempAuth.cookie,
    });
    assert.equal(revokedAccess.status, 403);
  });

  it('validates platform settings bounds and look permissions', async () => {
    const assoc = await loginAs(ctx.baseUrl, 'admin@angulwushu.org');
    const platform = await loginAs(ctx.baseUrl, 'platform@angulwushu.org');

    const denyLook = await request(ctx.baseUrl, '/api/admin/settings/look', {
      method: 'PUT',
      cookie: assoc.cookie,
      body: { brandOrange: '#000000' },
    });
    assert.equal(denyLook.status, 403);

    const badColor = await request(ctx.baseUrl, '/api/admin/settings/look', {
      method: 'PUT',
      cookie: platform.cookie,
      body: { brandOrange: 'not-a-hex' },
    });
    assert.equal(badColor.status, 400);

    const badSystem = await request(ctx.baseUrl, '/api/admin/settings/system', {
      method: 'PUT',
      cookie: platform.cookie,
      body: { maxUploadMb: 999 },
    });
    assert.equal(badSystem.status, 400);

    const allowLook = await request(ctx.baseUrl, '/api/admin/settings/look', {
      method: 'PUT',
      cookie: platform.cookie,
      body: { brandOrange: '#F96822' },
    });
    assert.equal(allowLook.status, 200);
  });

  it('enforces canManageUser hierarchy, self-lockout protection, and last role-manager protection', async () => {
    const platform = await loginAs(ctx.baseUrl, 'platform@angulwushu.org');
    const assoc = await loginAs(ctx.baseUrl, 'admin@angulwushu.org');

    // 1. Association Admin cannot change or switch off the Platform Admin
    const assocDisablePlatform = await request(
      ctx.baseUrl,
      '/api/admin/users/user-platform-admin',
      {
        method: 'PATCH',
        cookie: assoc.cookie,
        body: { isActive: false },
      },
    );
    assert.equal(assocDisablePlatform.status, 403);

    const assocVisibilityPlatform = await request(
      ctx.baseUrl,
      '/api/admin/users/user-platform-admin/visibility',
      {
        method: 'PATCH',
        cookie: assoc.cookie,
        body: { isActive: false },
      },
    );
    assert.equal(assocVisibilityPlatform.status, 403);

    // 2. A users-management-only role cannot switch off the Association Admin
    const usersOnlyRole = await request(ctx.baseUrl, '/api/admin/roles', {
      method: 'POST',
      cookie: platform.cookie,
      body: {
        name: 'Users Manager Only',
        permissions: ['users.view', 'users.edit', 'users.hide'],
      },
    });
    assert.equal(usersOnlyRole.status, 201);

    const usersOnlyUser = await request(ctx.baseUrl, '/api/admin/users', {
      method: 'POST',
      cookie: platform.cookie,
      body: {
        name: 'User Operator',
        email: 'userops@angulwushu.org',
        roleId: usersOnlyRole.json.role.id,
        password: 'UserOps@2026',
      },
    });
    assert.equal(usersOnlyUser.status, 201);

    const userOps = await loginAs(ctx.baseUrl, 'userops@angulwushu.org', 'UserOps@2026');
    const opsDisableAssocPatch = await request(ctx.baseUrl, '/api/admin/users/user-assoc-admin', {
      method: 'PATCH',
      cookie: userOps.cookie,
      body: { isActive: false },
    });
    assert.equal(opsDisableAssocPatch.status, 403);

    const opsDisableAssocVis = await request(
      ctx.baseUrl,
      '/api/admin/users/user-assoc-admin/visibility',
      {
        method: 'PATCH',
        cookie: userOps.cookie,
        body: { isActive: false },
      },
    );
    assert.equal(opsDisableAssocVis.status, 403);

    // 3. Nobody can switch themselves off or change their own role via PATCH /users/:id
    const selfDisablePatch = await request(ctx.baseUrl, `/api/admin/users/${assoc.user.id}`, {
      method: 'PATCH',
      cookie: assoc.cookie,
      body: { isActive: false },
    });
    assert.equal(selfDisablePatch.status, 400);

    const selfRoleChangePatch = await request(ctx.baseUrl, `/api/admin/users/${assoc.user.id}`, {
      method: 'PATCH',
      cookie: assoc.cookie,
      body: { roleId: 'role-office-helper' },
    });
    assert.equal(selfRoleChangePatch.status, 400);

    const selfDisableVis = await request(
      ctx.baseUrl,
      `/api/admin/users/${assoc.user.id}/visibility`,
      {
        method: 'PATCH',
        cookie: assoc.cookie,
        body: { isActive: false },
      },
    );
    assert.equal(selfDisableVis.status, 400);

    // 4. The last active role-management (roles.edit / roles.manage) account cannot be switched off or demoted
    const isolatedStore = createStore({
      memoryOnly: true,
      nodeEnv: 'test',
      seedDemoContent: false,
      adminEmail: 'sole-admin@angulwushu.org',
      adminPassword: 'SoleAdmin!2026',
    });
    await isolatedStore.init();
    const mgrRole = await isolatedStore.createRole({
      name: 'Role Manager',
      permissions: ['users.view', 'users.edit', 'users.hide', 'roles.edit'],
    });
    const soleMgr = await isolatedStore.createUser({
      name: 'Last Role Manager',
      email: 'lastmgr@angulwushu.org',
      roleIds: [mgrRole.id],
      passwordHash: 'hash',
    });
    const allBefore = await isolatedStore.listUsers();
    const rootAdmin = allBefore.find((u) => u.id === 'user-platform-admin');
    assert.ok(rootAdmin);
    await isolatedStore.updateUser(rootAdmin.id, { isActive: false });

    const service = createUsersService({
      store: isolatedStore,
      sessionManager: { invalidateUserSessions: async () => {} },
      auditService: { record: async () => {} },
    });
    const externalActor = {
      id: 'external-supervisor',
      email: 'sup@angulwushu.org',
      roleName: 'Supervisor',
      permissions: ['users.view', 'users.edit', 'users.hide', 'roles.edit'],
    };

    await assert.rejects(
      () =>
        service.updateUser({
          id: soleMgr.id,
          body: { isActive: false },
          actor: externalActor,
          req: {},
        }),
      (err) => err.status === 400,
    );

    await assert.rejects(
      () =>
        service.toggleVisibility({
          id: soleMgr.id,
          isActive: false,
          actor: externalActor,
          req: {},
        }),
      (err) => err.status === 400,
    );
  });

  it('issues temporary passwords via reset-password, ends old sessions, and blocks admin routes until changed', async () => {
    const platform = await loginAs(ctx.baseUrl, 'platform@angulwushu.org');
    const assoc = await loginAs(ctx.baseUrl, 'admin@angulwushu.org');

    const createdRes = await request(ctx.baseUrl, '/api/admin/users', {
      method: 'POST',
      cookie: platform.cookie,
      body: {
        name: 'Reset Target Coach',
        email: 'resettarget@angulwushu.org',
        roleIds: ['role-coach'],
        password: 'InitialPass@2026',
      },
    });
    assert.equal(createdRes.status, 201);
    const targetId = createdRes.json.user.id;

    // Older active session before admin reset
    const oldSession = await loginAs(ctx.baseUrl, 'resettarget@angulwushu.org', 'InitialPass@2026');

    // canManageUser prevents Association Admin from resetting Platform Admin password
    const assocResetPlatform = await request(
      ctx.baseUrl,
      '/api/admin/users/user-platform-admin/reset-password',
      { method: 'POST', cookie: assoc.cookie },
    );
    assert.equal(assocResetPlatform.status, 403);

    // Platform Admin resets target user password -> temporaryPassword + mustChangePassword + invalidates old sessions
    const resetRes = await request(ctx.baseUrl, `/api/admin/users/${targetId}/reset-password`, {
      method: 'POST',
      cookie: platform.cookie,
    });
    assert.equal(resetRes.status, 200);
    assert.ok(resetRes.json.temporaryPassword);

    // Old session invalidated immediately
    const meOld = await request(ctx.baseUrl, '/api/auth/me', { cookie: oldSession.cookie });
    assert.equal(meOld.json.user, null);

    // Old password no longer works
    const badOldLogin = await request(ctx.baseUrl, '/api/auth/login', {
      method: 'POST',
      body: { email: 'resettarget@angulwushu.org', password: 'InitialPass@2026' },
    });
    assert.equal(badOldLogin.status, 401);

    // Temporary password signs in with mustChangePassword: true
    const tempLogin = await loginAs(
      ctx.baseUrl,
      'resettarget@angulwushu.org',
      resetRes.json.temporaryPassword,
    );
    assert.equal(tempLogin.user.mustChangePassword, true);

    // Every admin/content route returns 403 while mustChangePassword is true
    const blockedSummary = await request(ctx.baseUrl, '/api/admin/summary', {
      cookie: tempLogin.cookie,
    });
    assert.equal(blockedSummary.status, 403);
    const blockedSchema = await request(ctx.baseUrl, '/api/admin/content-schema', {
      cookie: tempLogin.cookie,
    });
    assert.equal(blockedSchema.status, 403);
    const blockedContent = await request(ctx.baseUrl, '/api/content/events', {
      cookie: tempLogin.cookie,
    });
    assert.equal(blockedContent.status, 403);

    // Changing password succeeds and clears mustChangePassword
    const changeRes = await request(ctx.baseUrl, '/api/auth/change-password', {
      method: 'POST',
      cookie: tempLogin.cookie,
      body: {
        currentPassword: resetRes.json.temporaryPassword,
        newPassword: 'UpdatedPass#2026',
        confirmPassword: 'UpdatedPass#2026',
      },
    });
    assert.equal(changeRes.status, 200);
    assert.equal(changeRes.json.user.mustChangePassword, false);

    const newCookie = changeRes.setCookie.split(';')[0];
    const allowedContent = await request(ctx.baseUrl, '/api/content/events', {
      cookie: newCookie,
    });
    assert.equal(allowedContent.status, 200);
  });
});
