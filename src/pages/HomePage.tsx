import { useLayoutEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight, ArrowUpRight, Phone, Plus, Check, ShoppingBag } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatVnd } from '../lib/commerce';
import { filled } from '../lib/settings';
import { SPECIALTY_SLUG } from '../db/thi-no-data';
import { featuredDishes } from '../lib/storefront';
import { shownPostcards } from '../lib/feedback';
import { ActionBar } from '../components/ActionBar';
import { Feedback } from '../components/Feedback';
import { SafeImage } from '../components/SafeImage';
import { MAIN_ACTION } from '../components/Header';
import type { Product } from '../types';

function FeaturedDish({ dish }: { dish: Product }) {
  const { addToCart, cart } = useStore();
  const count = cart.filter(i => i.productId === dish.id).reduce((total, i) => total + i.quantity, 0);
  return (
    <article className="pick">
      <Link to={'/menu/' + dish.slug}>
        <div className="pick-photo">
          <SafeImage alt="" src={dish.imageUrl} sizes="(max-width: 639px) 75vw, 30vw" />
          {dish.isBestSeller && <span>Bán chạy</span>}
        </div>
        <h3>{dish.name}</h3>
      </Link>
      <div className="pick-price">
        <span>{formatVnd(dish.price)}</span>
        <button type="button" aria-label={'Thêm ' + dish.name + ' vào giỏ'} onClick={() => addToCart({
          productId: dish.id, name: dish.name, slug: dish.slug, imageUrl: dish.imageUrl,
          quantity: 1, unitPrice: dish.price, itemNote: '', selectedOptions: [],
        }, true)}>
          {count > 0 && <><Check size={16} />{count}</>}<Plus size={20} />
        </button>
      </div>
    </article>
  );
}

function Picks({ dishes }: { dishes: Product[] }) {
  const row = useRef<HTMLDivElement>(null);
  const [atEnd, setAtEnd] = useState(false);
  const [atStart, setAtStart] = useState(true);
  useLayoutEffect(() => {
    const list = row.current;
    if (!list) return;
    function update() {
      if (!list) return;
      setAtStart(list.scrollLeft < 2);
      setAtEnd(list.scrollWidth - list.scrollLeft - list.clientWidth < 2);
    }
    const observer = new ResizeObserver(update);
    observer.observe(list);
    list.addEventListener('scroll', update);
    update();
    return () => {
      observer.disconnect();
      list.removeEventListener('scroll', update);
    };
  }, [dishes.length]);

  function move(direction: number) {
    const list = row.current;
    if (!list || list.children.length < 2) return;
    const step = list.children[1].getBoundingClientRect().left - list.children[0].getBoundingClientRect().left;
    list.scrollBy({ left: step * direction });
  }
  return (
    <div className="wrap picks" id="thuc-don">
      <div className="picks-heading">
        <h2>Món ngon nhà Nở</h2>
        <Link to="/menu">Xem tất cả <ArrowUpRight size={18} /></Link>
        {!(atStart && atEnd) && <div className="pick-actions">
          <button aria-label="Món trước" disabled={atStart} onClick={() => move(-1)}><ArrowLeft /></button>
          <button aria-label="Món tiếp theo" disabled={atEnd} onClick={() => move(1)}><ArrowRight /></button>
        </div>}
      </div>
      <div className="pick-row" ref={row}>
        {dishes.map(dish => <FeaturedDish key={dish.id} dish={dish} />)}
      </div>
    </div>
  );
}

