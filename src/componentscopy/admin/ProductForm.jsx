import { useState } from 'react';
import { Check, CircleAlert } from 'lucide-react';
import { COLOR_OPTIONS, MATERIAL_OPTIONS } from '../../data/filterOptions';
import { getCategories, getCategoryPathLabel } from '../../data/categoryTree';
import CategoryPicker from '../common/CategoryPicker';
import { formToProduct, validateProductForm } from '../../utils/adminProducts';
import { FieldError, SelectField, TextField } from '../checkout/FormFields';
import ImageWithFallback from '../common/ImageWithFallback';
import { Panel } from './AdminUI';
import { adminButton } from './adminStyles';
import Switch from './Switch';
import OfferCountdown from '../common/OfferCountdown';
import { formatPrice } from '../../utils/format';
import { getOfferStatus, localPartsToIso } from '../../utils/offers';

const BADGES = [
  { value: '', label: 'None' },
  { value: 'new', label: 'New' },
  { value: 'sale', label: 'Sale' },
];

// Where to move focus for the first error, in the order fields appear.
const FOCUS_TARGETS = [
  ['name', 'product-name'],
  ['subtitle', 'product-subtitle'],
  ['description', 'product-description'],
  ['price', 'product-price'],
  ['oldPrice', 'product-oldPrice'],
  ['image', 'product-image'],
  ['size', 'product-width'],
  ['weight', 'product-weight'],
  ['materials', 'product-material-wood'],
  ['finishes', `product-finish-${COLOR_OPTIONS[0].value}`],
  ['stockQuantity', 'product-stockQuantity'],
  ['offerDiscountValue', 'product-offerDiscountValue'],
  ['offerStartAt', 'product-offerStartDate'],
  ['offerEndAt', 'product-offerEndDate'],
];

const LIGHT_FINISHES = new Set(['cream', 'beige']);

/**
 * Add / edit product form. Calls onSubmit with the product fields when everything is valid.
 * onSubmit saves on the server; if it throws, the server's message is shown on the form.
 */
