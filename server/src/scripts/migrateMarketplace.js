import mongoose from 'mongoose';
import { connectDB } from '../config/db.js';
import Order from '../models/Order.js';
import Purchase from '../models/Purchase.js';
import User from '../models/User.js';
import { ensureDefaultCategories, ensureMarketplaceAccounts } from '../services/setupService.js';

const dryRun = process.argv.includes('--dry');
const report = {};

async function step(name, work) {
  const count = await work();
  report[name] = count;
  console.log(`${dryRun ? '[dry run] ' : ''}${name}: ${count}`);
}

try {
  await connectDB();
  console.log(`\nLUXORA marketplace migration${dryRun ? ' (dry run — nothing is written)' : ''}\n`);

  if (!dryRun) {
    await ensureDefaultCategories();
    await ensureMarketplaceAccounts();
  }

  await step('Orders with seller sub-orders missing earnings', async () => {
    const orders = await Order.collection
      .find({ 'sellerOrders.0': { $exists: true } }, { projection: { sellerOrders: 1 } })
      .toArray();

    let changed = 0;
    for (const order of orders) {
      const set = {};
      order.sellerOrders.forEach((sub, index) => {
        const total = Number(sub?.totals?.total || 0);
        if (sub.sellerEarnings === undefined) set[`sellerOrders.${index}.sellerEarnings`] = total;
        if (sub.commissionAmount === undefined) set[`sellerOrders.${index}.commissionAmount`] = 0;
        if (sub.commissionRate === undefined) set[`sellerOrders.${index}.commissionRate`] = 0;
      });
      if (Object.keys(set).length) {
        changed += 1;
        if (!dryRun) await Order.collection.updateOne({ _id: order._id }, { $set: set });
      }
    }
    return changed;
  });

  await step('Purchases without buyer type', async () => {
    const filter = { buyerType: { $exists: false } };
    const count = await Purchase.collection.countDocuments(filter);
    if (!dryRun && count) {
      await Purchase.collection.updateMany(filter, { $set: { buyerType: 'platform', buyer: null, buyerName: 'LUXORA' } });
    }
    return count;
  });

  await step('Purchases without fulfilment status', async () => {
    const filter = { fulfillmentStatus: { $exists: false } };
    const count = await Purchase.collection.countDocuments(filter);
    if (!dryRun && count) {
      await Purchase.collection.updateMany({ ...filter, status: 'cancelled' }, { $set: { fulfillmentStatus: 'cancelled', fulfillmentHistory: [] } });
      await Purchase.collection.updateMany({ ...filter, status: 'received' }, { $set: { fulfillmentStatus: 'delivered', fulfillmentHistory: [] } });
      await Purchase.collection.updateMany(filter, { $set: { fulfillmentStatus: 'pending', fulfillmentHistory: [] } });
    }
    return count;
  });

  await step('Users without account status', async () => {
    const filter = { accountStatus: { $exists: false } };
    const count = await User.collection.countDocuments(filter);
    if (!dryRun && count) await User.collection.updateMany(filter, { $set: { accountStatus: 'active' } });
    return count;
  });

  console.log(`\n✅ Migration ${dryRun ? 'checked' : 'finished'}.\n`);
} catch (error) {
  console.error(`\n❌ ${error.message}\n`);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
