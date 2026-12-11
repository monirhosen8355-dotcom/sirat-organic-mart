import { lazy, Suspense, useEffect } from 'react'
import { Routes, Route, useLocation } from 'react-router-dom'
import MainLayout from '../components/layout/MainLayout'
import BrandLayout from '../components/layout/BrandLayout'
import AdminLayout from '../layouts/AdminLayout'
import ProtectedRoute from '../components/common/ProtectedRoute'
import AdminRoute from '../components/common/AdminRoute'
import { RouteFallbackSkeleton } from '../components/common/Skeleton'
import { trackPageView } from '../lib/analytics/track'
import Home from '../pages/public/Home'

// ---------- Public / Customer pages ----------
const ComingSoon = lazy(() => import('../pages/public/ComingSoon'))
const Shop = lazy(() => import('../pages/public/Shop'))
const Category = lazy(() => import('../pages/public/Category'))
const Search = lazy(() => import('../pages/public/Search'))
const ProductDetail = lazy(() => import('../pages/public/ProductDetail'))
const Cart = lazy(() => import('../pages/public/Cart'))
const Checkout = lazy(() => import('../pages/public/Checkout'))
const OrderConfirmation = lazy(() => import('../pages/public/OrderConfirmation'))
const OrderTracking = lazy(() => import('../pages/public/OrderTracking'))
const Login = lazy(() => import('../pages/public/Login'))
const Register = lazy(() => import('../pages/public/Register'))
const ForgotPassword = lazy(() => import('../pages/public/ForgotPassword'))
const About = lazy(() => import('../pages/public/About'))
const Contact = lazy(() => import('../pages/public/Contact'))
const DeliveryInfo = lazy(() => import('../pages/public/DeliveryInfo'))
const Returns = lazy(() => import('../pages/public/Returns'))
const Privacy = lazy(() => import('../pages/public/Privacy'))
const Terms = lazy(() => import('../pages/public/Terms'))

// ---------- Account pages ----------
const Account = lazy(() => import('../pages/account/Account'))
const Orders = lazy(() => import('../pages/account/Orders'))
const OrderDetail = lazy(() => import('../pages/account/OrderDetail'))
const Addresses = lazy(() => import('../pages/account/Addresses'))

// ---------- Admin pages ----------
const AdminLogin = lazy(() => import('../pages/admin/AdminLogin'))
const Dashboard = lazy(() => import('../pages/admin/Dashboard'))
const Categories = lazy(() => import('../pages/admin/Categories'))
const Brands = lazy(() => import('../pages/admin/Brands'))
const HomeBanners = lazy(() => import('../pages/admin/HomeBanners'))
const Products = lazy(() => import('../pages/admin/Products'))
const ProductForm = lazy(() => import('../pages/admin/ProductForm'))
const AffiliateProductForm = lazy(() => import('../pages/admin/AffiliateProductForm'))
const AdminOrders = lazy(() => import('../pages/admin/Orders'))
const IncompleteOrders = lazy(() => import('../pages/admin/IncompleteOrders'))
const AdminOrderDetail = lazy(() => import('../pages/admin/OrderDetail'))
const Customers = lazy(() => import('../pages/admin/Customers'))
const Coupons = lazy(() => import('../pages/admin/Coupons'))
const MetaPixelSettings = lazy(() => import('../pages/admin/MetaPixelSettings'))
const SiteSettings = lazy(() => import('../pages/admin/SiteSettings'))
const Themes = lazy(() => import('../pages/admin/Themes'))
const CustomerSupport = lazy(() => import('../pages/admin/CustomerSupport'))
const LegalPages = lazy(() => import('../pages/admin/LegalPages'))

/**
 * Full-page fallback shown while lazy-loaded chunks are still loading.
 * This is placed outside MainLayout/AdminLayout because the layout itself is not inside the lazy boundary.
 */
function RouteFallback() {
  return <RouteFallbackSkeleton />
}