export default function ProductForm({ initialValues, products, editingId = null, submitLabel, onSubmit, onCancel }) {
  const [form, setForm] = useState(initialValues);
  const [errors, setErrors] = useState({});
  const [saveError, setSaveError] = useState('');
  const [saving, setSaving] = useState(false);

  const update = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    const errorKey = ['width', 'depth', 'height'].includes(field) ? 'size' : field;
    if (errors[errorKey]) setErrors((prev) => ({ ...prev, [errorKey]: undefined }));
  };

  const toggleValue = (field, value) =>
    update(field, form[field].includes(value) ? form[field].filter((item) => item !== value) : [...form[field], value]);

  const showErrors = (nextErrors) => {
    setErrors(nextErrors);
    const firstError = FOCUS_TARGETS.find(([field]) => nextErrors[field]);
    if (firstError) document.getElementById(firstError[1])?.focus();
    return Boolean(firstError);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (saving) return;
    setSaveError('');
    if (showErrors(validateProductForm(form, products, editingId))) return;

    setSaving(true);
    try {
      await onSubmit(formToProduct(form)); // the page moves on when it's saved
    } catch (error) {
      // The server checks every field again; its messages use the same field names as this form.
      if (!showErrors(error.fields ?? {})) setSaveError(error.message);
      setSaving(false);
    }
  };

  const hasErrors = Object.values(errors).some(Boolean);
  const defaultFinish = COLOR_OPTIONS.find((option) => option.value === form.finishes[0]);
  const startAt = localPartsToIso(form.offerStartDate, form.offerStartTime);
  const endAt = localPartsToIso(form.offerEndDate, form.offerEndTime);
  const previewOffer = {
    enabled: form.offerEnabled,
    discountType: form.offerDiscountType,
    discountValue: Number(form.offerDiscountValue),
    startAt,
    endAt,
  };
  const previewStatus = getOfferStatus(previewOffer);
  const basePrice = Number(form.price) || 0;
  const previewFinal =
    previewOffer.discountType === 'fixed'
      ? Math.max(0, basePrice - previewOffer.discountValue)
      : Math.max(0, basePrice * (1 - previewOffer.discountValue / 100));
  const previewPercent =
    previewOffer.discountType === 'percentage'
      ? previewOffer.discountValue
      : basePrice > 0
      ? Math.round((previewOffer.discountValue / basePrice) * 100)
      : 0;

  const field = (name) => ({
    idPrefix: 'product',
    name,
    value: form[name],
    error: errors[name],
    onChange: (event) => update(name, event.target.value),
  });

  return (
    <form id="product-form" onSubmit={handleSubmit} noValidate className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
      {hasErrors && (
        <p role="alert" className="flex items-center gap-2 rounded-md border border-gold/40 bg-gold/10 px-4 py-3 text-[13px] text-ink xl:col-span-2">
          <CircleAlert className="h-4 w-4 shrink-0 text-gold" />
          Please fix the highlighted fields.
        </p>
      )}

      <div className="min-w-0 space-y-6">
        <Panel title="Product details">
          <div className="space-y-4">
            <TextField {...field('name')} label="Product name" placeholder="e.g. Oak Lounge Chair" />
            <TextField {...field('subtitle')} label="Short line under the name" optional placeholder="e.g. Solid Oak Wood" />
            <div>
              <label htmlFor="product-description" className="mb-1.5 block text-[12.5px] font-medium text-ink">
                Description
              </label>
              <textarea
                id="product-description"
                rows={4}
                value={form.description}
                onChange={(event) => update('description', event.target.value)}
                aria-invalid={Boolean(errors.description)}
                aria-describedby={errors.description ? 'product-description-error' : undefined}
                placeholder="What makes this piece special — materials, comfort, where it works best."
                className={`w-full resize-y rounded-md border bg-card px-3 py-2.5 text-[13.5px] text-ink placeholder:text-muted/70 focus:outline-none focus:ring-2 focus:ring-gold/20 ${
                  errors.description ? 'border-gold' : 'border-line focus:border-gold'
                }`}
              />
              <FieldError id="product-description-error" message={errors.description} />
            </div>
          </div>
        </Panel>

        <Panel title="Pricing">
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField {...field('price')} label="Price (USD)" type="number" inputMode="decimal" min="0" step="0.01" placeholder="499" />
            <TextField
              {...field('oldPrice')}
              label="Compare-at price"
              optional
              type="number"
              inputMode="decimal"
              min="0"
              step="0.01"
              placeholder="599"
            />
          </div>
          <p className="mt-3 text-[12.5px] text-muted">
            Add a compare-at price to show the product as “On Sale”, with the old price crossed out.
          </p>
        </Panel>

        <Panel title="Limited-Time Offer">
          <div className="flex items-center justify-between gap-4 border-b border-line pb-4">
            <div>
              <p id="product-offer-label" className="text-[14px] font-medium text-ink">Enable Offer</p>
              <p className="text-[12.5px] text-muted">Apply this promotion automatically.</p>
            </div>
            <Switch id="product-offerEnabled" checked={form.offerEnabled} labelledBy="product-offer-label" onChange={(value) => update('offerEnabled', value)} />
          </div>

          {form.offerEnabled && (
            <div className="mt-4 space-y-4">
              <TextField {...field('offerTitle')} label="Offer title" placeholder="Winter Special Sale" />
              <TextField {...field('offerDescription')} label="Offer description" optional placeholder="Limited-time seasonal promotion" />
              <div className="grid gap-4 sm:grid-cols-2">
                <SelectField idPrefix="product" name="offerDiscountType" label="Discount type" options={[{ value: 'percentage', label: 'Percentage Discount' }, { value: 'fixed', label: 'Fixed Amount Discount' }]} value={form.offerDiscountType} onChange={(event) => update('offerDiscountType', event.target.value)} />
                <TextField {...field('offerDiscountValue')} label={form.offerDiscountType === 'percentage' ? 'Discount (%)' : 'Discount amount'} type="number" inputMode="decimal" min="0" step="0.01" />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <TextField idPrefix="product" name="offerStartDate" label="Offer start date" type="date" value={form.offerStartDate} onChange={(event) => update('offerStartDate', event.target.value)} error={errors.offerStartAt} />
                <TextField idPrefix="product" name="offerStartTime" label="Offer start time" type="time" value={form.offerStartTime} onChange={(event) => update('offerStartTime', event.target.value)} />
                <TextField idPrefix="product" name="offerEndDate" label="Offer end date" type="date" value={form.offerEndDate} onChange={(event) => update('offerEndDate', event.target.value)} error={errors.offerEndAt} />
                <TextField idPrefix="product" name="offerEndTime" label="Offer end time" type="time" value={form.offerEndTime} onChange={(event) => update('offerEndTime', event.target.value)} />
              </div>

              <div className="rounded-md border border-line bg-page p-4">
                <div className="flex items-center justify-between gap-3">
                  <p className="text-[12px] font-semibold uppercase tracking-[0.12em] text-ink">Offer preview</p>
                  <span className="rounded-full bg-sand px-2 py-1 text-[11px] capitalize text-muted">{previewStatus}</span>
                </div>
                <div className="mt-3 flex flex-wrap items-baseline gap-3">
                  <span className="text-[20px] font-bold text-ink">{formatPrice(previewFinal)}</span>
                  <span className="text-[13px] text-muted line-through">{formatPrice(basePrice)}</span>
                  {previewPercent > 0 && <span className="text-[12px] font-semibold text-[#8B2F2F]">{previewPercent}% OFF</span>}
                </div>
                {startAt && endAt && <p className="mt-2 text-[11.5px] text-muted">{new Date(startAt).toLocaleString()} — {new Date(endAt).toLocaleString()}</p>}
                {previewStatus === 'active' && <div className="mt-3"><OfferCountdown offer={previewOffer} /></div>}
              </div>
            </div>
          )}
        </Panel>

        <Panel title="Image">
          <div className="grid items-start gap-4 sm:grid-cols-[minmax(0,1fr)_200px]">
            <div>
              <TextField {...field('image')} label="Image path" placeholder="/images/product-25.jpg" />
              <p className="mt-2 text-[12.5px] leading-relaxed text-muted">
                Put the photo in <span className="font-medium text-ink">public/images/</span>. Extra gallery photos use the
                same name with -2, -3 and -4 (e.g. product-25-2.jpg).
              </p>
            </div>
            <ImageWithFallback
              src={form.image.trim()}
              alt="Image preview"
              className="aspect-[4/3] w-full max-w-[260px] rounded-md border border-line sm:max-w-none"
            />
          </div>
        </Panel>

        <Panel title="Size & weight" description="Shown on the product page — optional">
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            {[
              ['width', 'Width'],
              ['depth', 'Depth'],
              ['height', 'Height'],
            ].map(([name, label]) => (
              <TextField
                key={name}
                idPrefix="product"
                name={name}
                label={label}
                type="number"
                inputMode="decimal"
                min="0"
                value={form[name]}
                onChange={(event) => update(name, event.target.value)}
                aria-describedby={errors.size ? 'product-size-error' : undefined}
                trailing={<span className="text-[12px] text-muted">cm</span>}
              />
            ))}
            <TextField
              {...field('weight')}
              label="Weight"
              type="number"
              inputMode="decimal"
              min="0"
              trailing={<span className="text-[12px] text-muted">kg</span>}
            />
          </div>
          <FieldError id="product-size-error" message={errors.size} />
        </Panel>
      </div>

      <div className="min-w-0 space-y-6">
        <Panel title="Availability">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p id="product-stock-label" className="text-[14px] font-medium text-ink">
                In stock
              </p>
              <p className="text-[12.5px] text-muted">
                {form.inStock ? 'Customers can buy it.' : 'Shown as “Out of stock”.'}
              </p>
            </div>
            <Switch id="product-inStock" checked={form.inStock} labelledBy="product-stock-label" onChange={(value) => update('inStock', value)} />
          </div>
          <SelectField
            idPrefix="product"
            name="badge"
            label="Badge on the product card"
            options={BADGES}
            value={form.badge}
            onChange={(event) => update('badge', event.target.value)}
            className="mt-5"
          />
        </Panel>

        <Panel title="Organisation">
          <div className="space-y-5">
            {editingId != null ? (
              // The category of an existing product is chosen by the store that sells it.
              <div>
                <p className="mb-1.5 text-[12.5px] font-medium text-ink">Category</p>
                <p className="flex h-11 items-center rounded-md border border-line bg-sand/50 px-3 text-[14px] text-ink" aria-readonly="true">
                  {getCategoryPathLabel(form.category) || '—'}
                </p>
                <p className="mt-1.5 text-[12px] text-muted">
                  Chosen by the store that sells this product. It can’t be changed here.
                </p>
              </div>
            ) : (
              <div>
                <CategoryPicker
                  idPrefix="product-category"
                  categories={getCategories()}
                  value={form.category}
                  onChange={(slug) => update('category', slug)}
                  layout="stack"
                  labelClassName="mb-1.5 block text-[12.5px] font-medium text-ink"
                  selectClassName={`h-11 w-full rounded-md border bg-card px-3 text-[14px] text-ink focus:border-gold focus:outline-none focus:ring-2 focus:ring-gold/20 ${errors.category ? 'border-gold' : 'border-line'}`}
                />
                <FieldError id="product-category-error" message={errors.category} />
              </div>
            )}
            <SelectField
              idPrefix="product"
              name="color"
              label="Colour (for the shop filter)"
              options={COLOR_OPTIONS}
              value={form.color}
              onChange={(event) => update('color', event.target.value)}
            />

            <fieldset>
              <legend className="mb-2 text-[12.5px] font-medium text-ink">Materials</legend>
              <div className="grid grid-cols-2 gap-2">
                {MATERIAL_OPTIONS.map((option) => (
                  <label key={option.value} className="flex cursor-pointer items-center gap-2 text-[13px] text-ink">
                    <input
                      id={`product-material-${option.value}`}
                      type="checkbox"
                      checked={form.materials.includes(option.value)}
                      onChange={() => toggleValue('materials', option.value)}
                      className="h-4 w-4 cursor-pointer accent-[var(--accent-olive)]"
                    />
                    {option.label}
                  </label>
                ))}
              </div>
              <FieldError id="product-materials-error" message={errors.materials} />
            </fieldset>

            <fieldset>
              <legend className="mb-2 text-[12.5px] font-medium text-ink">Finishes customers can choose</legend>
              <div className="flex flex-wrap gap-2">
                {COLOR_OPTIONS.map((option) => {
                  const selected = form.finishes.includes(option.value);
                  return (
                    <button
                      key={option.value}
                      id={`product-finish-${option.value}`}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => toggleValue('finishes', option.value)}
                      className={`flex h-9 items-center gap-2 rounded-full border pl-1.5 pr-3 text-[12.5px] font-medium ${
                        selected ? 'border-ink bg-ink text-white' : 'border-line bg-card text-ink hover:border-ink'
                      }`}
                    >
                      <span
                        className="flex h-6 w-6 items-center justify-center rounded-full ring-1 ring-ink/10"
                        style={{ backgroundColor: option.hex }}
                      >
                        {selected && (
                          <Check
                            className={`h-3 w-3 ${LIGHT_FINISHES.has(option.value) ? 'text-ink' : 'text-white'}`}
                            strokeWidth={3}
                          />
                        )}
                      </span>
                      {option.label}
                    </button>
                  );
                })}
              </div>
              <p className="mt-2 text-[12px] text-muted">
                {defaultFinish ? `Default finish: ${defaultFinish.label} (the first one you pick).` : 'The first one you pick is the default.'}
              </p>
              <FieldError id="product-finishes-error" message={errors.finishes} />
            </fieldset>
          </div>
        </Panel>

        <Panel title="Offer preview" description="Optional">
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <TextField
                {...field('offerPrice')}
                label="Offer price (USD)"
                type="number"
                inputMode="decimal"
                min="0"
                step="0.01"
                placeholder="399"
              />
              <TextField
                {...field('offerEnds')}
                label="Offer ends"
                type="datetime-local"
                placeholder="Leave empty if not applicable"
                aria-describedby={errors.offerEnds ? 'product-offerEnds-error' : undefined}
              />
            </div>
            <p className="text-[12.5px] text-muted">
              Set an offer price and an optional end date to create a time-limited offer. Leave the fields empty to remove the offer.
            </p>
            <FieldError id="product-offerEnds-error" message={errors.offerEnds} />
          </div>
        </Panel>

        {saveError && (
          <p role="alert" className="flex items-center gap-2 rounded-md border border-gold/40 bg-gold/10 px-4 py-3 text-[13px] text-ink">
            <CircleAlert className="h-4 w-4 shrink-0 text-gold" />
            {saveError}
          </p>
        )}
        <div className="flex gap-3">
          <button type="submit" disabled={saving} className={`${adminButton.primary} flex-1`}>
            {saving ? 'Saving…' : submitLabel}
          </button>
          <button type="button" onClick={onCancel} className={adminButton.secondary}>
            Cancel
          </button>
        </div>
      </div>
    </form>
  );
}