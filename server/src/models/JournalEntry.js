import mongoose from 'mongoose';

const { Schema } = mongoose;

const journalLineSchema = new Schema(
  {
    account: {
      type: Schema.Types.ObjectId,
      ref: 'ChartOfAccount',
      required: true,
    },

    description: {
      type: String,
      trim: true,
      default: '',
    },

    debit: {
      type: Number,
      default: 0,
      min: 0,
    },

    credit: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  { _id: true }
);

const journalEntrySchema = new Schema(
  {
    entryNumber: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },

    date: {
      type: Date,
      required: true,
      default: Date.now,
    },

    memo: {
      type: String,
      trim: true,
      default: '',
    },

    currency: {
      type: String,
      default: 'USD',
      uppercase: true,
      trim: true,
    },

    lines: {
      type: [journalLineSchema],
      default: [],
    },

    status: {
      type: String,
      enum: ['draft', 'posted', 'reversed'],
      default: 'draft',
    },

    sourceType: {
      type: String,
      enum: [
        'manual',
        'order_payment',
        'expense',
        'purchase_payment',
        'supplier_purchase',
        'customer_refund',
        'cod_collection',
        'order_delivery',
        'order_cogs',
        'inventory_adjustment',
        'opening_balance',
        'seller_payout',
      ],
      default: 'manual',
    },

    sourceId: {
      type: String,
      default: '',
      trim: true,
    },

    idempotencyKey: {
      type: String,
      default: undefined,
      trim: true,
    },

    totalDebit: {
      type: Number,
      default: 0,
      min: 0,
    },

    totalCredit: {
      type: Number,
      default: 0,
      min: 0,
    },

    postedAt: {
      type: Date,
      default: null,
    },

    reversedEntry: {
      type: Schema.Types.ObjectId,
      ref: 'JournalEntry',
      default: null,
    },

    createdBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
  },
  { timestamps: true }
);

journalEntrySchema.index({ date: -1 });
journalEntrySchema.index({ status: 1, date: -1 });
journalEntrySchema.index({ sourceType: 1, sourceId: 1 });
journalEntrySchema.index(
  { idempotencyKey: 1 },
  {
    unique: true,
    partialFilterExpression: {
      idempotencyKey: { $type: 'string' },
    },
  }
);

journalEntrySchema.pre('validate', function () {
  let debit = 0;
  let credit = 0;

  for (const line of this.lines) {
    const lineDebit = Number(line.debit || 0);
    const lineCredit = Number(line.credit || 0);

    if (lineDebit > 0 && lineCredit > 0) {
      this.invalidate(
        'lines',
        'A journal line cannot contain both debit and credit.'
      );
    }

    if (lineDebit === 0 && lineCredit === 0) {
      this.invalidate(
        'lines',
        'Each journal line must contain a debit or credit amount.'
      );
    }

    debit += lineDebit;
    credit += lineCredit;
  }

  this.totalDebit = Math.round(debit * 100) / 100;
  this.totalCredit = Math.round(credit * 100) / 100;

  if (this.status === 'posted') {
    if (this.lines.length < 2) {
      this.invalidate(
        'lines',
        'A posted journal entry requires at least two lines.'
      );
    }

    if (
      Math.abs(this.totalDebit - this.totalCredit) > 0.001
    ) {
      this.invalidate(
        'lines',
        'Total debit must equal total credit.'
      );
    }

    if (this.totalDebit <= 0) {
      this.invalidate(
        'lines',
        'A posted journal entry must have a positive amount.'
      );
    }

    if (!this.postedAt) {
      this.postedAt = new Date();
    }
  }
});

export default mongoose.model(
  'JournalEntry',
  journalEntrySchema
);
