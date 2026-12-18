
import mongoose from 'mongoose';
import { randomUUID } from 'crypto';

import SupplierCustomer from '../models/SupplierCustomer.js';
import SupplierSale from '../models/SupplierSale.js';

const getSupplierId = (req) => req.supplier._id;

const allowedPaymentMethods = [
  'cash',
  'bank',
  'card',
  'online',
  'other',
];

const roundMoney = (value) => Number(Number(value).toFixed(2));

const cleanString = (value, maxLength = 500) => {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLength);
};

const updatePaymentStatus = (sale) => {
  const total = Number(sale.total || 0);
  const amountPaid = Number(sale.amountPaid || 0);

  sale.balanceDue = Math.max(0, roundMoney(total - amountPaid));

  if (sale.balanceDue <= 0) {
    sale.paymentStatus = 'paid';
  } else if (amountPaid > 0) {
    sale.paymentStatus = 'partial';
  } else {
    sale.paymentStatus = 'unpaid';
  }
};

// CUSTOMER MANAGEMENT

export async function getMyCustomers(req, res) {
  const customers = await SupplierCustomer.find({
    supplier: getSupplierId(req),
  })
    .sort({ createdAt: -1 })
    .lean();

  res.json({ customers });
}

export async function createMyCustomer(req, res) {
  const {
    name,
    companyName,
    email,
    phone,
    whatsapp,
    address,
    city,
    notes,
  } = req.body || {};

  if (typeof name !== 'string' || !name.trim()) {
    return res.status(400).json({
      message: 'Customer name is required.',
    });
  }

  const customer = await SupplierCustomer.create({
    supplier: getSupplierId(req),
    name: cleanString(name, 100),
    companyName: cleanString(companyName, 150),
    email: cleanString(email, 150).toLowerCase(),
    phone: cleanString(phone, 30),
    whatsapp: cleanString(whatsapp, 30),
    address: cleanString(address, 300),
    city: cleanString(city, 100),
    notes: cleanString(notes, 1000),
  });

  res.status(201).json({ customer });
}

export async function updateMyCustomer(req, res) {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({
      message: 'Invalid customer ID.',
    });
  }

  const allowedFields = [
    'name',
    'companyName',
    'email',
    'phone',
    'whatsapp',
    'address',
    'city',
    'notes',
    'status',
  ];

  const updates = {};
  const body = req.body || {};

  for (const field of allowedFields) {
    if (body[field] !== undefined) {
      updates[field] = body[field];
    }
  }

  if (
    updates.name !== undefined &&
    (typeof updates.name !== 'string' || !updates.name.trim())
  ) {
    return res.status(400).json({
      message: 'Customer name is required.',
    });
  }

  if (updates.name !== undefined) {
    updates.name = cleanString(updates.name, 100);
  }

  if (updates.companyName !== undefined) {
    updates.companyName = cleanString(updates.companyName, 150);
  }

  if (updates.email !== undefined) {
    updates.email = cleanString(updates.email, 150).toLowerCase();
  }

  if (updates.phone !== undefined) {
    updates.phone = cleanString(updates.phone, 30);
  }

  if (updates.whatsapp !== undefined) {
    updates.whatsapp = cleanString(updates.whatsapp, 30);
  }

  if (updates.address !== undefined) {
    updates.address = cleanString(updates.address, 300);
  }

  if (updates.city !== undefined) {
    updates.city = cleanString(updates.city, 100);
  }

  if (updates.notes !== undefined) {
    updates.notes = cleanString(updates.notes, 1000);
  }

  if (
    updates.status !== undefined &&
    !['active', 'inactive'].includes(updates.status)
  ) {
    return res.status(400).json({
      message: 'Invalid customer status.',
    });
  }

  if (!Object.keys(updates).length) {
    return res.status(400).json({
      message: 'No valid fields provided for update.',
    });
  }

  const customer = await SupplierCustomer.findOneAndUpdate(
    {
      _id: req.params.id,
      supplier: getSupplierId(req),
    },
    { $set: updates },
    {
      new: true,
      runValidators: true,
    },
  );

  if (!customer) {
    return res.status(404).json({
      message: 'Customer not found.',
    });
  }

  res.json({ customer });
}

// SALES MANAGEMENT

