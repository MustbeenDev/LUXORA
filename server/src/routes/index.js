/**
 * Every API address, all under /api.
 * 👉 Add new routes here as the backend grows.
 */
import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { env } from '../config/env.js';
import * as account from '../controllers/accountController.js';
import * as admin from '../controllers/adminController.js';
import * as auth from '../controllers/authController.js';
import * as coupons from '../controllers/couponController.js';
import * as messages from '../controllers/messageController.js';
import * as newsletter from '../controllers/newsletterController.js';
import * as orders from '../controllers/orderController.js';
import * as payments from '../controllers/paymentController.js';
import * as posts from '../controllers/postController.js';
import * as products from '../controllers/productController.js';
import * as reviews from '../controllers/reviewController.js';
import * as settings from '../controllers/settingsController.js';
import * as stripePayments from '../controllers/stripeController.js';
import * as suppliers from '../controllers/supplierController.js';
import * as purchases from '../controllers/purchaseController.js';
import * as inventory from '../controllers/inventoryController.js';
import * as supplierPayables from '../controllers/supplierPayablesController.js';
import * as customerReceivables from '../controllers/customerReceivablesController.js';
import * as expenses from '../controllers/expenseController.js';
import * as transactions from '../controllers/transactionController.js';
import * as financialAccounts from '../controllers/financialAccountController.js';
import * as bankGatewayAccounts from '../controllers/bankGatewayAccountController.js';
import * as returns from '../controllers/returnController.js';
import * as accounting from '../controllers/accountingController.js';
import * as accountingSetup from '../controllers/accountingSetupController.js';
import * as accountingReports from '../controllers/accountingReportsController.js';
import * as accountingStatements from '../controllers/accountingStatementsController.js';
import { requireAdmin, requireAuth } from '../middleware/auth.js';

const router = Router();
const FIFTEEN_MINUTES = 15 * 60 * 1000;

const limiter = (limit, message, onlyFailed = true) =>
  rateLimit({
    windowMs: FIFTEEN_MINUTES,
    limit,
    skipSuccessfulRequests: onlyFailed,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: { error: { message } },
  });

// Slows down guessing: only failed attempts count. Each limiter keeps its own count.
const TOO_MANY = 'Too many attempts. Please wait 15 minutes and try again.';
const authLimiter = limiter(env.authRateLimit, TOO_MANY);
const couponLimiter = limiter(env.authRateLimit, TOO_MANY);
const trackLimiter = limiter(env.authRateLimit, TOO_MANY);
const unsubscribeLimiter = limiter(env.authRateLimit, TOO_MANY);
const paymentLimiter = limiter(env.authRateLimit, TOO_MANY); // declined cards, wrong codes…
// Every request counts here, so one visitor can't flood the shop with fake orders, messages or reviews.
const orderLimiter = limiter(env.orderRateLimit, 'Too many orders from your connection. Please wait 15 minutes and try again.', false);
const messageLimiter = limiter(env.formRateLimit, 'Too many messages from your connection. Please wait 15 minutes and try again.', false);
const reviewLimiter = limiter(env.formRateLimit, 'Too many reviews from your connection. Please wait 15 minutes and try again.', false);
// These send emails, so every request counts too.
const newsletterLimiter = limiter(env.formRateLimit, TOO_MANY, false);
const resetLimiter = limiter(env.authRateLimit, TOO_MANY, false);

router.get('/health', (_req, res) => res.json({ ok: true, time: new Date().toISOString() }));

// Shop data anyone can read
router.get('/products', products.listProducts);
router.get('/settings', settings.getSettings);
router.get('/coupons', coupons.listCartCoupons);
router.get('/coupons/:code', couponLimiter, coupons.getCoupon);
router.get('/posts', posts.listPosts);
router.get('/products/:id/reviews', reviews.listReviews);

// Forms anyone can send
router.post('/messages', messageLimiter, messages.sendMessage);
router.post('/products/:id/reviews', reviewLimiter, reviews.addReview);
router.post('/newsletter', newsletterLimiter, newsletter.subscribe);
router.post('/newsletter/unsubscribe', unsubscribeLimiter, newsletter.unsubscribe);

