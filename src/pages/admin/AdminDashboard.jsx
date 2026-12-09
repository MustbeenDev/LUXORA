import { useMemo, useState } from 'react';
import { ArrowRight, CircleAlert, Database, DollarSign, PackageX, Receipt, ShoppingBag, Trash2, Users } from 'lucide-react';
import { Link } from 'react-router';
import { AdminPageHeader, EmptyState, OrderStatusBadge, Panel, StatCard } from '../../componentscopy/admin/AdminUI';
import SalesChart from '../../componentscopy/admin/SalesChart';
import { adminButton } from '../../componentscopy/admin/adminStyles';
import ImageWithFallback from '../../componentscopy/common/ImageWithFallback';
import { BRAND } from '../../data/siteConfig';
import { useShop } from '../../hooks/useShop';
import { getCustomers } from '../../services/authService';
import { getDailySales, getKpis, getStatusCounts, getTopProducts } from '../../utils/adminStats';
import { formatPrice } from '../../utils/format';
import { formatOrderDate, getCustomerName } from '../../utils/orders';

const STATUS_BAR = { gold: 'bg-gold', olive: 'bg-olive/70', done: 'bg-olive', muted: 'bg-muted/50' };

/** "vs previous 30 days" only when there is something to compare with. */
const compareHint = (change) => (change == null ? 'Last 30 days' : 'vs previous 30 days');

