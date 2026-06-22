import axios, { AxiosError } from 'axios';

const baseURL = import.meta.env.VITE_API_BASE_URL as string | undefined;

if (!baseURL) {
  // eslint-disable-next-line no-console
  console.warn('VITE_API_BASE_URL no configurado. Define un .env con la URL del backend.');
}

export const api = axios.create({
  baseURL: baseURL ?? 'http://localhost:8080/api/v1',
  timeout: 15000,
});

export const TOKEN_KEY = 'tropelcare_token';

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (r) => r,
  (error: AxiosError) => {
    if (error.response?.status === 401) {
      localStorage.removeItem(TOKEN_KEY);
      // Forzar relogin solo si no estoy ya en login
      if (window.location.pathname !== '/login') {
        window.location.replace('/login');
      }
    }
    return Promise.reject(error);
  },
);

// Helper para extraer mensaje de error de la API o uno genérico
export function getApiErrorMessage(err: unknown): string {
  if (axios.isAxiosError(err)) {
    const data = err.response?.data as { message?: string } | undefined;
    if (data?.message) return data.message;
    if (err.message) return err.message;
  }
  return 'Ocurrió un error inesperado';
}

// Helper para detectar AbortError / canceled
export function isAborted(err: unknown): boolean {
  return axios.isCancel(err) || (err instanceof DOMException && err.name === 'AbortError');
}
