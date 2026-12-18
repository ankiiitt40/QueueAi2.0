import axios from 'axios';
import toast from 'react-hot-toast';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api',
  withCredentials: true,
  headers: {
    'Cache-Control': 'no-cache',
    'Pragma': 'no-cache',
    'Expires': '0',
  }
});

// REQUEST INTERCEPTOR
api.interceptors.request.use((config) => {
    const token = localStorage.getItem('token');
    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
}, (error) => {
    return Promise.reject(error);
});

// RESPONSE INTERCEPTOR
api.interceptors.response.use(
  (response) => response,
  (error) => {
    // Extract deep error message (including from my new stack trace logic)
    const message = error.response?.data?.message || error.message || 'Network Intelligence Error';
    
    // Auth Handling
    if (error.response?.status === 401) {
      const isAuthPage = window.location.pathname === '/login' || window.location.pathname === '/register';
      if (!isAuthPage) {
        // 🛡️ CRITICAL: Clear local state before redirecting
        import('../store/useAuthStore').then(module => {
          const { logout } = module.default.getState();
          logout();
        });
        
        toast.error('Session Expired. Please login again.');
        window.location.href = '/login';
      }
    } else {
        // Global Error Feedback with specific message
        toast.error(message, {
            id: 'global-api-error',
            style: { background: '#111', color: '#fff', border: '1px solid #f91880' }
        });

        // Log stack trace to console for developer
        if (error.response?.data?.stack) {
            console.group('--- BACKEND CRASH TRACE ---');
            console.error(error.response.data.message);
            console.error(error.response.data.stack);
            console.groupEnd();
        }
    }
    
    return Promise.reject(error);
  }
);

export default api;
