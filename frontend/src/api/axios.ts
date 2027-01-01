import axios from 'axios';

const apiBaseUrl = (
  import.meta.env.VITE_API_URL?.trim() || 'http://localhost:3000'
).replace(/\/+$/, '');

const api = axios.create({
  baseURL: apiBaseUrl,
  withCredentials: true,
  timeout: 20000,
  headers: {
    'Content-Type': 'application/json',
  },
});

export default api;
