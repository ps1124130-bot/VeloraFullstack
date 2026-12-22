import axios from 'axios';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

export const api = axios.create({
  baseURL: API_BASE,
  timeout: 25000,
  withCredentials: true,
});

export const extractApiError = (err, fallback = 'Something went wrong. Please try again.') => {
  if (err?.code === 'ERR_NETWORK' || err?.message === 'Network Error') {
    return `Cannot connect to the VELORA backend server (${API_BASE}). Make sure the backend server is running (npm run dev:server).`;
  }
  return err?.response?.data?.message || err?.message || fallback;
};
