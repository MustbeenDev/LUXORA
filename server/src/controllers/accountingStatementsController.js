
import JournalEntry from '../models/JournalEntry.js';

const round = (value) => Math.round((value + Number.EPSILON) * 100) / 100;

const getAccountBalance = (account, debit, credit) => {
  return account.normalBalance === 'debit'
    ? round(debit - credit)
    : round(credit - debit);
};

// PROFIT & LOSS STATEMENT
export const getProfitAndLoss = async (req, res) => {
  try {
    const { startDate, endDate, currency = 'USD' } = req.query;

    const dateFilter = {};
    if (startDate) dateFilter.$gte = new Date(startDate);
    if (endDate) {
      const end = new Date(endDate);
      end.setHours(23, 59, 59, 999);
      dateFilter.$lte = end;
    }

    const query = {
      status: 'posted',
      currency: currency.toUpperCase(),
    };

    if (Object.keys(dateFilter).length) query.date = dateFilter;

    const entries = await JournalEntry.find(query).populate('lines.account');

    const balances = new Map();

    for (const entry of entries) {
      for (const line of entry.lines) {
        const account = line.account;
        if (!account) continue;

        if (!['revenue', 'expense'].includes(account.type)) continue;

        const current = balances.get(String(account._id)) || {
          account: {
            id: account._id,
            code: account.code,
            name: account.name,
            type: account.type,
          },
          debit: 0,
          credit: 0,
        };

        current.debit += Number(line.debit || 0);
        current.credit += Number(line.credit || 0);

        balances.set(String(account._id), current);
      }
    }

    const accounts = [...balances.values()].map((item) => ({
      ...item.account,
      balance: getAccountBalance(
        { normalBalance: item.account.type === 'revenue' ? 'credit' : 'debit' },
        item.debit,
        item.credit
      ),
    }));

    const revenue = round(
      accounts
        .filter((account) => account.type === 'revenue')
        .reduce((sum, account) => sum + account.balance, 0)
    );

    const expenses = round(
      accounts
        .filter((account) => account.type === 'expense')
        .reduce((sum, account) => sum + account.balance, 0)
    );

    const netProfit = round(revenue - expenses);

    return res.json({
      success: true,
      currency: currency.toUpperCase(),
      revenue,
      expenses,
      netProfit,
      accounts,
      entriesIncluded: entries.length,
    });
  } catch (error) {
    console.error('Profit and loss error:', error);
    return res.status(500).json({
      success: false,
      message: 'Unable to generate profit and loss statement.',
    });
  }
};

// BALANCE SHEET
export const getBalanceSheet = async (req, res) => {
  try {
    const { asOfDate, currency = 'USD' } = req.query;

    const query = {
      status: 'posted',
      currency: currency.toUpperCase(),
    };

    if (asOfDate) {
      const end = new Date(asOfDate);
      end.setHours(23, 59, 59, 999);
      query.date = { $lte: end };
    }

    const entries = await JournalEntry.find(query).populate('lines.account');

    const balances = new Map();

    for (const entry of entries) {
      for (const line of entry.lines) {
        const account = line.account;
        if (!account) continue;

        if (!['asset', 'liability', 'equity'].includes(account.type)) continue;

        const current = balances.get(String(account._id)) || {
          id: account._id,
          code: account.code,
          name: account.name,
          type: account.type,
          normalBalance: account.normalBalance,
          debit: 0,
          credit: 0,
        };

        current.debit += Number(line.debit || 0);
        current.credit += Number(line.credit || 0);

        balances.set(String(account._id), current);
      }
    }

    const accounts = [...balances.values()].map((account) => ({
      ...account,
      balance: getAccountBalance(
        account,
        account.debit,
        account.credit
      ),
    }));

    const assets = round(
      accounts.filter((a) => a.type === 'asset')
        .reduce((sum, a) => sum + a.balance, 0)
    );

    const liabilities = round(
      accounts.filter((a) => a.type === 'liability')
        .reduce((sum, a) => sum + a.balance, 0)
    );

    const equity = round(
      accounts.filter((a) => a.type === 'equity')
        .reduce((sum, a) => sum + a.balance, 0)
    );

    const revenueEntries = await JournalEntry.find({
      ...query,
    }).populate('lines.account');

    let revenue = 0;
    let expenses = 0;

    for (const entry of revenueEntries) {
      for (const line of entry.lines) {
        if (!line.account) continue;

        if (line.account.type === 'revenue') {
          revenue += Number(line.credit || 0) - Number(line.debit || 0);
        }

        if (line.account.type === 'expense') {
          expenses += Number(line.debit || 0) - Number(line.credit || 0);
        }
      }
    }

    const currentEarnings = round(revenue - expenses);
    const totalEquity = round(equity + currentEarnings);
    const totalLiabilitiesAndEquity = round(liabilities + totalEquity);
    const difference = round(assets - totalLiabilitiesAndEquity);

    return res.json({
      success: true,
      currency: currency.toUpperCase(),
      assets,
      liabilities,
      equity,
      currentEarnings,
      totalEquity,
      totalLiabilitiesAndEquity,
      difference,
      isBalanced: Math.abs(difference) < 0.01,
      accounts,
      entriesIncluded: entries.length,
    });
  } catch (error) {
    console.error('Balance sheet error:', error);
    return res.status(500).json({
      success: false,
      message: 'Unable to generate balance sheet.',
    });
  }
};
