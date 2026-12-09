import { useMemo } from 'react';
import { ArrowLeft, Mail, MapPin, Phone, Receipt, SearchX, ShoppingBag, Wallet } from 'lucide-react';
import { Link, useParams } from 'react-router';
import { AdminPageHeader, EmptyState, OrderStatusBadge, Panel, StatCard } from '../../componentscopy/admin/AdminUI';
import { adminButton } from '../../componentscopy/admin/adminStyles';
import { BRAND } from '../../data/siteConfig';
import { useShop } from '../../hooks/useShop';
import { getCustomers } from '../../services/authService';
import { buildCustomers, getInitials } from '../../utils/adminCustomers';
import { formatPrice } from '../../utils/format';
import { formatOrderDate, getOrderItemCount } from '../../utils/orders';

/** Route: /admin/customers/:email */
export default function AdminCustomerDetail() {
  const { email } = useParams();
  const { orders } = useShop();
  const customer = useMemo(
    () => buildCustomers(orders, getCustomers()).find((item) => item.email === email.toLowerCase()) ?? null,
    [orders, email],
  );

  if (!customer) {
    return (
      <Panel>
        <EmptyState icon={SearchX} title="Customer not found" text={`No customer uses ${email}.`}>
          <Link to="/admin/customers" className={adminButton.secondary}>
            Back to customers
          </Link>
        </EmptyState>
      </Panel>
    );
  }

  const lastAddress = customer.orders[0]?.shippingAddress;
  const savedAddresses = customer.addresses ?? [];

  return (
    <>
      <title>{`${customer.name || customer.email} | ${BRAND.name} Admin`}</title>
      <AdminPageHeader
        title={customer.name || customer.email}
        description={customer.since ? `Customer since ${formatOrderDate(customer.since)}` : undefined}
        actions={
          <a href={`mailto:${customer.email}`} className={adminButton.secondary}>
            <Mail className="h-4 w-4" />
            Email customer
          </a>
        }
      >
        <Link to="/admin/customers" className="mb-3 inline-flex items-center gap-1.5 text-[13px] text-muted hover:text-ink">
          <ArrowLeft className="h-4 w-4" />
          All customers
        </Link>
        <div className="mb-3 flex items-center gap-3">
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-sand text-[15px] font-semibold text-ink" aria-hidden="true">
            {getInitials(customer.name, customer.email)}
          </span>
          <span
            className={`rounded-full px-2.5 py-1 text-[11.5px] font-medium ${
              customer.registered ? 'bg-olive/10 text-olive' : 'bg-line text-muted'
            }`}
          >
            {customer.registered ? 'Registered account' : 'Guest — no account'}
          </span>
        </div>
      </AdminPageHeader>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard label="Orders" icon={ShoppingBag} value={customer.orderCount} hint={customer.lastOrderAt ? `Last on ${formatOrderDate(customer.lastOrderAt)}` : 'No orders yet'} />
        <StatCard label="Total spent" icon={Wallet} value={formatPrice(customer.totalSpent)} hint="Cancelled orders not included" />
        <StatCard label="Average order" icon={Receipt} value={formatPrice(customer.averageOrder)} hint="Per order" />
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
        <Panel title="Orders" bodyClassName="">
          {customer.orders.length === 0 ? (
            <EmptyState icon={ShoppingBag} title="No orders yet" text="This customer has an account but hasn’t ordered." />
          ) : (
            <ul className="divide-y divide-line">
              {customer.orders.map((order) => (
                <li key={order.id}>
                  <Link
                    to={`/admin/orders/${order.id}`}
                    className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1 px-5 py-3.5 hover:bg-page sm:grid-cols-[120px_minmax(0,1fr)_110px_130px]"
                  >
                    <span className="text-[13.5px] font-semibold text-ink">#{order.id}</span>
                    <span className="order-3 text-[13px] text-muted sm:order-none">
                      {formatOrderDate(order.createdAt)} · {getOrderItemCount(order)} item{getOrderItemCount(order) === 1 ? '' : 's'}
                    </span>
                    <span className="order-2 text-right text-[13.5px] font-semibold text-ink sm:order-none">
                      {formatPrice(order.totals.total)}
                    </span>
                    <span className="order-4 text-right sm:order-none">
                      <OrderStatusBadge order={order} />
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <div className="space-y-6">
          <Panel title="Contact">
            <ul className="space-y-2.5 text-[13.5px]">
              <li className="flex items-center gap-2.5">
                <Mail className="h-4 w-4 shrink-0 text-muted" />
                <a href={`mailto:${customer.email}`} className="min-w-0 truncate text-ink hover:text-olive">
                  {customer.email}
                </a>
              </li>
              {customer.phone && (
                <li className="flex items-center gap-2.5">
                  <Phone className="h-4 w-4 shrink-0 text-muted" />
                  <a href={`tel:${customer.phone.replace(/[^\d+]/g, '')}`} className="text-ink hover:text-olive">
                    {customer.phone}
                  </a>
                </li>
              )}
            </ul>
          </Panel>

          <Panel title={savedAddresses.length ? 'Saved addresses' : 'Last delivery address'}>
            {savedAddresses.length > 0 && (
              <ul className="space-y-4">
                {savedAddresses.map((address) => (
                  <li key={address.id} className="flex gap-2.5 text-[13.5px] leading-relaxed text-ink">
                    <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-muted" />
                    <span>
                      {address.label && <span className="font-semibold">{address.label} </span>}
                      {address.isDefault && <span className="rounded-full bg-sand px-2 py-px text-[11px] font-medium">Default</span>}
                      <span className="block">
                        {address.firstName} {address.lastName}
                      </span>
                      <span className="block">{address.address}</span>
                      <span className="block">
                        {address.city}
                        {address.province && `, ${address.province}`}
                      </span>
                    </span>
                  </li>
                ))}
              </ul>
            )}
            {!savedAddresses.length && lastAddress && (
              <p className="flex gap-2.5 text-[13.5px] leading-relaxed text-ink">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-muted" />
                <span>
                  {lastAddress.firstName} {lastAddress.lastName}
                  <br />
                  {lastAddress.address}
                  <br />
                  {lastAddress.city}
                  {lastAddress.province && `, ${lastAddress.province}`}
                  <br />
                  {lastAddress.country}
                </span>
              </p>
            )}
            {!savedAddresses.length && !lastAddress && <p className="text-[13px] text-muted">No address yet.</p>}
          </Panel>
        </div>
      </div>
    </>
  );
}