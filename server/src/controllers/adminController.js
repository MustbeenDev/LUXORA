import { emailStatus, sendEmail } from '../emails/mailer.js';
import { testEmail } from '../emails/templates.js';
import User from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';

export async function listCustomers(_req, res) {
  const customers = await User.find({ role: 'customer' }).sort({ createdAt: -1 });
  res.json({ customers });
}

export function getEmailStatus(_req, res) {
  res.json(emailStatus());
}

export async function sendTestEmail(req, res) {
  const status = emailStatus();
  try {
    const sent = await sendEmail(await testEmail(req.user.email, status));
    res.json({ sent, to: req.user.email });
  } catch (error) {
    throw new ApiError(502, `The test email couldn’t be sent: ${error.message}`);
  }
}