export async function getMySales(req, res) {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 10));

  const filter = {
    supplier: getSupplierId(req),
    status: { $ne: 'cancelled' },
  };

  if (req.query.customerId) {
    if (!mongoose.isValidObjectId(req.query.customerId)) {
      return res.status(400).json({
        message: 'Invalid customer ID.',
      });
    }

    filter.customer = req.query.customerId;
  }

  const [sales, total] = await Promise.all([
    SupplierSale.find(filter)
      .populate('customer', 'name companyName phone')
      .sort({ saleDate: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),

    SupplierSale.countDocuments(filter),
  ]);

  res.json({
    sales,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  });
}

export async function createMySale(req, res) {
  const {
    customerId,
    items,
    saleDate,
    notes,
  } = req.body || {};

  if (!mongoose.isValidObjectId(customerId)) {
    return res.status(400).json({
      message: 'Select a valid customer.',
    });
  }

  const customer = await SupplierCustomer.findOne({
    _id: customerId,
    supplier: getSupplierId(req),
    status: 'active',
  });

  if (!customer) {
    return res.status(404).json({
      message: 'Customer not found or inactive.',
    });
  }

  if (!Array.isArray(items) || items.length === 0) {
    return res.status(400).json({
      message: 'Add at least one sale item.',
    });
  }

  if (items.length > 100) {
    return res.status(400).json({
      message: 'Maximum 100 items are allowed per sale.',
    });
  }

  const parsedSaleDate = saleDate
    ? new Date(saleDate)
    : new Date();

  if (Number.isNaN(parsedSaleDate.getTime())) {
    return res.status(400).json({
      message: 'Invalid sale date.',
    });
  }

  const cleanItems = [];

  for (const item of items) {
    if (
      !item ||
      typeof item !== 'object' ||
      Array.isArray(item)
    ) {
      return res.status(400).json({
        message: 'Invalid sale item.',
      });
    }

    const productName = cleanString(item.productName, 150);
    const quantity = Number(item.quantity);
    const unitPrice = Number(item.unitPrice);

    if (
      !productName ||
      !Number.isFinite(quantity) ||
      !Number.isFinite(unitPrice) ||
      quantity <= 0 ||
      unitPrice < 0
    ) {
      return res.status(400).json({
        message: 'Check product names, quantities and prices.',
      });
    }

    const lineTotal = roundMoney(quantity * unitPrice);

    if (!Number.isFinite(lineTotal)) {
      return res.status(400).json({
        message: 'Invalid item total.',
      });
    }

    cleanItems.push({
      productName,
      quantity,
      unitPrice: roundMoney(unitPrice),
      lineTotal,
    });
  }

  const total = roundMoney(
    cleanItems.reduce(
      (sum, item) => sum + item.lineTotal,
      0,
    ),
  );

  if (!Number.isFinite(total) || total <= 0) {
    return res.status(400).json({
      message: 'Sale total must be greater than zero.',
    });
  }

  const sale = await SupplierSale.create({
    supplier: getSupplierId(req),
    customer: customer._id,
    invoiceNumber: `SINV-${Date.now()}-${randomUUID().slice(0, 8)}`,
    items: cleanItems,
    subtotal: total,
    total,
    amountPaid: 0,
    balanceDue: total,
    paymentStatus: 'unpaid',
    status: 'completed',
    saleDate: parsedSaleDate,
    notes: cleanString(notes, 1000),
  });

  res.status(201).json({ sale });
}

export async function getMySaleById(req, res) {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({
      message: 'Invalid sale ID.',
    });
  }

  const sale = await SupplierSale.findOne({
    _id: req.params.id,
    supplier: getSupplierId(req),
  })
    .populate('customer', 'name companyName phone email address')
    .lean();

  if (!sale) {
    return res.status(404).json({
      message: 'Sale record not found.',
    });
  }

  res.json({ sale });
}

// CUSTOMER PAYMENTS