const AppRoutes = () => {
  const location = useLocation()

  useEffect(() => {
    trackPageView(location.pathname)
  }, [location.pathname])

  return (
    <Suspense fallback={<RouteFallback />}>
      <Routes>
        {/* ---------- Public / Customer routes ---------- */}
        <Route element={<MainLayout />}>
          <Route path="/" element={<Home />} />
          <Route path="/shop" element={<Shop />} />
          <Route path="/category/:slug" element={<Category />} />
          <Route path="/product/:slug" element={<ProductDetail />} />
          <Route path="/search" element={<Search />} />

          <Route path="/cart" element={<Cart />} />
          <Route path="/checkout" element={<Checkout />} />
          <Route path="/order-confirmation/:orderId" element={<OrderConfirmation />} />
          <Route path="/order-tracking" element={<OrderTracking />} />

          <Route path="/about" element={<About />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/delivery-information" element={<DeliveryInfo />} />
          <Route path="/returns-refunds" element={<Returns />} />
          <Route path="/privacy-policy" element={<Privacy />} />
          <Route path="/terms" element={<Terms />} />

          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />

          {/* ---------- Protected customer account routes ---------- */}
          <Route element={<ProtectedRoute />}>
            <Route path="/account" element={<Account />} />
            <Route path="/account/orders" element={<Orders />} />
            <Route path="/account/orders/:orderId" element={<OrderDetail />} />
            <Route path="/account/addresses" element={<Addresses />} />
          </Route>

          <Route path="*" element={<ComingSoon pageName="Page not found (404)" />} />
        </Route>

        <Route path="/brand/:slug" element={<BrandLayout />}>
          <Route element={<MainLayout />}>
            <Route index element={<Home />} />
            <Route path="shop" element={<Shop />} />
            <Route path="category/:slug" element={<Category />} />
            <Route path="product/:slug" element={<ProductDetail />} />
            <Route path="search" element={<Search />} />
            <Route path="about" element={<About />} />
            <Route path="contact" element={<Contact />} />
            <Route path="delivery-information" element={<DeliveryInfo />} />
            <Route path="returns-refunds" element={<Returns />} />
            <Route path="privacy-policy" element={<Privacy />} />
            <Route path="terms" element={<Terms />} />
            <Route path="*" element={<ComingSoon pageName="Page not found (404)" />} />
          </Route>
        </Route>

        {/* ---------- Admin routes ---------- */}
        <Route path="/admin/login" element={<div className="admin-layout min-h-screen"><AdminLogin /></div>} />

        <Route element={<AdminRoute />}>
          <Route element={<AdminLayout />}>
            <Route path="/admin" element={<Dashboard />} />
            <Route path="/admin/products" element={<Products />} />
            <Route path="/admin/products/new" element={<ProductForm />} />
            <Route path="/admin/products/new-affiliate" element={<AffiliateProductForm />} />
            <Route path="/admin/products/:id/affiliate" element={<AffiliateProductForm />} />
            <Route path="/admin/products/:id" element={<ProductForm />} />
                        <Route path="/admin/categories" element={<Categories />} />
            <Route path="/admin/brands" element={<Brands />} />
            <Route path="/admin/home-banners" element={<HomeBanners />} />
            <Route path="/admin/orders" element={<AdminOrders />} />
            <Route path="/admin/incomplete-orders" element={<IncompleteOrders />} />
            <Route path="/admin/orders/:id" element={<AdminOrderDetail />} />
            <Route path="/admin/customers" element={<Customers />} />
            <Route path="/admin/coupons" element={<Coupons />} />
            <Route path="/admin/settings" element={<MetaPixelSettings />} />
            <Route path="/admin/themes" element={<Themes />} />
            <Route path="/admin/site-settings" element={<SiteSettings />} />
            <Route path="/admin/customer-support" element={<CustomerSupport />} />
            <Route path="/admin/legal-pages" element={<LegalPages />} />
          </Route>
        </Route>
      </Routes>
    </Suspense>
  )
}

export default AppRoutes