import { useEffect, useLayoutEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { StoreProvider, useStore } from './context/StoreContext';
import { Header } from './components/Header';
import { Footer } from './components/Footer';
import { CartDrawer } from './components/CartDrawer';
import { AdminShellCartDrawer } from './components/admin/AdminShellCartDrawer';
import { AdminShellHeader } from './components/admin/AdminShellHeader';
import { AdminShellFooter } from './components/admin/AdminShellFooter';
import { HomePage } from './pages/HomePage';
import { MenuPage } from './pages/MenuPage';
import { ProductDetailPage } from './pages/ProductDetailPage';
import { CheckoutPage } from './pages/CheckoutPage';
import { OrderTrackingPage } from './pages/OrderTrackingPage';
import { AdminPage } from './pages/AdminPage';
import { setKitActive } from './lib/kit';

function Shell() {
  const { pathname, hash, key } = useLocation();
  const { settings, catalogLoading } = useStore();
  const isAdmin = pathname.startsWith('/admin');


  // The admin keeps its own look: the kit's stylesheets apply to the storefront only.
  useLayoutEffect(() => {
    setKitActive(!isAdmin);
  }, [isAdmin]);

  useEffect(() => {
    if (pathname.startsWith('/menu/')) return;
    const title = isAdmin ? 'Quản trị' : ({
      '/menu': 'Thực đơn', '/checkout': 'Thanh toán', '/track': 'Theo dõi đơn'
    } as Record<string, string>)[pathname] || 'Bánh cuốn Tây Sơn và đặc sản Bình Định';
    document.title = title + ' · ' + (settings?.brandName || 'Thị Nở');
  }, [pathname, settings?.brandName, isAdmin]);

  useLayoutEffect(() => {
    if (!hash) window.scrollTo(0, 0);
  }, [pathname, hash]);

  useEffect(() => {
    if (hash && !catalogLoading) document.getElementById(hash.slice(1))?.scrollIntoView();
  }, [hash, key, catalogLoading]);

  if (isAdmin) {
    return (
      <div className="min-h-screen flex flex-col bg-[#FAFBF9] text-[#181C19]">
        <AdminShellHeader />
        <div className="flex-1">
          <AdminPage />
        </div>
        <AdminShellFooter />
        <AdminShellCartDrawer />
      </div>
    );
  }

  return (
    <>
      <Header />
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/menu" element={<MenuPage />} />
        <Route path="/menu/:slug" element={<ProductDetailPage />} />
        <Route path="/checkout" element={<CheckoutPage />} />
        <Route path="/track" element={<OrderTrackingPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <Footer />
      <CartDrawer />
    </>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <StoreProvider>
        <Shell />
      </StoreProvider>
    </BrowserRouter>
  );
}
