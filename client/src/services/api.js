const BASE = '';

async function request(path, options = {}) {
  const res = await fetch(`${BASE}${path}`, {
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });

  let data = null;
  try {
    data = await res.json();
  } catch {
    data = null;
  }

  if (!res.ok) {
    const err = new Error(data?.error || `Request failed (${res.status})`);
    err.status = res.status;
    err.errors = data?.errors || null;
    throw err;
  }

  return data;
}

export const api = {
  getHealth: () => request('/api/health'),
  getBootstrap: () => request('/api/public/bootstrap'),
  submitEnquiry: (payload) => request('/api/public/enquiries', { method: 'POST', body: payload }),
  subscribeNewsletter: (email) =>
    request('/api/public/newsletter', { method: 'POST', body: { email } }),

  me: () => request('/api/auth/me'),
  login: (email, password) =>
    request('/api/auth/login', { method: 'POST', body: { email, password } }),
  logout: () => request('/api/auth/logout', { method: 'POST' }),
  changePassword: (currentPassword, newPassword, confirmPassword) =>
    request('/api/auth/change-password', {
      method: 'POST',
      body: {
        currentPassword,
        newPassword,
        ...(confirmPassword !== undefined ? { confirmPassword } : {}),
      },
    }),
  forgotPassword: (email) =>
    request('/api/auth/forgot-password', { method: 'POST', body: { email } }),
  resetPassword: ({ token, newPassword, confirmPassword }) =>
    request('/api/auth/reset-password', {
      method: 'POST',
      body: { token, newPassword, confirmPassword },
    }),

  getAdminSummary: () => request('/api/admin/summary'),
  getContentSchema: () => request('/api/admin/content-schema'),

  getSingleton: (key) => request(`/api/content/singletons/${key}`),
  updateSingleton: (key, body) =>
    request(`/api/content/singletons/${key}`, { method: 'PUT', body }),

  listCollection: (name) => request(`/api/content/${name}`),
  createItem: (name, body) => request(`/api/content/${name}`, { method: 'POST', body }),
  updateItem: (name, id, body) => request(`/api/content/${name}/${id}`, { method: 'PUT', body }),
  toggleVisibility: (name, id, isVisible) =>
    request(`/api/content/${name}/${id}/visibility`, { method: 'PATCH', body: { isVisible } }),
  deleteItem: (name, id) => request(`/api/content/${name}/${id}`, { method: 'DELETE' }),

  listMessages: () => request('/api/admin/messages'),
  deleteMessage: (id) => request(`/api/admin/messages/${id}`, { method: 'DELETE' }),
  listNewsletter: () => request('/api/admin/newsletter'),
  deleteNewsletterSubscriber: (id) => request(`/api/admin/newsletter/${id}`, { method: 'DELETE' }),

  listUsers: () => request('/api/admin/users'),
  createUser: (body) => request('/api/admin/users', { method: 'POST', body }),
  updateUser: (id, body) => request(`/api/admin/users/${id}`, { method: 'PATCH', body }),
  toggleUserVisibility: (id, isActive) =>
    request(`/api/admin/users/${id}/visibility`, { method: 'PATCH', body: { isActive } }),
  deleteUser: (id) => request(`/api/admin/users/${id}`, { method: 'DELETE' }),
  resetUserPassword: (id) => request(`/api/admin/users/${id}/reset-password`, { method: 'POST' }),

  listPermissions: () => request('/api/admin/permissions'),
  listRoles: () => request('/api/admin/roles'),
  createRole: (body) => request('/api/admin/roles', { method: 'POST', body }),
  updateRole: (id, body) => request(`/api/admin/roles/${id}`, { method: 'PUT', body }),
  deleteRole: (id) => request(`/api/admin/roles/${id}`, { method: 'DELETE' }),

  getAdminSettings: () => request('/api/admin/settings'),
  updateLookSettings: (body) => request('/api/admin/settings/look', { method: 'PUT', body }),
  updateSystemSettings: (body) => request('/api/admin/settings/system', { method: 'PUT', body }),
  updateNavbarSettings: (body) => request('/api/admin/settings/navbar', { method: 'PUT', body }),

  getAuditLogs: (params = {}) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v) qs.set(k, v);
    });
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return request(`/api/admin/audit-logs${suffix}`);
  },

  uploadFile: ({ fileName, mimeType, dataBase64, kind = 'any' }) =>
    request('/api/admin/upload', {
      method: 'POST',
      body: { fileName, mimeType, dataBase64, kind },
    }),
  deleteUpload: ({ url, publicId, resourceType = 'image' }) =>
    request('/api/admin/upload', {
      method: 'DELETE',
      body: { url, publicId, resourceType },
    }),
};
