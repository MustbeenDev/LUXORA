import mongoose from 'mongoose';
import Supplier from '../models/Supplier.js';
import { ApiError } from '../utils/ApiError.js';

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
