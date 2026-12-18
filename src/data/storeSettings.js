import { api } from '../services/api';
import { getStartupData, startupLoaded } from '../services/startup';

await startupLoaded;

export const DEFAULT_SETTINGS = {
  announcement: {
    shipping: '',
    slogan: 'Modern Living, Better Life',
  },
  delivery: {
    freeOver: 100,
    standardRate: 15,
    expressRate: 35,
    returnDays: 30,
  },
  contact: {
    phone: '+92 300 1234567',
    whatsapp: '+92 300 1234567',
    email: 'support@luxora.com',
    hours: 'Mon – Sat, 9:00 AM – 6:00 PM',
    replyTime: 'We reply within 24 hours',
    address: ['24-B Main Boulevard, Gulberg III', 'Lahore 54000, Pakistan'],
  },
};

const mergeSettings = (saved) => ({
  ...Object.fromEntries(
    Object.entries(DEFAULT_SETTINGS).map(([group, defaults]) => [group, { ...defaults, ...(saved[group] ?? {}) }]),
  ),
  logo: saved.logo ?? '',
});

export const STORE_SETTINGS = mergeSettings(getStartupData().settings ?? {});

export const hasSavedSettings = () => Boolean(getStartupData().settings);

export const saveSettings = (settings) => api.put('/admin/settings', settings);

export const resetSettings = () => api.delete('/admin/settings');