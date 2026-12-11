import axios from 'axios';

const axiosClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '/api/v1',
  timeout: 20000,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

axiosClient.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('admin_access_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

axiosClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status;
    const serverMessage = error?.response?.data?.message;

    if (status === 401) {
      localStorage.removeItem('admin_access_token');
      if (!window.location.pathname.includes('/login') && !window.location.pathname.includes('/register')) {
        window.location.href = '/login';
      }
    }

    if (status === 429) {
      return Promise.reject({
        ...error,
        status,
        friendlyMessage:
          serverMessage || 'बहुत अधिक अनुरोध (Rate Limit) किए गए हैं। कृपया कुछ क्षण बाद पुनः प्रयास करें।',
      });
    }

    return Promise.reject({
      ...error,
      status,
      friendlyMessage:
        serverMessage || error.message || 'सर्वर से संपर्क करने में समस्या आई।',
    });
  }
);

export default axiosClient;
