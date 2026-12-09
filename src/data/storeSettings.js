/**
 * Store settings the admin can change in Admin → Settings:
 * announcement bar, delivery prices, return window and contact details.
 *
 * The values below are the defaults. Changes saved in the admin panel are stored on the server,
 * loaded before the site opens (src/services/startup.js) and read once here, so every page
 * (cart, checkout, product pages, FAQ, policies…) uses the same values.
 */
import { api } from '../services/api';
import { getStartupData, startupLoaded } from '../services/startup';

// Wait for the saved settings from the server before anything reads them (see src/main.jsx).
await startupLoaded;

export const DEFAULT_SETTINGS = {
  announcement: {
    // Left message in the top bar. Empty = "Free Shipping on Orders Over $100" (follows `freeOver`).
    shipping: '',
    slogan: 'Modern Living, Better Life',
  },
  delivery: {
    freeOver: 100, // Standard Delivery is free from this cart subtotal (USD)…
    standardRate: 15, // …and costs this much below it
    expressRate: 35, // Express Delivery, any order
    returnDays: 30, // return window shown on product pages, FAQ and policies
  },
  // ⚠️ Sample contact details — replace them with your real ones (or change them in Admin → Settings).
  contact: {
    phone: '+92 300 1234567',
    whatsapp: '+92 300 1234567',
    email: 'support@luxora.com',
    hours: 'Mon – Sat, 9:00 AM – 6:00 PM',
    replyTime: 'We reply within 24 hours',
    address: ['24-B Main Boulevard, Gulberg III', 'Lahore 54000, Pakistan'],
  },
};

/** Defaults with the saved changes on top (group by group, so new settings always get a default). */
const mergeSettings = (saved) => ({
  ...Object.fromEntries(
    Object.entries(DEFAULT_SETTINGS).map(([group, defaults]) => [group, { ...defaults, ...(saved[group] ?? {}) }]),
  ),
  logo: saved.logo ?? '',
});

/** The settings the store is using right now. */
export const STORE_SETTINGS = mergeSettings(getStartupData().settings ?? {});

/** True when the admin has saved their own settings. */
export const hasSavedSettings = () => Boolean(getStartupData().settings);

/** Saves new settings on the server (admins only). They apply after the page reloads. */
export const saveSettings = (settings) => api.put('/admin/settings', settings);

/** Goes back to the defaults above (after the page reloads). */
export const resetSettings = () => api.delete('/admin/settings');