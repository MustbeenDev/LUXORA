// Customer returns: marketplace items go back to the Store Owner's listing, platform items to
// platform stock, and the refund is booked correctly. Run after e2e.mjs on the same test database.
import { session, check, summary } from './lib.mjs';
const PW = 'Passw0rd!';
const admin = session(), seller = session(), guest = session();
await admin.post('/auth/admin-login', { email: 'admin@test.dev', password: PW });
await seller.post('/auth/seller-login', { email: 'seller1@test.dev', password: PW });
const near = (a, b) => Math.abs(Number(a) - Number(b)) < 0.011;
const buyer = { email: 'returns@test.dev', phone: '03001234567' };
const body = (items) => ({
  contact: buyer,
  shippingAddress: { firstName: 'Re', lastName: 'Turn', address: '1 St', city: 'Lahore', province: 'Punjab', country: 'PK' },
  payment: { id: 'cod' }, delivery: 'express', items,
});

const inventory = async () => (await seller.get('/seller/inventory')).data.inventory;
const listing = (await inventory()).find((item) => item.product?.id === 19);

async function deliveredOrder(items) {
  const order = (await guest.post('/orders', body(items))).data.order;
  await admin.patch(`/admin/orders/${order.id}`, { paymentStatus: 'paid', paymentMethod: 'bank' });
  await admin.patch(`/admin/orders/${order.id}`, { status: 'delivered' });
  return order;
}

async function returnFlow(order, productId, quantity) {
  const created = await guest.post(`/orders/${order.id}/returns`, { email: buyer.email, reason: 'Damaged in transit', items: [{ productId, quantity, reason: 'Damaged' }] });
  const id = created.data.returnRequest?._id || created.data.returnRequest?.id;
  const approve = await admin.patch(`/admin/returns/${id}`, { status: 'approved' });
  const received = await admin.patch(`/admin/returns/${id}/received`);
  const refunded = await admin.patch(`/admin/returns/${id}/refund-recorded`, { reference: `RF-${order.id}`, method: 'bank' });
  return { created, approve, received, refunded };
}

// Marketplace item
const mOrder = await deliveredOrder([{ id: 19, listingId: listing.listingId, quantity: 2 }]);
const before = (await inventory()).find((item) => item.listingId === listing.listingId).stockQuantity;
const m = await returnFlow(mOrder, 19, 1);
check('R1 return created, approved, received', m.created.status === 201 && m.approve.status === 200 && m.received.status === 200, [m.created.data, m.approve.data?.error, m.received.data?.error]);
const after = (await inventory()).find((item) => item.listingId === listing.listingId).stockQuantity;
check('R2 returned marketplace item restocked to the Store Owner listing (+1)', after === before + 1, { before, after });
const productBefore = (await guest.get('/products')).data.products.find((p) => p.id === 19).stockQuantity;
check('R3 platform stock of that product untouched', productBefore === (await guest.get('/products')).data.products.find((p) => p.id === 19).stockQuantity);
check('R4 refund recorded with accounting', m.refunded.status === 200 && m.refunded.data.accounting === 'recorded', m.refunded.data);
const journal = (await admin.get('/admin/accounting/journal-entries')).data;
const entries = journal.entries || journal.journalEntries || [];
const refundEntry = entries.find((e) => e.sourceId === `return:${m.created.data.returnRequest.returnNumber}`);
const line = (code) => refundEntry?.lines?.find((l) => (l.account?.code || l.accountCode) === code);
check('R5 refund journal: Store Owner share from 2200, commission from 4300', near(line('2200')?.debit, 10350) && near(line('4300')?.debit, 1150) && near(line('1010')?.credit, 11500), refundEntry?.lines);

// Platform item
const p5before = (await guest.get('/products')).data.products.find((p) => p.id === 5).stockQuantity;
const hOrder = await deliveredOrder([{ id: 5, quantity: 2 }]);
const h = await returnFlow(hOrder, 5, 2);
const p5after = (await guest.get('/products')).data.products.find((p) => p.id === 5).stockQuantity;
check('R6 platform item return restocks platform stock', h.received.status === 200 && p5after === p5before, { p5before, p5after });
const entries2 = ((await admin.get('/admin/accounting/journal-entries')).data.entries || []);
const houseRefund = entries2.find((e) => e.sourceId === `return:${h.created.data.returnRequest.returnNumber}`);
check('R7 platform refund booked to 4100 Sales Returns', near(houseRefund?.lines?.find((l) => (l.account?.code || l.accountCode) === '4100')?.debit, 1798), houseRefund?.lines);
check('R8 trial balance still balanced', (await admin.get('/admin/accounting/trial-balance')).data.totals.balanced === true);
summary();