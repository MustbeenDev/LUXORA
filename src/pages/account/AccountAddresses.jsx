import { useState } from 'react';
import { LoaderCircle, MapPin, Pencil, Plus, Star, Trash2 } from 'lucide-react';
import { SelectField, TextField } from '../../componentscopy/checkout/FormFields';
import { COUNTRIES, DEFAULT_COUNTRY, PK_PROVINCES } from '../../data/checkoutOptions';
import { BRAND } from '../../data/siteConfig';
import { useAuth } from '../../hooks/useAuth';
import { validateAddress } from '../../utils/validation';

const LABEL_OPTIONS = ['Home', 'Office', 'Other'].map((label) => ({ value: label, label }));
const PROVINCE_OPTIONS = PK_PROVINCES.map((province) => ({ value: province, label: province }));

const emptyAddress = (user) => ({
  label: 'Home',
  firstName: user.firstName,
  lastName: user.lastName,
  phone: user.phone ?? '',
  country: DEFAULT_COUNTRY,
  address: '',
  apartment: '',
  city: '',
  province: '',
  postalCode: '',
  isDefault: user.addresses.length === 0,
});

function AddressForm({ initial, onSave, onCancel, saving }) {
  const [form, setForm] = useState(initial);
  const [errors, setErrors] = useState({});

  const update = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: undefined }));
  };
  const bind = (field) => ({
    idPrefix: 'address',
    name: field,
    value: form[field],
    error: errors[field],
    onChange: (event) => update(field, event.target.value),
  });

  const handleSubmit = (event) => {
    event.preventDefault();
    const nextErrors = validateAddress(form);
    setErrors(nextErrors);
    const firstInvalid = Object.keys(nextErrors)[0];
    if (firstInvalid) {
      document.getElementById(`address-${firstInvalid}`)?.focus();
      return;
    }
    onSave(form);
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="rounded-md border border-ink bg-card p-5 sm:p-6">
      <h2 className="mb-5 font-serif text-[22px] text-ink">{initial.id ? 'Edit address' : 'Add a new address'}</h2>
      <div className="grid gap-4 sm:grid-cols-2">
        <SelectField {...bind('label')} label="Address label" options={LABEL_OPTIONS} />
        <TextField {...bind('phone')} label="Phone number" type="tel" autoComplete="tel" />
        <TextField {...bind('firstName')} label="First name" autoComplete="given-name" />
        <TextField {...bind('lastName')} label="Last name" autoComplete="family-name" />
        <SelectField
          {...bind('country')}
          label="Country"
          options={COUNTRIES}
          className="sm:col-span-2"
          onChange={(event) => {
            update('country', event.target.value);
            update('province', '');
          }}
        />
        <TextField {...bind('address')} label="Street address" autoComplete="address-line1" className="sm:col-span-2" />
        <TextField {...bind('apartment')} label="Apartment, suite, etc." optional className="sm:col-span-2" />
        <TextField {...bind('city')} label="City" autoComplete="address-level2" />
        {form.country === 'PK' ? (
          <SelectField {...bind('province')} label="Province" options={PROVINCE_OPTIONS} placeholder="Select province" />
        ) : (
          <TextField {...bind('province')} label="State / Province" />
        )}
        <TextField {...bind('postalCode')} label="Postal code" optional autoComplete="postal-code" />
      </div>

      <label className="mt-4 flex cursor-pointer items-center gap-2.5 text-[13px] text-ink">
        <input
          type="checkbox"
          checked={form.isDefault}
          onChange={(event) => update('isDefault', event.target.checked)}
          className="h-4 w-4 cursor-pointer accent-[var(--accent-olive)]"
        />
        Use as my default address
      </label>

      <div className="mt-6 flex flex-wrap gap-3">
        <button
          type="submit"
          disabled={saving}
          className="inline-flex h-11 items-center gap-2 rounded-md bg-ink px-6 text-[13px] font-semibold text-white hover:bg-olive disabled:cursor-wait disabled:bg-olive"
        >
          {saving && <LoaderCircle className="h-4 w-4 animate-spin" />}
          Save address
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="h-11 rounded-md border border-line bg-card px-5 text-[13px] font-medium text-ink hover:border-ink"
        >
          Cancel
        </button>
      </div>
    </form>
  );
}

