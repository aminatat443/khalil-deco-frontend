import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:8000/api',
  headers: { Accept: 'application/json' },
});

const GUEST_CART_KEY = 'khalil_guest_cart_token';

api.interceptors.request.use((config) => {
  const token = sessionStorage.getItem('khalil_api_token');
  const guestCartToken = sessionStorage.getItem(GUEST_CART_KEY);
  if (token) config.headers.Authorization = `Bearer ${token}`;
  if (guestCartToken) config.headers['X-Guest-Cart'] = guestCartToken;
  return config;
});

api.interceptors.response.use(
  (response) => {
    if (response.data?.guest_cart_token) {
      sessionStorage.setItem(GUEST_CART_KEY, response.data.guest_cart_token);
    }
    if (response.data?.clear_guest_cart_token) {
      sessionStorage.removeItem(GUEST_CART_KEY);
    }
    return response;
  },
  (error) => {
    if (error.response?.status === 401) {
      sessionStorage.removeItem('khalil_api_token');
      window.dispatchEvent(new Event('khalil:unauthenticated'));
    }
    return Promise.reject(error);
  },
);

export const backendUrl = (path = '') => {
  const base = (import.meta.env.VITE_BACKEND_URL || 'http://localhost:8000').replace(/\/$/, '');
  return `${base}/${path.replace(/^\//, '')}`;
};

export default api;
