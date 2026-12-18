import { BrowserRouter, Route, Routes } from 'react-router';

import AdminLayout from './componentscopy/admin/AdminLayout';
import RequireAdmin from './componentscopy/admin/RequireAdmin';
import RequireAuth from './componentscopy/auth/RequireAuth';
import Layout from './componentscopy/common/Layout';
import SupplierPortal from './componentscopy/supplier/SupplierPortal';
import StoreOwnerPortal from './componentscopy/seller/StoreOwnerPortal';

import AuthProvider from './Context/AuthProvider';
import ContentProvider from './Context/ContentProvider';
import ShopProvider from './Context/ShopProvider';

import AccountAddresses from './pages/account/AccountAddresses';
import AccountDashboard from './pages/account/AccountDashboard';
import AccountLayout from './pages/account/AccountLayout';
import AccountOrders from './pages/account/AccountOrders';
import AccountProfile from './pages/account/AccountProfile';

import AdminBlog from './pages/admin/AdminBlog';
import AdminCouponEditor from './pages/admin/AdminCouponEditor';
import AdminCoupons from './pages/admin/AdminCoupons';
import AdminCustomerDetail from './pages/admin/AdminCustomerDetail';
import AdminCustomers from './pages/admin/AdminCustomers';
import AdminDashboard from './pages/admin/AdminDashboard';
import AdminInventory from './pages/admin/AdminInventory';
import AdminLogin from './pages/admin/AdminLogin';
import AdminMessageDetail from './pages/admin/AdminMessageDetail';
import AdminMessages from './pages/admin/AdminMessages';
import AdminNotFound from './pages/admin/AdminNotFound';
import AdminOrderDetail from './pages/admin/AdminOrderDetail';
import AdminOrders from './pages/admin/AdminOrders';
import AdminPostEditor from './pages/admin/AdminPostEditor';
import AdminProductEditor from './pages/admin/AdminProductEditor';
import AdminProducts from './pages/admin/AdminProducts';
import AdminSettings from './pages/admin/AdminSettings';
import AdminSubscribers from './pages/admin/AdminSubscribers';
import AdminSuppliers from './pages/admin/AdminSuppliers';
import AdminPurchases from './pages/admin/AdminPurchases';
import AdminSupplierPayables from './pages/admin/AdminSupplierPayables';
import AdminCustomerReceivables from './pages/admin/AdminCustomerReceivables';
import AdminExpenses from './pages/admin/AdminExpenses';
import AdminTransactions from './pages/admin/AdminTransactions';
import AdminBankGatewayAccounts from './pages/admin/AdminBankGatewayAccounts';
import AdminChartOfAccounts from './pages/admin/AdminChartOfAccounts';
import AdminJournalEntries from './pages/admin/AdminJournalEntries';
import AdminGeneralLedger from './pages/admin/AdminGeneralLedger';
import AdminTrialBalance from './pages/admin/AdminTrialBalance';
import AdminProfitLoss from './pages/admin/AdminProfitLoss';
import AdminBalanceSheet from './pages/admin/AdminBalanceSheet';
import AdminReturns from './pages/admin/AdminReturns';
import AdminSellerListings from './pages/admin/AdminSellerListings';
import AdminCategories from './pages/admin/AdminCategories';
import AdminStoreOwners from './pages/admin/AdminStoreOwners';
import AdminSupplierProducts from './pages/admin/AdminSupplierProducts';
import AdminMarketplaceSettings from './pages/admin/AdminMarketplaceSettings';

import About from './pages/About';
import Blog from './pages/Blog';
import BlogPost from './pages/BlogPost';
import Cart from './pages/Cart';
import Category from './pages/Category';
import Checkout from './pages/Checkout';
import Contact from './pages/Contact';
import Faq from './pages/Faq';
import ForgotPassword from './pages/ForgotPassword';
import Home from './pages/Home';
import Login from './pages/Login';
import NotFound from './pages/NotFound';
import OrderConfirmation from './pages/OrderConfirmation';
import Payment from './pages/Payment';
import Policy from './pages/Policy';
import ProductDetail from './pages/ProductDetail';
import Register from './pages/Register';
import ResetPassword from './pages/ResetPassword';
import Shop from './pages/Shop';
import TrackOrder from './pages/TrackOrder';
import Unsubscribe from './pages/Unsubscribe';
import Wishlist from './pages/Wishlist';
import Offers from './pages/Offers';

import AdminForgotPassword from './pages/admin/AdminForgotPassword';
import AdminResetPassword from './pages/admin/AdminResetPassword';
import SupplierForgotPassword from './pages/supplier/SupplierForgotPassword';
import SupplierResetPassword from './pages/supplier/SupplierResetPassword';

