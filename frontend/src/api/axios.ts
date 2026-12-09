import axios from 'axios';

/**
 * Shared Axios instance configured for CompareX NestJS API.
 * withCredentials: true ensures the httpOnly "access_token" cookie
 * is sent and stored automatically across cross-origin requests.
 */
const api = axios.create({
  baseURL: 'http://localhost:3000',
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

export default api;
