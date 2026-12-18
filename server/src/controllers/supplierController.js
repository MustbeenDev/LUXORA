import mongoose from 'mongoose';
import Supplier from '../models/Supplier.js';
import { ApiError } from '../utils/ApiError.js';

import { createHash, randomBytes } from 'node:crypto';
import { sendEmail } from '../emails/mailer.js';
import { supplierInviteEmail } from '../emails/templates.js';
import User from '../models/User.js';
import { env } from '../config/env.js';
import { isEmail, normalizeEmail } from '../utils/validate.js';


const SUPPLIER_FIELDS = [
  'name',
  'companyName',
  'contactPerson',
  'email',
  'phone',
  'whatsapp',
  'website',
  'address',
  'city',
  'province',
  'country',
  'taxId',
  'notes',
  'status',
];

function cleanSupplierData(body = {}) {
  const fields = {};

  for (const key of SUPPLIER_FIELDS) {
    if (body[key] !== undefined) {
      fields[key] = typeof body[key] === 'string'
        ? body[key].trim()
        : body[key];
    }
  }

  if (fields.email) {
    fields.email = fields.email.toLowerCase();
  }

  return fields;
}

const hashInviteToken = (token) =>
  createHash('sha256').update(String(token)).digest('hex');

async function findSupplier(id) {
  if (!mongoose.isValidObjectId(id)) {
    throw new ApiError(404, 'Supplier not found.');
  }

  const supplier = await Supplier.findById(id);

  if (!supplier) {
    throw new ApiError(404, 'Supplier not found.');
  }

  return supplier;
}

/** GET /api/admin/suppliers */
export async function listSuppliers(req, res) {
  const filter = {};

  if (['active', 'inactive'].includes(req.query.status)) {
    filter.status = req.query.status;
  }

  const suppliers = await Supplier.find(filter).sort({ createdAt: -1 });

  res.json({ suppliers });
}

/** POST /api/admin/suppliers */
export async function createSupplier(req, res) {
  const fields = cleanSupplierData(req.body);

  if (!fields.name) {
    throw new ApiError(400, 'Supplier name is required.', {
      name: 'Please enter a supplier name.',
    });
  }

  const supplier = await Supplier.create(fields);

  res.status(201).json({ supplier });
}

/** PATCH /api/admin/suppliers/:id */
export async function updateSupplier(req, res) {
  const supplier = await findSupplier(req.params.id);
  const fields = cleanSupplierData(req.body);

  if (fields.name !== undefined && !fields.name) {
    throw new ApiError(400, 'Supplier name is required.', {
      name: 'Please enter a supplier name.',
    });
  }

  if (fields.status !== undefined && !['active', 'inactive'].includes(fields.status)) {
    throw new ApiError(400, 'Invalid supplier status.', {
      status: 'Status must be active or inactive.',
    });
  }

  supplier.set(fields);
  await supplier.save();

  res.json({ supplier });
}

/** DELETE /api/admin/suppliers/:id — deactivate, never permanently delete. */
export async function deactivateSupplier(req, res) {
  const supplier = await findSupplier(req.params.id);

  supplier.status = 'inactive';
  await supplier.save();

  res.json({ supplier });
}


/** POST /api/admin/suppliers/:id/invite */
export async function inviteSupplier(req, res) {
  const supplier = await findSupplier(req.params.id);

  if (supplier.status !== 'active') {
    throw new ApiError(
      400,
      'Activate this supplier before sending an invitation.',
    );
  }

  const email = normalizeEmail(supplier.email);

  if (!email || !isEmail(email)) {
    throw new ApiError(400, 'A valid supplier email is required.');
  }

  let user = supplier.userId
    ? await User.findById(supplier.userId)
    : await User.findOne({ supplierId: supplier._id });

  if (
    user &&
    (user.role !== 'supplier' ||
      String(user.supplierId) !== String(supplier._id))
  ) {
    throw new ApiError(409, 'This account is linked to a different record.');
  }

  if (!user) {
    if (await User.exists({ email })) {
      throw new ApiError(
        409,
        'An account with this email already exists. Use a different email.',
      );
    }

   const fullName = String(
  supplier.contactPerson || supplier.name || 'Supplier'
).trim();

const nameParts = fullName.split(/\s+/).filter(Boolean);

const firstName = nameParts.shift() || 'Supplier';
const lastName = nameParts.join(' ') || 'Supplier';

    user = new User({
     firstName,
lastName,
      email,
      role: 'supplier',
      supplierId: supplier._id,
    });

    await user.setPassword(randomBytes(32).toString('hex'));
    await user.save();

    supplier.userId = user._id;
    await supplier.save();
  } else {
    if (user.email !== email) {
      if (await User.exists({ email, _id: { $ne: user._id } })) {
        throw new ApiError(
          409,
          'This email is already used by another account.',
        );
      }

      user.email = email;
    }

    if (!supplier.userId) {
      supplier.userId = user._id;
      await supplier.save();
    }
  }

  const token = randomBytes(32).toString('hex');

  user.resetTokenHash = hashInviteToken(token);
  user.resetTokenExpires = new Date(Date.now() + 60 * 60 * 1000);

  await user.save();

  // The supplier sets a password on the Supplier Portal page, which then sends them to /supplier/login.
  const link = `${env.siteUrl}/supplier/reset-password?token=${token}`;

  await sendEmail(await supplierInviteEmail(user, supplier, link));

  res.json({
    message: 'Supplier invitation created successfully.',
    email: user.email,
  });
}