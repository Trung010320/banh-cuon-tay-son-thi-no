import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useStore } from '../context/StoreContext';
import { Arrow } from './Arrow';
import { CartBar } from './CartBar';
import { MAIN_ACTION } from './Header';

/** Keep ordering within reach when a phone user scrolls past the main button. */
export function ActionBar() {
  const { cartCount } = useStore();
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const button = document.querySelector('.order-now');
    if (!button || !('IntersectionObserver' in window)) return;
    const observer = new IntersectionObserver(([entry]) => {
      setVisible(!entry.isIntersecting && entry.boundingClientRect.bottom <= 0);
    });
    observer.observe(button);
    return () => observer.disconnect();
  }, []);

  if (!visible) return null;
  return (
    <nav className="quick-order" aria-label="Đặt món">
      {cartCount ? <CartBar /> : (
        <Link className="btn btn--primary" to="/menu">{MAIN_ACTION}<Arrow /></Link>
      )}
    </nav>
  );
}