// Orders
router.post('/orders', orderLimiter, orders.createOrder);
router.post('/orders/track', trackLimiter, orders.trackOrder);
router.get('/orders/:id', orders.getOrder);
router.post('/orders/:id/stripe-checkout', paymentLimiter, stripePayments.createStripeCheckout);
router.post('/orders/:id/stripe-verify', paymentLimiter, stripePayments.verifyStripeCheckout);
router.post('/orders/:id/returns', orderLimiter, returns.createReturnRequest);

// Sign-in
router.get('/auth/session', auth.getSession);
router.post('/auth/register', authLimiter, auth.register);
router.post('/auth/login', authLimiter, auth.login);
router.post('/auth/admin-login', authLimiter, auth.adminLogin);
router.post('/auth/forgot-password', resetLimiter, auth.forgotPassword);
router.post('/auth/reset-password/check', authLimiter, auth.checkResetToken);
router.post('/auth/reset-password', authLimiter, auth.resetPassword);
router.post('/auth/logout', auth.logout);

// The signed-in customer's account
router.patch('/account/profile', requireAuth, account.updateProfile);
router.patch('/account/password', requireAuth, authLimiter, account.changePassword);
router.put('/account/addresses', requireAuth, account.saveAddresses);
router.get('/account/orders', requireAuth, orders.listMyOrders);

// Admin panel — every route below checks the admin role on the server
const adminRoutes = Router();
adminRoutes.use(requireAuth, requireAdmin);
adminRoutes.get('/customers', admin.listCustomers);
adminRoutes.get('/suppliers', suppliers.listSuppliers);
adminRoutes.post('/suppliers', suppliers.createSupplier);
adminRoutes.patch('/suppliers/:id', suppliers.updateSupplier);
adminRoutes.delete('/suppliers/:id', suppliers.deactivateSupplier);
adminRoutes.post('/products', products.createProduct);
adminRoutes.patch('/products/:id', products.updateProduct);
adminRoutes.delete('/products/:id', products.deleteProduct);
adminRoutes.put('/settings', settings.saveSettings);
adminRoutes.patch('/settings/logo', settings.saveLogo);
adminRoutes.delete('/settings', settings.resetSettings);
adminRoutes.get('/orders', orders.listOrders);
adminRoutes.post('/orders/samples', orders.addSampleOrders);
adminRoutes.delete('/orders/samples', orders.removeSampleOrders);
adminRoutes.patch('/orders/:id', orders.updateOrder);
adminRoutes.get('/orders/:id/payments', payments.listOrderPayments);
adminRoutes.get('/coupons', coupons.listCoupons);
adminRoutes.post('/coupons', coupons.createCoupon);
adminRoutes.patch('/coupons/:code', coupons.updateCoupon);
adminRoutes.delete('/coupons/:code', coupons.deleteCoupon);
adminRoutes.post('/posts', posts.createPost);
adminRoutes.patch('/posts/:slug', posts.updatePost);
adminRoutes.delete('/posts/:slug', posts.deletePost);
adminRoutes.get('/messages', messages.listMessages);
adminRoutes.post('/messages/mark-read', messages.markMessagesRead);
adminRoutes.patch('/messages/:id', messages.updateMessage);
adminRoutes.delete('/messages/:id', messages.deleteMessage);
adminRoutes.delete('/reviews/:id', reviews.deleteReview);
adminRoutes.get('/subscribers', newsletter.listSubscribers);
adminRoutes.delete('/subscribers/:id', newsletter.deleteSubscriber);
adminRoutes.get('/email', admin.getEmailStatus);
adminRoutes.post('/email/test', admin.sendTestEmail);

