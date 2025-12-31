import axios from 'axios';

// Create a configured instance
const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_BACKEND_URL, // Pointing to your Node Backend
  withCredentials: true, // IMPORTANT: This allows cookies (sessions) to travel
  headers: {
    'Content-Type': 'application/json',
  },
});

export default api;