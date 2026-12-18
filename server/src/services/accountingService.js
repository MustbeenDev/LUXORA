import { randomUUID } from 'node:crypto';
import ChartOfAccount from '../models/ChartOfAccount.js';
import JournalEntry from '../models/JournalEntry.js';

const round = (value) =>
  Math.round((Number(value) + Number.EPSILON) * 100) / 100;

export const createAutomaticJournalEntry = async ({
  sourceType,
  sourceId,
  memo = '',
  currency = 'USD',
  date = new Date(),
  lines = [],
  createdBy = null,
}) => {
  if (!sourceType || !sourceId) {
    throw new Error('Accounting source type and source ID are required.');
  }

  const idempotencyKey = `${sourceType}:${sourceId}`;

  // Prevent duplicate entries for the same business transaction.
  const existing = await JournalEntry.findOne({ idempotencyKey });
  if (existing) return existing;

  if (!Array.isArray(lines) || lines.length < 2) {
    throw new Error('At least two journal lines are required.');
  }

  const codes = [...new Set(lines.map((line) => String(line.accountCode)))];

  const accounts = await ChartOfAccount.find({
    code: { $in: codes },
    isActive: true,
  });

  const accountMap = new Map(
    accounts.map((account) => [account.code, account])
  );

  let totalDebit = 0;
  let totalCredit = 0;

  const journalLines = lines.map((line) => {
    const account = accountMap.get(String(line.accountCode));

    if (!account) {
      throw new Error(
        `Active accounting account not found: ${line.accountCode}`
      );
    }

    const debit = round(line.debit || 0);
    const credit = round(line.credit || 0);

    if (
      debit < 0 ||
      credit < 0 ||
      (debit > 0 && credit > 0) ||
      (debit === 0 && credit === 0)
    ) {
      throw new Error('Invalid debit or credit amount in journal line.');
    }

    totalDebit += debit;
    totalCredit += credit;

    return {
      account: account._id,
      description: line.description || memo,
      debit,
      credit,
    };
  });

  totalDebit = round(totalDebit);
  totalCredit = round(totalCredit);

  if (
    totalDebit <= 0 ||
    Math.abs(totalDebit - totalCredit) > 0.001
  ) {
    throw new Error('Journal entry must have equal positive debit and credit totals.');
  }

  const entryNumber = `JE-${Date.now()}-${randomUUID().slice(0, 8).toUpperCase()}`;

  try {
    return await JournalEntry.create({
      entryNumber,
      date,
      memo,
      currency: currency.toUpperCase(),
      lines: journalLines,
      status: 'posted',
      sourceType,
      sourceId: String(sourceId),
      idempotencyKey,
      totalDebit,
      totalCredit,
      postedAt: new Date(),
      createdBy,
    });
  } catch (error) {
    // Handle simultaneous duplicate requests safely.
    if (error.code === 11000) {
      const duplicate = await JournalEntry.findOne({ idempotencyKey });
      if (duplicate) return duplicate;
    }

    throw error;
  }
};

export const recordExpenseAccounting = async (expense) => {
  if (!expense || !expense._id) {
    throw new Error('Valid expense record is required.');
  }

  // Pending expenses are not recorded as paid transactions.
  if (expense.status !== 'paid') {
    return null;
  }

  const amount = round(expense.amount);

  if (amount <= 0) {
    throw new Error('Expense amount must be greater than zero.');
  }

  const method = String(expense.paymentMethod || '').toLowerCase();

  let paymentAccountCode = '1000';

  if (
    ['bank', 'bank transfer', 'transfer', 'online'].includes(method)
  ) {
    paymentAccountCode = '1010';
  }

  if (['stripe'].includes(method)) {
    paymentAccountCode = '1020';
  }

  return createAutomaticJournalEntry({
    sourceType: 'expense',
    sourceId: String(expense._id),
    memo: `Expense: ${expense.title || expense.category || 'Business expense'}`,
    currency: expense.currency || 'USD',
    date: expense.expenseDate || new Date(),
    lines: [
      {
        accountCode: '6000',
        debit: amount,
        credit: 0,
        description: expense.title || 'Operating expense',
      },
      {
        accountCode: paymentAccountCode,
        debit: 0,
        credit: amount,
        description: `Paid through ${expense.paymentMethod || 'cash'}`,
      },
    ],
  });
};

