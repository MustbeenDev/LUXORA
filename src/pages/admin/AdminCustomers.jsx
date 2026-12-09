import { useMemo } from 'react';
import { ChevronRight, Download, Search, SearchX, Users } from 'lucide-react';
import { Link } from 'react-router';
import { AdminPageHeader, EmptyState, Panel } from '../../componentscopy/admin/AdminUI';
import { adminButton } from '../../componentscopy/admin/adminStyles';
import Pagination from '../../componentscopy/shop/Pagination';
import { BRAND } from '../../data/siteConfig';
import { useShop } from '../../hooks/useShop';
import { useUrlFilters } from '../../hooks/useUrlFilters';
import { getCustomers } from '../../services/authService';
import {
  CUSTOMER_SORTS,
  CUSTOMER_TYPES,
  buildCustomers,
  customersToCsv,
  filterCustomers,
  getCustomerPath,
  getInitials,
} from '../../utils/adminCustomers';
import { formatPrice } from '../../utils/format';
import { formatOrderDate } from '../../utils/orders';

const PAGE_SIZE = 12;
const DEFAULTS = { type: 'all', sort: 'spent' };

function TypeBadge({ registered }) {
  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-0.5 text-[11.5px] font-medium ${
        registered ? 'bg-olive/10 text-olive' : 'bg-line text-muted'
      }`}
    >
      {registered ? 'Registered' : 'Guest'}
    </span>
  );
}

function Avatar({ customer }) {
  return (
    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-sand text-[12px] font-semibold text-ink" aria-hidden="true">
      {getInitials(customer.name, customer.email)}
    </span>
  );
}

function downloadCsv(customers) {
  const blob = new Blob([customersToCsv(customers)], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `customers-${new Date().toISOString().slice(0, 10)}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}