export function HomePage() {
  const { settings, categories, products, catalogLoading, catalogError, reloadCatalog } = useStore();
  const phone = filled(settings?.hotline);
  const facebook = filled(settings?.facebookUrl);
  const zalo = filled(settings?.zaloUrl);
  const address = filled(settings?.address);
  const map = filled(settings?.googleMapsUrl);
  const rollsId = categories.find(c => c.slug === 'banh-cuon-tay-son')?.id;
  const prices = products.filter(p => p.categoryId === rollsId && p.isAvailable).map(p => p.price);
  const specialty = categories.find(c => c.slug === SPECIALTY_SLUG);
  const extras = products.filter(p => p.isAvailable && p.categoryId === specialty?.id);
  const picks = featuredDishes(products);
  const title = filled(settings?.heroTitle);
  const customTitle = title && title !== 'Bánh cuốn Tây Sơn Thị Nở';
  const story = filled(settings?.heroSubtitle);

  return (
    <main id="top" className="front">
      <div className="welcome">
        <div className="wrap welcome-inner">
          <div className="intro">
            <p className="eyebrow"><span aria-hidden="true">✦</span> Đặc sản Bình Định</p>
            <h1 className={customTitle ? 'custom-title' : ''}>
              {customTitle ? title : <>Bánh cuốn<br /><em>Tây Sơn
                <svg viewBox="0 0 320 24" aria-hidden="true" preserveAspectRatio="none">
                  <path fill="currentColor" d="M2 21Q112 -12 317 10Q328 13 300 13Q131 3 8 23Z" />
                  <path fill="currentColor" d="M40 23Q130 5 265 13Q158 10 40 23Z" />
                </svg>
              </em></>}
            </h1>
            <p className="lead">{story || 'Bánh tráng gạo cuốn thịt nướng, chả lụa và rau thơm, chấm cùng nước chấm đậu phộng.'}</p>
            <div className="welcome-actions">
              <Link to="/menu" className="order-now"><ShoppingBag size={20} />{MAIN_ACTION}<ArrowRight size={20} /></Link>
              {phone && <a className="phone" href={'tel:' + phone.replace(/\s/g, '')}><Phone size={19} />{phone}</a>}
            </div>
          </div>
          <div className="platter">
            <img fetchPriority="high" width="1397" height="1126" src="/thi-no/met-banh.webp"
              srcSet="/thi-no/met-banh-small.webp 760w, /thi-no/met-banh.webp 1397w"
              sizes="(max-width: 759px) 94vw, (min-width: 1440px) 670px, 50vw"
              alt="Mẹt bánh cuốn Tây Sơn cùng rau thơm và nước chấm đậu phộng" />
            {prices.length > 0 && <div className="stamp">
              <span>Chỉ từ</span><strong>{formatVnd(Math.min(...prices)).replace(/\s/g, '')}</strong><span>một cuốn</span>
            </div>}
          </div>
        </div>
      </div>

      {catalogLoading ? <p className="wrap catalog-status" role="status">Đang tải thực đơn…</p> :
        catalogError ? <div className="wrap catalog-status" role="alert">{catalogError} <button className="btn-line" onClick={reloadCatalog}>Thử lại</button></div> :
        picks.length > 0 && <Picks dishes={picks} />}

      {extras.length > 0 && <div className="specials" id="dac-san">
        <div className="wrap">
          <SafeImage src={extras.find(p => p.imageUrl)?.imageUrl} alt="Đặc sản Bình Định" />
          <div>
            <p className="eyebrow">Đặc sản Xứ Nẫu</p>
            <h2>Chả và nem Bình Định</h2>
            {extras.slice(0, 4).map(p => (
              <Link className="special-line" key={p.id} to={'/menu/' + p.slug}>
                <span>{p.name} <small>{p.description.match(/^Giá cho (.+)\.$/)?.[1]}</small></span>
                <strong>{formatVnd(p.price)}</strong>
              </Link>
            ))}
            <Link className="btn btn--primary" to={'/menu?danh-muc=' + SPECIALTY_SLUG}>Xem chả và nem <ArrowRight size={18} /></Link>
          </div>
        </div>
      </div>}
      {shownPostcards.length > 0 && <Feedback />}
      <div id="lien-he" className="wrap contact">
        <div>
          <h2>Liên hệ {settings?.brandName || 'Thị Nở'}</h2>
          <p>{address || 'Quán nhận đơn trực tuyến và giao tận nơi.'}</p>
          <div className="contact-links">
            {phone && <a href={'tel:' + phone.replace(/\s/g, '')}>{phone}</a>}
            {zalo && <a href={zalo} target="_blank" rel="noreferrer">Zalo</a>}
            {facebook && <a href={facebook} target="_blank" rel="noreferrer">Facebook</a>}
            {map && <a href={map} target="_blank" rel="noreferrer">Bản đồ</a>}
          </div>
        </div>
        {settings && <dl>
          <div><dt>Phí giao hàng dự kiến</dt><dd>{formatVnd(settings.defaultShippingFee)}</dd></div>
          {settings.freeShippingThreshold > 0 && <div><dt>Miễn phí giao từ</dt><dd>{formatVnd(settings.freeShippingThreshold)}</dd></div>}
        </dl>}
      </div>
      <ActionBar />
    </main>
  );
}
