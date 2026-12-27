import { authClient } from './auth';

export class ApiError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

// Every call carries a fresh access token; the server decides who the caller is.
async function request(path, { method = 'GET', body, raw, signal } = {}) {
  const { data } = await authClient.getSession();
  const token = data?.session?.token;
  if (!token) throw new ApiError(401, 'Please sign in again.');

  const headers = { Authorization: `Bearer ${token}` };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (raw) headers['Content-Type'] = raw.type;

  const response = await fetch(path, {
    method,
    headers,
    signal,
    body: raw ?? (body === undefined ? undefined : JSON.stringify(body)),
  });
  if (!response.ok) {
    const detail = await response.json().then((json) => json.detail, () => null);
    throw new ApiError(response.status, typeof detail === 'string' ? detail : 'Request failed.');
  }
  return response;
}

export const api = async (path, options) => {
  const response = await request(path, options);
  return response.status === 204 ? null : response.json();
};

export const apiBlob = async (path) => (await request(path)).blob();

/** Sign in, then confirm the server agrees this account has the expected role. */
export async function signInAs(role, email, password) {
  const { error } = await authClient.signIn.email({ email, password });
  if (error) throw new Error('Invalid email or password');
  const me = await api('/api/me');
  if (me.role !== role) {
    await authClient.signOut();
    throw new Error('This account does not have access to this portal');
  }
  return me;
}

/** Shrink a photo in the browser so it fits the server limit (also drops EXIF data). */
export async function shrinkPhoto(file, maxSide = 1600) {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const context = canvas.getContext('2d');
  context.fillStyle = '#fff';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return new Promise((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('Could not read the image'))), 'image/jpeg', 0.82),
  );
}
