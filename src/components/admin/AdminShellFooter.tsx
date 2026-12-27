import { Link, useLocation } from 'react-router-dom';
import { useStore } from '../../context/StoreContext';

/** A value from the admin settings counts only once it has been filled in. */
function filled(value?: string | null): string | null {
  if (!value) return null;
  const trimmed = value.trim();
  if (!trimmed || trimmed.startsWith('[')) return null;
  return trimmed;
}

export function AdminShellFooter() {
  const { settings } = useStore();
  const isHome = useLocation().pathname === '/';
  const brandName = settings?.brandName || 'Kido Tây Sơn';
  const address = filled(settings?.address);
  const hotline = filled(settings?.hotline);
  const zaloUrl = filled(settings?.zaloUrl);
  const facebookUrl = filled(settings?.facebookUrl);
  const mapsUrl = filled(settings?.googleMapsUrl);

  const label = 'font-sans text-[13px] leading-[16px] font-medium text-ink';
  const list = 'mt-4 space-y-1 text-[16px] leading-[24px]';
  const item = 'ts-link ts-tap';

  return (
    <footer className={`bg-ground text-ink border-t border-line overflow-hidden ${isHome ? '' : 'mt-16'}`}>
      <div className="ts-wrap pt-14 pb-10 grid grid-cols-1 sm:grid-cols-3 gap-x-6 gap-y-10">
        <div>
          <h2 className={label}>Ghé quán</h2>
          <p className="mt-4 text-[16px] leading-[24px]">
            {address ? (
              mapsUrl ? (
                <a href={mapsUrl} target="_blank" rel="noreferrer" className="ts-link">
                  {address}
                </a>
              ) : (
                address
              )
            ) : (
              <span className="text-muted">Nhận đơn trực tuyến, giao tận nơi.</span>
            )}
          </p>
        </div>

        <div>
          <h2 className={label}>Liên hệ</h2>
          <ul className={list}>
            {hotline && (
              <li>
                <a href={`tel:${hotline.replace(/\s+/g, '')}`} className={`${item} tabular-nums`}>
                  {hotline}
                </a>
              </li>
            )}
            {zaloUrl && (
              <li>
                <a href={zaloUrl} target="_blank" rel="noreferrer" className={item}>
                  Zalo
                </a>
              </li>
            )}
            {facebookUrl && (
              <li>
                <a href={facebookUrl} target="_blank" rel="noreferrer" className={item}>
                  Facebook
                </a>
              </li>
            )}
          </ul>
        </div>

        <div>
          <h2 className={label}>Đặt món</h2>
          <ul className={list}>
            <li>
              <Link to="/menu" className={item}>
                Thực đơn
              </Link>
            </li>
            <li>
              <Link to="/checkout" className={item}>
                Giỏ hàng và thanh toán
              </Link>
            </li>
            <li>
              <Link to="/track" className={item}>
                Theo dõi đơn hàng
              </Link>
            </li>
          </ul>
        </div>
      </div>

      <div className="ts-wrap py-5 border-t border-line flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-[14px] leading-[20px] text-muted">
        <span>
          © {new Date().getFullYear()} {brandName}
        </span>
        <Link to="/admin" className="ts-link ts-tap">
          Quản trị cửa hàng
        </Link>
      </div>

      <div className="ts-wrap pb-6" aria-hidden="true">
        <p className="ts-display whitespace-nowrap leading-[0.95] text-[clamp(44px,12vw,170px)]">
          {brandName}
        </p>
      </div>
    </footer>
  );
}
