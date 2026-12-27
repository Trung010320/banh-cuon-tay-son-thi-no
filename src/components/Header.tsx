import { useEffect, useRef, useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { ChevronDown, Menu, ShoppingBag, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatVnd } from '../lib/commerce';
import { SPECIALTY_SLUG } from '../db/thi-no-data';
import { featuredDishes } from '../lib/storefront';
import { SafeImage } from './SafeImage';
import { Arrow } from './Arrow';

export const MAIN_ACTION = 'Đặt món ngay';

export function Brand() {
  const { settings } = useStore();
  const name = settings?.brandName || 'Thị Nở';
  return (
    <Link className="nav__logo" to="/" aria-label={name + ', trang chủ'}>
      <img src="/favicon.svg" alt="" width="56" height="56" />
      <span>{name}<small>Bánh cuốn Tây Sơn</small></span>
    </Link>
  );
}

export function Header() {
  const { products, cartCount, setIsCartOpen } = useStore();
  const [open, setOpen] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);
  const menuLink = useRef<HTMLAnchorElement>(null);
  const cards = featuredDishes(products).slice(0, 4);

  function close() {
    setOpen(false);
    setExpanded(false);
    setDismissed(true);
  }

  useEffect(() => {
    const media = window.matchMedia('(min-width: 1024px)');
    function escape(event: KeyboardEvent) {
      if (event.key !== 'Escape') return;
      if (open) toggle.current?.focus();
      else if (document.activeElement?.closest('.nav__menu')) menuLink.current?.focus();
      close();
    }
    media.addEventListener('change', close);
    document.addEventListener('keydown', escape);
    return () => {
      media.removeEventListener('change', close);
      document.removeEventListener('keydown', escape);
    };
  }, [open]);

  return (
    <header className={open ? 'nav is-open' : 'nav'}
      onClick={event => {
        const anchor = (event.target as Element).closest('a');
        if (!anchor) return;
        close();
        if (!anchor.hash && anchor.pathname === window.location.pathname) window.scrollTo(0, 0);
      }}>
      <div className="wrap nav__bar">
        <a className="skip-link" href="#top">Đến nội dung chính</a>
        <Brand />
        <nav className="nav__links" id="site-links" aria-label="Điều hướng chính">
          <div className="nav__item"><NavLink className="nav__link" to="/" end>Trang chủ</NavLink></div>
          <div className={'nav__item' + (expanded ? ' is-expanded' : '') + (dismissed ? ' dismissed' : '')}
            onMouseEnter={() => setDismissed(false)}
            onFocus={e => { if (e.target.matches(':focus-visible')) setDismissed(false); }}>
            <NavLink ref={menuLink} className="nav__link" to="/menu" end>
              Thực đơn {cards.length > 0 && <ChevronDown className="chev" aria-hidden="true" />}
            </NavLink>
            {cards.length > 0 && <>
              <button className="nav__expand" type="button" aria-label="Món nổi bật"
                aria-expanded={expanded} aria-controls="dish-links" onClick={() => setExpanded(!expanded)}>
                <ChevronDown aria-hidden="true" />
              </button>
              <div className="nav__menu" id="dish-links">
                <div className="wrap grid">
                  {cards.map(product => (
                    <Link key={product.id} className="menu-card span-3" to={'/menu/' + product.slug}>
                      <div className="panel">
                        <SafeImage className="frame__img" src={product.imageUrl} sizes="282px" alt="" />
                      </div>
                      <span className="t-card">{product.name}</span>
                      <span className="t-small muted">{formatVnd(product.price)}</span>
                    </Link>
                  ))}
                </div>
              </div>
            </>}
          </div>
          <div className="nav__item">
            <Link className="nav__link" to={'/menu?danh-muc=' + SPECIALTY_SLUG}>Chả và nem</Link>
          </div>
          <div className="nav__item"><NavLink className="nav__link" to="/track">Theo dõi đơn</NavLink></div>
          <div className="nav__item"><Link className="nav__link" to="/#lien-he">Liên hệ</Link></div>
        </nav>
        <button type="button" className="nav__cart" onClick={() => setIsCartOpen(true)}
          aria-label={'Xem giỏ hàng, ' + cartCount + ' món'}>
          <ShoppingBag aria-hidden="true" /><span className="nav__cart-word">Giỏ hàng</span>
          <span className="nav__cart-count" aria-live="polite">{cartCount}</span>
        </button>
        <div className="nav__actions">
          <Link className="btn btn--primary" to="/menu">{MAIN_ACTION}<Arrow /></Link>
        </div>
        <button className="nav__toggle" type="button" aria-label={open ? 'Đóng menu' : 'Mở menu'}
          aria-expanded={open} aria-controls="site-links" onClick={() => open ? close() : setOpen(true)}>
          {open ? <X /> : <Menu />}
        </button>
      </div>
    </header>
  );
}
