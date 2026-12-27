import { Link } from 'react-router-dom';
import { ShoppingBag } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatVnd } from '../lib/commerce';
import { Arrow } from './Arrow';

/** The order bar at the foot of the menu: shown once something is in the cart. */
export function CartBar() {
  const { cartCount, cartTotal, isCartOpen, setIsCartOpen } = useStore();
  if (cartCount === 0 || isCartOpen) return null;

  return (
    <div className="cartbar">
      <div className="wrap">
        <button type="button" className="cartbar__sum" onClick={() => setIsCartOpen(true)}>
          <ShoppingBag aria-hidden="true" />
          <span>
            <small>{cartCount} món trong giỏ</small>
            <strong>Tạm tính {formatVnd(cartTotal)}</strong>
          </span>
        </button>
        <Link to="/checkout" className="btn btn--primary">
          Thanh toán
          <Arrow />
        </Link>
      </div>
    </div>
  );
}
