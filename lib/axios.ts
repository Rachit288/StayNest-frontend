import axios from 'axios';

// Create a configured instance
const api = axios.create({
  baseURL: process.env.BACKEND_URL, // Pointing to your Node Backend
  withCredentials: true, // IMPORTANT: This allows cookies (sessions) to travel
  headers: {
    'Content-Type': 'application/json',
  },
});

export default api;