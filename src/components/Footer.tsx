import { Link, useLocation } from 'react-router-dom';
import { useStore } from '../context/StoreContext';
import { filled } from '../lib/settings';
import { IMAGE_ASSET_MAP, srcSetFor } from '../lib/images';
import { Arrow } from './Arrow';
import { MAIN_ACTION } from './Header';

export const CLOSE_PHOTO_KEY = '/src/assets/images/cha_ram_nem_nuong_1794756291099.jpg';
const CLOSE_PHOTO = IMAGE_ASSET_MAP[CLOSE_PHOTO_KEY];

/**
 * The home page ends on footer.closing: the close (close-photo) and the link columns in one last
 * screen. The ordering pages take the same columns as a plain footer, without the close.
 */
export function Footer() {
  const { settings } = useStore();
  const isHome = useLocation().pathname === '/';
  const brandName = settings?.brandName || 'Thị Nở';
  const tagline = filled(settings?.tagline);
  const address = filled(settings?.address);
  const hotline = filled(settings?.hotline);
  const zaloUrl = filled(settings?.zaloUrl);
  const facebookUrl = filled(settings?.facebookUrl);
  const mapsUrl = filled(settings?.googleMapsUrl);
  const hasContact = Boolean(hotline || zaloUrl || facebookUrl);

  const links = (
    <div className="closing__links">
      <div className="grid" data-cols={hasContact ? 3 : 2}>
        <div className="span-4 stack-4">
          <a className="nav__logo" href={isHome ? '#top' : '/'}>
            <span className="mark" data-mark="dots" aria-hidden="true" />
            {brandName}
          </a>
          {tagline && <p className="footer__lede">{tagline}</p>}
        </div>

        <div className="span-3 footer__col">
          <h3>Đặt món</h3>
          <ul>
            <li>
              <Link to="/menu">Thực đơn</Link>
            </li>
            <li>
              <Link to="/checkout">Giỏ hàng và thanh toán</Link>
            </li>
            <li>
              <Link to="/track">Theo dõi đơn hàng</Link>
            </li>
          </ul>
        </div>

        <div className="span-3 footer__col">
          <h3>Ghé quán</h3>
          <ul>
            <li>
              {address ? (
                mapsUrl ? (
                  <a href={mapsUrl} target="_blank" rel="noreferrer">
                    {address}
                  </a>
                ) : (
                  address
                )
              ) : (
                'Quán nhận đơn trực tuyến, giao tận nơi.'
              )}
            </li>
          </ul>
        </div>

        {hasContact && (
          <div className="span-2 footer__col">
            <h3>Liên hệ</h3>
            <ul>
              {hotline && (
                <li>
                  <a href={`tel:${hotline.replace(/\s+/g, '')}`}>{hotline}</a>
                </li>
              )}
              {zaloUrl && (
                <li>
                  <a href={zaloUrl} target="_blank" rel="noreferrer">
                    Zalo
                  </a>
                </li>
              )}
              {facebookUrl && (
                <li>
                  <a href={facebookUrl} target="_blank" rel="noreferrer">
                    Facebook
                  </a>
                </li>
              )}
            </ul>
          </div>
        )}
      </div>

      <div className="footer__legal">
        <span>
          © {new Date().getFullYear()} {brandName}
        </span>
        <Link to="/admin">Quản trị cửa hàng</Link>
      </div>
    </div>
  );

  if (!isHome) {
    return (
      <footer className="footer footer--app">
        <div className="wrap">{links}</div>
      </footer>
    );
  }

  return (
    <footer className="footer closing" id="dat-mon" aria-labelledby="close-h">
      <div className="wrap">
        <div className="closing__cta close--photo">
          <div className="section-head--split">
            <div>
              <h2 id="close-h">Đặt bánh cuốn Tây Sơn hôm nay</h2>
              <p className="t-lead">Chọn món trên thực đơn, quán giao tận nơi.</p>
            </div>
            <Link className="btn btn--primary" to="/menu">
              {MAIN_ACTION}
              <Arrow />
            </Link>
          </div>
          <div className="close__media">
            <img
              loading="lazy"
              src={CLOSE_PHOTO}
              srcSet={srcSetFor(CLOSE_PHOTO_KEY)}
              sizes="(max-width: 639px) 150vw, (max-width: 1023px) 100vw, 1200px"
              alt="Đĩa chả ram chiên vàng và nem nướng Bình Định"
              width={1200}
              height={896}
              data-source="client"
              data-subject="chả ram và nem nướng"
            />
          </div>
        </div>
        {links}
      </div>
    </footer>
  );
}
