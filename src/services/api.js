import axios from 'axios';

const configuredApiUrl = import.meta.env.VITE_API_URL?.trim();
const developmentApiUrl = '/api';

export const API_BASE_URL = (configuredApiUrl || (import.meta.env.DEV ? developmentApiUrl : '/api')).replace(/\/$/, '');

const client = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  headers: { 'Content-Type': 'application/json' },
});

let signedOutHandler = null;

export function setSignedOutHandler(handler) {
  signedOutHandler = handler;
}

client.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && signedOutHandler) signedOutHandler();
    const responseData = error.response?.data;
    const message = responseData?.error?.message || responseData?.message || error.message || 'Request failed.';
    const apiError = new Error(message);
    apiError.status = error.response?.status;
    apiError.fields = responseData?.error?.fields || responseData?.fields;
    throw apiError;
  },
);

async function request(method, path, data) {
  const response = await client.request({ method, url: path, data });
  return response.data;
}

export const api = {
  get: (path) => request('get', path),
  post: (path, data) => request('post', path, data),
  put: (path, data) => request('put', path, data),
  patch: (path, data) => request('patch', path, data),
  delete: (path, data) => request('delete', path, data),
};
