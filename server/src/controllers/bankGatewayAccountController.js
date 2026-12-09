
import BankGatewayAccount from '../models/BankGatewayAccount.js';

export async function getAccounts(req, res) {
  try {
    const accounts = await BankGatewayAccount.find()
      .sort({ createdAt: -1 })
      .lean();

    const summary = {
      total: accounts.length,
      banks: accounts.filter((a) => a.category === 'bank').length,
      gateways: accounts.filter((a) => a.category === 'gateway').length,
      active: accounts.filter((a) => a.status === 'active').length,
      inactive: accounts.filter((a) => a.status === 'inactive').length,
    };

    res.json({ accounts, summary });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
}

export async function createAccount(req, res) {
  try {
    const {
      accountName,
      category,
      provider,
      bankName,
      accountHolder,
      accountType,
      lastFourDigits,
      currency,
      environment,
      notes,
      isDefault,
    } = req.body;

    if (!accountName || !category || !provider) {
      return res.status(400).json({
        message: 'Account name, category and provider are required.',
      });
    }

    if (!['bank', 'gateway'].includes(category)) {
      return res.status(400).json({ message: 'Invalid account category.' });
    }

    if (category === 'bank' && lastFourDigits && !/^\d{4}$/.test(lastFourDigits)) {
      return res.status(400).json({
        message: 'Enter exactly four digits for the account reference.',
      });
    }

    if (category === 'gateway' && environment !== 'test') {
      return res.status(400).json({
        message: 'Only test-mode gateway accounts are supported.',
      });
    }

    if (isDefault) {
      await BankGatewayAccount.updateMany(
        { category },
        { $set: { isDefault: false } },
      );
    }

    const account = await BankGatewayAccount.create({
      accountName,
      category,
      provider,
      bankName: category === 'bank' ? bankName : '',
      accountHolder: category === 'bank' ? accountHolder : '',
      accountType,
      lastFourDigits: category === 'bank' ? lastFourDigits : '',
      currency,
      environment: category === 'gateway' ? 'test' : 'not_applicable',
      notes,
      isDefault: Boolean(isDefault),
    });

    res.status(201).json({
      message: 'Account created successfully.',
      account,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
}

export async function updateAccount(req, res) {
  try {
    const account = await BankGatewayAccount.findById(req.params.id);

    if (!account) {
      return res.status(404).json({ message: 'Account not found.' });
    }

    const allowedFields = [
      'accountName',
      'provider',
      'bankName',
      'accountHolder',
      'accountType',
      'lastFourDigits',
      'currency',
      'notes',
    ];

    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        account[field] = req.body[field];
      }
    });

    if (account.category === 'bank' && account.lastFourDigits && !/^\d{4}$/.test(account.lastFourDigits)) {
      return res.status(400).json({
        message: 'Enter exactly four digits for the account reference.',
      });
    }

    if (req.body.isDefault === true) {
      await BankGatewayAccount.updateMany(
        { category: account.category, _id: { $ne: account._id } },
        { $set: { isDefault: false } },
      );
      account.isDefault = true;
    } else if (req.body.isDefault === false) {
      account.isDefault = false;
    }

    await account.save();

    res.json({
      message: 'Account updated successfully.',
      account,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
}

export async function updateAccountStatus(req, res) {
  try {
    const { status } = req.body;

    if (!['active', 'inactive'].includes(status)) {
      return res.status(400).json({ message: 'Invalid account status.' });
    }

    const account = await BankGatewayAccount.findByIdAndUpdate(
      req.params.id,
      { status, ...(status === 'inactive' ? { isDefault: false } : {}) },
      { new: true, runValidators: true },
    );

    if (!account) {
      return res.status(404).json({ message: 'Account not found.' });
    }

    res.json({
      message: 'Account status updated successfully.',
      account,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
}