export const recordOrderPaymentAccounting = async ({
  paymentId,
  orderId,
  amount,
  currency = 'USD',
  date = new Date(),
  createdBy = null,
}) => {
  if (!paymentId || !orderId) {
    throw new Error('Payment ID and Order ID are required.');
  }

  const paymentAmount = round(amount);

  if (paymentAmount <= 0) {
    throw new Error('Payment amount must be greater than zero.');
  }

  return createAutomaticJournalEntry({
    sourceType: 'order_payment',
    sourceId: String(paymentId),
    memo: `Online payment received for order ${orderId}`,
    currency,
    date,
    createdBy,
    lines: [
      {
        accountCode: '1020',
        debit: paymentAmount,
        credit: 0,
        description: 'Online payment clearing',
      },
      {
        accountCode: '2100',
        debit: 0,
        credit: paymentAmount,
        description: 'Customer deposit received',
      },
    ],
  });
};

export const recordCodCollectionAccounting = async ({
  collectionId,
  orderId,
  amount,
  currency = 'USD',
  date = new Date(),
  createdBy = null,
}) => {
  if (!collectionId || !orderId) {
    throw new Error('Collection ID and Order ID are required.');
  }

  const collectionAmount = round(amount);

  if (collectionAmount <= 0) {
    throw new Error('Collection amount must be greater than zero.');
  }

  return createAutomaticJournalEntry({
    sourceType: 'cod_collection',
    sourceId: String(collectionId),
    memo: `COD collection received for order ${orderId}`,
    currency,
    date,
    createdBy,
    lines: [
      {
        accountCode: '1000',
        debit: collectionAmount,
        credit: 0,
        description: 'Cash received from COD',
      },
      {
        accountCode: '2100',
        debit: 0,
        credit: collectionAmount,
        description: 'Customer deposit received',
      },
    ],
  });
};

// Record supplier purchase accounting
export const recordSupplierPurchaseAccounting = async ({
  purchaseId,
  amount,
  currency = 'USD',
  date = new Date(),
  createdBy = null,
}) => {
  if (!purchaseId) {
    throw new Error('Purchase ID is required.');
  }

  const purchaseAmount = round(amount);

  if (purchaseAmount <= 0) {
    throw new Error('Purchase amount must be greater than zero.');
  }

  return createAutomaticJournalEntry({
    sourceType: 'supplier_purchase',
    sourceId: String(purchaseId),
    memo: `Supplier purchase ${purchaseId}`,
    currency,
    date,
    createdBy,
    lines: [
      {
        accountCode: '1200',
        debit: purchaseAmount,
        credit: 0,
        description: 'Inventory purchased',
      },
      {
        accountCode: '2000',
        debit: 0,
        credit: purchaseAmount,
        description: 'Supplier payable',
      },
    ],
  });
};

// Record supplier payment accounting
export const recordSupplierPaymentAccounting = async ({
  paymentId,
  amount,
  paymentMethod = 'cash',
  currency = 'USD',
  date = new Date(),
  createdBy = null,
}) => {
  if (!paymentId) {
    throw new Error('Supplier payment ID is required.');
  }

  const paymentAmount = round(amount);

  if (paymentAmount <= 0) {
    throw new Error('Supplier payment amount must be greater than zero.');
  }

  const method = String(paymentMethod).toLowerCase();

  let paymentAccountCode = '1000';

  if (['bank', 'bank transfer', 'transfer', 'online'].includes(method)) {
    paymentAccountCode = '1010';
  }

  if (method === 'stripe') {
    paymentAccountCode = '1020';
  }

  return createAutomaticJournalEntry({
    sourceType: 'purchase_payment',
    sourceId: String(paymentId),
    memo: `Supplier payment ${paymentId}`,
    currency,
    date,
    createdBy,
    lines: [
      {
        accountCode: '2000',
        debit: paymentAmount,
        credit: 0,
        description: 'Supplier payable reduced',
      },
      {
        accountCode: paymentAccountCode,
        debit: 0,
        credit: paymentAmount,
        description: 'Supplier payment made',
      },
    ],
  });
};

