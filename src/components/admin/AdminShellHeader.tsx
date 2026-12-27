import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { Menu, ShoppingBag, X } from 'lucide-react';
import { useStore } from '../../context/StoreContext';

const NAV_ITEMS = [
  { to: '/menu', label: 'Thực đơn' },
  { to: '/track', label: 'Theo dõi đơn' },
];

export function AdminShellHeader() {
  const { settings, cartCount, setIsCartOpen } = useStore();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const location = useLocation();

  const brandName = settings?.brandName || 'Kido Tây Sơn';

  // The full-screen menu closes on every navigation and never leaves the page scrolling behind it.
  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    document.body.style.overflow = mobileMenuOpen ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [mobileMenuOpen]);

  return (
    <header className="sticky top-0 z-40 bg-ground text-ink border-b border-line">
      <div className="ts-wrap h-16 flex items-center justify-between gap-4">
        <Link
          to="/"
          className="flex items-center gap-2.5 min-w-0 min-h-[44px]"
          aria-label={`${brandName}, về trang chủ`}
        >
          <svg viewBox="0 0 20 20" className="w-5 h-5 shrink-0 fill-accent" aria-hidden="true">
            <circle cx="4" cy="14" r="3" />
            <circle cx="10" cy="6" r="3" />
            <circle cx="16" cy="14" r="3" />
          </svg>
          <span className="ts-display text-[20px] leading-[28px] whitespace-nowrap truncate">
            {brandName}
          </span>
        </Link>

        <nav
          aria-label="Điều hướng chính"
          className="hidden md:flex items-center gap-8 text-[16px] leading-[24px]"
        >
          {NAV_ITEMS.map((item) => (
            <NavLink key={item.to} to={item.to} className="ts-link whitespace-nowrap">
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setIsCartOpen(true)}
            aria-label={`Mở giỏ hàng (${cartCount} món)`}
            className="ts-btn !px-4 sm:!px-6"
          >
            <ShoppingBag className="w-4 h-4" aria-hidden="true" />
            <span className="hidden sm:inline">Giỏ hàng</span>
            <span className="tabular-nums">{cartCount}</span>
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label={mobileMenuOpen ? 'Đóng menu' : 'Mở menu'}
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-menu"
            className="md:hidden inline-flex items-center justify-center w-12 h-12 text-ink cursor-pointer"
          >
            {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
      </div>

      {mobileMenuOpen && (
        <nav
          id="mobile-menu"
          aria-label="Điều hướng di động"
          className="md:hidden fixed inset-x-0 top-16 bottom-0 z-40 bg-ground overflow-y-auto"
        >
          <ul className="ts-wrap py-4">
            {[{ to: '/', label: 'Trang chủ' }, ...NAV_ITEMS].map((item) => (
              <li key={item.to} className="border-b border-line">
                <NavLink
                  to={item.to}
                  end={item.to === '/'}
                  onClick={() => setMobileMenuOpen(false)}
                  className={({ isActive }) =>
                    `ts-display block py-5 text-[28px] leading-[34px] ${
                      isActive ? 'text-accent' : 'text-ink'
                    }`
                  }
                >
                  {item.label}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
      )}
    </header>
  );
}