/** Route: /account/addresses — address book (add, edit, delete, set default). */
export default function AccountAddresses() {
  const { user, saveAddresses } = useAuth();
  const [editing, setEditing] = useState(null); // null | 'new' | address id
  const [confirmDelete, setConfirmDelete] = useState(null);
  const [saving, setSaving] = useState(false);
  const addresses = user.addresses;

  const persist = async (list) => {
    setSaving(true);
    await saveAddresses(list);
    setSaving(false);
  };

  const handleSave = async (address) => {
    let list = editing === 'new'
      ? [...addresses, address]
      : addresses.map((item) => (item.id === address.id ? address : item));
    if (address.isDefault) {
      list = list.map((item) => ({ ...item, isDefault: item === address || item.id === address.id }));
    }
    await persist(list);
    setEditing(null);
  };

  const handleDelete = (id) => {
    persist(addresses.filter((item) => item.id !== id));
    setConfirmDelete(null);
  };

  const makeDefault = (id) => persist(addresses.map((item) => ({ ...item, isDefault: item.id === id })));

  return (
    <section>
      <title>{`My Addresses | ${BRAND.name}`}</title>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-serif text-[30px] leading-none text-ink sm:text-[34px]">My Addresses</h1>
        {!editing && (
          <button
            type="button"
            onClick={() => setEditing('new')}
            className="inline-flex h-10 items-center gap-2 rounded-md bg-ink px-4 text-[13px] font-semibold text-white hover:bg-olive"
          >
            <Plus className="h-4 w-4" />
            Add address
          </button>
        )}
      </div>

      {editing && (
        <div className="mb-6">
          <AddressForm
            key={editing}
            initial={editing === 'new' ? emptyAddress(user) : addresses.find((item) => item.id === editing)}
            onSave={handleSave}
            onCancel={() => setEditing(null)}
            saving={saving}
          />
        </div>
      )}

      {addresses.length === 0 && !editing ? (
        <div className="flex flex-col items-center rounded-md border border-dashed border-line bg-card/60 px-6 py-16 text-center">
          <span className="flex h-16 w-16 items-center justify-center rounded-full bg-sand">
            <MapPin className="h-7 w-7 text-ink" strokeWidth={1.5} />
          </span>
          <h2 className="mt-5 font-serif text-[26px] text-ink">No saved addresses</h2>
          <p className="mt-2 max-w-sm text-[14px] text-muted">Save an address for faster checkout next time.</p>
        </div>
      ) : (
        <ul className="grid gap-4 md:grid-cols-2">
          {addresses.map((item) => (
            <li
              key={item.id}
              className={`flex flex-col rounded-md border bg-card p-5 ${item.isDefault ? 'border-olive' : 'border-line'}`}
            >
              <div className="flex items-center justify-between gap-3">
                <p className="text-[12px] font-semibold uppercase tracking-[0.1em] text-gold">{item.label}</p>
                {item.isDefault && (
                  <span className="rounded-full bg-olive/10 px-2.5 py-0.5 text-[11px] font-semibold text-olive">Default</span>
                )}
              </div>
              <p className="mt-3 text-[14px] font-semibold text-ink">
                {item.firstName} {item.lastName}
              </p>
              <p className="mt-1 flex-1 text-[13px] leading-relaxed text-muted">
                {item.address}
                {item.apartment && `, ${item.apartment}`}
                <br />
                {item.city}, {item.province} {item.postalCode}
                <br />
                {COUNTRIES.find((country) => country.value === item.country)?.label ?? item.country}
                <br />
                {item.phone}
              </p>

              {confirmDelete === item.id ? (
                <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-line pt-4 text-[13px]" role="alert">
                  <span className="text-muted">Delete this address?</span>
                  <button
                    type="button"
                    onClick={() => handleDelete(item.id)}
                    className="h-8 rounded-md bg-ink px-3 text-[12px] font-semibold text-white hover:bg-olive"
                  >
                    Yes, delete
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(null)}
                    className="h-8 rounded-md border border-line px-3 text-[12px] font-medium text-ink hover:border-ink"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 border-t border-line pt-4 text-[13px]">
                  <button
                    type="button"
                    onClick={() => setEditing(item.id)}
                    className="inline-flex items-center gap-1.5 font-medium text-ink hover:text-olive"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    Edit
                  </button>
                  {!item.isDefault && (
                    <button
                      type="button"
                      onClick={() => makeDefault(item.id)}
                      className="inline-flex items-center gap-1.5 font-medium text-ink hover:text-olive"
                    >
                      <Star className="h-3.5 w-3.5" />
                      Set as default
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(item.id)}
                    className="inline-flex items-center gap-1.5 text-muted hover:text-ink"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Delete
                  </button>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}