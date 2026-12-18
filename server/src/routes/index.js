/**
 * Every API address, all under /api.
 * Add new routes here as the backend grows.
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
import * as supplierPortal from '../controllers/supplierPortalController.js';
import * as supplierSales from '../controllers/supplierSalesController.js';
import * as sellerListings from '../controllers/sellerListingController.js';
import * as sellerInventory from '../controllers/sellerInventoryController.js';
import * as marketplaceAdmin from '../controllers/marketplaceAdminController.js';
import * as marketplace from '../controllers/marketplaceController.js';
import * as categories from '../controllers/categoryController.js';
import * as supplierProducts from '../controllers/supplierProductController.js';
import * as supplierOrders from '../controllers/supplierOrderController.js';
import * as sellerOrders from '../controllers/sellerOrderController.js';
import * as sellerPurchases from '../controllers/sellerPurchaseController.js';
import * as marketplaceManagement from '../controllers/marketplaceManagementController.js';

import {
  requireAdmin,
  requireAuth,
  requireSupplier,
  requireStoreOwner,
  requireSuperAdmin,
  requireAdminOrSuperAdmin,
} from '../middleware/auth.js';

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

const TOO_MANY =
  'Too many attempts. Please wait 15 minutes and try again.';

const authLimiter = limiter(env.authRateLimit, TOO_MANY);
const couponLimiter = limiter(env.authRateLimit, TOO_MANY);
const trackLimiter = limiter(env.authRateLimit, TOO_MANY);
const unsubscribeLimiter = limiter(env.authRateLimit, TOO_MANY);
const paymentLimiter = limiter(env.authRateLimit, TOO_MANY);

const orderLimiter = limiter(
  env.orderRateLimit,
  'Too many orders from your connection. Please wait 15 minutes and try again.',
  false,
);

const messageLimiter = limiter(
  env.formRateLimit,
  'Too many messages from your connection. Please wait 15 minutes and try again.',
  false,
);

const reviewLimiter = limiter(
  env.formRateLimit,
  'Too many reviews from your connection. Please wait 15 minutes and try again.',
  false,
);

const newsletterLimiter = limiter(
  env.formRateLimit,
  TOO_MANY,
  false,
);

const resetLimiter = limiter(
  env.authRateLimit,
  TOO_MANY,
  false,
);

// ------------------------------------------------------
// Health
// ------------------------------------------------------

router.get('/health', (_req, res) =>
  res.json({
    ok: true,
    time: new Date().toISOString(),
  }),
);

// ------------------------------------------------------
// Public Shop
// ------------------------------------------------------

router.get('/products', products.listProducts);
router.get('/settings', settings.getSettings);
router.get('/coupons', coupons.listCartCoupons);
router.get('/coupons/:code', couponLimiter, coupons.getCoupon);
router.get('/posts', posts.listPosts);
router.get('/products/:id/reviews', reviews.listReviews);
router.get('/categories', categories.listPublicCategories);

// ------------------------------------------------------
// Public Marketplace
// ------------------------------------------------------

router.get(
  '/marketplace/products',
  marketplace.getMarketplaceProducts,
);

router.get(
  '/marketplace/products/:id',
  marketplace.getMarketplaceProductById,
);

// ------------------------------------------------------
// Public Forms
// ------------------------------------------------------

router.post('/messages', messageLimiter, messages.sendMessage);
router.post('/products/:id/reviews', reviewLimiter, reviews.addReview);
router.post('/newsletter', newsletterLimiter, newsletter.subscribe);

router.post(
  '/newsletter/unsubscribe',
  unsubscribeLimiter,
  newsletter.unsubscribe,
);

// ------------------------------------------------------
// Customer Orders
// ------------------------------------------------------

router.post('/orders', orderLimiter, orders.createOrder);
router.post('/orders/track', trackLimiter, orders.trackOrder);
router.get('/orders/:id', orders.getOrder);

router.post(
  '/orders/:id/stripe-checkout',
  paymentLimiter,
  stripePayments.createStripeCheckout,
);

router.post(
  '/orders/:id/stripe-verify',
  paymentLimiter,
  stripePayments.verifyStripeCheckout,
);

router.post(
  '/orders/:id/returns',
  orderLimiter,
  returns.createReturnRequest,
);

// ------------------------------------------------------
// Authentication
// ------------------------------------------------------

router.get('/auth/session', auth.getSession);
router.post('/auth/register', authLimiter, auth.register);
router.post('/auth/seller-register', authLimiter, auth.registerSeller);
router.post('/auth/seller-activate', authLimiter, auth.activateSeller);
router.post('/auth/login', authLimiter, auth.login);
router.post('/auth/admin-login', authLimiter, auth.adminLogin);
router.post('/auth/seller-login', authLimiter, auth.sellerLogin);

router.post(
  '/auth/super-admin-login',
  authLimiter,
  auth.superAdminLogin,
);

router.post(
  '/auth/supplier-login',
  authLimiter,
  auth.supplierLogin,
);

router.post('/auth/forgot-password', resetLimiter, auth.forgotPassword);

router.post(
  '/auth/reset-password/check',
  authLimiter,
  auth.checkResetToken,
);

router.post('/auth/reset-password', authLimiter, auth.resetPassword);
router.post('/auth/logout', auth.logout);

// ------------------------------------------------------
// Customer Account
// ------------------------------------------------------

router.patch('/account/profile', requireAuth, account.updateProfile);

router.patch(
  '/account/password',
  requireAuth,
  authLimiter,
  account.changePassword,
);

router.put('/account/addresses', requireAuth, account.saveAddresses);
router.get('/account/orders', requireAuth, orders.listMyOrders);

// ------------------------------------------------------
// Admin Panel (platform administrators: admin and super_admin)
// ------------------------------------------------------

const adminRoutes = Router();

adminRoutes.use(requireAuth, requireAdmin);

adminRoutes.get('/customers', admin.listCustomers);

adminRoutes.get('/suppliers', suppliers.listSuppliers);
adminRoutes.post('/suppliers', suppliers.createSupplier);
adminRoutes.post('/suppliers/:id/invite', suppliers.inviteSupplier);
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

// Purchases
adminRoutes.get('/purchases', purchases.listPurchases);
adminRoutes.get('/purchases/:id', purchases.getPurchase);
adminRoutes.post('/purchases', purchases.createPurchase);

adminRoutes.post(
  '/purchases/:id/receive',
  purchases.receivePurchase,
);

adminRoutes.patch(
  '/purchases/:id/payment',
  purchases.updatePurchasePayment,
);

adminRoutes.patch(
  '/purchases/:id/cancel',
  purchases.cancelPurchase,
);

// Admin Inventory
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

// Expenses
adminRoutes.get('/expenses', expenses.listExpenses);
adminRoutes.post('/expenses', expenses.createExpense);
adminRoutes.patch('/expenses/:id', expenses.updateExpense);
adminRoutes.delete('/expenses/:id', expenses.deleteExpense);

// Transactions
adminRoutes.get('/transactions', transactions.listTransactions);

// Financial Accounts
adminRoutes.get(
  '/financial-accounts',
  financialAccounts.listFinancialAccounts,
);

adminRoutes.post(
  '/financial-accounts',
  financialAccounts.createFinancialAccount,
);

adminRoutes.patch(
  '/financial-accounts/:id',
  financialAccounts.updateFinancialAccount,
);

adminRoutes.delete(
  '/financial-accounts/:id',
  financialAccounts.deleteFinancialAccount,
);

// Bank & Gateway Accounts
adminRoutes.get(
  '/bank-gateway-accounts',
  bankGatewayAccounts.getAccounts,
);

adminRoutes.post(
  '/bank-gateway-accounts',
  bankGatewayAccounts.createAccount,
);

adminRoutes.patch(
  '/bank-gateway-accounts/:id',
  bankGatewayAccounts.updateAccount,
);

adminRoutes.patch(
  '/bank-gateway-accounts/:id/status',
  bankGatewayAccounts.updateAccountStatus,
);

// Returns
adminRoutes.get('/returns', returns.listReturnRequests);
adminRoutes.patch('/returns/:id', returns.updateReturnRequest);

adminRoutes.patch(
  '/returns/:id/received',
  returns.markReturnReceived,
);

adminRoutes.patch(
  '/returns/:id/refund-recorded',
  returns.markRefundRecorded,
);

// Accounting - Chart of Accounts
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

// Accounting - Journal Entries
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

adminRoutes.post(
  '/accounting/setup/opening-inventory',
  accountingSetup.recordOpeningInventory,
);

// Accounting Reports
adminRoutes.get(
  '/accounting/general-ledger',
  accountingReports.getGeneralLedger,
);

adminRoutes.get(
  '/accounting/trial-balance',
  accountingReports.getTrialBalance,
);

// Financial Statements
adminRoutes.get(
  '/accounting/profit-loss',
  accountingStatements.getProfitAndLoss,
);

adminRoutes.get(
  '/accounting/balance-sheet',
  accountingStatements.getBalanceSheet,
);

// Marketplace - Categories
adminRoutes.get('/categories', categories.adminListCategories);
adminRoutes.post('/categories', categories.adminCreateCategory);
adminRoutes.patch('/categories/:id', categories.adminUpdateCategory);
adminRoutes.patch('/categories/:id/approval', categories.adminReviewCategory);
// Read-only: which products are in a category is chosen by the Store Owners selling them.
adminRoutes.get('/categories/:id/products', categories.adminCategoryProducts);
adminRoutes.delete('/categories/:id', categories.adminDeleteCategory);

// Marketplace - Supplier products
adminRoutes.get('/supplier-products', supplierProducts.adminListSupplierProducts);
adminRoutes.patch('/supplier-products/:id/review', supplierProducts.adminReviewSupplierProduct);

// Marketplace - Store Owners and payouts
adminRoutes.get('/store-owners', marketplaceManagement.listStoreOwners);
adminRoutes.get('/store-owners/:id', marketplaceManagement.getStoreOwner);
adminRoutes.patch('/store-owners/:id/status', marketplaceManagement.updateStoreOwnerStatus);
adminRoutes.post('/store-owners/:id/payouts', marketplaceManagement.createStoreOwnerPayout);

// Marketplace - Settings
adminRoutes.get('/marketplace-settings', marketplaceManagement.getMarketplaceSettingsAdmin);
adminRoutes.put('/marketplace-settings', marketplaceManagement.saveMarketplaceSettings);

router.use('/admin', adminRoutes);

// ------------------------------------------------------
// Admin - Seller Listings Management
// ------------------------------------------------------

const sellerListingAdminRoutes = Router();

sellerListingAdminRoutes.use(
  requireAuth,
  requireAdminOrSuperAdmin,
);

sellerListingAdminRoutes.get(
  '/seller-listings',
  marketplaceAdmin.getAllSellerListings,
);

sellerListingAdminRoutes.patch(
  '/seller-listings/:id/status',
  marketplaceAdmin.updateSellerListingStatus,
);

router.use('/admin', sellerListingAdminRoutes);

// ------------------------------------------------------
// Super Admin - Marketplace Management
// ------------------------------------------------------

const superAdminRoutes = Router();

superAdminRoutes.use(requireAuth, requireSuperAdmin);

superAdminRoutes.get(
  '/seller-listings',
  marketplaceAdmin.getAllSellerListings,
);

superAdminRoutes.patch(
  '/seller-listings/:id/status',
  marketplaceAdmin.updateSellerListingStatus,
);

router.use('/super-admin', superAdminRoutes);

// ------------------------------------------------------
// Store Owner - Seller Portal
// ------------------------------------------------------

const sellerRoutes = Router();

sellerRoutes.use(requireAuth, requireStoreOwner);

// Dashboard
sellerRoutes.get(
  '/dashboard',
  sellerOrders.getMySellerDashboard,
);

// Seller's own customer orders
sellerRoutes.get(
  '/orders',
  sellerOrders.getMySellerOrders,
);

sellerRoutes.get(
  '/orders/:orderNumber',
  sellerOrders.getMySellerOrder,
);

sellerRoutes.patch(
  '/orders/:orderNumber/status',
  sellerOrders.updateMySellerOrderStatus,
);

// Earnings, payouts and store profile
sellerRoutes.get('/earnings', sellerOrders.getMyEarnings);
sellerRoutes.get('/store-profile', sellerOrders.getMyStoreProfile);
sellerRoutes.put('/store-profile', sellerOrders.updateMyStoreProfile);

// Buying stock from suppliers
sellerRoutes.get('/supply-catalog', supplierProducts.sellerSupplyCatalog);
sellerRoutes.get('/purchases', sellerPurchases.getMyPurchases);
sellerRoutes.post('/purchases', sellerPurchases.createMyPurchase);
sellerRoutes.get('/purchases/:id', sellerPurchases.getMyPurchase);
sellerRoutes.post('/purchases/:id/receive', sellerPurchases.receiveMyPurchase);
sellerRoutes.patch('/purchases/:id/cancel', sellerPurchases.cancelMyPurchase);
sellerRoutes.post('/purchases/:id/payments', sellerPurchases.addMyPurchasePayment);

// Seller Listings
sellerRoutes.get(
  '/listings',
  sellerListings.getMyListings,
);

// Can this Store Owner choose the category of a catalog product? (create-listing form)
sellerRoutes.get(
  '/catalog/:productId/category',
  sellerListings.getCatalogProductCategory,
);

sellerRoutes.post(
  '/listings',
  sellerListings.createMyListing,
);

sellerRoutes.get(
  '/listings/:id',
  sellerListings.getMyListingById,
);

sellerRoutes.patch(
  '/listings/:id',
  sellerListings.updateMyListing,
);

sellerRoutes.patch(
  '/listings/:id/status',
  sellerListings.updateMyListingStatus,
);

// Seller Inventory
sellerRoutes.get(
  '/inventory',
  sellerInventory.getMyInventory,
);

sellerRoutes.get(
  '/inventory/movements',
  sellerInventory.getMyInventoryMovements,
);

sellerRoutes.patch(
  '/inventory/:listingId/adjust',
  sellerInventory.adjustMyInventory,
);

router.use('/seller', sellerRoutes);

// ------------------------------------------------------
// Supplier Portal
// ------------------------------------------------------

const supplierRoutes = Router();

supplierRoutes.use(requireAuth, requireSupplier);

// Supplier Dashboard and Purchases
supplierRoutes.get(
  '/dashboard',
  supplierPortal.getMyDashboard,
);

supplierRoutes.get(
  '/purchases',
  supplierPortal.getMyPurchases,
);

supplierRoutes.get(
  '/purchases/:id',
  supplierPortal.getMyPurchaseById,
);

// Supplier's Own Customers
supplierRoutes.get(
  '/customers',
  supplierSales.getMyCustomers,
);

supplierRoutes.post(
  '/customers',
  supplierSales.createMyCustomer,
);

supplierRoutes.patch(
  '/customers/:id',
  supplierSales.updateMyCustomer,
);

// Supplier's Own Sales
supplierRoutes.get(
  '/sales',
  supplierSales.getMySales,
);

supplierRoutes.post(
  '/sales',
  supplierSales.createMySale,
);

supplierRoutes.get(
  '/sales/:id',
  supplierSales.getMySaleById,
);

// Customer Payments
supplierRoutes.post(
  '/sales/:id/payments',
  supplierSales.addCustomerPayment,
);

// Customer Statement
supplierRoutes.get(
  '/customers/:customerId/statement',
  supplierSales.getMyCustomerStatement,
);

// Categories
supplierRoutes.get('/categories', categories.supplierListCategories);
supplierRoutes.post('/categories', categories.supplierCreateCategory);
supplierRoutes.patch('/categories/:id', categories.supplierUpdateCategory);

// Supply products
supplierRoutes.get('/products', supplierProducts.supplierListProducts);
supplierRoutes.post('/products', supplierProducts.supplierCreateProduct);
supplierRoutes.get('/products/:id', supplierProducts.supplierGetProduct);
supplierRoutes.patch('/products/:id', supplierProducts.supplierUpdateProduct);
supplierRoutes.patch('/products/:id/stock', supplierProducts.supplierSetStock);
supplierRoutes.patch('/products/:id/status', supplierProducts.supplierSetStatus);

// Orders containing the supplier's products + analytics
supplierRoutes.get('/orders', supplierOrders.getMySupplierOrders);
supplierRoutes.get('/orders/:id', supplierOrders.getMySupplierOrder);
supplierRoutes.patch('/orders/:id/fulfillment', supplierOrders.updateMySupplierOrderFulfillment);
supplierRoutes.get('/analytics/products', supplierOrders.getMyProductAnalytics);
supplierRoutes.get('/analytics/monthly', supplierOrders.getMyMonthlyStats);
supplierRoutes.get('/marketplace-demand', supplierOrders.getMyMarketplaceDemand);

router.use('/supplier', supplierRoutes);

export default router;