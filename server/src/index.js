import mongoose from 'mongoose';
import { createApp } from './app.js';
import { connectDB } from './config/db.js';
import { env } from './config/env.js';
import { addSampleCouponsOnce } from './controllers/couponController.js';
import { addSamplePostsOnce } from './controllers/postController.js';
import { addSampleProductsOnce } from './controllers/productController.js';
import { checkEmailSetup } from './emails/mailer.js';
import { ensureDefaultCategories, ensureMarketplaceAccounts } from './services/setupService.js';

try {
  await connectDB();
} catch (error) {
  console.error(`\n❌ Could not connect to MongoDB: ${error.message}`);
  console.error('   • Check MONGODB_URI in server/.env (user name, password and cluster address).');
  console.error('   • MongoDB Atlas: Network Access must allow your IP address.\n');
  process.exit(1);
}

await addSampleProductsOnce().catch((error) => console.error(`⚠️  Could not add the sample products: ${error.message}`));
await addSampleCouponsOnce().catch((error) => console.error(`⚠️  Could not add the sample coupons: ${error.message}`));
await addSamplePostsOnce().catch((error) => console.error(`⚠️  Could not add the sample blog articles: ${error.message}`));

await ensureDefaultCategories().catch((error) => console.error(`⚠️  Could not set up product categories: ${error.message}`));
await ensureMarketplaceAccounts().catch((error) => console.error(`⚠️  Could not add the marketplace accounts: ${error.message}`));

const server = createApp().listen(env.port, '0.0.0.0', (error) => {
  if (error) {
    if (error.code === 'EADDRINUSE') {
      console.error(`\n❌ Port ${env.port} is already in use — the API is probably already running in another window.`);
      console.error('   Close it there with Ctrl + C (or change PORT in server/.env), then run npm run dev again.\n');
    } else {
      console.error(error);
    }
    process.exit(1);
  }
  console.log(`🚀 API ready at http://localhost:${env.port}/api`);
  checkEmailSetup();
});

async function shutdown() {
  server.close();
  await mongoose.disconnect();
  process.exit(0);
}
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);