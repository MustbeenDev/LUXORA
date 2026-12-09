
import Stripe from 'stripe';

const secretKey = process.env.STRIPE_SECRET_KEY?.trim();

if (!secretKey) {
  throw new Error('STRIPE_SECRET_KEY is missing from server/.env');
}

// Keep this project in Stripe Sandbox/Test Mode.
if (!secretKey.startsWith('sk_test_')) {
  throw new Error('Only Stripe test secret keys are allowed.');
}

export const stripe = new Stripe(secretKey);
