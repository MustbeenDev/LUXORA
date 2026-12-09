import mongoose from 'mongoose';
import ChartOfAccount from '../models/ChartOfAccount.js';
import JournalEntry from '../models/JournalEntry.js';
import Counter from '../models/Counter.js';
import { recordOpeningInventoryAccounting } from '../services/accountingService.js';

const JOURNAL_ENTRY_COUNTER = 'journalEntry';

const normalBalanceByType = {
  asset: 'debit',
  expense: 'debit',
  liability: 'credit',
  equity: 'credit',
  revenue: 'credit',
};

const sendError = (res, error, status = 500) => {
  console.error('Accounting error:', error);

  return res.status(status).json({
    success: false,
    message: error.message || 'Accounting operation failed.',
  });
};

const generateJournalEntryNumber = async () => {
  const existingEntries = await JournalEntry.find(
    { entryNumber: /^JE-\d+$/i },
    { entryNumber: 1 }
  ).lean();

  let highestExisting = 0;

  for (const entry of existingEntries) {
    const match = /^JE-(\d+)$/i.exec(String(entry.entryNumber || '').trim());
    if (match) highestExisting = Math.max(highestExisting, Number(match[1]));
  }

  if (Number.isSafeInteger(highestExisting) && highestExisting > 0) {
    await Counter.raiseTo(JOURNAL_ENTRY_COUNTER, highestExisting);
  }

  const next = await Counter.next(JOURNAL_ENTRY_COUNTER);
  return `JE-${String(next).padStart(4, '0')}`;
};

// GET /api/admin/accounting/accounts
export const getChartOfAccounts = async (req, res) => {
  try {
    const accounts = await ChartOfAccount.find()
      .populate('parentAccount', 'code name')
      .sort({ code: 1 })
      .lean();

    return res.json({
      success: true,
      accounts,
    });
  } catch (error) {
    return sendError(res, error);
  }
};

// POST /api/admin/accounting/accounts
export const createChartAccount = async (req, res) => {
  try {
    const { code, name, type, parentAccount, description } = req.body;

    if (!code?.trim() || !name?.trim() || !type) {
      return res.status(400).json({
        success: false,
        message: 'Account code, name and type are required.',
      });
    }

    if (!normalBalanceByType[type]) {
      return res.status(400).json({
        success: false,
        message: 'Invalid account type.',
      });
    }

    if (parentAccount) {
      if (!mongoose.isValidObjectId(parentAccount)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid parent account.',
        });
      }

      const parent = await ChartOfAccount.findById(parentAccount);

      if (!parent || !parent.isActive) {
        return res.status(400).json({
          success: false,
          message: 'Parent account does not exist or is inactive.',
        });
      }
    }

    const account = await ChartOfAccount.create({
      code: code.trim(),
      name: name.trim(),
      type,
      normalBalance: normalBalanceByType[type],
      parentAccount: parentAccount || null,
      description: description || '',
    });

    return res.status(201).json({
      success: true,
      message: 'Chart of account created successfully.',
      account,
    });
  } catch (error) {
    if (error.code === 11000) {
      return sendError(
        res,
        new Error('An account with this code already exists.'),
        409
      );
    }

    if (error.name === 'ValidationError') {
      return sendError(res, error, 400);
    }

    return sendError(res, error);
  }
};

// PATCH /api/admin/accounting/accounts/:id/status
export const updateChartAccountStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { isActive } = req.body;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid account ID.',
      });
    }

    if (typeof isActive !== 'boolean') {
      return res.status(400).json({
        success: false,
        message: 'isActive must be true or false.',
      });
    }

    const account = await ChartOfAccount.findById(id);

    if (!account) {
      return res.status(404).json({
        success: false,
        message: 'Account not found.',
      });
    }

    if (!isActive) {
      const childExists = await ChartOfAccount.exists({
        parentAccount: id,
        isActive: true,
      });

      if (childExists) {
        return res.status(400).json({
          success: false,
          message: 'Deactivate active child accounts first.',
        });
      }

      const usedInPostedEntry = await JournalEntry.exists({
        status: 'posted',
        'lines.account': id,
      });

      if (usedInPostedEntry) {
        return res.status(400).json({
          success: false,
          message: 'An account used in posted entries cannot be deactivated.',
        });
      }
    }

    account.isActive = isActive;
    await account.save();

    return res.json({
      success: true,
      message: `Account ${isActive ? 'activated' : 'deactivated'} successfully.`,
      account,
    });
  } catch (error) {
    return sendError(res, error);
  }
};

