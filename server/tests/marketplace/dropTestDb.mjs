import mongoose from 'mongoose';

const TEST_DB = 'luxora_test';

try {
  process.loadEnvFile();
} catch {
  // no .env here: MONGODB_URI must come from the environment
}

const uri = (process.env.MONGODB_URI || '').trim().replace(/^["']|["']$/g, '');
if (!uri) {
  console.error('❌ MONGODB_URI not found. Run this from the server folder (where .env is).');
  process.exit(1);
}

const testUri = uri.replace(/\/[^/?]+(?=\?|$)/, `/${TEST_DB}`);
await mongoose.connect(testUri, { serverSelectionTimeoutMS: 10000 });
const name = mongoose.connection.name;

if (name !== TEST_DB) {
  console.error(`❌ Stopped: connected to "${name}", not "${TEST_DB}". Nothing was deleted.`);
  await mongoose.disconnect();
  process.exit(1);
}

await mongoose.connection.dropDatabase();
console.log(`🗑️  Test database "${name}" deleted. Your real database was not touched.`);
await mongoose.disconnect();