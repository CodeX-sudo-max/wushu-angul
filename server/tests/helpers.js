import assert from 'node:assert/strict';
import http from 'node:http';
import { createApp } from '../src/app.js';
import { createStore } from '../src/data/store.js';

export async function startTestServer(options = {}) {
  const store = createStore({
    memoryOnly: true,
    includeTestUsers: options.nodeEnv !== 'production' && options.adminEmail === undefined,
    defaultPassword: 'TestPassword@123',
    ...options,
  });
  await store.init();
  const { app } = createApp({
    store,
    trustProxy: options.trustProxy !== undefined ? options.trustProxy : false,
    rateWindowMs: 60_000,
    loginRateMax: options.loginRateMax || 50,
    emailLoginMax: options.emailLoginMax || 10,
    formRateMax: options.formRateMax || 50,
    uploadRateMax: 50,
  });

  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const addr = server.address();
  const baseUrl = `http://127.0.0.1:${addr.port}`;
  return { server, baseUrl, store };
}

export async function closeTestServer(server) {
  if (!server) return;
  await new Promise((resolve) => server.close(resolve));
}

export async function request(
  baseUrl,
  path,
  { method = 'GET', body, cookie, headers: customHeaders } = {},
) {
  const headers = { ...customHeaders };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (cookie) headers.Cookie = cookie;

  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  const setCookie = res.headers.get('set-cookie');
  let json = null;
  try {
    json = await res.json();
  } catch {
    json = null;
  }
  return { status: res.status, json, setCookie, headers: res.headers };
}

export async function loginAs(baseUrl, email, password = 'TestPassword@123') {
  const res = await request(baseUrl, '/api/auth/login', {
    method: 'POST',
    body: { email, password },
  });
  assert.equal(res.status, 200);
  assert.ok(res.setCookie, 'Login must set HttpOnly session cookie');
  assert.match(res.setCookie, /HttpOnly/i);
  assert.match(res.setCookie, /SameSite=Lax/i);
  assert.equal(res.json.user.passwordHash, undefined);
  return { cookie: res.setCookie.split(';')[0], user: res.json.user };
}
