import { useState } from 'react';
import { ArrowLeft, CircleAlert, Info, SearchX, Shuffle, Tag } from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router';
import { AdminPageHeader, EmptyState, Panel } from '../../componentscopy/admin/AdminUI';
import Switch from '../../componentscopy/admin/Switch';
import { adminButton } from '../../componentscopy/admin/adminStyles';
import { TextField } from '../../componentscopy/checkout/FormFields';
import { SHIPPING_RATE } from '../../data/coupons';
import { HOME_NEWSLETTER } from '../../data/homeContent';
import { FREE_SHIPPING_THRESHOLD } from '../../data/productDetails';
import { BRAND } from '../../data/siteConfig';
import { useShop } from '../../hooks/useShop';
import {
  COUPON_TYPES,
  couponToForm,
  describeCoupon,
  formToCoupon,
  generateCode,
  getCouponUsage,
  validateCouponForm,
} from '../../utils/adminCoupons';
import { normalizeCode } from '../../utils/cart';
import { formatPrice, formatWholePrice } from '../../utils/format';

// Where to move focus for the first error, in the order fields appear.
const FOCUS_TARGETS = ['code', 'value', 'minSubtotal', 'expiresAt', 'description'];

/** "On a $200 order this saves $30." — helps check the numbers before saving. */
function exampleText(form) {
  const value = Number(form.value);
  const min = Number(form.minSubtotal) || 0;
  if (form.type === 'shipping') {
    return `Saves the ${formatPrice(SHIPPING_RATE)} Standard Delivery charge on orders under ${formatWholePrice(FREE_SHIPPING_THRESHOLD)} (Express Delivery is still charged).`;
  }
  if (!value || value < 0) return '';
  const subtotal = Math.max(200, Math.ceil(min / 100) * 100);
  const saving = form.type === 'percent' ? (subtotal * Math.min(value, 100)) / 100 : Math.min(value, subtotal);
  return `On a ${formatWholePrice(subtotal)} order this saves ${formatPrice(saving)}.`;
}

