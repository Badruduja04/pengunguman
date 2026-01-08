import { apiUrl } from './api';

export async function getCurrentAdmin(token?: string) {
  try {
    let authToken: string | null = token || null;

    // Try to get from localStorage if not provided
    if (!authToken && typeof window !== 'undefined') {
      authToken = localStorage.getItem('admin_token');
    }

    if (!authToken) return null;

    const headers: Record<string, string> = {
      'Accept': 'application/json',
      'X-Admin-Token': authToken
    };

    // Add timeout to prevent hanging requests
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 30000); // 30 second timeout

    try {
      const res = await fetch(apiUrl('/api/admin/me'), {
        headers,
        signal: controller.signal
      });

      clearTimeout(timeoutId);

      if (!res.ok) {
        // If 401, it means token is invalid -> return null
        if (res.status === 401) {
          return null;
        }

        // For other server errors (500, 502, etc), we should probably throw
        // so the UI knows it's a server issue, not a credential issue
        throw new Error(`Server error: ${res.status} ${res.statusText}`);
      }

      const data = await res.json();
      if (data && data.success) return data.data;
      return null;
    } catch (fetchError: any) {
      clearTimeout(timeoutId);

      // Handle abort (timeout)
      if (fetchError.name === 'AbortError') {
        console.warn('getCurrentAdmin: Request timeout');
        throw new Error('Request timeout - Check your connection');
      }

      // Handle network errors
      if (fetchError.message === 'Failed to fetch' || fetchError.name === 'TypeError') {
        console.warn('getCurrentAdmin: Network error');
        throw new Error('Network error - Backend may be unavailable');
      }

      throw fetchError;
    }
  } catch (err) {
    // Re-throw so the caller can handle "connection failed" vs "not logged in"
    // If it's already null (from 401 above), we return null.
    // If it is an Error object, rethrow it.
    if (err instanceof Error) {
      throw err;
    }
    console.error('getCurrentAdmin error', err);
    return null;
  }
}

export async function logoutAdmin() {
  const token = typeof window !== 'undefined' ? localStorage.getItem('admin_token') : null;
  if (!token) return;

  try {
    await fetch(apiUrl('/api/admin/logout'), {
      method: 'POST',
      headers: { 'Accept': 'application/json', 'X-Admin-Token': token }
    });
  } catch (e) {
    console.warn('Logout failed', e);
  } finally {
    if (typeof window !== 'undefined') localStorage.removeItem('admin_token');
  }
}
