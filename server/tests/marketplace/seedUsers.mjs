// Creates the test accounts used by e2e.mjs (roles can't be self-assigned through the API).
// Only run against a THROWAWAY test database: it sets these accounts' passwords.
//   MONGODB_URI=mongodb://127.0.0.1:27017/luxora_test node tests/marketplace/seedUsers.mjs
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const serverRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const load = (file) => import(pathToFileURL(path.join(serverRoot, file)).href);

if (!process.env.MONGODB_URI || !/test/i.test(process.env.MONGODB_URI)) {
  console.error('Refusing to run: set MONGODB_URI to a database whose name contains "test".');
  process.exit(1);
}

const { default: User } = await load('src/models/User.js');
const { default: Supplier } = await load('src/models/Supplier.js');
const mongoose = User.base;
await mongoose.connect(process.env.MONGODB_URI);

const PASSWORD = 'Passw0rd!';
async function makeUser(email, role, extra = {}) {
  let user = await User.findOne({ email });
  if (!user) user = new User({ email, firstName: extra.firstName || role, lastName: extra.lastName || 'Test', role, ...extra });
  user.role = role;
  Object.assign(user, extra);
  await user.setPassword(PASSWORD);
  await user.save();
  return user;
}

await makeUser('admin@test.dev', 'admin', { firstName: 'Platform', lastName: 'Admin' });
await makeUser('super@test.dev', 'super_admin', { firstName: 'Super', lastName: 'Admin' });
await makeUser('seller1@test.dev', 'seller', { firstName: 'Muhammad', lastName: 'Mustbeen' });
await makeUser('seller2@test.dev', 'seller', { firstName: 'Other', lastName: 'Seller' });
for (const [i, email] of ['supplier1@test.dev', 'supplier2@test.dev'].entries()) {
  const user = await makeUser(email, 'supplier', { firstName: `Supplier${i + 1}`, lastName: 'Owner' });
  let supplier = await Supplier.findOne({ userId: user._id });
  if (!supplier) supplier = await Supplier.create({ name: `Supplier ${i + 1}`, companyName: `Supply Co ${i + 1}`, email, userId: user._id, status: 'active' });
  user.supplierId = supplier._id;
  await user.save();
}
console.log('Test accounts ready.');
await mongoose.disconnect();