/**
 * Creates an admin account, or gives an existing account admin rights and a new password.
 *
 *   npm run create-admin
 *
 * It asks for the email and password. On a hosting service you can set ADMIN_EMAIL and
 * ADMIN_PASSWORD as environment variables instead and it won't ask.
 */
import readline from 'node:readline/promises';
import mongoose from 'mongoose';
import { connectDB } from '../config/db.js';
import { env } from '../config/env.js';
import User from '../models/User.js';
import { isEmail, normalizeEmail, passwordProblem } from '../utils/validate.js';

let prompt; // created only when a question is asked

async function ask(question, envName, check) {
  if (process.env[envName]) {
    const problem = check(process.env[envName]);
    if (problem) throw new Error(`${envName}: ${problem}`);
    return process.env[envName];
  }
  prompt ??= readline.createInterface({ input: process.stdin, output: process.stdout });
  for (;;) {
    const answer = (await prompt.question(question)).trim();
    const problem = check(answer);
    if (!problem) return answer;
    console.log(`   ${problem}`);
  }
}

try {
  await connectDB();
  console.log('\nCreate an admin account for the LUXORA admin panel.\n');

  const email = normalizeEmail(
    await ask('Admin email: ', 'ADMIN_EMAIL', (value) => (isEmail(normalizeEmail(value)) ? null : 'Please enter a valid email address.')),
  );
  const password = await ask('Password (at least 8 characters, with a letter and a number): ', 'ADMIN_PASSWORD', passwordProblem);

  let user = await User.findOne({ email });
  const isNew = !user;
  if (isNew) user = new User({ email, firstName: 'Store', lastName: 'Admin' });
  user.role = 'admin';
  await user.setPassword(password);
  await user.save();

  console.log(
    isNew
      ? `\n✅ Admin account created: ${email}\n   Log in at ${env.clientUrls[0]}/admin/login\n`
      : `\n✅ ${email} is now an admin and has the new password.\n`,
  );
} catch (error) {
  console.error(`\n❌ ${error.message}\n`);
  process.exitCode = 1;
} finally {
  prompt?.close();
  await mongoose.disconnect();
}