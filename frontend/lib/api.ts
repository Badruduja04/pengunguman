export const API_HOST = typeof process !== 'undefined' && process.env && process.env.NEXT_PUBLIC_API_URL
  ? process.env.NEXT_PUBLIC_API_URL
  : 'http://127.0.0.1:8000';

export function apiUrl(path = ''): string {
  if (!path) return API_HOST;
  if (!path.startsWith('/')) path = '/' + path;
  return `${API_HOST}${path}`;
}

export default apiUrl;