// GET /api/admin/accounting/journal-entries
export const getJournalEntries = async (req, res) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 20));

    const filter = {};

    if (req.query.status) {
      if (!['draft', 'posted', 'reversed'].includes(req.query.status)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid journal status.',
        });
      }

      filter.status = req.query.status;
    }

    const [entries, total] = await Promise.all([
      JournalEntry.find(filter)
        .populate('lines.account', 'code name type')
        .populate('createdBy', 'firstName lastName email')
        .sort({ date: -1, createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),

      JournalEntry.countDocuments(filter),
    ]);

    return res.json({
      success: true,
      entries,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    return sendError(res, error);
  }
};

// POST /api/admin/accounting/journal-entries
export const createJournalEntry = async (req, res) => {
  try {
    const {
      date,
      memo,
      currency,
      lines,
      sourceType,
      sourceId,
      idempotencyKey,
    } = req.body;

    if (!Array.isArray(lines) || lines.length < 2) {
      return res.status(400).json({
        success: false,
        message: 'At least two journal lines are required.',
      });
    }

    const accountIds = [
      ...new Set(lines.map((line) => String(line.account))),
    ];

    if (accountIds.some((id) => !mongoose.isValidObjectId(id))) {
      return res.status(400).json({
        success: false,
        message: 'One or more account IDs are invalid.',
      });
    }

    const accounts = await ChartOfAccount.find({
      _id: { $in: accountIds },
      isActive: true,
    }).select('_id');

    if (accounts.length !== accountIds.length) {
      return res.status(400).json({
        success: false,
        message: 'One or more accounts do not exist or are inactive.',
      });
    }

    let entry;

    for (let attempt = 0; attempt < 5; attempt += 1) {
      try {
        entry = await JournalEntry.create({
          entryNumber: await generateJournalEntryNumber(),
          date: date || new Date(),
          memo: memo || '',
          currency: currency || 'USD',
          lines,
          sourceType: sourceType || 'manual',
          sourceId: sourceId || '',
          idempotencyKey: idempotencyKey || undefined,
          status: 'draft',
          createdBy: req.user?._id || null,
        });
        break;
      } catch (error) {
        if (error.code === 11000 && error.keyPattern?.entryNumber) {
          continue;
        }
        throw error;
      }
    }

    if (!entry) {
      return sendError(
        res,
        new Error('Unable to generate a unique journal entry number. Please try again.'),
        409
      );
    }

    return res.status(201).json({
      success: true,
      message: 'Journal entry saved as draft.',
      entry,
    });
  } catch (error) {
    if (error.code === 11000) {
      return sendError(
        res,
        new Error('Entry number or idempotency key already exists.'),
        409
      );
    }

    if (error.name === 'ValidationError') {
      return sendError(res, error, 400);
    }

    return sendError(res, error);
  }
};

// PATCH /api/admin/accounting/journal-entries/:id/post
export const postJournalEntry = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid journal entry ID.',
      });
    }

    const entry = await JournalEntry.findById(id);

    if (!entry) {
      return res.status(404).json({
        success: false,
        message: 'Journal entry not found.',
      });
    }

    if (entry.status !== 'draft') {
      return res.status(400).json({
        success: false,
        message: 'Only draft journal entries can be posted.',
      });
    }

    const accountIds = [
      ...new Set(entry.lines.map((line) => String(line.account))),
    ];

    const accounts = await ChartOfAccount.find({
      _id: { $in: accountIds },
      isActive: true,
    }).select('_id');

    if (accounts.length !== accountIds.length) {
      return res.status(400).json({
        success: false,
        message: 'All journal accounts must exist and be active.',
      });
    }

    let totalDebit = 0;
    let totalCredit = 0;

    for (const line of entry.lines) {
      const debit = Number(line.debit || 0);
      const credit = Number(line.credit || 0);

      if (
        !Number.isFinite(debit) ||
        !Number.isFinite(credit) ||
        debit < 0 ||
        credit < 0 ||
        (debit > 0 && credit > 0) ||
        (debit === 0 && credit === 0)
      ) {
        return res.status(400).json({
          success: false,
          message: 'Each line must contain only one valid positive debit or credit.',
        });
      }

      totalDebit += debit;
      totalCredit += credit;
    }

    totalDebit = Math.round(totalDebit * 100) / 100;
    totalCredit = Math.round(totalCredit * 100) / 100;

    if (
      entry.lines.length < 2 ||
      totalDebit <= 0 ||
      Math.abs(totalDebit - totalCredit) > 0.001
    ) {
      return res.status(400).json({
        success: false,
        message: 'Journal entry is not balanced. Total debit must equal total credit.',
        totalDebit,
        totalCredit,
      });
    }

    entry.totalDebit = totalDebit;
    entry.totalCredit = totalCredit;
    entry.status = 'posted';
    entry.postedAt = new Date();

    await entry.save();

    return res.json({
      success: true,
      message: 'Journal entry posted successfully.',
      entry,
    });
  } catch (error) {
    if (error.name === 'ValidationError') {
      return sendError(res, error, 400);
    }

    return sendError(res, error);
  }
};

// POST /api/admin/accounting/opening-inventory
export const createOpeningInventory = async (req, res) => {
  try {
    const amount = Number(req.body.amount);
    const currency = String(req.body.currency || 'USD').toUpperCase();

    if (!Number.isFinite(amount) || amount <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Opening inventory amount must be greater than zero.',
      });
    }

    if (!/^[A-Z]{3}$/.test(currency)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid currency.',
      });
    }

    const entry = await recordOpeningInventoryAccounting({
      amount,
      currency,
      createdBy: req.user?._id || null,
    });

    return res.status(200).json({
      success: true,
      message: 'Opening inventory recorded successfully.',
      entry,
    });
  } catch (error) {
    return sendError(res, error);
  }
};
