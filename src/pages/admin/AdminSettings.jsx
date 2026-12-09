import { useEffect, useRef, useState } from 'react';
import { Camera, CircleAlert, CircleCheck, Crop, ImagePlus, RotateCcw, Trash2, Truck, Upload, X } from 'lucide-react';
import { useSearchParams } from 'react-router';
import { AdminPageHeader, Panel } from '../../componentscopy/admin/AdminUI';
import ConfirmDialog from '../../componentscopy/admin/ConfirmDialog';
import EmailPanel from '../../componentscopy/admin/EmailPanel';
import { adminButton } from '../../componentscopy/admin/adminStyles';
import { TextField } from '../../componentscopy/checkout/FormFields';
import { BRAND } from '../../data/siteConfig';
import { STORE_SETTINGS, hasSavedSettings, resetSettings, saveSettings } from '../../data/storeSettings';
import { formatWholePrice } from '../../utils/format';
import { isValidEmail } from '../../utils/validation';
import { useAuth } from '../../hooks/useAuth';
import * as authService from '../../services/authService';
import { getStartupData, setStartupLogo } from '../../services/startup';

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
  const [saving, setSaving] = useState(false);
  const [canReset] = useState(hasSavedSettings);
  const alertRef = useRef(null);
  const { user, updateProfile } = useAuth();
  const profileInitial = {
    firstName: user?.firstName ?? '',
    lastName: user?.lastName ?? '',
    email: user?.email ?? '',
    phone: user?.phone ?? '',
    gender: user?.gender ?? 'Prefer not to say',
    bio: user?.bio ?? '',
    jobTitle: user?.jobTitle ?? '',
    profilePicture: user?.profilePicture ?? '',
  };
  const [profile, setProfile] = useState(profileInitial);
  const [editingProfile, setEditingProfile] = useState(false);
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileMessage, setProfileMessage] = useState('');
  const [profileError, setProfileError] = useState('');
  const [profileErrors, setProfileErrors] = useState({});
  const profileInputRef = useRef(null);
  const logoInputRef = useRef(null);
  const [logo, setLogo] = useState(() => getStartupData().settings?.logo || STORE_SETTINGS.logo || '');
  const [logoInitial, setLogoInitial] = useState(() => getStartupData().settings?.logo || STORE_SETTINGS.logo || '');
  const [logoSaving, setLogoSaving] = useState(false);
  const [logoMessage, setLogoMessage] = useState('');
  const [logoError, setLogoError] = useState('');
  const [cropDialogOpen, setCropDialogOpen] = useState(false);
  const [cropTarget, setCropTarget] = useState('');
  const [imageSource, setImageSource] = useState('');
  const [aspectRatio, setAspectRatio] = useState('square');

  // The "saved" message is shown once, then removed from the address.
  useEffect(() => {
    if (searchParams.has('saved')) setSearchParams({}, { replace: true });
  }, [searchParams, setSearchParams]);

  // A server error shows at the top of the form — bring it into view (the Save button may be far below).
  useEffect(() => {
    if (saveError) alertRef.current?.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }, [saveError]);

  useEffect(() => {
    if (!editingProfile) setProfile(profileInitial);
  }, [user]);

  const profileDirty = JSON.stringify(profile) !== JSON.stringify(profileInitial);

  const updateProfileField = (field, value) => {
    setProfile((current) => ({ ...current, [field]: value }));
    setProfileErrors((current) => ({ ...current, [field]: undefined }));
  };

  const readImage = (event, target) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      target === 'profile' ? setProfileError('Profile images must be JPG, JPEG, PNG or WEBP.') : setLogoError('Store logos must be JPG, JPEG, PNG or WEBP.');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      target === 'profile' ? setProfileError('The profile image must be smaller than 2 MB.') : setLogoError('The store logo must be smaller than 2 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setImageSource(String(reader.result));
      setCropTarget(target);
      setAspectRatio(target === 'profile' ? 'square' : 'wide');
      setCropDialogOpen(true);
      target === 'profile' ? setProfileError('') : setLogoError('');
    };
    reader.readAsDataURL(file);
  };

  const cancelProfile = () => {
    setProfile(profileInitial);
    setProfileErrors({});
    setProfileError('');
    setEditingProfile(false);
  };

  const saveProfile = async (event) => {
    event.preventDefault();
    if (profileSaving) return;
    const errors = {};
    if (!profile.firstName.trim()) errors.firstName = 'Please enter your first name.';
    else if (profile.firstName.trim().length > 50) errors.firstName = 'Use 50 characters or fewer.';
    if (!profile.lastName.trim()) errors.lastName = 'Please enter your last name.';
    else if (profile.lastName.trim().length > 50) errors.lastName = 'Use 50 characters or fewer.';
    if (!isValidEmail(profile.email)) errors.email = 'Enter a valid email address.';
    const digits = profile.phone.replace(/\D/g, '');
    if (profile.phone && (digits.length < 10 || digits.length > 15)) errors.phone = 'Enter a valid phone number.';
    if (profile.bio.length > 300) errors.bio = 'Use 300 characters or fewer.';
    if (profile.jobTitle.length > 80) errors.jobTitle = 'Use 80 characters or fewer.';
    setProfileErrors(errors);
    if (Object.values(errors).some(Boolean)) return;
    setProfileSaving(true);
    setProfileError('');
    setProfileMessage('');
    try {
      await updateProfile(profile);
      setEditingProfile(false);
      setProfileMessage('Profile changes saved successfully.');
    } catch (error) {
      setProfileError(error.fields?.email || error.message);
    } finally {
      setProfileSaving(false);
    }
  };

  const saveLogo = async () => {
    setLogoSaving(true);
    setLogoError('');
    setLogoMessage('');
    try {
      await authService.saveStoreLogo(logo);
      setLogoInitial(logo);
      setLogoMessage('Store logo saved successfully.');
    } catch (error) {
      setLogoError(error.message);
    } finally {
      setLogoSaving(false);
    }
  };

  const removeLogo = async () => {
    setLogo('');
    setLogoSaving(true);
    setLogoError('');
    setLogoMessage('');
    try {
      await authService.saveStoreLogo('');
      setLogoInitial('');
      setLogoMessage('Store logo removed successfully.');
    } catch (error) {
      setLogoError(error.message);
    } finally {
      setLogoSaving(false);
    }
  };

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

  // Saves on the server, then reloads: settings are read when the site loads, so every page uses them.
  const runAndReload = async (action, savedKey) => {
    setSaving(true);
    setSaveError('');
    try {
      await action();
      window.location.replace(`/admin/settings?saved=${savedKey}`);
    } catch (error) {
      setSaveError(error.message);
      setSaving(false);
    }
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    if (saving) return;
    const nextErrors = validate(form);
    setErrors(nextErrors);
    const firstError = FIELD_ORDER.find((name) => nextErrors[name]);
    if (firstError) {
      document.getElementById(`settings-${firstError}`)?.focus();
      return;
    }
    runAndReload(() => saveSettings(formToSettings(form)), 'saved');
  };

  const handleReset = () => {
    setConfirmReset(false);
    runAndReload(resetSettings, 'reset');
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
          <button type="submit" form="settings-form" disabled={!dirty || saving} className={adminButton.primary}>
            {saving ? 'Saving…' : 'Save settings'}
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
          <p ref={alertRef} role="alert" className="flex items-center gap-2 rounded-md border border-gold/40 bg-gold/10 px-4 py-3 text-[13px] text-ink">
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
              disabled={saving}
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
                setSaveError('');
              }}
              disabled={!dirty || saving}
              className={adminButton.secondary}
            >
              Discard changes
            </button>
            <button type="submit" disabled={!dirty || saving} className={adminButton.primary}>
              {saving ? 'Saving…' : 'Save settings'}
            </button>
          </div>
        </div>
      </form>

      <div className="mt-8">
        <EmailPanel />
      </div>

      <ConfirmDialog
        open={confirmReset}
        title="Reset all settings?"
        confirmLabel="Reset settings"
        onConfirm={handleReset}
        onClose={() => setConfirmReset(false)}
      >
        The announcement bar, delivery prices, return window and contact details go back to the default values
        in src/data/storeSettings.js.
      </ConfirmDialog>

      <div className="mb-6 space-y-6">
        {profileMessage && (
          <p role="status" className="flex items-center gap-2 rounded-md border border-olive/30 bg-olive/10 px-4 py-3 text-[13px] text-ink">
            <CircleCheck className="h-4 w-4 text-olive" />{profileMessage}
          </p>
        )}
        {profileError && (
          <p role="alert" className="flex items-center gap-2 rounded-md border border-gold/40 bg-gold/10 px-4 py-3 text-[13px] text-ink">
            <CircleAlert className="h-4 w-4 text-gold" />{profileError}
          </p>
        )}

        <form onSubmit={saveProfile} noValidate>
          <Panel
            title="Personal Information"
            description="Your administrator identity and public account details"
            action={!editingProfile ? (
              <button type="button" onClick={() => setEditingProfile(true)} className={adminButton.secondary}>Edit Profile</button>
            ) : null}
          >
            <div className="grid gap-6 lg:grid-cols-[180px_minmax(0,1fr)]">
              <div className="flex flex-col items-center">
                <button
                  type="button"
                  disabled={!editingProfile}
                  onClick={() => profileInputRef.current?.click()}
                  className="group relative h-32 w-32 overflow-hidden rounded-full border border-line bg-sand disabled:cursor-default"
                  aria-label="Change profile picture"
                >
                  {profile.profilePicture ? (
                    <img src={profile.profilePicture} alt="Admin profile" className="h-full w-full object-cover" />
                  ) : (
                    <span className="flex h-full w-full items-center justify-center font-serif text-[38px] text-ink">
                      {(profile.firstName?.[0] || 'A')}{(profile.lastName?.[0] || '')}
                    </span>
                  )}
                  {editingProfile && (
                    <span className="absolute inset-x-0 bottom-0 flex h-9 items-end justify-center pb-2 bg-ink/75 text-[11px] font-semibold text-white"><Camera className="mr-1 h-3.5 w-3.5" />Change</span>
                  )}
                </button>
                <input ref={profileInputRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(event) => readImage(event, 'profile')} />
                {editingProfile && (
                  <div className="mt-3 flex gap-2">
                    <button type="button" onClick={() => profileInputRef.current?.click()} className="inline-flex items-center gap-1.5 text-[12px] font-medium text-ink hover:text-olive"><Upload className="h-3.5 w-3.5" />Upload</button>
                    {profile.profilePicture && <button type="button" onClick={() => { setImageSource(profile.profilePicture); setCropTarget('profile'); setAspectRatio('square'); setCropDialogOpen(true); }} className="inline-flex items-center gap-1.5 text-[12px] font-medium text-ink hover:text-olive"><Crop className="h-3.5 w-3.5" />Crop</button>}
                  </div>
                )}
                <p className="mt-2 text-center text-[11.5px] text-muted">JPG, PNG or WEBP<br />Maximum 2 MB</p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <TextField idPrefix="profile" name="firstName" label="First Name" value={profile.firstName} disabled={!editingProfile} error={profileErrors.firstName} onChange={(event) => updateProfileField('firstName', event.target.value)} />
                <TextField idPrefix="profile" name="lastName" label="Last Name" value={profile.lastName} disabled={!editingProfile} error={profileErrors.lastName} onChange={(event) => updateProfileField('lastName', event.target.value)} />
                <TextField idPrefix="profile" name="email" label="Email Address" type="email" value={profile.email} disabled={!editingProfile} error={profileErrors.email} onChange={(event) => updateProfileField('email', event.target.value)} />
                <TextField idPrefix="profile" name="phone" label="Phone Number" type="tel" value={profile.phone} disabled={!editingProfile} error={profileErrors.phone} onChange={(event) => updateProfileField('phone', event.target.value)} />
                <label className="block"><span className="mb-1.5 block text-[12.5px] font-medium text-ink">Gender</span><select disabled={!editingProfile} value={profile.gender} onChange={(event) => updateProfileField('gender', event.target.value)} className="h-11 w-full rounded-md border border-line bg-card px-3 text-[13.5px] text-ink disabled:bg-sand disabled:text-muted"><option>Male</option><option>Female</option><option>Other</option><option>Prefer not to say</option></select></label>
                <TextField idPrefix="profile" name="jobTitle" label="Job Title" optional value={profile.jobTitle} disabled={!editingProfile} error={profileErrors.jobTitle} onChange={(event) => updateProfileField('jobTitle', event.target.value)} />
                <div className="sm:col-span-2">
                  <label className="block"><span className="mb-1.5 block text-[12.5px] font-medium text-ink">Additional Personal Details</span><textarea disabled={!editingProfile} maxLength={300} rows={3} value={profile.bio} onChange={(event) => updateProfileField('bio', event.target.value)} placeholder="A short professional description" className="w-full resize-none rounded-md border border-line bg-card px-3 py-2.5 text-[13.5px] text-ink disabled:bg-sand disabled:text-muted" /><span className="mt-1 block text-right text-[11.5px] text-muted">{profile.bio.length}/300</span></label>
                  {profileErrors.bio && <p className="mt-1 text-[12px] text-gold">{profileErrors.bio}</p>}
                </div>
              </div>
            </div>
            {editingProfile && (
              <div className="mt-6 flex flex-col-reverse gap-3 border-t border-line pt-5 sm:flex-row sm:justify-end"><button type="button" onClick={cancelProfile} disabled={profileSaving} className={adminButton.secondary}>Cancel</button><button type="submit" disabled={profileSaving || !profileDirty} className={adminButton.primary}>{profileSaving ? 'Saving…' : 'Save Changes'}</button></div>
            )}
          </Panel>
        </form>

        <Panel title="Store Logo" description="The brand mark used across the LUXORA store">
          {logoMessage && <p role="status" className="mb-4 flex items-center gap-2 text-[13px] text-olive"><CircleCheck className="h-4 w-4" />{logoMessage}</p>}
          {logoError && <p role="alert" className="mb-4 flex items-center gap-2 text-[13px] text-gold"><CircleAlert className="h-4 w-4" />{logoError}</p>}
          <div className="grid items-center gap-5 sm:grid-cols-[180px_1fr]">
            <div className="flex h-32 items-center justify-center overflow-hidden rounded-md border border-line bg-sand p-5">
              {logo ? <img src={logo} alt="Store logo preview" className="max-h-full max-w-full object-contain" /> : <div className="text-center"><ImagePlus className="mx-auto h-7 w-7 text-muted" /><span className="mt-2 block text-[12px] text-muted">No logo uploaded</span></div>}
            </div>
            <div>
              <p className="text-[13.5px] text-muted">Upload a clear, high-quality logo with a transparent or light background.</p>
              <p className="mt-1 text-[11.5px] text-muted">JPG, PNG or WEBP · Maximum 2 MB</p>
              <input ref={logoInputRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(event) => readImage(event, 'logo')} />
              <div className="mt-4 flex flex-wrap gap-2">
                <button type="button" onClick={() => logoInputRef.current?.click()} disabled={logoSaving} className={adminButton.secondary}><Upload className="h-4 w-4" />{logo ? 'Replace Logo' : 'Upload Logo'}</button>
                {logo && <button type="button" onClick={() => { setImageSource(logo); setCropTarget('logo'); setAspectRatio('wide'); setCropDialogOpen(true); }} disabled={logoSaving} className={adminButton.secondary}><Crop className="h-4 w-4" />Crop Logo</button>}
                {logo && <button type="button" onClick={removeLogo} disabled={logoSaving} className={adminButton.secondary}><Trash2 className="h-4 w-4" />Remove</button>}
                <button type="button" onClick={saveLogo} disabled={logoSaving || logo === logoInitial} className={adminButton.primary}>{logoSaving ? 'Saving…' : 'Save Logo'}</button>
              </div>
            </div>
          </div>
        </Panel>
      </div>

      <ImageCropDialog open={cropDialogOpen} source={imageSource} title={cropTarget === 'profile' ? 'Crop Profile Picture' : 'Crop Store Logo'} aspect={aspectRatio} onApply={(croppedImage) => {
        if (cropTarget === 'profile') updateProfileField('profilePicture', croppedImage);
        else setLogo(croppedImage);
        setCropDialogOpen(false);
      }} onClose={() => setCropDialogOpen(false)} />
    </div>
  );
}

