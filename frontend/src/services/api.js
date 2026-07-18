import axios from 'axios';

const API_BASE_URL = 'http://localhost:8080/api';

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add token to requests if available
apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem('authToken');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Handle responses
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('authToken');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// Auth endpoints
export const authAPI = {
  register: (data) => apiClient.post('/auth/register', data),
  login: (data) => apiClient.post('/auth/login', data),
};

// Review endpoints
export const reviewAPI = {
  createReview: (data) => apiClient.post('/reviews', data),
  getAllReviews: () => apiClient.get('/reviews'),
  getMyReviews: () => apiClient.get('/reviews/me'),
  updateReview: (id, data) => apiClient.put(`/reviews/${id}`, data),
  deleteReview: (id) => apiClient.delete(`/reviews/${id}`),
};

// Prediction endpoints
export const predictionAPI = {
  getPredictions: () => apiClient.get('/predictions'),
  getPredictionForReview: (reviewId) => apiClient.get(`/predictions/${reviewId}`),
};

export default apiClient;
