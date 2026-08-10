import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('auth_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => response.data,
  (error) => {
    const customError = {
      message: error.response?.data?.error?.message || 'A network error occurred. Please try again.',
      code: error.response?.data?.error?.code || 'NETWORK_ERROR',
      status: error.response?.status || 500,
    };
    return Promise.reject(customError);
  }
);

export const checkHealth = () => api.get('/health');

// Auth endpoints
export const registerUser = (data) => api.post('/auth/register', data);
export const loginUser = (data) => api.post('/auth/login', data);
export const logoutUser = () => api.post('/auth/logout');
export const getMe = () => api.get('/auth/me');

// Document endpoints
export const getDocuments = (params) => api.get('/documents', { params });
export const getDocumentById = (id) => api.get(`/documents/${id}`);
export const updateDocument = (id, data) => api.put(`/documents/${id}`, data);
export const deleteDocument = (id) => api.delete(`/documents/${id}`);

export const uploadDocument = (formData) => {
  return api.post('/documents', formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  });
};

// Search endpoint
export const searchKnowledgeBase = (params) => api.get('/search', { params });

// Q&A endpoint
export const askQuestion = (question) => api.post('/questions/ask', { question });

// History endpoints
export const getHistory = () => api.get('/history');
export const getHistoryById = (id) => api.get(`/history/${id}`);
export const deleteHistory = (id) => api.delete(`/history/${id}`);

// Feedback endpoint
export const submitFeedback = (answerId, data) => api.post(`/answers/${answerId}/feedback`, data);

// Dashboard endpoint
export const getDashboardStats = () => api.get('/dashboard');

export default api;
