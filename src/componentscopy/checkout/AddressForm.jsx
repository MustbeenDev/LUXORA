import { COUNTRIES, PK_PROVINCES } from '../../data/checkoutOptions';
import { CheckoutSection, SelectField, TextField } from './FormFields';

const PROVINCE_OPTIONS = PK_PROVINCES.map((province) => ({ value: province, label: province }));

/** Steps 1 & 2: contact details and shipping address. */
export default function AddressForm({ form, errors, onChange }) {
  const bind = (field) => ({
    name: field,
    value: form[field],
    error: errors[field],
    onChange: (event) => onChange(field, event.target.value),
  });

  const isPakistan = form.country === 'PK';

  return (
    <>
      <CheckoutSection step={1} title="Contact">
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField {...bind('email')} label="Email address" type="email" autoComplete="email" placeholder="you@example.com" />
          <TextField
            {...bind('phone')}
            label="Phone number"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            placeholder="+92 300 1234567"
          />
        </div>
      </CheckoutSection>

      <CheckoutSection step={2} title="Shipping Address">
        <div className="grid gap-4 sm:grid-cols-2">
          <SelectField
            {...bind('country')}
            label="Country"
            options={COUNTRIES}
            autoComplete="country"
            className="sm:col-span-2"
            onChange={(event) => {
              onChange('country', event.target.value);
              onChange('province', '');
            }}
          />
          <TextField {...bind('firstName')} label="First name" autoComplete="given-name" />
          <TextField {...bind('lastName')} label="Last name" autoComplete="family-name" />
          <TextField
            {...bind('address')}
            label="Street address"
            autoComplete="address-line1"
            placeholder="House number and street name"
            className="sm:col-span-2"
          />
          <TextField
            {...bind('apartment')}
            label="Apartment, suite, etc."
            optional
            autoComplete="address-line2"
            className="sm:col-span-2"
          />
          <TextField {...bind('city')} label="City" autoComplete="address-level2" />
          {isPakistan ? (
            <SelectField
              {...bind('province')}
              label="Province"
              options={PROVINCE_OPTIONS}
              placeholder="Select province"
              autoComplete="address-level1"
            />
          ) : (
            <TextField {...bind('province')} label="State / Province" autoComplete="address-level1" />
          )}
          <TextField {...bind('postalCode')} label="Postal code" optional autoComplete="postal-code" />
          <div className="sm:col-span-2">
            <label htmlFor="checkout-notes" className="mb-1.5 block text-[12.5px] font-medium text-ink">
              Delivery notes <span className="font-normal text-muted">(optional)</span>
            </label>
            <textarea
              id="checkout-notes"
              rows={3}
              value={form.notes}
              onChange={(event) => onChange('notes', event.target.value)}
              placeholder="Landmark, floor, best time to deliver…"
              className="w-full resize-y rounded-md border border-line bg-card px-3 py-2.5 text-[13.5px] text-ink placeholder:text-muted/70 focus:border-gold focus:outline-none focus:ring-2 focus:ring-gold/20"
            />
          </div>
        </div>

        <label className="mt-4 flex cursor-pointer items-center gap-2.5 text-[13px] text-ink">
          <input
            type="checkbox"
            checked={form.saveInfo}
            onChange={(event) => onChange('saveInfo', event.target.checked)}
            className="h-4 w-4 cursor-pointer accent-[var(--accent-olive)]"
          />
          Save this information for next time
        </label>
      </CheckoutSection>
    </>
  );
}