
import Expense from '../models/Expense.js';
import { recordExpenseAccounting } from '../services/accountingService.js';

const generateExpenseNumber = () =>
  `EXP-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`;

export async function listExpenses(req, res) {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 10));
  const search = String(req.query.search || '').trim();
  const category = String(req.query.category || '').trim();

  const filter = {};

  if (category) filter.category = category;

  if (search) {
    filter.$or = [
      { title: { $regex: search, $options: 'i' } },
      { expenseNumber: { $regex: search, $options: 'i' } },
      { category: { $regex: search, $options: 'i' } },
    ];
  }

  const [expenses, total, summary] = await Promise.all([
    Expense.find(filter)
      .sort({ expenseDate: -1, createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),

    Expense.countDocuments(filter),

    Expense.aggregate([
      {
        $group: {
          _id: null,
          totalExpenses: { $sum: '$amount' },
          paidExpenses: {
            $sum: {
              $cond: [{ $eq: ['$status', 'paid'] }, '$amount', 0],
            },
          },
          pendingExpenses: {
            $sum: {
              $cond: [{ $eq: ['$status', 'pending'] }, '$amount', 0],
            },
          },
          expenseCount: { $sum: 1 },
        },
      },
    ]),
  ]);

  res.json({
    summary: summary[0] || {
      totalExpenses: 0,
      paidExpenses: 0,
      pendingExpenses: 0,
      expenseCount: 0,
    },
    expenses,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  });
}

export async function createExpense(req, res) {
  const {
    title,
    category,
    amount,
    description,
    paymentMethod,
    expenseDate,
    status,
  } = req.body;

  if (!title || !category || amount === undefined || amount === null || amount === '') {
    return res.status(400).json({
      message: 'Title, category and amount are required.',
    });
  }

  const numericAmount = Number(amount);

  if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
    return res.status(400).json({
      message: 'Enter a valid expense amount.',
    });
  }

  const expense = await Expense.create({
    expenseNumber: generateExpenseNumber(),
    title,
    category,
    amount: numericAmount,
    description,
    paymentMethod: paymentMethod || 'cash',
    expenseDate: expenseDate || new Date(),
    status: status || 'paid',
  });

  if (expense.status === 'paid') {
    await recordExpenseAccounting(expense);
  }

  res.status(201).json({
    message: 'Expense created successfully.',
    expense,
  });
}

export async function updateExpense(req, res) {
  const allowedFields = [
    'title',
    'category',
    'amount',
    'description',
    'paymentMethod',
    'expenseDate',
    'status',
  ];

  const expense = await Expense.findById(req.params.id);

  if (!expense) {
    return res.status(404).json({
      message: 'Expense not found.',
    });
  }

  const wasPaid = expense.status === 'paid';

  // Prevent changing financial details after accounting has been posted.
  if (wasPaid) {
    const financialFields = ['amount', 'paymentMethod', 'category'];

    const changedFinancialField = financialFields.some(
      (field) =>
        req.body[field] !== undefined &&
        String(req.body[field]) !== String(expense[field]),
    );

    if (changedFinancialField) {
      return res.status(400).json({
        message: 'Financial details of a paid expense cannot be changed after accounting is posted.',
      });
    }
  }

  for (const field of allowedFields) {
    if (req.body[field] !== undefined) {
      expense[field] =
        field === 'amount' ? Number(req.body[field]) : req.body[field];
    }
  }

  if (
    !Number.isFinite(Number(expense.amount)) ||
    Number(expense.amount) <= 0
  ) {
    return res.status(400).json({
      message: 'Enter a valid expense amount.',
    });
  }

  await expense.save();

  // Post accounting only when an expense becomes paid.
  if (!wasPaid && expense.status === 'paid') {
    await recordExpenseAccounting(expense);
  }

  res.json({
    message: 'Expense updated successfully.',
    expense,
  });
}

export async function deleteExpense(req, res) {
  const expense = await Expense.findById(req.params.id);

  if (!expense) {
    return res.status(404).json({
      message: 'Expense not found.',
    });
  }

  if (expense.status === 'paid') {
    return res.status(400).json({
      message: 'Paid expenses cannot be deleted because an accounting entry has been posted.',
    });
  }

  await expense.deleteOne();

  res.json({
    message: 'Expense deleted successfully.',
  });
}
