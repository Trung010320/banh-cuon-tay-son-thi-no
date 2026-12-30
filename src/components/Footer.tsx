import { Link } from 'react-router-dom';
import { useStore } from '../context/StoreContext';
import { shownPostcards } from '../lib/feedback';
import { filled } from '../lib/settings';
import { Brand } from './Header';

export function Footer() {
  const { settings } = useStore();
  const phone = filled(settings?.hotline);
  return (
    <footer className="shop-footer">
      <div className="wrap">
        <Brand />
        <nav aria-label="Chân trang">
          <Link to="/menu">Thực đơn</Link>
          <Link to="/checkout">Giỏ hàng và thanh toán</Link>
          <Link to="/track">Theo dõi đơn</Link>
          {shownPostcards.length > 0 && <Link to="/#phan-hoi">Phản hồi</Link>}
          {phone && <a href={'tel:' + phone.replace(/\s/g, '')}>{phone}</a>}
        </nav>
        <div className="legal">
          <span>© {new Date().getFullYear()} {settings?.brandName || 'Thị Nở'}</span>
          <Link to="/admin">Quản trị cửa hàng</Link>
        </div>
      </div>
    </footer>
  );
}
