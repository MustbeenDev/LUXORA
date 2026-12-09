/** Admin-only data (all routes use requireAuth + requireAdmin). */
import { emailStatus, sendEmail } from '../emails/mailer.js';
import { testEmail } from '../emails/templates.js';
import User from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';

/** GET /api/admin/customers — registered customer accounts, newest first (no passwords). */
export async function listCustomers(_req, res) {
  const customers = await User.find({ role: 'customer' }).sort({ createdAt: -1 });
  res.json({ customers });
}

/** GET /api/admin/email — whether emails are set up (Admin → Settings). */
export function getEmailStatus(_req, res) {
  res.json(emailStatus());
}

/** POST /api/admin/email/test — sends a test email to the signed-in admin and waits for the mail server. */
export async function sendTestEmail(req, res) {
  const status = emailStatus();
  try {
    const sent = await sendEmail(await testEmail(req.user.email, status));
    res.json({ sent, to: req.user.email });
  } catch (error) {
    throw new ApiError(502, `The test email couldn’t be sent: ${error.message}`);
  }
}