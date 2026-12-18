import { useCallback, useEffect, useState } from 'react';
import {
  Boxes,
  Check,
  ChevronRight,
  CornerDownRight,
  FolderPlus,
  FolderTree,
  LoaderCircle,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { AdminPageHeader, EmptyState, Panel } from '../../componentscopy/admin/AdminUI';
import { adminButton } from '../../componentscopy/admin/adminStyles';
import ConfirmDialog from '../../componentscopy/admin/ConfirmDialog';
import { applyServerCategories } from '../../data/filterOptions';
import { adminCategories, fetchPublicCategories, formatDay } from '../../services/marketplaceApi';
import CategoryIcon from '../../componentscopy/common/CategoryIcon';
import CategoryProductsDrawer from './CategoryProductsDrawer';

const APPROVAL_TABS = [
  { value: 'all', label: 'All' },
  { value: 'pending', label: 'Pending approval' },
  { value: 'approved', label: 'Approved' },
  { value: 'rejected', label: 'Rejected' },
];

const BADGE = {
  approved: 'bg-green-50 text-green-700',
  pending: 'bg-amber-50 text-amber-700',
  rejected: 'bg-red-50 text-red-700',
  active: 'bg-green-50 text-green-700',
  inactive: 'bg-stone-100 text-stone-600',
};

const inputClass =
  'h-10 w-full rounded-md border border-line bg-card px-3 text-[13.5px] text-ink placeholder:text-muted focus:border-gold focus:outline-none focus:ring-2 focus:ring-gold/20';

/** Keeps the shop filters and product form in step after a change. */
async function refreshShopCategories() {
  try {
    const { categories } = await fetchPublicCategories();
    applyServerCategories(categories);
  } catch {
    // The shop keeps its current list; it refreshes on the next page load.
  }
}

/** Categories in tree order with their depth (0 = top level). Children missing from the list fall back to top level. */
function treeRows(categories) {
  const ids = new Set(categories.map((category) => category.id));
  const kids = new Map();
  for (const category of categories) {
    const key = category.parentId && ids.has(category.parentId) ? category.parentId : '';
    if (!kids.has(key)) kids.set(key, []);
    kids.get(key).push(category);
  }
  for (const list of kids.values()) {
    list.sort((a, b) => (a.sortOrder ?? 100) - (b.sortOrder ?? 100) || a.name.localeCompare(b.name));
  }
  const rows = [];
  const walk = (key, depth) => {
    for (const category of kids.get(key) || []) {
      rows.push({ category, depth });
      if (depth < 4) walk(category.id, depth + 1);
    }
  };
  walk('', 0);
  return rows;
}

/** How many levels a category and everything below it take up (1 = no sub-categories). */
function heightOf(category, allCategories) {
  const below = new Set(category.subtreeSlugs || [category.slug]);
  let deepest = category.level || 1;
  for (const item of allCategories) if (below.has(item.slug)) deepest = Math.max(deepest, item.level || 1);
  return deepest - (category.level || 1) + 1;
}

const LEVEL_NAMES = ['Main category', 'Sub-category', 'Sub-sub-category'];

function CategoryForm({ initial, presetParent = '', allCategories, icons, maxDepth, onCancel, onSaved }) {
  const [name, setName] = useState(initial?.name || '');
  const [description, setDescription] = useState(initial?.description || '');
  const [sortOrder, setSortOrder] = useState(String(initial?.sortOrder ?? 100));
  const [parent, setParent] = useState(initial ? initial.parentId || '' : presetParent);
  const [icon, setIcon] = useState(initial?.icon || '');
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState({});
  const [error, setError] = useState('');

  // Where this category may go: approved categories with room below them, never inside itself.
  const ownSubtree = new Set(initial?.subtreeSlugs || []);
  const height = initial ? heightOf(initial, allCategories) : 1;
  const parentOptions = treeRows(allCategories)
    .map((row) => row.category)
    .filter(
      (category) =>
        category.approvalStatus === 'approved' &&
        !ownSubtree.has(category.slug) &&
        (category.level || 1) + height <= maxDepth,
    );
  const chosenParent = allCategories.find((category) => category.id === parent);
  const level = chosenParent ? (chosenParent.level || 1) + 1 : 1;

  const submit = async (event) => {
    event.preventDefault();
    const nextErrors = {};
    if (name.trim().length < 2) nextErrors.name = 'Please enter a category name (at least 2 characters).';
    if (description.length > 300) nextErrors.description = 'Please keep the description under 300 characters.';
    if (!/^\d{1,4}$/.test(sortOrder)) nextErrors.sortOrder = 'Enter a whole number from 0 to 9999.';
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;

    setSaving(true);
    setError('');
    try {
      const payload = { name: name.trim(), description: description.trim(), sortOrder: Number(sortOrder), icon };
      if (!initial || (initial.parentId || '') !== parent) payload.parent = parent || null;
      const result = initial ? await adminCategories.update(initial.id, payload) : await adminCategories.create(payload);
      await refreshShopCategories();
      onSaved(result.message || 'Saved.');
    } catch (err) {
      setErrors(err.fields || {});
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} className="grid gap-3 border-b border-line bg-page/50 p-4 md:grid-cols-2 xl:grid-cols-[1.2fr_1fr_1.3fr_150px_100px]">
      <label className="block text-[12.5px] font-medium text-ink">
        Goes under
        <select value={parent} onChange={(e) => setParent(e.target.value)} className={`${inputClass} mt-1`}>
          <option value="">Nothing — main category</option>
          {parentOptions.map((category) => (
            <option key={category.id} value={category.id}>
              {category.path || category.name}
            </option>
          ))}
        </select>
        <span className="mt-1 block text-[11.5px] text-muted">
          Will be a {LEVEL_NAMES[level - 1]?.toLowerCase() || 'category'} (level {level} of {maxDepth}).
        </span>
        {errors.parent && <span className="mt-1 block text-[12px] text-red-700">{errors.parent}</span>}
      </label>
      <label className="block text-[12.5px] font-medium text-ink">
        Name
        <input value={name} onChange={(e) => setName(e.target.value)} maxLength={60} className={`${inputClass} mt-1`} placeholder={level === 1 ? 'e.g. Home & Living' : 'e.g. Sofas'} autoFocus />
        {errors.name && <span className="mt-1 block text-[12px] text-red-700">{errors.name}</span>}
      </label>
      <label className="block text-[12.5px] font-medium text-ink">
        Description <span className="font-normal text-muted">(optional)</span>
        <input value={description} onChange={(e) => setDescription(e.target.value)} maxLength={300} className={`${inputClass} mt-1`} placeholder="Shown on the category page" />
        {errors.description && <span className="mt-1 block text-[12px] text-red-700">{errors.description}</span>}
      </label>
      <label className="block text-[12.5px] font-medium text-ink">
        Icon
        <span className="mt-1 flex items-center gap-2">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-line bg-card text-olive">
            <CategoryIcon icon={icon} slug={initial?.slug} className="h-4.5 w-4.5" />
          </span>
          <select value={icon} onChange={(e) => setIcon(e.target.value)} className={inputClass} aria-label="Icon">
            <option value="">Automatic</option>
            {icons.map((key) => (
              <option key={key} value={key}>
                {key.replaceAll('-', ' ')}
              </option>
            ))}
          </select>
        </span>
        {errors.icon && <span className="mt-1 block text-[12px] text-red-700">{errors.icon}</span>}
      </label>
      <label className="block text-[12.5px] font-medium text-ink">
        Sort order
        <input value={sortOrder} onChange={(e) => setSortOrder(e.target.value)} inputMode="numeric" className={`${inputClass} mt-1`} />
        {errors.sortOrder && <span className="mt-1 block text-[12px] text-red-700">{errors.sortOrder}</span>}
      </label>
      <div className="flex flex-wrap items-center gap-2 md:col-span-2 xl:col-span-5">
        <button type="submit" disabled={saving} className={adminButton.primary}>
          {saving ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
          {initial ? 'Save' : 'Create'}
        </button>
        <button type="button" onClick={onCancel} className={adminButton.secondary}>
          Cancel
        </button>
        {initial && (
          <span className="text-[12px] text-muted">
            The web address <code className="rounded bg-sand px-1">{initial.slug}</code> stays the same, so products keep this category.
          </span>
        )}
      </div>
      {error && <p className="text-[12.5px] text-red-700 md:col-span-2 xl:col-span-5">{error}</p>}
    </form>
  );
}

/** Route: /admin/categories */
export default function AdminCategories() {
  const [categories, setCategories] = useState([]);
  const [allCategories, setAllCategories] = useState([]); // unfiltered, for the "Goes under" choice
  const [icons, setIcons] = useState([]);
  const [maxDepth, setMaxDepth] = useState(3);
  const [counts, setCounts] = useState({});
  const [approval, setApproval] = useState('all');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [editing, setEditing] = useState(null); // null | 'new' | { parentId } (new sub-category) | category
  const [busyId, setBusyId] = useState('');
  const [rejecting, setRejecting] = useState(null);
  const [reason, setReason] = useState('');
  const [deleting, setDeleting] = useState(null);
  const [opened, setOpened] = useState(null); // category whose products panel is open

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const filtered = approval !== 'all' || Boolean(search.trim());
      const [data, all] = await Promise.all([
        adminCategories.list({ approval, search: search.trim() }),
        filtered ? adminCategories.list() : null,
      ]);
      setCategories(data.categories || []);
      setAllCategories((all || data).categories || []);
      setIcons(data.icons || []);
      setMaxDepth(data.maxDepth || 3);
      setCounts(data.counts || {});
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [approval, search]);

  useEffect(() => {
    const timer = setTimeout(load, 250);
    return () => clearTimeout(timer);
  }, [load]);

  const run = async (categoryId, action) => {
    setBusyId(categoryId);
    setError('');
    setNotice('');
    try {
      const result = await action();
      await refreshShopCategories();
      setNotice(result?.message || 'Done.');
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId('');
    }
  };

  const confirmReject = async () => {
    if (!reason.trim()) return;
    const target = rejecting;
    setRejecting(null);
    await run(target.id, () => adminCategories.review(target.id, 'rejected', reason.trim()));
    setReason('');
  };

  const confirmDelete = async () => {
    const target = deleting;
    setDeleting(null);
    await run(target.id, async () => {
      await adminCategories.remove(target.id);
      return { message: `“${target.name}” deleted.` };
    });
  };

  // With no filter the list shows as a tree; filtered results show flat with their full path.
  const treeMode = approval === 'all' && !search.trim();
  const rows = treeMode ? treeRows(categories) : categories.map((category) => ({ category, depth: 0 }));

  return (
    <>
      <title>Categories | LUXORA Admin</title>
      <AdminPageHeader
        title="Categories"
        description="Build the category tree (up to 3 levels, e.g. Home & Living › Furniture › Sofas) and see which products are in each one. Store Owners choose the category of the products they sell. Supplier-created categories wait here for approval."
        actions={
          <>
            <button type="button" onClick={load} disabled={loading} className={adminButton.secondary}>
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
            <button type="button" onClick={() => setEditing('new')} className={adminButton.primary}>
              <Plus className="h-4 w-4" />
              New category
            </button>
          </>
        }
      />

      {notice && <div className="mb-4 rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-800">{notice}</div>}
      {error && <div className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</div>}

      <Panel bodyClassName="">
        <div className="flex flex-col gap-3 border-b border-line p-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap gap-2">
            {APPROVAL_TABS.map((tab) => (
              <button
                key={tab.value}
                type="button"
                onClick={() => setApproval(tab.value)}
                className={`rounded-md px-3 py-2 text-xs font-semibold transition ${
                  approval === tab.value ? 'bg-ink text-white' : 'border border-line text-muted hover:text-ink'
                }`}
              >
                {tab.label}
                <span className="ml-2 opacity-70">{tab.value === 'all' ? counts.total || 0 : counts[tab.value] || 0}</span>
              </button>
            ))}
          </div>
          <div className="relative w-full lg:max-w-xs">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search categories…" className={`${inputClass} pl-9`} aria-label="Search categories" />
          </div>
        </div>

        {editing && (
          <CategoryForm
            key={editing === 'new' ? 'new' : editing.id || `sub-${editing.parentId}`}
            initial={editing === 'new' || !editing.id ? null : editing}
            presetParent={editing.parentId && !editing.id ? editing.parentId : ''}
            allCategories={allCategories}
            icons={icons}
            maxDepth={maxDepth}
            onCancel={() => setEditing(null)}
            onSaved={async (message) => {
              setEditing(null);
              setNotice(message);
              await load();
            }}
          />
        )}

        {loading && !categories.length ? (
          <div className="flex min-h-48 items-center justify-center gap-2 text-sm text-muted">
            <LoaderCircle className="h-5 w-5 animate-spin" /> Loading categories…
          </div>
        ) : !categories.length ? (
          <EmptyState icon={FolderTree} title="No categories found" text="Try another filter, or create a new category." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[860px] text-left text-[13.5px]">
              <thead className="bg-page/60 text-[12px] uppercase tracking-[0.06em] text-muted">
                <tr>
                  <th className="px-5 py-3 font-medium">Category</th>
                  <th className="px-3 py-3 font-medium">Created by</th>
                  <th className="px-3 py-3 font-medium">Approval</th>
                  <th className="px-3 py-3 font-medium">Status</th>
                  <th className="px-3 py-3 text-right font-medium">Products</th>
                  <th className="px-5 py-3 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {rows.map(({ category, depth }) => {
                  const busy = busyId === category.id;
                  return (
                    <tr key={category.id} className="align-top hover:bg-page/60">
                      <td className="py-3.5 pr-3" style={{ paddingLeft: `${20 + depth * 26}px` }}>
                        <div className="flex items-start gap-2.5">
                          {depth > 0 && <CornerDownRight className="mt-1 h-3.5 w-3.5 shrink-0 text-muted" aria-hidden="true" />}
                          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-sand text-olive">
                            <CategoryIcon icon={category.icon} slug={category.slug} className="h-4 w-4" />
                          </span>
                          <div className="min-w-0">
                        <button
                          type="button"
                          onClick={() => setOpened(category)}
                          className="group inline-flex items-center gap-1 text-left font-semibold text-ink hover:text-olive"
                        >
                          {category.name}
                          <ChevronRight className="h-4 w-4 text-muted transition group-hover:translate-x-0.5 group-hover:text-olive" />
                        </button>
                        {!treeMode && category.level > 1 && <span className="block text-[12px] text-ink/80">{category.path}</span>}
                        <span className="block text-[12px] text-muted">
                          /{category.slug} · {LEVEL_NAMES[(category.level || 1) - 1] || 'Category'}
                          {category.childCount > 0 && ` · ${category.childCount} sub-categor${category.childCount === 1 ? 'y' : 'ies'}`}
                        </span>
                        {category.status === 'active' && category.approvalStatus === 'approved' && !category.liveInShop && (
                          <span className="mt-1 block text-[12px] text-amber-700">Hidden in the shop — a category above it is inactive or not approved.</span>
                        )}
                        {category.description && <span className="mt-1 block max-w-xs text-[12px] text-muted">{category.description}</span>}
                        {category.rejectionReason && (
                          <span className="mt-1 block max-w-xs text-[12px] text-red-700">Rejected: {category.rejectionReason}</span>
                        )}
                          </div>
                        </div>
                      </td>
                      <td className="px-3 py-3.5">
                        <span className="block text-ink">{category.createdByLabel}</span>
                        <span className="block text-[12px] capitalize text-muted">
                          {category.createdByRole} · {formatDay(category.createdAt)}
                        </span>
                      </td>
                      <td className="px-3 py-3.5">
                        <span className={`inline-flex rounded-full px-2.5 py-1 text-[11.5px] font-medium capitalize ${BADGE[category.approvalStatus]}`}>
                          {category.approvalStatus}
                        </span>
                      </td>
                      <td className="px-3 py-3.5">
                        <span className={`inline-flex rounded-full px-2.5 py-1 text-[11.5px] font-medium capitalize ${BADGE[category.status]}`}>
                          {category.status}
                        </span>
                      </td>
                      <td className="px-3 py-3.5 text-right">
                        <button type="button" onClick={() => setOpened(category)} className="block w-full text-right text-ink hover:text-olive hover:underline">
                          {category.productCount} catalog
                        </button>
                        <span className="block text-[12px] text-muted">{category.supplierProductCount} supplier</span>
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="flex flex-wrap justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => setOpened(category)}
                            className="inline-flex h-8 items-center gap-1 rounded-md bg-ink px-2.5 text-xs font-semibold text-white hover:opacity-90"
                          >
                            <Boxes className="h-3.5 w-3.5" /> Products
                          </button>
                          {category.canHaveChildren && category.approvalStatus === 'approved' && (
                            <button
                              type="button"
                              onClick={() => setEditing({ parentId: category.id })}
                              title={`Add a sub-category under “${category.name}”`}
                              className="inline-flex h-8 items-center gap-1 rounded-md border border-line px-2.5 text-xs font-semibold text-ink hover:bg-sand"
                            >
                              <FolderPlus className="h-3.5 w-3.5" /> Sub-category
                            </button>
                          )}
                          {category.approvalStatus !== 'approved' && (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => run(category.id, () => adminCategories.review(category.id, 'approved'))}
                              className="inline-flex h-8 items-center gap-1 rounded-md bg-green-700 px-2.5 text-xs font-semibold text-white hover:bg-green-800 disabled:opacity-50"
                            >
                              <Check className="h-3.5 w-3.5" /> Approve
                            </button>
                          )}
                          {category.approvalStatus === 'pending' && (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => {
                                setReason('');
                                setRejecting(category);
                              }}
                              className="inline-flex h-8 items-center gap-1 rounded-md border border-red-200 px-2.5 text-xs font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50"
                            >
                              <X className="h-3.5 w-3.5" /> Reject
                            </button>
                          )}
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() =>
                              run(category.id, () =>
                                adminCategories.update(category.id, { status: category.status === 'active' ? 'inactive' : 'active' }),
                              )
                            }
                            className="inline-flex h-8 items-center rounded-md border border-line px-2.5 text-xs font-semibold text-ink hover:bg-sand disabled:opacity-50"
                          >
                            {category.status === 'active' ? 'Deactivate' : 'Activate'}
                          </button>
                          <button
                            type="button"
                            aria-label={`Edit ${category.name}`}
                            onClick={() => setEditing(category)}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-line text-ink hover:bg-sand"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            aria-label={`Delete ${category.name}`}
                            disabled={busy || category.productCount > 0 || category.supplierProductCount > 0 || category.childCount > 0}
                            title={
                              category.childCount
                                ? 'Has sub-categories — delete or move them first'
                                : category.productCount || category.supplierProductCount
                                  ? 'In use — deactivate it instead'
                                  : 'Delete'
                            }
                            onClick={() => setDeleting(category)}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-line text-red-700 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-40"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      {opened && (
        <CategoryProductsDrawer
          key={opened.id}
          category={opened}
          onClose={() => setOpened(null)}
        />
      )}

      <ConfirmDialog
        open={Boolean(rejecting)}
        title={`Reject “${rejecting?.name || ''}”?`}
        confirmLabel="Reject category"
        onConfirm={confirmReject}
        onClose={() => setRejecting(null)}
      >
        <p className="text-[13.5px] text-muted">The supplier will see this reason and can edit and resubmit the category.</p>
        <textarea
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          maxLength={300}
          rows={3}
          className="mt-3 w-full rounded-md border border-line p-3 text-[13.5px] focus:border-gold focus:outline-none"
          placeholder="Reason (required)"
        />
        {!reason.trim() && <p className="mt-1 text-[12px] text-muted">A reason is required.</p>}
      </ConfirmDialog>

      <ConfirmDialog
        open={Boolean(deleting)}
        title={`Delete “${deleting?.name || ''}”?`}
        confirmLabel="Delete category"
        onConfirm={confirmDelete}
        onClose={() => setDeleting(null)}
      >
        <p className="text-[13.5px] text-muted">This can’t be undone. Categories used by products can only be deactivated.</p>
      </ConfirmDialog>
    </>
  );
}