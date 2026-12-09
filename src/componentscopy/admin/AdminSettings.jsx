import { useEffect, useState } from 'react';
import { CircleAlert, CircleCheck, RotateCcw, Truck, X } from 'lucide-react';
import { useSearchParams } from 'react-router';
import { AdminPageHeader, Panel } from '../../componentscopy/admin/AdminUI';
import ConfirmDialog from '../../componentscopy/admin/ConfirmDialog';
import { adminButton } from '../../componentscopy/admin/adminStyles';
import { TextField } from '../../componentscopy/checkout/FormFields';
import { BRAND } from '../../data/siteConfig';
import { STORE_SETTINGS, hasSavedSettings, resetSettings, saveSettings } from '../../data/storeSettings';
import { formatWholePrice } from '../../utils/format';
import { isValidEmail } from '../../utils/validation';

const SAVED_MESSAGES = {
  saved: 'Settings saved — the whole store is using them now.',
  reset: 'Settings are back to the defaults.',
};

const NUMBER_RULES = {
  freeOver: [1, 100000, 'Enter a whole amount from $1 to $100,000.'],
  standardRate: [1, 1000, 'Enter a whole amount from $1 to $1,000.'],
  expressRate: [1, 1000, 'Enter a whole amount from $1 to $1,000.'],
  returnDays: [1, 365, 'Enter a number of days from 1 to 365.'],
};

// Order fields appear in, used to focus the first error.
const FIELD_ORDER = [
  'shippingText',
  'slogan',
  'freeOver',
  'standardRate',
  'expressRate',
  'returnDays',
  'phone',
  'whatsapp',
  'email',
  'hours',
  'replyTime',
  'address1',
  'address2',
];

function settingsToForm({ announcement, delivery, contact }) {
  return {
    shippingText: announcement.shipping,
    slogan: announcement.slogan,
    freeOver: String(delivery.freeOver),
    standardRate: String(delivery.standardRate),
    expressRate: String(delivery.expressRate),
    returnDays: String(delivery.returnDays),
    phone: contact.phone,
    whatsapp: contact.whatsapp,
    email: contact.email,
    hours: contact.hours,
    replyTime: contact.replyTime,
    address1: contact.address[0] ?? '',
    address2: contact.address[1] ?? '',
  };
}

function formToSettings(form) {
  return {
    announcement: { shipping: form.shippingText.trim(), slogan: form.slogan.trim() },
    delivery: {
      freeOver: Number(form.freeOver),
      standardRate: Number(form.standardRate),
      expressRate: Number(form.expressRate),
      returnDays: Number(form.returnDays),
    },
    contact: {
      phone: form.phone.trim(),
      whatsapp: form.whatsapp.trim(),
      email: form.email.trim(),
      hours: form.hours.trim(),
      replyTime: form.replyTime.trim(),
      address: [form.address1.trim(), form.address2.trim()].filter(Boolean),
    },
  };
}

const digitCount = (value) => value.replace(/\D/g, '').length;

function validate(form) {
  const errors = {};
  const required = (field, message, max = 60) => {
    if (!form[field].trim()) errors[field] = message;
    else if (form[field].trim().length > max) errors[field] = `Keep it under ${max} characters.`;
  };

  if (form.shippingText.trim().length > 60) errors.shippingText = 'Keep it under 60 characters.';
  required('slogan', 'Please enter a short message.');

  Object.entries(NUMBER_RULES).forEach(([field, [min, max, message]]) => {
    const value = Number(form[field]);
    if (form[field] === '' || !Number.isInteger(value) || value < min || value > max) errors[field] = message;
  });

  if (digitCount(form.phone) < 10 || digitCount(form.phone) > 15) errors.phone = 'Enter a valid phone number.';
  if (!form.whatsapp.trim().startsWith('+') || digitCount(form.whatsapp) < 10 || digitCount(form.whatsapp) > 15) {
    errors.whatsapp = 'Include the country code, e.g. +92 300 1234567.';
  }
  if (!isValidEmail(form.email)) errors.email = 'Enter a valid email address.';
  required('hours', 'Please enter your opening hours.');
  required('replyTime', 'Please say how quickly you reply.');
  required('address1', 'Please enter your address.', 80);
  if (form.address2.trim().length > 80) errors.address2 = 'Keep it under 80 characters.';
  return errors;
}

