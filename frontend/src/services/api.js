// Shared Axios instance. Attaches the JWT to every request and signals the
// app to sign out when the server rejects the token.
import axios from 'axios';

export const TOKEN_KEY = 'notemate_token';
export const UNAUTHORIZED_EVENT = 'notemate:unauthorized';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  timeout: 60_000,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const isAuthForm = /\/auth\/sign(in|up)$/.test(error.config?.url ?? '');
    if (error.response?.status === 401 && !isAuthForm && localStorage.getItem(TOKEN_KEY)) {
      localStorage.removeItem(TOKEN_KEY);
      window.dispatchEvent(new Event(UNAUTHORIZED_EVENT));
    }
    return Promise.reject(error);
  },
);

/** Turns any request error into a short, human-friendly message. */
export function getErrorMessage(error, fallback = 'Something went wrong. Please try again.') {
  if (error?.response?.data?.error) return error.response.data.error;
  if (error?.code === 'ECONNABORTED') return 'The request took too long. Please try again.';
  if (error && !error.response) return "Can't reach the server. Is the backend running?";
  return fallback;
}

/** SWR fetcher. */
export const fetcher = (url) => api.get(url).then((res) => res.data);

export default api;
