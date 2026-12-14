// Klien REST API SDBHSM (backend Node.js + PostgreSQL)
import Constants from 'expo-constants';
import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import { getLang } from './i18n';

/**
 * Alamat server. Urutan prioritas:
 * 1. EXPO_PUBLIC_API_URL (file .env aplikasi mobile)
 * 2. expo.extra.apiUrl di app.json
 * Catatan: emulator Android memakai 10.0.2.2 untuk menjangkau localhost komputer.
 */
function resolveBase() {
  const env = process.env.EXPO_PUBLIC_API_URL;
  if (env) return env.replace(/\/$/, '');
  if (Platform.OS === 'web' && typeof window !== 'undefined' && window.__SDBHSM_API__) return window.__SDBHSM_API__;
  return (Constants.expoConfig?.extra?.apiUrl || 'http://localhost:3000').replace(/\/$/, '');
}
export const API_ORIGIN = resolveBase();
const API = `${API_ORIGIN}/api/v1`;
const TOKEN_KEY = 'sdbhsm_token';

export const tokenStore = {
  async get() {
    if (Platform.OS === 'web') { try { return window.localStorage.getItem(TOKEN_KEY); } catch { return null; } }
    return SecureStore.getItemAsync(TOKEN_KEY);
  },
  async set(v) {
    if (Platform.OS === 'web') { try { window.localStorage.setItem(TOKEN_KEY, v); } catch {} return; }
    return SecureStore.setItemAsync(TOKEN_KEY, v);
  },
  async clear() {
    if (Platform.OS === 'web') { try { window.localStorage.removeItem(TOKEN_KEY); } catch {} return; }
    return SecureStore.deleteItemAsync(TOKEN_KEY);
  },
};

export class ApiError extends Error {
  constructor(message, status, details) {
    super(message);
    this.status = status;
    this.details = details || {};
  }
}

let onUnauthorized = null;
export function setUnauthorizedHandler(fn) { onUnauthorized = fn; }

export async function request(path, { method = 'GET', body, auth = true } = {}) {
  const headers = { Accept: 'application/json', 'X-Lang': getLang() };
  if (body) headers['Content-Type'] = 'application/json';
  if (auth) {
    const t = await tokenStore.get();
    if (t) headers.Authorization = `Bearer ${t}`;
  }
  let res;
  try {
    res = await fetch(API + path, { method, headers, body: body ? JSON.stringify(body) : undefined });
  } catch (e) {
    throw new ApiError('Tidak dapat terhubung ke server. Periksa koneksi internet Anda.', 0);
  }
  let json = null;
  try { json = await res.json(); } catch {}
  if (!res.ok) {
    if (res.status === 401 && auth && onUnauthorized) onUnauthorized();
    throw new ApiError(json?.error?.message || `Terjadi kesalahan (${res.status})`, res.status, json?.error?.details);
  }
  return json?.data;
}

export const api = {
  login: (login, password) => request('/auth/login', { method: 'POST', body: { login, password }, auth: false }),
  register: (data) => request('/auth/register', { method: 'POST', body: data, auth: false }),
  me: () => request('/auth/me'),
  about: () => request('/about', { auth: false }),
  questions: () => request('/questions'),
  progress: () => request('/counseling/progress'),
  getSideA: (seq) => request(`/counseling/side-a/${seq}`),
  answerSideA: (seq, answer) => request(`/counseling/side-a/${seq}`, { method: 'POST', body: { answer } }),
  evaluation: () => request('/counseling/evaluation'),
  getSideB: (seq) => request(`/counseling/side-b/${seq}`),
  answerSideB: (seq, answer) => request(`/counseling/side-b/${seq}`, { method: 'POST', body: { answer } }),
  reset: (mode) => request('/counseling/reset', { method: 'POST', body: { mode } }),
  result: () => request('/counseling/result'),
  updateProfile: (data) => request('/profile', { method: 'PUT', body: data }),
  testimonial: () => request('/testimonial'),
  saveTestimonial: (testimoni) => request('/testimonial', { method: 'PUT', body: { testimoni } }),
  locationConsent: () => request('/location/consent'),
  setLocationConsent: (consent) => request('/location/consent', { method: 'PUT', body: { consent } }),
  sendLocation: (data) => request('/location', { method: 'POST', body: data }),
  admin: {
    stats: () => request('/admin/stats'),
    users: (q = '', page = 1) => request(`/admin/users?q=${encodeURIComponent(q)}&page=${page}&pageSize=20`),
    user: (id) => request(`/admin/users/${id}`),
    deleteUser: (id) => request(`/admin/users/${id}`, { method: 'DELETE' }),
    answers: (q = '', page = 1) => request(`/admin/answers?q=${encodeURIComponent(q)}&page=${page}&pageSize=30`),
    testimonials: (q = '', page = 1) => request(`/admin/testimonials?q=${encodeURIComponent(q)}&page=${page}&pageSize=20`),
    deleteTestimonial: (memberId) => request(`/admin/testimonials/${memberId}`, { method: 'DELETE' }),
    alternatives: (q = '', page = 1) => request(`/admin/alternatives?q=${encodeURIComponent(q)}&page=${page}&pageSize=100`),
    addAlternative: (question_id, answer_text) => request('/admin/alternatives', { method: 'POST', body: { question_id, answer_text } }),
    deleteAlternative: (id) => request(`/admin/alternatives/${id}`, { method: 'DELETE' }),
    locations: () => request('/admin/locations'),
  },
};

export const mediaUrl = (u) => (u && u.startsWith('/') ? API_ORIGIN + u : u);