/** Route: /admin */
export default function AdminDashboard() {
  const { orders, products, addSampleOrders, removeSampleOrders } = useShop();
  const [busy, setBusy] = useState(false); // sample orders being added or removed on the server
  const [error, setError] = useState('');

  const stats = useMemo(() => {
    const salesDays = getDailySales(orders, 14);
    return {
      kpis: getKpis(orders, getCustomers()),
      sales: salesDays,
      salesTotal: salesDays.reduce((sum, day) => sum + day.revenue, 0),
      statuses: getStatusCounts(orders),
      topProducts: getTopProducts(orders, 5),
    };
  }, [orders]);

  const hasDemo = orders.some((order) => order.demo);
  const getStockQuantity = (product) => product.stockQuantity ?? (product.inStock ? 25 : 0);
  const stockAlerts = products
    .filter((product) => getStockQuantity(product) < 5)
    .map((product) => ({ ...product, stockQuantity: getStockQuantity(product) }))
    .sort((a, b) => a.stockQuantity - b.stockQuantity);
  const outOfStock = stockAlerts;
  const recent = orders.slice(0, 6);
  const { kpis } = stats;

  const runSampleAction = async (action) => {
    setBusy(true);
    setError('');
    try {
      await action();
    } catch (actionError) {
      setError(actionError.message);
    }
    setBusy(false);
  };

  const sampleDataButton = hasDemo ? (
    <button type="button" onClick={() => runSampleAction(removeSampleOrders)} disabled={busy} className={adminButton.secondary}>
      <Trash2 className="h-4 w-4" />
      {busy ? 'Removing…' : 'Remove sample orders'}
    </button>
  ) : (
    <button type="button" onClick={() => runSampleAction(addSampleOrders)} disabled={busy} className={adminButton.secondary}>
      <Database className="h-4 w-4" />
      {busy ? 'Loading…' : 'Load sample orders'}
    </button>
  );

  return (
    <>
      <title>{`Dashboard | ${BRAND.name} Admin`}</title>
      <AdminPageHeader title="Dashboard" description="Your store at a glance — last 30 days." actions={sampleDataButton} />

      {error && (
        <p role="alert" className="mb-6 flex items-center gap-2 rounded-md border border-gold/40 bg-gold/10 px-4 py-3 text-[13px] text-ink">
          <CircleAlert className="h-4 w-4 shrink-0 text-gold" />
          {error}
        </p>
      )}

      {hasDemo && (
        <p role="status" className="mb-6 rounded-md border border-gold/40 bg-gold/10 px-4 py-3 text-[13px] text-ink">
          You’re looking at <span className="font-semibold">sample orders</span>. Remove them before your store goes live.
        </p>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Revenue" icon={DollarSign} value={formatPrice(kpis.revenue.value)} change={kpis.revenue.change} hint={compareHint(kpis.revenue.change)} />
        <StatCard label="Orders" icon={ShoppingBag} value={kpis.orders.value} change={kpis.orders.change} hint={compareHint(kpis.orders.change)} />
        <StatCard label="Average order" icon={Receipt} value={formatPrice(kpis.average.value)} change={kpis.average.change} hint={compareHint(kpis.average.change)} />
        <Link to="/admin/customers" className="block rounded-lg outline-offset-2 hover:[&>div]:border-ink">
          <StatCard label="Customers" icon={Users} value={kpis.customers.value} hint={`${kpis.customers.new} new in the last 30 days`} />
        </Link>
      </div>

      {orders.length === 0 ? (
        <Panel className="mt-6">
          <EmptyState
            icon={ShoppingBag}
            title="No orders yet"
            text="Orders placed in your store will appear here. Load sample orders to see how the dashboard looks with data."
          >
            <button type="button" onClick={() => runSampleAction(addSampleOrders)} disabled={busy} className={adminButton.primary}>
              <Database className="h-4 w-4" />
              {busy ? 'Loading…' : 'Load sample orders'}
            </button>
            <Link to="/" className={adminButton.secondary}>
              View store
            </Link>
          </EmptyState>
        </Panel>
      ) : (
        <>
          <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
            <Panel
              title="Sales"
              description="Last 14 days"
              action={<span className="text-[18px] font-semibold text-ink">{formatPrice(stats.salesTotal)}</span>}
            >
              <SalesChart data={stats.sales} />
            </Panel>

            <Panel title="Orders by status" description="All time">
              <ul className="space-y-3.5">
                {stats.statuses.map((status) => (
                  <li key={status.id}>
                    <Link to={`/admin/orders?status=${status.id}`} className="group block">
                      <span className="flex items-center justify-between text-[13.5px]">
                        <span className="text-ink group-hover:text-olive">{status.label}</span>
                        <span className="font-semibold text-ink">{status.count}</span>
                      </span>
                      <span className="mt-1.5 block h-1.5 overflow-hidden rounded-full bg-page">
                        <span
                          className={`block h-full rounded-full ${STATUS_BAR[status.tone]}`}
                          style={{ width: `${(status.count / orders.length) * 100}%` }}
                        />
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </Panel>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
            <Panel
              title="Recent orders"
              bodyClassName=""
              action={
                <Link to="/admin/orders" className="inline-flex items-center gap-1 text-[13px] font-medium text-ink hover:text-olive">
                  View all
                  <ArrowRight className="h-4 w-4" />
                </Link>
              }
            >
              <ul className="divide-y divide-line">
                {recent.map((order) => (
                  <li key={order.id}>
                    <Link
                      to={`/admin/orders/${order.id}`}
                      className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1 px-5 py-3.5 hover:bg-page sm:grid-cols-[110px_minmax(0,1fr)_100px_130px]"
                    >
                      {/* Phones: number + total on top, customer + status below. */}
                      <span className="text-[13.5px] font-semibold text-ink">#{order.id}</span>
                      <span className="order-3 min-w-0 text-[13.5px] text-ink sm:order-none">
                        <span className="block truncate">{getCustomerName(order)}</span>
                        <span className="block text-[12px] text-muted">{formatOrderDate(order.createdAt)}</span>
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
            </Panel>

            <div className="space-y-6">
              <Panel title="Top products" description="By units sold">
                {stats.topProducts.length === 0 ? (
                  <p className="text-[13px] text-muted">No sales yet.</p>
                ) : (
                  <ol className="space-y-3">
                    {stats.topProducts.map((product, index) => (
                      <li key={product.id} className="flex items-center gap-3">
                        <span className="w-4 text-[12px] font-semibold text-muted">{index + 1}</span>
                        <ImageWithFallback
                          src={product.image}
                          alt=""
                          showLabel={false}
                          className="h-10 w-12 shrink-0 rounded-md border border-line"
                        />
                        <span className="min-w-0 flex-1">
                          <Link
                            to={`/admin/products/${product.id}/edit`}
                            className="block truncate text-[13.5px] font-medium text-ink hover:text-olive"
                          >
                            {product.name}
                          </Link>
                          <span className="block text-[12px] text-muted">{product.units} sold</span>
                        </span>
                        <span className="text-[13px] font-semibold text-ink">{formatPrice(product.revenue)}</span>
                      </li>
                    ))}
                  </ol>
                )}
              </Panel>

              <Panel title="Stock alerts" description={`${stockAlerts.length} product${stockAlerts.length === 1 ? '' : 's'} need attention`}>
                {outOfStock.length === 0 ? (
                  <p className="text-[13px] text-muted">Everything has adequate stock.</p>
                ) : (
                  <ul className="space-y-2.5">
                    {outOfStock.map((product) => (
                      <li key={product.id} className="flex items-center gap-3">
                        <PackageX className="h-4 w-4 shrink-0 text-gold" strokeWidth={1.8} />
                        <Link to={`/admin/products/${product.id}/edit`} className="min-w-0 flex-1 truncate text-[13.5px] text-ink hover:text-olive">
                          {product.name}
                        </Link>
                        <span className="rounded-full bg-gold/15 px-2 py-0.5 text-[11px] font-medium text-ink">
                          {product.stockQuantity === 0 ? 'Out of stock — 0 remaining' : `Low stock — ${product.stockQuantity} remaining`}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </Panel>
            </div>
          </div>
        </>
      )}
    </>
  );
}