export async function recordOrderSalesAccounting({
  orderId,
  amount,
  currency = 'USD',
  date = new Date(),
  createdBy = null,
}) {
  return createAutomaticJournalEntry({
    sourceType: 'order_delivery',
    sourceId: orderId,
    date,
    currency,
    memo: `Sales revenue recognized for order ${orderId}`,
    createdBy,
    lines: [
      {
        accountCode: '2100',
        debit: Number(amount),
        credit: 0,
        description: 'Customer deposit released',
      },
      {
        accountCode: '4000',
        debit: 0,
        credit: Number(amount),
        description: 'Sales revenue recognized',
      },
    ],
  });
}

export const recordOrderCogsAccounting = async ({
  orderId,
  amount,
  currency = 'USD',
  date = new Date(),
  createdBy = null,
}) => {
  const cogsAmount = Number(amount);

  if (!orderId || !Number.isFinite(cogsAmount) || cogsAmount <= 0) {
    return null;
  }

  return createAutomaticJournalEntry({
    sourceType: 'order_cogs',
    sourceId: orderId,
    memo: `Cost of goods sold for order ${orderId}`,
    currency,
    date,
    createdBy,
    lines: [
      {
        accountCode: '5000',
        debit: cogsAmount,
        credit: 0,
        description: 'Cost of Goods Sold',
      },
      {
        accountCode: '1200',
        debit: 0,
        credit: cogsAmount,
        description: 'Inventory reduction',
      },
    ],
  });
};

export const recordInventoryAdjustmentAccounting = async ({
  adjustmentId,
  quantity,
  unitCost,
  currency = 'USD',
  date = new Date(),
  createdBy = null,
}) => {
  const qty = Number(quantity);
  const cost = Number(unitCost);
  const amount = Math.round(Math.abs(qty) * cost * 100) / 100;

  if (
    !adjustmentId ||
    !Number.isFinite(qty) ||
    !Number.isFinite(cost) ||
    qty === 0 ||
    cost <= 0 ||
    amount <= 0
  ) {
    throw new Error('Valid inventory adjustment details are required');
  }

  const increase = qty > 0;

  return createAutomaticJournalEntry({
    sourceType: 'inventory_adjustment',
    sourceId: String(adjustmentId),
    memo: `Inventory ${increase ? 'increase' : 'decrease'} adjustment`,
    currency,
    date,
    createdBy,
    lines: increase
      ? [
          {
            accountCode: '1200',
            debit: amount,
            credit: 0,
            description: 'Inventory increase',
          },
          {
            accountCode: '4200',
            debit: 0,
            credit: amount,
            description: 'Inventory adjustment gain',
          },
        ]
      : [
          {
            accountCode: '5100',
            debit: amount,
            credit: 0,
            description: 'Inventory shrinkage expense',
          },
          {
            accountCode: '1200',
            debit: 0,
            credit: amount,
            description: 'Inventory decrease',
          },
        ],
  });
};

export const recordCustomerRefundAccounting = async ({
  refundId,
  orderId,
  amount,
  paymentMethod = 'cash',
  currency = 'USD',
  date = new Date(),
  createdBy = null,
}) => {
  const refundAmount = Number(amount);

  if (!refundId || !Number.isFinite(refundAmount) || refundAmount <= 0) {
    throw new Error('Valid refund details are required');
  }

  return createAutomaticJournalEntry({
    sourceType: 'customer_refund',
    sourceId: String(refundId),
    memo: `Customer refund for order ${orderId}`,
    currency,
    date,
    createdBy,
    lines: [
      {
        accountCode: '4100',
        debit: refundAmount,
        credit: 0,
        description: 'Sales returns and allowances',
      },
      {
        accountCode: paymentMethod === 'stripe' ? '1020' : '1000',
        debit: 0,
        credit: refundAmount,
        description: 'Customer refund paid',
      },
    ],
  });
};

