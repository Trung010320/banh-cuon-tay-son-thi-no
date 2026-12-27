import { Link, NavLink, useLocation } from 'react-router-dom';
import { ShoppingBag } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { resolveImageUrl, srcSetFor } from '../lib/images';
import { formatVnd } from '../lib/commerce';
import { Arrow } from './Arrow';
import { SPECIALTY_SLUG } from '../db/thi-no-data';

export const MAIN_ACTION = 'Đặt món ngay';

/**
 * The kit's fixed nav (nav-cards): the mark and the name, three words, the cart and the one filled
 * button. system.js turns it into the full-screen sheet on a phone; the "Thực đơn" word opens a panel
 * of four dishes on a desktop.
 */
export function Header() {
  const { settings, products, cartCount, setIsCartOpen } = useStore();
  const isHome = useLocation().pathname === '/';
  const brandName = settings?.brandName || 'Thị Nở';

  const rank = (p: { isFeatured: boolean; isBestSeller: boolean }) =>
    p.isFeatured ? 0 : p.isBestSeller ? 1 : 2;
  const cards = products
    .filter((p) => p.isAvailable && resolveImageUrl(p.imageUrl))
    .slice()
    .sort((a, b) => rank(a) - rank(b) || a.sortOrder - b.sortOrder)
    .slice(0, 4);

  return (
    <header className="nav">
      <div className="wrap nav__bar">
        <a className="skip-link" href="#top">
          Đến nội dung chính
        </a>
        {/* A full page load brings the home page back with its entrance and its moment. */}
        <a className="nav__logo" href={isHome ? '#top' : '/'} aria-label={`${brandName}, trang chủ`}>
          <span className="mark" data-mark="dots" aria-hidden="true" />
          {brandName}
        </a>

        <nav className="nav__links" aria-label="Điều hướng chính">
          <div className="nav__item">
            <NavLink className="nav__link" to="/menu" end>
              Thực đơn
              {cards.length > 0 && (
                <svg className="chev" viewBox="0 0 12 12" aria-hidden="true">
                  <path
                    d="M3 4.5l3 3 3-3"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              )}
            </NavLink>
            {cards.length > 0 && (
              <div className="nav__menu">
                <div className="wrap grid">
                  {cards.map((product) => (
                    <Link key={product.id} className="menu-card span-3" to={`/menu/${product.slug}`}>
                      <div className="panel">
                        <img
                          className="frame__img"
                          loading="lazy"
                          src={resolveImageUrl(product.imageUrl) || ''}
                          srcSet={srcSetFor(product.imageUrl)}
                          sizes="282px"
                          width={1200}
                          height={896}
                          alt=""
                        />
                      </div>
                      <span className="t-card">{product.name}</span>
                      <span className="t-small muted">{formatVnd(product.price)}</span>
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>
          <div className="nav__item">
            {isHome ? (
              <a className="nav__link" href="#dac-san">
                Chả và nem
              </a>
            ) : (
              <Link className="nav__link" to={`/menu?danh-muc=${SPECIALTY_SLUG}`}>
                Chả và nem
              </Link>
            )}
          </div>
          <div className="nav__item">
            <a className="nav__link" href={isHome ? '#lien-he' : '/#lien-he'}>
              Liên hệ
            </a>
          </div>
          <div className="nav__item">
            <NavLink className="nav__link" to="/track">
              Theo dõi đơn
            </NavLink>
          </div>
        </nav>

        <button
          type="button"
          className="nav__cart"
          onClick={() => setIsCartOpen(true)}
          aria-label={`Xem giỏ hàng, ${cartCount} món`}
        >
          <ShoppingBag aria-hidden="true" />
          <span className="nav__cart-word">Giỏ hàng</span>
          <span className="nav__cart-count">{cartCount}</span>
        </button>

        <div className="nav__actions">
          <Link className="btn btn--primary" to="/menu">
            {MAIN_ACTION}
            <Arrow />
          </Link>
        </div>

        <button className="nav__toggle" type="button" aria-expanded="false" aria-label="Mở menu">
          <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
            <path d="M2 5h14M2 13h14" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
          </svg>
        </button>
      </div>
    </header>
  );
}