export default function App() {
  return (
    <AuthProvider>
      <ShopProvider>
        <ContentProvider>
          <BrowserRouter>
            <Routes>
              <Route path="admin/login" element={<AdminLogin />} />

              <Route
                path="admin/forgot-password"
                element={<AdminForgotPassword />}
              />

              <Route
                path="admin/reset-password"
                element={<AdminResetPassword />}
              />

              <Route
                path="admin"
                element={
                  <RequireAdmin>
                    <AdminLayout />
                  </RequireAdmin>
                }
              >
                <Route index element={<AdminDashboard />} />

                <Route path="orders" element={<AdminOrders />} />
                <Route
                  path="orders/:orderId"
                  element={<AdminOrderDetail />}
                />

                <Route path="products" element={<AdminProducts />} />
                <Route
                  path="products/new"
                  element={<AdminProductEditor />}
                />
                <Route
                  path="products/:productId/edit"
                  element={<AdminProductEditor />}
                />

                <Route
                  path="seller-listings"
                  element={<AdminSellerListings />}
                />
                <Route path="store-owners" element={<AdminStoreOwners />} />
                <Route path="categories" element={<AdminCategories />} />
                <Route
                  path="supplier-products"
                  element={<AdminSupplierProducts />}
                />
                <Route
                  path="marketplace-settings"
                  element={<AdminMarketplaceSettings />}
                />

                <Route path="customers" element={<AdminCustomers />} />
                <Route
                  path="customers/:email"
                  element={<AdminCustomerDetail />}
                />

                <Route path="coupons" element={<AdminCoupons />} />
                <Route
                  path="coupons/new"
                  element={<AdminCouponEditor />}
                />
                <Route
                  path="coupons/:code/edit"
                  element={<AdminCouponEditor />}
                />

                <Route path="blog" element={<AdminBlog />} />
                <Route path="blog/new" element={<AdminPostEditor />} />
                <Route
                  path="blog/:slug/edit"
                  element={<AdminPostEditor />}
                />

                <Route path="messages" element={<AdminMessages />} />
                <Route
                  path="messages/:messageId"
                  element={<AdminMessageDetail />}
                />

                <Route
                  path="subscribers"
                  element={<AdminSubscribers />}
                />

                <Route path="suppliers" element={<AdminSuppliers />} />
                <Route path="purchases" element={<AdminPurchases />} />
                <Route path="inventory" element={<AdminInventory />} />

                <Route
                  path="supplier-payables"
                  element={<AdminSupplierPayables />}
                />
                <Route
                  path="customer-receivables"
                  element={<AdminCustomerReceivables />}
                />

                <Route path="expenses" element={<AdminExpenses />} />
                <Route
                  path="transactions"
                  element={<AdminTransactions />}
                />

                <Route
                  path="bank-gateway-accounts"
                  element={<AdminBankGatewayAccounts />}
                />

                <Route
                  path="accounting/accounts"
                  element={<AdminChartOfAccounts />}
                />
                <Route
                  path="accounting/journal-entries"
                  element={<AdminJournalEntries />}
                />
                <Route
                  path="accounting/general-ledger"
                  element={<AdminGeneralLedger />}
                />
                <Route
                  path="accounting/trial-balance"
                  element={<AdminTrialBalance />}
                />
                <Route
                  path="accounting/profit-loss"
                  element={<AdminProfitLoss />}
                />
                <Route
                  path="accounting/balance-sheet"
                  element={<AdminBalanceSheet />}
                />

                <Route path="returns" element={<AdminReturns />} />

                <Route path="settings" element={<AdminSettings />} />

                <Route path="*" element={<AdminNotFound />} />
              </Route>

              <Route
                path="/supplier/*"
                element={<SupplierPortal />}
              />

              <Route
                path="/seller/*"
                element={<StoreOwnerPortal />}
              />

              <Route
                path="pay/:paymentId"
                element={<Payment />}
              />

              <Route element={<Layout />}>
                <Route index element={<Home />} />
                <Route path="shop" element={<Shop />} />
                <Route path="category/:slug" element={<Category />} />
                <Route
                  path="product/:slug"
                  element={<ProductDetail />}
                />
                <Route path="cart" element={<Cart />} />
                <Route path="checkout" element={<Checkout />} />
                <Route
                  path="order/:orderId"
                  element={<OrderConfirmation />}
                />
                <Route path="wishlist" element={<Wishlist />} />
                <Route path="track-order" element={<TrackOrder />} />
                <Route path="offers" element={<Offers />} />
                <Route path="about" element={<About />} />

                <Route path="blog" element={<Blog />} />
                <Route path="blog/:slug" element={<BlogPost />} />

                <Route path="contact" element={<Contact />} />
                <Route path="faq" element={<Faq />} />
                <Route
                  path="policies/:slug"
                  element={<Policy />}
                />

                <Route path="login" element={<Login />} />
                <Route path="register" element={<Register />} />
                <Route
                  path="forgot-password"
                  element={<ForgotPassword />}
                />
                <Route
                  path="reset-password"
                  element={<ResetPassword />}
                />
                <Route
                  path="unsubscribe"
                  element={<Unsubscribe />}
                />

                <Route
                  path="account"
                  element={
                    <RequireAuth>
                      <AccountLayout />
                    </RequireAuth>
                  }
                >
                  <Route
                    index
                    element={<AccountDashboard />}
                  />
                  <Route
                    path="orders"
                    element={<AccountOrders />}
                  />
                  <Route
                    path="addresses"
                    element={<AccountAddresses />}
                  />
                  <Route
                    path="wishlist"
                    element={<Wishlist embedded />}
                  />
                  <Route
                    path="profile"
                    element={<AccountProfile />}
                  />
                </Route>

                <Route path="*" element={<NotFound />} />
              </Route>
            </Routes>
          </BrowserRouter>
        </ContentProvider>
      </ShopProvider>
    </AuthProvider>
  );
}