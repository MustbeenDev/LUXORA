
import FinancialAccount from '../models/FinancialAccount.js';

export async function listFinancialAccounts(req, res) {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 10));

  const search = String(req.query.search || '').trim();
  const type = String(req.query.type || '').trim();
  const status = String(req.query.status || '').trim();

  const filter = {};

  if (search) {
    filter.$or = [
      { accountName: { $regex: search, $options: 'i' } },
      { provider: { $regex: search, $options: 'i' } },
      { accountHolder: { $regex: search, $options: 'i' } },
    ];
  }

  if (type) filter.accountType = type;
  if (status) filter.status = status;

  const [accounts, total, summary] = await Promise.all([
    FinancialAccount.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),

    FinancialAccount.countDocuments(filter),

    FinancialAccount.aggregate([
      {
        $group: {
          _id: null,
          total: { $sum: 1 },
          active: {
            $sum: {
              $cond: [{ $eq: ['$status', 'active'] }, 1, 0],
            },
          },
          banks: {
            $sum: {
              $cond: [{ $eq: ['$accountType', 'bank'] }, 1, 0],
            },
          },
          gateways: {
            $sum: {
              $cond: [{ $eq: ['$accountType', 'gateway'] }, 1, 0],
            },
          },
        },
      },
    ]),
  ]);

  res.json({
    accounts,
    summary: summary[0] || {
      total: 0,
      active: 0,
      banks: 0,
      gateways: 0,
    },
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  });
}

export async function createFinancialAccount(req, res) {
  const {
    accountName,
    provider,
    accountType,
    accountHolder,
    accountReference,
    currency,
    description,
  } = req.body;

  if (!accountName?.trim() || !provider?.trim() || !accountType) {
    return res.status(400).json({
      message: 'Account name, provider and account type are required.',
    });
  }

  const account = await FinancialAccount.create({
    accountName,
    provider,
    accountType,
    accountHolder,
    accountReference,
    currency,
    description,
  });

  res.status(201).json({
    message: 'Financial account created successfully.',
    account,
  });
}

export async function updateFinancialAccount(req, res) {
  const allowedFields = [
    'accountName',
    'provider',
    'accountType',
    'accountHolder',
    'accountReference',
    'currency',
    'description',
    'status',
  ];

  const updates = {};

  for (const field of allowedFields) {
    if (req.body[field] !== undefined) {
      updates[field] = req.body[field];
    }
  }

  const account = await FinancialAccount.findByIdAndUpdate(
    req.params.id,
    updates,
    { new: true, runValidators: true },
  );

  if (!account) {
    return res.status(404).json({
      message: 'Financial account not found.',
    });
  }

  res.json({
    message: 'Financial account updated successfully.',
    account,
  });
}

export async function deleteFinancialAccount(req, res) {
  const account = await FinancialAccount.findByIdAndDelete(req.params.id);

  if (!account) {
    return res.status(404).json({
      message: 'Financial account not found.',
    });
  }

  res.json({
    message: 'Financial account deleted successfully.',
  });
}
