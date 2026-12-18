import { useEffect, useState } from 'react';
import { LoaderCircle, Save, ShieldCheck } from 'lucide-react';
import { AdminPageHeader, Panel } from '../../componentscopy/admin/AdminUI';
import { adminButton } from '../../componentscopy/admin/adminStyles';
import { adminMarketplaceSettings } from '../../services/marketplaceApi';

const VISIBILITY = [
  {
    value: 'none',
    label: 'No customer data (recommended)',
    text: 'Suppliers see how many times their products were ordered, but nothing about the customers.',
  },
  {
    value: 'city',
    label: 'City and country only',
    text: 'Helps suppliers plan regional stock. No names, addresses or contact details.',
  },
  {
    value: 'shipping',
    label: 'Recipient name and shipping address',
    text: 'Only for drop-shipping, where the supplier delivers directly to the customer. Email, phone and payment details are never shared.',
  },
];

/** Route: /admin/marketplace-settings */
export default function AdminMarketplaceSettings() {
  const [form, setForm] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    adminMarketplaceSettings
      .get()
      .then(({ settings }) =>
        setForm({
          commissionRate: String(settings.commissionRate ?? 0),
          supplierCustomerVisibility: settings.supplierCustomerVisibility || 'none',
          requireCategoryApproval: settings.requireCategoryApproval !== false,
        }),
      )
      .catch((err) => setError(err.message));
  }, []);

  const save = async (event) => {
    event.preventDefault();
    const rate = Number(form.commissionRate);
    if (!Number.isFinite(rate) || rate < 0 || rate > 50) {
      setError('Commission must be between 0 and 50 percent.');
      return;
    }
    setSaving(true);
    setError('');
    setNotice('');
    try {
      const result = await adminMarketplaceSettings.save({ ...form, commissionRate: rate });
      setNotice(result.message);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <title>Marketplace Settings | LUXORA Admin</title>
      <AdminPageHeader title="Marketplace Settings" description="Commission, supplier privacy and category approval rules." />
      {notice && <div className="mb-4 rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-800">{notice}</div>}
      {error && <div className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</div>}

      {!form ? (
        <Panel className="p-6"><span className="flex items-center gap-2 text-sm text-muted"><LoaderCircle className="h-5 w-5 animate-spin" /> Loading…</span></Panel>
      ) : (
        <form onSubmit={save} className="space-y-5">
          <Panel title="Platform commission" description="Taken from each Store Owner’s item subtotal on new orders. Existing orders keep the rate they were placed with.">
            <label className="block max-w-xs text-[13px] font-medium text-ink">
              Commission rate (%)
              <input
                value={form.commissionRate}
                onChange={(e) => setForm({ ...form, commissionRate: e.target.value })}
                inputMode="decimal"
                className="mt-1 h-10 w-full rounded-md border border-line bg-card px-3 text-[13.5px] focus:border-gold focus:outline-none focus:ring-2 focus:ring-gold/20"
              />
            </label>
            <p className="mt-2 text-[12.5px] text-muted">
              Example: at {Number(form.commissionRate) || 0}% a $1,000 sale pays the Store Owner {new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(1000 - 10 * (Number(form.commissionRate) || 0))}.
            </p>
          </Panel>

          <Panel title="What suppliers may see about customers" description="Applies to the Marketplace Demand report in the Supplier Portal.">
            <div className="space-y-2">
              {VISIBILITY.map((option) => (
                <label key={option.value} className={`flex cursor-pointer gap-3 rounded-md border p-3 ${form.supplierCustomerVisibility === option.value ? 'border-ink bg-sand/50' : 'border-line'}`}>
                  <input
                    type="radio"
                    name="visibility"
                    className="mt-1"
                    checked={form.supplierCustomerVisibility === option.value}
                    onChange={() => setForm({ ...form, supplierCustomerVisibility: option.value })}
                  />
                  <span>
                    <span className="block text-[13.5px] font-semibold text-ink">{option.label}</span>
                    <span className="block text-[12.5px] text-muted">{option.text}</span>
                  </span>
                </label>
              ))}
            </div>
            <p className="mt-3 flex items-center gap-2 text-[12.5px] text-muted">
              <ShieldCheck className="h-4 w-4 text-olive" /> Suppliers always see the business details of Store Owners who buy from them directly.
            </p>
          </Panel>

          <Panel title="Supplier categories">
            <label className="flex items-start gap-3 text-[13.5px] text-ink">
              <input
                type="checkbox"
                className="mt-1"
                checked={form.requireCategoryApproval}
                onChange={(e) => setForm({ ...form, requireCategoryApproval: e.target.checked })}
              />
              <span>
                Categories created by suppliers need admin approval
                <span className="block text-[12.5px] text-muted">Recommended. Pending categories can still be used for that supplier’s own products, but not in the shop.</span>
              </span>
            </label>
          </Panel>

          <button type="submit" disabled={saving} className={adminButton.primary}>
            {saving ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} Save settings
          </button>
        </form>
      )}
    </>
  );
}