/** Routes: /admin/coupons/new and /admin/coupons/:code/edit */
export default function AdminCouponEditor() {
  const { code: codeParam } = useParams();
  const navigate = useNavigate();
  const { coupons, orders, addCoupon, updateCoupon } = useShop();

  const isNew = !codeParam;
  const coupon = isNew ? null : coupons.find((item) => item.code === codeParam) ?? null;
  const [initial] = useState(() => couponToForm(coupon));
  const [form, setForm] = useState(initial);
  const [errors, setErrors] = useState({});

  if (!isNew && !coupon) {
    return (
      <Panel>
        <EmptyState icon={SearchX} title="Coupon not found" text={`There is no coupon with the code ${codeParam}.`}>
          <Link to="/admin/coupons" className={adminButton.secondary}>
            Back to coupons
          </Link>
        </EmptyState>
      </Panel>
    );
  }

  const update = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: undefined }));
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    const nextErrors = validateCouponForm(form, coupons, initial, isNew);
    setErrors(nextErrors);
    const firstError = FOCUS_TARGETS.find((field) => nextErrors[field]);
    if (firstError) {
      document.getElementById(`coupon-${firstError}`)?.focus();
      return;
    }
    const saved = formToCoupon(form);
    if (isNew) {
      addCoupon(saved);
      navigate('/admin/coupons', { state: { flash: `${saved.code} was created.` } });
    } else {
      const { code, ...changes } = saved;
      updateCoupon(coupon.code, changes);
      navigate('/admin/coupons', { state: { flash: `${code} was saved.` } });
    }
  };

  const code = normalizeCode(form.code);
  // Until a value is typed, the preview uses the example from the placeholder.
  const preview = formToCoupon({ ...form, value: form.value || (form.type === 'percent' ? '15' : '50') });
  const usage = coupon ? getCouponUsage(orders)[coupon.code] : null;
  const hasErrors = Object.values(errors).some(Boolean);
  const example = exampleText(form);

  return (
    <>
      <title>{`${isNew ? 'Add coupon' : `Edit ${coupon.code}`} | ${BRAND.name} Admin`}</title>
      <AdminPageHeader
        title={isNew ? 'Add coupon' : coupon.code}
        description={isNew ? 'Customers enter the code in the cart or at checkout.' : coupon.description}
      >
        <Link to="/admin/coupons" className="mb-3 inline-flex items-center gap-1.5 text-[13px] text-muted hover:text-ink">
          <ArrowLeft className="h-4 w-4" />
          All coupons
        </Link>
      </AdminPageHeader>

      <form onSubmit={handleSubmit} noValidate className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
        {hasErrors && (
          <p role="alert" className="flex items-center gap-2 rounded-md border border-gold/40 bg-gold/10 px-4 py-3 text-[13px] text-ink xl:col-span-2">
            <CircleAlert className="h-4 w-4 shrink-0 text-gold" />
            Please fix the highlighted fields.
          </p>
        )}

        <div className="min-w-0 space-y-6">
          <Panel title="Code">
            {isNew ? (
              <div className="flex items-start gap-2.5">
                <TextField
                  idPrefix="coupon"
                  name="code"
                  label="Coupon code"
                  className="flex-1"
                  value={form.code}
                  error={errors.code}
                  onChange={(event) => update('code', event.target.value.toUpperCase().replace(/\s/g, ''))}
                  placeholder="e.g. SUMMER20"
                  autoComplete="off"
                  maxLength={20}
                />
                <button type="button" onClick={() => update('code', generateCode())} className={`${adminButton.secondary} mt-[26px] h-11`}>
                  <Shuffle className="h-4 w-4" />
                  Generate
                </button>
              </div>
            ) : (
              <p className="text-[13px] text-muted">
                <span className="font-mono text-[18px] font-semibold tracking-wide text-ink">{coupon.code}</span>
                <span className="mt-1 block">
                  A code can’t be changed once it’s created, so past orders keep pointing to it. To use a different
                  code, create a new coupon.
                </span>
              </p>
            )}
          </Panel>

          <Panel title="Discount">
            <fieldset>
              <legend className="sr-only">Discount type</legend>
              <div className="grid gap-2.5 sm:grid-cols-3">
                {COUPON_TYPES.map((type) => (
                  <label
                    key={type.value}
                    className="flex cursor-pointer flex-col rounded-md border border-line p-3.5 hover:border-ink has-checked:border-ink has-checked:bg-sand/50 has-focus-visible:ring-2 has-focus-visible:ring-gold/30"
                  >
                    <input
                      type="radio"
                      name="coupon-type"
                      value={type.value}
                      checked={form.type === type.value}
                      onChange={() => update('type', type.value)}
                      className="sr-only"
                    />
                    <span className="text-[13.5px] font-semibold text-ink">{type.label}</span>
                    <span className="mt-0.5 text-[12px] text-muted">{type.hint}</span>
                  </label>
                ))}
              </div>
            </fieldset>

            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              {form.type !== 'shipping' && (
                <TextField
                  idPrefix="coupon"
                  name="value"
                  label={form.type === 'percent' ? 'Percentage off' : 'Amount off (USD)'}
                  type="number"
                  inputMode="decimal"
                  min="0"
                  step={form.type === 'percent' ? '1' : '0.01'}
                  value={form.value}
                  error={errors.value}
                  onChange={(event) => update('value', event.target.value)}
                  placeholder={form.type === 'percent' ? '15' : '50'}
                  trailing={<span className="text-[12px] text-muted">{form.type === 'percent' ? '%' : 'USD'}</span>}
                />
              )}
              <TextField
                idPrefix="coupon"
                name="minSubtotal"
                label="Minimum order"
                optional
                type="number"
                inputMode="decimal"
                min="0"
                value={form.minSubtotal}
                error={errors.minSubtotal}
                onChange={(event) => update('minSubtotal', event.target.value)}
                placeholder="No minimum"
                trailing={<span className="text-[12px] text-muted">USD</span>}
              />
            </div>
            {example && <p className="mt-3 text-[12.5px] text-muted">{example}</p>}
          </Panel>

          <Panel title="Details">
            <div className="grid gap-4 sm:grid-cols-2">
              <TextField
                idPrefix="coupon"
                name="expiresAt"
                label="Last day it works"
                optional
                type="date"
                value={form.expiresAt}
                error={errors.expiresAt}
                onChange={(event) => update('expiresAt', event.target.value)}
              />
              <div className="sm:col-span-2">
                <TextField
                  idPrefix="coupon"
                  name="description"
                  label="Description customers see"
                  optional
                  value={form.description}
                  error={errors.description}
                  onChange={(event) => update('description', event.target.value)}
                  placeholder={describeCoupon(preview)}
                  maxLength={80}
                />
                <p className="mt-1.5 text-[12px] text-muted">Leave it empty to use “{describeCoupon(preview)}”.</p>
              </div>
            </div>
          </Panel>
        </div>

        <div className="min-w-0 space-y-6">
          <Panel title="Status">
            <div className="space-y-5">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p id="coupon-active-label" className="text-[14px] font-medium text-ink">
                    Active
                  </p>
                  <p className="text-[12.5px] text-muted">{form.active ? 'Customers can use this code.' : 'The code is switched off.'}</p>
                </div>
                <Switch id="coupon-active" checked={form.active} labelledBy="coupon-active-label" onChange={(value) => update('active', value)} />
              </div>
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p id="coupon-showInCart-label" className="text-[14px] font-medium text-ink">
                    Suggest in the cart
                  </p>
                  <p className="text-[12.5px] text-muted">Shown under the coupon box. The first one marked is used.</p>
                </div>
                <Switch
                  id="coupon-showInCart"
                  checked={form.showInCart}
                  labelledBy="coupon-showInCart-label"
                  onChange={(value) => update('showInCart', value)}
                />
              </div>
              {code && code === HOME_NEWSLETTER.couponCode && (
                <p className="flex gap-2 rounded-md bg-sand/60 px-3 py-2.5 text-[12.5px] leading-relaxed text-ink">
                  <Info className="mt-0.5 h-4 w-4 shrink-0 text-olive" />
                  New newsletter subscribers on the Home page are given this code. If you switch it off, change
                  couponCode in src/data/homeContent.js too.
                </p>
              )}
            </div>
          </Panel>

          <Panel title="Preview" description="How it looks in the cart">
            <p className="flex min-w-0 items-center gap-2 rounded-md border border-dashed border-olive/50 bg-olive/10 px-3 py-2.5 text-[12.5px] text-ink">
              <Tag className="h-4 w-4 shrink-0 text-olive" strokeWidth={1.8} />
              <span className="font-semibold">{code || 'CODE'}</span>
              <span className="truncate text-muted">— {preview.description}</span>
            </p>
            {usage && (
              <dl className="mt-4 grid grid-cols-3 gap-2 border-t border-line pt-4 text-center">
                <div>
                  <dt className="text-[11.5px] text-muted">Orders</dt>
                  <dd className="text-[15px] font-semibold text-ink">{usage.orders}</dd>
                </div>
                <div>
                  <dt className="text-[11.5px] text-muted">Discount</dt>
                  <dd className="text-[15px] font-semibold text-ink">{formatPrice(usage.discount)}</dd>
                </div>
                <div>
                  <dt className="text-[11.5px] text-muted">Sales</dt>
                  <dd className="text-[15px] font-semibold text-ink">{formatPrice(usage.sales)}</dd>
                </div>
              </dl>
            )}
            {!isNew && !usage && <p className="mt-4 text-[12.5px] text-muted">Not used in any orders yet.</p>}
          </Panel>

          <div className="flex gap-3">
            <button type="submit" className={`${adminButton.primary} flex-1`}>
              {isNew ? 'Create coupon' : 'Save changes'}
            </button>
            <Link to="/admin/coupons" className={adminButton.secondary}>
              Cancel
            </Link>
          </div>
        </div>
      </form>
    </>
  );
}