/** Route: /admin/settings */
export default function AdminSettings() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [initial] = useState(() => settingsToForm(STORE_SETTINGS));
  const [form, setForm] = useState(initial);
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState(() => SAVED_MESSAGES[searchParams.get('saved')] ?? '');
  const [saveError, setSaveError] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);
  const [canReset] = useState(hasSavedSettings);

  // The "saved" message is shown once, then removed from the address.
  useEffect(() => {
    if (searchParams.has('saved')) setSearchParams({}, { replace: true });
  }, [searchParams, setSearchParams]);

  const dirty = JSON.stringify(form) !== JSON.stringify(initial);

  const update = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: undefined }));
  };

  const field = (name) => ({
    idPrefix: 'settings',
    name,
    value: form[name],
    error: errors[name],
    onChange: (event) => update(name, event.target.value),
  });

  const handleSubmit = (event) => {
    event.preventDefault();
    const nextErrors = validate(form);
    setErrors(nextErrors);
    const firstError = FIELD_ORDER.find((name) => nextErrors[name]);
    if (firstError) {
      document.getElementById(`settings-${firstError}`)?.focus();
      return;
    }
    try {
      saveSettings(formToSettings(form));
    } catch {
      setSaveError('Your browser blocked saving. Check that cookies and site data are allowed, then try again.');
      return;
    }
    // Settings are read when the site loads, so reload to use them everywhere.
    window.location.replace('/admin/settings?saved=saved');
  };

  const handleReset = () => {
    resetSettings();
    window.location.replace('/admin/settings?saved=reset');
  };

  const autoShipping = `Free Shipping on Orders Over ${formatWholePrice(Number(form.freeOver) || 0)}`;
  const hasErrors = Object.values(errors).some(Boolean);

  return (
    <div className="max-w-4xl">
      <title>{`Settings | ${BRAND.name} Admin`}</title>
      <AdminPageHeader
        title="Settings"
        description="Changes apply to the whole store as soon as you save."
        actions={
          <button type="submit" form="settings-form" disabled={!dirty} className={adminButton.primary}>
            Save settings
          </button>
        }
      />

      {message && (
        <p role="status" className="mb-5 flex items-center gap-2 rounded-md border border-olive/30 bg-olive/10 px-4 py-3 text-[13px] text-ink">
          <CircleCheck className="h-4 w-4 shrink-0 text-olive" />
          {message}
          <button
            type="button"
            onClick={() => setMessage('')}
            aria-label="Dismiss message"
            className="ml-auto flex h-7 w-7 items-center justify-center rounded-full text-muted hover:bg-card hover:text-ink"
          >
            <X className="h-4 w-4" />
          </button>
        </p>
      )}

      <form id="settings-form" onSubmit={handleSubmit} noValidate className="space-y-6">
        {(hasErrors || saveError) && (
          <p role="alert" className="flex items-center gap-2 rounded-md border border-gold/40 bg-gold/10 px-4 py-3 text-[13px] text-ink">
            <CircleAlert className="h-4 w-4 shrink-0 text-gold" />
            {saveError || 'Please fix the highlighted fields.'}
          </p>
        )}

        <Panel title="Announcement bar" description="The dark strip at the top of every page">
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField {...field('shippingText')} label="Left message" optional placeholder={autoShipping} maxLength={60} />
            <TextField {...field('slogan')} label="Right message" maxLength={60} />
          </div>
          <p className="mt-2 text-[12px] text-muted">
            Leave the left message empty to show “{autoShipping}” — it follows the free-delivery amount below.
          </p>
          <div className="mt-4 flex items-center justify-between gap-4 overflow-hidden rounded-md bg-ink px-4 py-2.5 text-[12px] text-white" aria-hidden="true">
            <span className="flex min-w-0 items-center gap-2">
              <Truck className="h-[15px] w-[15px] shrink-0" strokeWidth={1.8} />
              <span className="truncate">{form.shippingText.trim() || autoShipping}</span>
            </span>
            <span className="hidden truncate sm:inline">{form.slogan}</span>
          </div>
        </Panel>

        <Panel title="Delivery & returns" description="Used in the cart, checkout, product pages, FAQ and policies">
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField
              {...field('freeOver')}
              label="Free Standard Delivery on orders over"
              type="number"
              inputMode="numeric"
              min="1"
              step="1"
              trailing={<span className="text-[12px] text-muted">USD</span>}
            />
            <TextField
              {...field('standardRate')}
              label="Standard Delivery below that"
              type="number"
              inputMode="numeric"
              min="1"
              step="1"
              trailing={<span className="text-[12px] text-muted">USD</span>}
            />
            <TextField
              {...field('expressRate')}
              label="Express Delivery (any order)"
              type="number"
              inputMode="numeric"
              min="1"
              step="1"
              trailing={<span className="text-[12px] text-muted">USD</span>}
            />
            <TextField
              {...field('returnDays')}
              label="Return window"
              type="number"
              inputMode="numeric"
              min="1"
              step="1"
              trailing={<span className="text-[12px] text-muted">days</span>}
            />
          </div>
        </Panel>

        <Panel title="Contact details" description="Shown on the Contact, About, FAQ and policy pages and in the top bar">
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField {...field('phone')} label="Phone" type="tel" placeholder="+92 300 1234567" />
            <TextField {...field('whatsapp')} label="WhatsApp" type="tel" placeholder="+92 300 1234567" />
            <TextField {...field('email')} label="Email" type="email" className="sm:col-span-2" />
            <TextField {...field('hours')} label="Opening hours" placeholder="Mon – Sat, 9:00 AM – 6:00 PM" />
            <TextField {...field('replyTime')} label="Reply time" placeholder="We reply within 24 hours" />
            <TextField {...field('address1')} label="Showroom address" placeholder="Street and area" />
            <TextField {...field('address2')} label="City and postcode" optional placeholder="Lahore 54000, Pakistan" />
          </div>
        </Panel>

        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
          {canReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="inline-flex items-center gap-1.5 self-start text-[13px] font-medium text-muted underline underline-offset-4 hover:text-ink"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset to the defaults
            </button>
          ) : (
            <span />
          )}
          <div className="flex gap-3">
            <button
              type="button"
              onClick={() => {
                setForm(initial);
                setErrors({});
              }}
              disabled={!dirty}
              className={adminButton.secondary}
            >
              Discard changes
            </button>
            <button type="submit" disabled={!dirty} className={adminButton.primary}>
              Save settings
            </button>
          </div>
        </div>
      </form>

      <ConfirmDialog
        open={confirmReset}
        title="Reset all settings?"
        confirmLabel="Reset settings"
        onConfirm={handleReset}
        onClose={() => setConfirmReset(false)}
      >
        The announcement bar, delivery prices, return window and contact details go back to the values in
        src/data/storeSettings.js.
      </ConfirmDialog>
    </div>
  );
}