function ImageCropDialog({ open, source, title = 'Crop Image', aspect = 'square', onApply, onClose }) {
  const canvasRef = useRef(null);
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const dragRef = useRef(null);
  const [image, setImage] = useState(null);

  useEffect(() => {
    if (!open || !source) return undefined;
    setZoom(1);
    setOffset({ x: 0, y: 0 });
    const nextImage = new Image();
    nextImage.onload = () => setImage(nextImage);
    nextImage.src = source;
  }, [open, source]);

  useEffect(() => {
    if (!open || !image || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    const width = aspect === 'wide' ? 360 : 320;
    const height = aspect === 'wide' ? 160 : 320;
    canvas.width = width;
    canvas.height = height;
    const baseScale = Math.max(width / image.width, height / image.height);
    const scale = baseScale * zoom;
    const drawWidth = image.width * scale;
    const drawHeight = image.height * scale;
    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = '#f3efe8';
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(image, (width - drawWidth) / 2 + offset.x, (height - drawHeight) / 2 + offset.y, drawWidth, drawHeight);
  }, [open, image, zoom, offset, aspect]);

  if (!open) return null;

  const startDrag = (event) => {
    dragRef.current = { x: event.clientX, y: event.clientY, offset };
    event.currentTarget.setPointerCapture?.(event.pointerId);
  };
  const moveDrag = (event) => {
    if (!dragRef.current) return;
    setOffset({
      x: dragRef.current.offset.x + event.clientX - dragRef.current.x,
      y: dragRef.current.offset.y + event.clientY - dragRef.current.y,
    });
  };

  const applyCrop = () => {
    if (!image) return;
    const outputWidth = aspect === 'wide' ? 800 : 800;
    const outputHeight = aspect === 'wide' ? 360 : 800;
    const canvas = document.createElement('canvas');
    canvas.width = outputWidth;
    canvas.height = outputHeight;
    const ctx = canvas.getContext('2d');
    const previewWidth = aspect === 'wide' ? 360 : 320;
    const previewHeight = aspect === 'wide' ? 160 : 320;
    const baseScale = Math.max(previewWidth / image.width, previewHeight / image.height);
    const scale = baseScale * zoom;
    const drawWidth = image.width * scale;
    const drawHeight = image.height * scale;
    const ratioX = outputWidth / previewWidth;
    const ratioY = outputHeight / previewHeight;
    ctx.drawImage(
      image,
      ((previewWidth - drawWidth) / 2 + offset.x) * ratioX,
      ((previewHeight - drawHeight) / 2 + offset.y) * ratioY,
      drawWidth * ratioX,
      drawHeight * ratioY,
    );
    onApply(canvas.toDataURL('image/jpeg', 0.92));
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-ink/55 p-4" role="dialog" aria-modal="true" aria-label={title}>
      <div className="w-full max-w-md rounded-lg border border-line bg-card p-5 shadow-xl">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-serif text-[21px] text-ink">{title}</h2>
          <button type="button" onClick={onClose} className="flex h-8 w-8 items-center justify-center rounded-full text-muted hover:bg-sand hover:text-ink" aria-label="Close crop dialog"><X className="h-4 w-4" /></button>
        </div>
        <div className={`mx-auto overflow-hidden ${aspect === 'wide' ? 'w-full max-w-[360px]' : 'w-80 max-w-full'} rounded-md border border-line bg-sand`}>
          <canvas
            ref={canvasRef}
            className={`block h-auto w-full cursor-move touch-none ${aspect === 'wide' ? 'aspect-[9/4]' : 'aspect-square'}`}
            onPointerDown={startDrag}
            onPointerMove={moveDrag}
            onPointerUp={() => { dragRef.current = null; }}
            onPointerLeave={() => { dragRef.current = null; }}
          />
        </div>
        <label className="mt-4 block text-[12.5px] font-medium text-ink">
          Zoom
          <input type="range" min="1" max="3" step="0.01" value={zoom} onChange={(event) => setZoom(Number(event.target.value))} className="mt-2 w-full accent-[#1f2a24]" />
        </label>
        <p className="mt-2 text-[12px] text-muted">Drag the image to reposition it, then apply your crop.</p>
        <div className="mt-5 flex justify-end gap-2">
          <button type="button" onClick={onClose} className={adminButton.secondary}>Cancel</button>
          <button type="button" onClick={applyCrop} disabled={!image} className={adminButton.primary}>Apply Crop</button>
        </div>
      </div>
    </div>
  );
}