export const recordPartialOrderPaymentAccounting = async ({
  paymentId,
  orderId,
  amount,
  paymentMethod = 'cash',
  currency = 'USD',
  date = new Date(),
  createdBy = null,
}) => {
  const paymentAmount = Number(amount);

  if (!paymentId || !orderId || !Number.isFinite(paymentAmount) || paymentAmount <= 0) {
    throw new Error('Valid partial payment details are required');
  }

  const accountCode = {
    cash: '1000',
    bank: '1010',
    transfer: '1010',
    stripe: '1020',
  }[paymentMethod];

  if (!accountCode) {
    throw new Error('Unsupported payment method');
  }

  return createAutomaticJournalEntry({
    sourceType: 'order_payment',
    sourceId: String(paymentId),
    memo: `Partial payment received for order ${orderId}`,
    currency,
    date,
    createdBy,
    lines: [
      {
        accountCode,
        debit: paymentAmount,
        credit: 0,
        description: 'Payment received',
      },
      {
        accountCode: '2100',
        debit: 0,
        credit: paymentAmount,
        description: 'Customer deposit',
      },
    ],
  });
};

export const recordOpeningInventoryAccounting = async ({
  amount,
  currency = 'USD',
  date = new Date(),
  createdBy = null,
}) => {
  const openingAmount = round(amount);

  if (openingAmount <= 0) {
    throw new Error('Opening inventory amount must be greater than zero');
  }

  return createAutomaticJournalEntry({
    sourceType: 'opening_balance',
    sourceId: `opening_inventory:${String(currency).toUpperCase()}`,
    memo: 'Opening inventory balance',
    currency,
    date,
    createdBy,
    lines: [
      {
        accountCode: '1200',
        debit: openingAmount,
        credit: 0,
        description: 'Opening inventory',
      },
      {
        accountCode: '3000',
        debit: 0,
        credit: openingAmount,
        description: 'Opening Owner equity',
      },
    ],
  });
};

/* ------------------------------------------------------------------
   Marketplace accounting
   ------------------------------------------------------------------
   Customer money for a marketplace order is first held in 2100 Customer Deposits.
   When the order is delivered and paid, it is split:
     - Store Owner earnings  → 2200 Seller Payables (owed to the Store Owner)
     - Platform commission   → 4300 Marketplace Commission Revenue
     - Platform's own items, shipping and coupon effects → 4000 Sales Revenue
       (a coupon larger than the platform's share is a 4100 allowance)
   Cost of goods sold is only booked for platform-owned items, because Store Owners
   carry their own stock (it was never in the platform's 1200 Inventory).
------------------------------------------------------------------ */

export const MARKETPLACE_ACCOUNTS = [
  { code: '2200', name: 'Seller Payables', type: 'liability', normalBalance: 'credit' },
  { code: '4300', name: 'Marketplace Commission Revenue', type: 'revenue', normalBalance: 'credit' },
];

/** Splits an order's total into seller earnings, commission and the platform's own share. */
export function splitOrderRevenue(order) {
  const total = round(order.totals?.total || 0);
  const sellerOrders = order.sellerOrders || [];
  const sellerSubtotal = round(sellerOrders.reduce((sum, so) => sum + Number(so.totals?.total || 0), 0));
  const commission = round(sellerOrders.reduce((sum, so) => sum + Number(so.commissionAmount || 0), 0));
  const earnings = round(sellerSubtotal - commission);
  const platformShare = round(total - sellerSubtotal);
  return { total, sellerSubtotal, commission, earnings, platformShare };
}

function revenueLines(split, direction) {
  // direction 1 = recognise sale, -1 = reverse it (refund)
  const lines = [];
  const add = (accountCode, amount, side, description) => {
    const value = round(amount);
    if (value <= 0) return;
    const debitSide = direction === 1 ? side === 'debit' : side === 'credit';
    lines.push({ accountCode, debit: debitSide ? value : 0, credit: debitSide ? 0 : value, description });
  };

  add('2200', split.earnings, 'credit', 'Store Owner earnings payable');
  add('4300', split.commission, 'credit', 'Marketplace commission');
  if (split.platformShare > 0) add('4000', split.platformShare, 'credit', 'Platform sales revenue');
  if (split.platformShare < 0) add('4100', -split.platformShare, 'debit', 'Coupon discount funded by the platform');
  return lines;
}

