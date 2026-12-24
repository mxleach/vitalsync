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
  createWidgetKey: () => request('POST', '/widget/token'),
  revokeWidgetKey: () => request('DELETE', '/widget/token'),
};
