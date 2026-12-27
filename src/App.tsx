import { useEffect, useLayoutEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { StoreProvider, useStore } from './context/StoreContext';
import { Header } from './components/Header';
import { Footer } from './components/Footer';
import { ActionBar } from './components/ActionBar';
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
import { loadKitScripts, setKitActive } from './lib/kit';

function Shell() {
  const { pathname } = useLocation();
  const { catalogLoading } = useStore();
  const isAdmin = pathname.startsWith('/admin');
  const isHome = pathname === '/';

  // The admin keeps its own look: the kit's stylesheets apply to the storefront only.
  useLayoutEffect(() => {
    setKitActive(!isAdmin);
  }, [isAdmin]);

  // The kit's scripts read the page once, so they load after the first storefront page has its content.
  useEffect(() => {
    if (!isAdmin && !catalogLoading) loadKitScripts();
  }, [isAdmin, catalogLoading]);

  // A new page starts at its top (the home page's own #anchors aside).
  useEffect(() => {
    if (!window.location.hash) window.scrollTo(0, 0);
  }, [pathname]);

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
      {isHome && <ActionBar />}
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