/** Route: /admin/customers  (filters in the URL: ?q=ali&type=guest&sort=orders&page=2) */
export default function AdminCustomers() {
  const { orders } = useShop();
  const { searchParams, updateParams, clearParams } = useUrlFilters(DEFAULTS);

  const customers = useMemo(() => buildCustomers(orders, getCustomers()), [orders]);
  const query = searchParams.get('q') ?? '';
  const typeParam = searchParams.get('type');
  const type = CUSTOMER_TYPES.some((item) => item.value === typeParam) ? typeParam : DEFAULTS.type;
  const sortParam = searchParams.get('sort');
  const sort = CUSTOMER_SORTS.some((item) => item.value === sortParam) ? sortParam : DEFAULTS.sort;

  const filtered = useMemo(() => filterCustomers(customers, { query, type, sort }), [customers, query, type, sort]);
  const counts = {
    all: customers.length,
    registered: customers.filter((customer) => customer.registered).length,
    guest: customers.filter((customer) => !customer.registered).length,
  };
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const page = Math.min(Math.max(1, Number(searchParams.get('page')) || 1), totalPages);
  const visible = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  return (
    <>
      <title>{`Customers | ${BRAND.name} Admin`}</title>
      <AdminPageHeader
        title="Customers"
        description={`${counts.registered} registered · ${counts.guest} guest${counts.guest === 1 ? '' : 's'}`}
        actions={
          <button type="button" onClick={() => downloadCsv(filtered)} disabled={!filtered.length} className={adminButton.secondary}>
            <Download className="h-4 w-4" />
            Export CSV
          </button>
        }
      />

      <Panel bodyClassName="">
        <div className="flex flex-col gap-3 border-b border-line p-4 lg:flex-row lg:items-center">
          <div role="group" aria-label="Customer type" className="flex rounded-md border border-line bg-page p-1">
            {CUSTOMER_TYPES.map((item) => {
              const active = item.value === type;
              return (
                <button
                  key={item.value}
                  type="button"
                  aria-pressed={active}
                  onClick={() => updateParams({ type: item.value })}
                  className={`flex h-8 flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded px-3 text-[13px] font-medium lg:flex-none ${
                    active ? 'bg-card text-ink shadow-sm' : 'text-muted hover:text-ink'
                  }`}
                >
                  {item.label}
                  <span className="text-[11.5px] text-muted">{counts[item.value]}</span>
                </button>
              );
            })}
          </div>
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden="true" />
            <input
              type="search"
              value={query}
              onChange={(event) => updateParams({ q: event.target.value })}
              placeholder="Search name, email or phone"
              aria-label="Search customers"
              className="h-10 w-full rounded-md border border-line bg-card pl-9 pr-3 text-[13.5px] text-ink placeholder:text-muted focus:border-gold focus:outline-none focus:ring-2 focus:ring-gold/20 [&::-webkit-search-cancel-button]:appearance-none"
            />
          </div>
          <select
            aria-label="Sort customers"
            value={sort}
            onChange={(event) => updateParams({ sort: event.target.value })}
            className="h-10 rounded-md border border-line bg-card px-3 text-[13px] text-ink focus:border-gold focus:outline-none"
          >
            {CUSTOMER_SORTS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>

        {visible.length === 0 ? (
          customers.length === 0 ? (
            <EmptyState icon={Users} title="No customers yet" text="Customers appear here when they register or place an order." />
          ) : (
            <EmptyState icon={SearchX} title="No matching customers" text="Try another search or filter.">
              <button type="button" onClick={clearParams} className={adminButton.secondary}>
                Clear filters
              </button>
            </EmptyState>
          )
        ) : (
          <>
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-left text-[13.5px]">
                <thead className="bg-page/60 text-[12px] uppercase tracking-[0.06em] text-muted">
                  <tr>
                    <th scope="col" className="px-5 py-3 font-medium">Customer</th>
                    <th scope="col" className="px-3 py-3 font-medium">Type</th>
                    <th scope="col" className="px-3 py-3 text-right font-medium">Orders</th>
                    <th scope="col" className="px-3 py-3 text-right font-medium">Total spent</th>
                    <th scope="col" className="px-3 py-3 font-medium">Last order</th>
                    <th scope="col" className="px-5 py-3"><span className="sr-only">Open</span></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {visible.map((customer) => (
                    <tr key={customer.email} className="hover:bg-page/60">
                      <td className="max-w-[320px] px-5 py-3">
                        <div className="flex items-center gap-3">
                          <Avatar customer={customer} />
                          <div className="min-w-0">
                            <Link to={getCustomerPath(customer.email)} className="block truncate font-semibold text-ink hover:text-olive">
                              {customer.name || customer.email}
                            </Link>
                            <span className="block truncate text-[12px] text-muted">{customer.email}</span>
                          </div>
                        </div>
                      </td>
                      <td className="px-3 py-3">
                        <TypeBadge registered={customer.registered} />
                      </td>
                      <td className="px-3 py-3 text-right text-ink">{customer.orderCount}</td>
                      <td className="px-3 py-3 text-right font-semibold text-ink">{formatPrice(customer.totalSpent)}</td>
                      <td className="px-3 py-3 text-muted">{customer.lastOrderAt ? formatOrderDate(customer.lastOrderAt) : '—'}</td>
                      <td className="px-5 py-3 text-right">
                        <Link
                          to={getCustomerPath(customer.email)}
                          aria-label={`Open ${customer.name || customer.email}`}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-full text-muted hover:bg-sand hover:text-ink"
                        >
                          <ChevronRight className="h-4 w-4" />
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <ul className="divide-y divide-line md:hidden">
              {visible.map((customer) => (
                <li key={customer.email}>
                  <Link to={getCustomerPath(customer.email)} className="flex items-center gap-3 px-4 py-4 hover:bg-page/60">
                    <Avatar customer={customer} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[14px] font-semibold text-ink">{customer.name || customer.email}</span>
                      <span className="block truncate text-[12px] text-muted">{customer.email}</span>
                      <span className="mt-1.5 flex flex-wrap items-center gap-2 text-[12px] text-muted">
                        <TypeBadge registered={customer.registered} />
                        {customer.orderCount} order{customer.orderCount === 1 ? '' : 's'}
                      </span>
                    </span>
                    <span className="text-[14px] font-semibold text-ink">{formatPrice(customer.totalSpent)}</span>
                  </Link>
                </li>
              ))}
            </ul>

            <div className="flex flex-col items-center gap-3 border-t border-line px-5 py-4 sm:flex-row sm:justify-between">
              <p className="text-[12.5px] text-muted" role="status">
                Showing {(page - 1) * PAGE_SIZE + 1}–{Math.min(page * PAGE_SIZE, filtered.length)} of {filtered.length}
              </p>
              <Pagination currentPage={page} totalPages={totalPages} onPageChange={(next) => updateParams({ page: String(next) })} />
            </div>
          </>
        )}
      </Panel>
    </>
  );
}