export async function addCustomerPayment(req, res) {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({
      message: 'Invalid sale ID.',
    });
  }

  const rawAmount = Number(req.body?.amount);

  if (!Number.isFinite(rawAmount) || rawAmount <= 0) {
    return res.status(400).json({
      message: 'Enter a valid payment amount.',
    });
  }

  const amount = roundMoney(rawAmount);

  if (amount <= 0) {
    return res.status(400).json({
      message: 'Payment amount must be at least 0.01.',
    });
  }

  const sale = await SupplierSale.findOne({
    _id: req.params.id,
    supplier: getSupplierId(req),
    status: 'completed',
  });

  if (!sale) {
    return res.status(404).json({
      message: 'Sale record not found.',
    });
  }

  updatePaymentStatus(sale);

  if (sale.balanceDue <= 0) {
    return res.status(400).json({
      message: 'This sale is already fully paid.',
    });
  }

  if (amount > sale.balanceDue) {
    return res.status(400).json({
      message: `Payment cannot exceed the outstanding balance of ${sale.balanceDue}.`,
    });
  }

  const paidAt = req.body?.paidAt
    ? new Date(req.body.paidAt)
    : new Date();

  if (Number.isNaN(paidAt.getTime())) {
    return res.status(400).json({
      message: 'Invalid payment date.',
    });
  }

  const paymentMethod = req.body?.paymentMethod || 'cash';

  if (!allowedPaymentMethods.includes(paymentMethod)) {
    return res.status(400).json({
      message: 'Invalid payment method.',
    });
  }

  sale.payments.push({
    amount,
    paymentMethod,
    paidAt,
    referenceNumber: cleanString(req.body?.referenceNumber, 100),
    accountName: cleanString(req.body?.accountName, 100),
    notes: cleanString(req.body?.notes, 500),
  });

  sale.amountPaid = roundMoney(
    Number(sale.amountPaid || 0) + amount,
  );

  updatePaymentStatus(sale);

  await sale.save();

  res.status(201).json({
    message: 'Customer payment recorded.',
    sale,
  });
}

// CUSTOMER STATEMENT

export async function getMyCustomerStatement(req, res) {
  if (!mongoose.isValidObjectId(req.params.customerId)) {
    return res.status(400).json({
      message: 'Invalid customer ID.',
    });
  }

  const customer = await SupplierCustomer.findOne({
    _id: req.params.customerId,
    supplier: getSupplierId(req),
  }).lean();

  if (!customer) {
    return res.status(404).json({
      message: 'Customer not found.',
    });
  }

  const filter = {
    supplier: getSupplierId(req),
    customer: customer._id,
    status: { $ne: 'cancelled' },
  };

  if (req.query.from || req.query.to) {
    filter.saleDate = {};

    if (req.query.from) {
      const from = new Date(req.query.from);

      if (Number.isNaN(from.getTime())) {
        return res.status(400).json({
          message: 'Invalid start date.',
        });
      }

      from.setHours(0, 0, 0, 0);
      filter.saleDate.$gte = from;
    }

    if (req.query.to) {
      const to = new Date(req.query.to);

      if (Number.isNaN(to.getTime())) {
        return res.status(400).json({
          message: 'Invalid end date.',
        });
      }

      to.setHours(23, 59, 59, 999);
      filter.saleDate.$lte = to;
    }
  }

  if (
    filter.saleDate?.$gte &&
    filter.saleDate?.$lte &&
    filter.saleDate.$gte > filter.saleDate.$lte
  ) {
    return res.status(400).json({
      message: 'Start date cannot be after end date.',
    });
  }

  const sales = await SupplierSale.find(filter)
    .sort({ saleDate: 1 })
    .lean();

  const totalSales = roundMoney(
    sales.reduce(
      (sum, sale) => sum + Number(sale.total || 0),
      0,
    ),
  );

  const totalPaid = roundMoney(
    sales.reduce(
      (sum, sale) => sum + Number(sale.amountPaid || 0),
      0,
    ),
  );

  const balanceDue = roundMoney(
    sales.reduce(
      (sum, sale) => sum + Number(sale.balanceDue || 0),
      0,
    ),
  );

  const payments = sales.flatMap((sale) =>
    (sale.payments || []).map((payment) => ({
      ...payment,
      invoiceNumber: sale.invoiceNumber,
      saleDate: sale.saleDate,
    })),
  );

  payments.sort(
    (a, b) => new Date(a.paidAt) - new Date(b.paidAt),
  );

  res.json({
    customer,
    summary: {
      totalSales,
      totalPaid,
      balanceDue,
      invoiceCount: sales.length,
    },
    sales,
    payments,
  });
}
