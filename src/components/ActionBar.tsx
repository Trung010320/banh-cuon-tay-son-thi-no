import { Link } from 'react-router-dom';
import { Arrow } from './Arrow';
import { MAIN_ACTION } from './Header';

/** The home page's phone bar: the main action as one full-width button (system.js shows and hides it). */
export function ActionBar() {
  return (
    <nav className="actionbar" aria-label="Đặt món">
      <Link className="btn btn--primary" to="/menu">
        {MAIN_ACTION}
        <Arrow />
      </Link>
    </nav>
  );
}