/** Revenue recognition when an order is delivered and fully paid (idempotent per order). */
export async function recordMarketplaceSaleAccounting({ order, date = new Date(), createdBy = null }) {
  const split = splitOrderRevenue(order);
  if (split.total <= 0) return null;

  const lines = [
    { accountCode: '2100', debit: split.total, credit: 0, description: 'Customer deposit released' },
    ...revenueLines(split, 1),
  ];

  // Balance check: 2100 debit = earnings + commission + platformShare.
  return createAutomaticJournalEntry({
    sourceType: 'order_delivery',
    sourceId: order.id,
    date,
    currency: 'USD',
    memo: split.sellerSubtotal > 0
      ? `Marketplace sale recognized for order ${order.id}`
      : `Sales revenue recognized for order ${order.id}`,
    createdBy,
    lines,
  });
}

/** Cost of goods sold for the platform's own (non-seller) items only. */
export async function recordPlatformCogsAccounting({ order, date = new Date(), createdBy = null }) {
  const amount = round(
    (order.items || [])
      .filter((item) => !item.sellerId)
      .reduce((sum, item) => sum + Number(item.costPrice || 0) * Number(item.quantity || 0), 0),
  );
  if (amount <= 0) return null;
  return recordOrderCogsAccounting({ orderId: String(order._id), amount, date, createdBy });
}

/**
 * Full refund of an order.
 * - Before revenue was recognised (not delivered): the customer deposit is simply paid back.
 * - After recognition: the sale split is reversed (seller payable, commission, platform revenue).
 */
export async function recordOrderRefundAccounting({
  order,
  paymentMethod = 'cash',
  date = new Date(),
  createdBy = null,
}) {
  const split = splitOrderRevenue(order);
  const amount = round(order.amountPaid || split.total);
  if (amount <= 0) return null;

  const recognised = await JournalEntry.exists({ idempotencyKey: `order_delivery:${order.id}` });
  const cashAccount = { stripe: '1020', bank: '1010', transfer: '1010' }[paymentMethod] || '1000';

  let lines;
  if (!recognised) {
    lines = [
      { accountCode: '2100', debit: amount, credit: 0, description: 'Customer deposit refunded' },
      { accountCode: cashAccount, debit: 0, credit: amount, description: 'Customer refund paid' },
    ];
  } else if (split.sellerSubtotal > 0) {
    lines = [
      ...revenueLines(split, -1),
      { accountCode: cashAccount, debit: 0, credit: split.total, description: 'Customer refund paid' },
    ];
  } else {
    lines = [
      { accountCode: '4100', debit: split.total, credit: 0, description: 'Sales returns and allowances' },
      { accountCode: cashAccount, debit: 0, credit: split.total, description: 'Customer refund paid' },
    ];
  }

  return createAutomaticJournalEntry({
    sourceType: 'customer_refund',
    sourceId: `${order._id}-refund`,
    memo: `Customer refund for order ${order.id}`,
    currency: 'USD',
    date,
    createdBy,
    lines,
  });
}

/** Platform pays a Store Owner part of their earnings. */
export async function recordSellerPayoutAccounting({ payout, createdBy = null }) {
  const amount = round(payout.amount);
  if (amount <= 0) throw new Error('Payout amount must be greater than zero.');
  const cashAccount = payout.method === 'cash' ? '1000' : '1010';

  return createAutomaticJournalEntry({
    sourceType: 'seller_payout',
    sourceId: String(payout._id),
    memo: `Store Owner payout ${payout.payoutNumber}`,
    currency: 'USD',
    date: payout.paidAt || new Date(),
    createdBy,
    lines: [
      { accountCode: '2200', debit: amount, credit: 0, description: 'Seller payable settled' },
      { accountCode: cashAccount, debit: 0, credit: amount, description: 'Payout to Store Owner' },
    ],
  });
}