// Purchase Management
adminRoutes.get('/purchases', purchases.listPurchases);
adminRoutes.get('/purchases/:id', purchases.getPurchase);
adminRoutes.post('/purchases', purchases.createPurchase);
adminRoutes.post('/purchases/:id/receive', purchases.receivePurchase);
adminRoutes.patch('/purchases/:id/payment', purchases.updatePurchasePayment);
adminRoutes.patch('/purchases/:id/cancel', purchases.cancelPurchase);

// Inventory & Stock
adminRoutes.get('/inventory/overview', inventory.getInventoryOverview);
adminRoutes.get('/inventory/movements', inventory.listInventoryMovements);
adminRoutes.post('/inventory/adjust', inventory.adjustStock);


// Supplier Payables
adminRoutes.get(
  '/supplier-payables',
  supplierPayables.getSupplierPayables,
);

// Customer Receivables
adminRoutes.get(
  '/customer-receivables',
  customerReceivables.getCustomerReceivables,
);

// Expenses Management
adminRoutes.get('/expenses', expenses.listExpenses);
adminRoutes.post('/expenses', expenses.createExpense);
adminRoutes.patch('/expenses/:id', expenses.updateExpense);
adminRoutes.delete('/expenses/:id', expenses.deleteExpense);

// Payments & Transactions
adminRoutes.get('/transactions', transactions.listTransactions);

// Bank & Gateway Accounts
adminRoutes.get('/financial-accounts', financialAccounts.listFinancialAccounts);
adminRoutes.post('/financial-accounts', financialAccounts.createFinancialAccount);
adminRoutes.patch('/financial-accounts/:id', financialAccounts.updateFinancialAccount);
adminRoutes.delete('/financial-accounts/:id', financialAccounts.deleteFinancialAccount);
adminRoutes.get('/bank-gateway-accounts', bankGatewayAccounts.getAccounts);
adminRoutes.post('/bank-gateway-accounts', bankGatewayAccounts.createAccount);
adminRoutes.patch('/bank-gateway-accounts/:id', bankGatewayAccounts.updateAccount);
adminRoutes.patch(
  '/bank-gateway-accounts/:id/status',
  bankGatewayAccounts.updateAccountStatus,
);

// Returns Management
adminRoutes.get('/returns', returns.listReturnRequests);
adminRoutes.patch('/returns/:id', returns.updateReturnRequest);
adminRoutes.patch('/returns/:id/received', returns.markReturnReceived);
adminRoutes.patch(
  '/returns/:id/refund-recorded',
  returns.markRefundRecorded,
);

// Accounting Ledger — Chart of Accounts
adminRoutes.get(
  '/accounting/accounts',
  accounting.getChartOfAccounts,
);

adminRoutes.post(
  '/accounting/accounts',
  accounting.createChartAccount,
);

adminRoutes.patch(
  '/accounting/accounts/:id/status',
  accounting.updateChartAccountStatus,
);

// Accounting Ledger — Journal Entries
adminRoutes.get(
  '/accounting/journal-entries',
  accounting.getJournalEntries,
);
adminRoutes.post(
  '/accounting/journal-entries',
  accounting.createJournalEntry,
);
adminRoutes.patch(
  '/accounting/journal-entries/:id/post',
  accounting.postJournalEntry,
);

// Accounting Setup
adminRoutes.post(
  '/accounting/setup',
  accountingSetup.initializeChartOfAccounts,
);

// adminRoutes.post(
//   '/accounting/opening-inventory',
//   accounting.createOpeningInventory,
// );

adminRoutes.post(
  '/accounting/setup/opening-inventory',
  accountingSetup.recordOpeningInventory,
);

// General Ledger
adminRoutes.get(
  '/accounting/general-ledger',
  accountingReports.getGeneralLedger,
);

// Trial Balance
adminRoutes.get(
  '/accounting/trial-balance',
  accountingReports.getTrialBalance,
);

// Profit and Loss
adminRoutes.get(
  '/accounting/profit-loss',
  accountingStatements.getProfitAndLoss,
);

// Balance Sheet
adminRoutes.get(
  '/accounting/balance-sheet',
  accountingStatements.getBalanceSheet,
);

router.use('/admin', adminRoutes);




export default router;