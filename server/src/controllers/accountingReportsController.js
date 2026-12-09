
import mongoose from 'mongoose';
import ChartOfAccount from '../models/ChartOfAccount.js';
import JournalEntry from '../models/JournalEntry.js';

const roundMoney = (value) =>
  Math.round((Number(value) + Number.EPSILON) * 100) / 100;

const getDateFilter = (query) => {
  const filter = {};

  if (query.startDate) {
    const start = new Date(query.startDate);

    if (Number.isNaN(start.getTime())) {
      throw new Error('Invalid start date.');
    }

    filter.$gte = start;
  }

  if (query.endDate) {
    const end = new Date(query.endDate);

    if (Number.isNaN(end.getTime())) {
      throw new Error('Invalid end date.');
    }

    end.setHours(23, 59, 59, 999);
    filter.$lte = end;
  }

  if (
    filter.$gte &&
    filter.$lte &&
    filter.$gte > filter.$lte
  ) {
    throw new Error('Start date cannot be after end date.');
  }

  return Object.keys(filter).length ? filter : undefined;
};

// GET /api/admin/accounting/general-ledger
export const getGeneralLedger = async (req, res) => {
  try {
    const { accountId, currency = 'USD' } = req.query;

    if (!mongoose.isValidObjectId(accountId)) {
      return res.status(400).json({
        success: false,
        message: 'A valid accountId is required.',
      });
    }

    const account = await ChartOfAccount.findById(accountId).lean();

    if (!account) {
      return res.status(404).json({
        success: false,
        message: 'Account not found.',
      });
    }

    const dateFilter = getDateFilter(req.query);
    const filter = {
      status: 'posted',
      currency: String(currency).toUpperCase(),
      'lines.account': account._id,
    };

    if (dateFilter) filter.date = dateFilter;

    const entries = await JournalEntry.find(filter)
      .sort({ date: 1, createdAt: 1 })
      .populate('createdBy', 'firstName lastName')
      .lean();

    let runningBalance = 0;
    let totalDebit = 0;
    let totalCredit = 0;

    const transactions = [];

    for (const entry of entries) {
      for (const line of entry.lines) {
        if (String(line.account) !== String(account._id)) continue;

        const debit = Number(line.debit || 0);
        const credit = Number(line.credit || 0);

        totalDebit += debit;
        totalCredit += credit;

        runningBalance +=
          account.normalBalance === 'debit'
            ? debit - credit
            : credit - debit;

        transactions.push({
          entryId: entry._id,
          entryNumber: entry.entryNumber,
          date: entry.date,
          memo: entry.memo,
          description: line.description,
          debit,
          credit,
          balance: roundMoney(runningBalance),
          sourceType: entry.sourceType,
          sourceId: entry.sourceId,
        });
      }
    }

    return res.json({
      success: true,
      account,
      currency: String(currency).toUpperCase(),
      summary: {
        totalDebit: roundMoney(totalDebit),
        totalCredit: roundMoney(totalCredit),
        closingBalance: roundMoney(runningBalance),
      },
      transactions,
    });
  } catch (error) {
    console.error('General ledger error:', error);

    return res.status(400).json({
      success: false,
      message: error.message || 'Unable to load general ledger.',
    });
  }
};

// GET /api/admin/accounting/trial-balance
export const getTrialBalance = async (req, res) => {
  try {
    const currency = String(req.query.currency || 'USD').toUpperCase();
    const dateFilter = getDateFilter(req.query);

    const entryFilter = {
      status: 'posted',
      currency,
    };

    if (dateFilter) entryFilter.date = dateFilter;

    const [accounts, entries] = await Promise.all([
      ChartOfAccount.find({ isActive: true })
        .sort({ code: 1 })
        .lean(),

      JournalEntry.find(entryFilter)
        .select('lines')
        .lean(),
    ]);

    const totals = new Map();

    for (const entry of entries) {
      for (const line of entry.lines) {
        const id = String(line.account);

        const current = totals.get(id) || {
          debit: 0,
          credit: 0,
        };

        current.debit += Number(line.debit || 0);
        current.credit += Number(line.credit || 0);

        totals.set(id, current);
      }
    }

    const rows = accounts.map((account) => {
      const total = totals.get(String(account._id)) || {
        debit: 0,
        credit: 0,
      };

      const net = roundMoney(total.debit - total.credit);

      return {
        accountId: account._id,
        code: account.code,
        name: account.name,
        type: account.type,
        debit: roundMoney(total.debit),
        credit: roundMoney(total.credit),
        balanceDebit: Math.max(net, 0),
        balanceCredit: Math.max(-net, 0),
      };
    });

    const totalDebit = roundMoney(
      rows.reduce((sum, row) => sum + row.debit, 0)
    );

    const totalCredit = roundMoney(
      rows.reduce((sum, row) => sum + row.credit, 0)
    );

    return res.json({
      success: true,
      currency,
      rows,
      totals: {
        debit: totalDebit,
        credit: totalCredit,
        balanced: Math.abs(totalDebit - totalCredit) < 0.001,
      },
      entriesIncluded: entries.length,
    });
  } catch (error) {
    console.error('Trial balance error:', error);

    return res.status(400).json({
      success: false,
      message: error.message || 'Unable to generate trial balance.',
    });
  }
};
