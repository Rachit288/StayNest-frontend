import axios from 'axios';

// Create a configured instance
const api = axios.create({
  baseURL: 'http://localhost:8080/api/v1', // Pointing to your Node Backend
  withCredentials: true, // IMPORTANT: This allows cookies (sessions) to travel
  headers: {
    'Content-Type': 'application/json',
  },
});

export default api;