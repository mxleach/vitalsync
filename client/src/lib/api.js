// Set when the app is built without a server, like the shareable preview.
export const LOCAL_ONLY = Boolean(import.meta.env.VITE_LOCAL_ONLY);

export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }

  get isOffline() {
    return this.status === 0 || this.status >= 500;
  }
}

async function request(method, path, body) {
  let res;
  try {
    res = await fetch(`/api${path}`, {
      method,
      headers: body && { 'Content-Type': 'application/json' },
      body: body && JSON.stringify(body),
    });
  } catch {
    throw new ApiError('Can’t reach the server. Check your connection and try again.', 0);
  }
  const data = await res.json().catch(() => null);
  // While Render wakes up it can answer with its own page instead of ours.
  if (res.ok && res.status !== 204 && !data)
    throw new ApiError('The server is waking up. Try again in a minute.', 503);
  if (!res.ok)
    throw new ApiError(data?.error ?? 'Something went wrong. Try again.', res.status);
  return data;
}

export const api = {
  me: () => request('GET', '/auth/me'),
  signUp: (credentials) => request('POST', '/auth/signup', credentials),
  logIn: (credentials) => request('POST', '/auth/login', credentials),
  logOut: () => request('POST', '/auth/logout'),
  rename: (name) => request('PATCH', '/auth/me', { name }),
  confirmEmail: (token) => request('POST', '/auth/confirm', { token }),
  resendConfirmation: () => request('POST', '/auth/confirm/resend'),
  changePassword: (passwords) => request('POST', '/auth/password', passwords),
  deleteAccount: (password) => request('DELETE', '/auth/me', { password }),
  getTracker: () => request('GET', '/tracker'),
  saveChanges: (changes) => request('PATCH', '/tracker', changes),
  getShares: () => request('GET', '/shares'),
  createInvite: (permissions) => request('POST', '/shares', permissions),
  getInvite: (token) => request('POST', '/shares/invite', { token }),
  acceptInvite: (token) => request('POST', '/shares/accept', { token }),
  updateShare: (id, changes) => request('PATCH', `/shares/${id}`, changes),
  removeShare: (id) => request('DELETE', `/shares/${id}`),
  getSharedLog: (id) => request('GET', `/shares/${id}/log`),
  saveSharedLog: (id, changes) => request('PATCH', `/shares/${id}/log`, changes),
  saveRules: (id, choices) => request('PUT', `/shares/${id}/rules`, choices),
  tellPerson: (id, text) => request('POST', `/shares/${id}/tell`, { text }),
  shareBack: (id) => request('POST', `/shares/${id}/back`),
  getNotifications: () => request('GET', '/notifications'),
  saveNotifications: (changes) => request('PATCH', '/notifications', changes),
  saveDevice: (subscription) => request('PUT', '/notifications/device', subscription),
  removeDevice: (endpoint) => request('DELETE', '/notifications/device', { endpoint }),
  testNotification: () => request('POST', '/notifications/test'),
  createWidgetKey: () => request('POST', '/widget/token'),
  revokeWidgetKey: () => request('DELETE', '/widget/token'),
};
