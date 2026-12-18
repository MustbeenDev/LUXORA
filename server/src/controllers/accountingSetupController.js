import ChartOfAccount from '../models/ChartOfAccount.js';
import Purchase from '../models/Purchase.js';
import {
  recordSupplierPurchaseAccounting,
  recordSupplierPaymentAccounting,
  recordOpeningInventoryAccounting,
} from '../services/accountingService.js';

export const DEFAULT_ACCOUNTS = [
  { code: '1000', name: 'Cash on Hand', type: 'asset', normalBalance: 'debit' },
  { code: '1010', name: 'Bank Accounts', type: 'asset', normalBalance: 'debit' },
  { code: '1020', name: 'Stripe Clearing', type: 'asset', normalBalance: 'debit' },
  { code: '1100', name: 'Accounts Receivable', type: 'asset', normalBalance: 'debit' },
  { code: '1200', name: 'Inventory', type: 'asset', normalBalance: 'debit' },
  { code: '2000', name: 'Accounts Payable', type: 'liability', normalBalance: 'credit' },
  { code: '2100', name: 'Customer Deposits', type: 'liability', normalBalance: 'credit' },
  { code: '3000', name: 'Owner Equity', type: 'equity', normalBalance: 'credit' },
  { code: '3100', name: 'Retained Earnings', type: 'equity', normalBalance: 'credit' },
  { code: '4000', name: 'Sales Revenue', type: 'revenue', normalBalance: 'credit' },
  { code: '4100', name: 'Sales Returns and Allowances', type: 'revenue', normalBalance: 'debit' },
  { code: '4200', name: 'Inventory Adjustment Gain', type: 'revenue', normalBalance: 'credit' },
  { code: '5000', name: 'Cost of Goods Sold', type: 'expense', normalBalance: 'debit' },
  { code: '5100', name: 'Inventory Shrinkage Expense', type: 'expense', normalBalance: 'debit' },
  { code: '6000', name: 'Operating Expenses', type: 'expense', normalBalance: 'debit' },
  { code: '6100', name: 'Shipping Expenses', type: 'expense', normalBalance: 'debit' },
  { code: '6200', name: 'Payment Processing Fees', type: 'expense', normalBalance: 'debit' },
  // Marketplace
  { code: '2200', name: 'Seller Payables', type: 'liability', normalBalance: 'credit' },
  { code: '4300', name: 'Marketplace Commission Revenue', type: 'revenue', normalBalance: 'credit' },
];

export const initializeChartOfAccounts = async (req, res) => {
  try {
    const results = await Promise.all(
      DEFAULT_ACCOUNTS.map((account) =>
        ChartOfAccount.findOneAndUpdate(
          { code: account.code },
          {
            $setOnInsert: {
              ...account,
              description: 'Default LUXORA accounting account',
              isSystem: true,
              isActive: true,
            },
          },
          {
            upsert: true,
            new: true,
            runValidators: true,
          }
        )
      )
    );

    // Only the platform's own purchases belong in the platform's books.
    // Store Owner purchases are between the Store Owner and the Supplier.
    const purchases = await Purchase.find({ buyerType: { $ne: 'store_owner' } }).lean();

    let reconciledPurchases = 0;
    let reconciledSupplierPayments = 0;

    for (const purchase of purchases) {
      if (purchase.status === 'received') {
        const amount = Number(purchase.total || 0);
        if (amount > 0) {
          await recordSupplierPurchaseAccounting({
            purchaseId: purchase._id,
            amount,
            currency: 'USD',
            date: purchase.receivedAt || purchase.updatedAt || new Date(),
            createdBy: null,
          });
          reconciledPurchases += 1;
        }
      }

      for (const payment of purchase.payments || []) {
        if (!payment?._id) continue;

        await recordSupplierPaymentAccounting({
          paymentId: payment._id,
          amount: payment.amount,
          paymentMethod: payment.paymentMethod || 'cash',
          currency: 'USD',
          date: payment.paidAt || purchase.updatedAt || new Date(),
          createdBy: null,
        });
        reconciledSupplierPayments += 1;
      }
    }

    return res.json({
      success: true,
      message: 'Default chart of accounts initialized.',
      createdOrExisting: results.length,
      reconciledPurchases,
      reconciledSupplierPayments,
      accounts: results,
    });
  } catch (error) {
    console.error('Accounting setup error:', error);

    return res.status(500).json({
      success: false,
      message: 'Unable to initialize chart of accounts.',
    });
  }
};

export const recordOpeningInventory = async (req, res) => {
  try {
    const amount = Number(req.body.amount);
    const currency = String(req.body.currency || 'USD').toUpperCase();

    if (!Number.isFinite(amount) || amount <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Opening inventory amount must be greater than zero.',
      });
    }

    if (!['USD', 'PKR'].includes(currency)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid opening inventory currency.',
      });
    }

    const date = req.body.date ? new Date(req.body.date) : new Date();

    if (Number.isNaN(date.getTime())) {
      return res.status(400).json({
        success: false,
        message: 'Invalid opening inventory date.',
      });
    }

    const entry = await recordOpeningInventoryAccounting({
      amount,
      currency,
      date,
      createdBy: req.user?._id || null,
    });

    return res.json({
      success: true,
      message: 'Opening inventory entry recorded or already exists.',
      entry,
    });
  } catch (error) {
    console.error('Opening inventory setup error:', error);

    return res.status(500).json({
      success: false,
      message: error.message || 'Unable to record opening inventory.',
    });
  }
};
