import type { CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import { useStore } from '../context/StoreContext';
import {
  HERO_BANNER_IMAGE,
  HERO_BANNER_KEY,
  IMAGE_ASSET_MAP,
  resolveImageUrl,
  srcSetFor,
} from '../lib/images';
import { formatVnd } from '../lib/commerce';
import { filled } from '../lib/settings';
import { Arrow } from '../components/Arrow';
import { MAIN_ACTION } from '../components/Header';
import { CLOSE_PHOTO_KEY } from '../components/Footer';
import { SPECIALTY_SLUG } from '../db/thi-no-data';
import type { Category, Product } from '../types';

const VISIT_PHOTO_KEY = '/src/assets/images/cha_the_heo.jpg';
const OFFER_ROWS = 2;
const SPECIALTY_ROWS = 4;

const rank = (p: Product) => (p.isFeatured ? 0 : p.isBestSeller ? 1 : 2);
const byRank = (a: Product, b: Product) => rank(a) - rank(b) || a.sortOrder - b.sortOrder;

/** "Giá cho 0.5 ký." → "0.5 ký": the unit a specialty is sold by, when its description gives one. */
function unitOf(product: Product): string | null {
  return product.description.match(/^Giá cho (.+)\.$/)?.[1] ?? null;
}

interface Group {
  label: string;
  rows: Product[];
}

/**
 * The menu as three groups of the same length: the first two categories, then the rest together.
 * Each group shows as many rows as the shortest has (at most OFFER_ROWS), so the rows line up.
 */
function offerGroups(categories: Category[], products: Product[]): Group[] {
  const cats = categories.filter((c) => c.slug !== SPECIALTY_SLUG);
  const inCats = (ids: number[]) =>
    products.filter((p) => p.isAvailable && ids.includes(p.categoryId)).sort(byRank);
  const groups: Group[] = cats.slice(0, 2).map((c) => ({ label: c.name, rows: inCats([c.id]) }));
  const rest = cats.slice(2);
  if (rest.length) {
    groups.push({ label: rest.map((c) => c.name).join(' · '), rows: inCats(rest.map((c) => c.id)) });
  }
  const withRows = groups.filter((g) => g.rows.length > 0);
  if (!withRows.length) return [];
  const n = Math.min(OFFER_ROWS, ...withRows.map((g) => g.rows.length));
  return withRows.map((g) => ({ ...g, rows: g.rows.slice(0, n) }));
}

/** Four photographs for the strip under the menu: one per dish, none used elsewhere on the page. */
function stripPhotos(groups: Group[], products: Product[]): Product[] {
  const taken = new Set([HERO_BANNER_KEY, CLOSE_PHOTO_KEY, VISIT_PHOTO_KEY]);
  const others = products.filter((p) => p.isAvailable).sort(byRank);
  const out: Product[] = [];
  for (const p of [...groups.flatMap((g) => g.rows), ...others]) {
    if (!p.imageUrl || taken.has(p.imageUrl) || out.some((o) => o.id === p.id)) continue;
    taken.add(p.imageUrl);
    out.push(p);
    if (out.length === 4) break;
  }
  return out;
}

function Photo({ product, sizes, height = 1200 }: { product: Product; sizes: string; height?: number }) {
  return (
    <img
      loading="lazy"
      src={resolveImageUrl(product.imageUrl) || ''}
      srcSet={srcSetFor(product.imageUrl)}
      sizes={sizes}
      width={1200}
      height={height}
      alt={product.name}
      data-source="client"
      data-subject={product.name}
    />
  );
}

/**
 * The home page: a place's compact page (nine of the shop's photographs). Five screens: the place hero,
 * the visit block (#lien-he), the bánh cuốn menu over a strip of four photographs (#thuc-don), the
 * chả and nem as tall-small with the page's moment (#dac-san), then footer.closing (components/Footer).
 */
export function HomePage() {
  const { settings, categories, products, catalogLoading, catalogError, reloadCatalog } = useStore();

  const groups = offerGroups(categories, products);
  const strip = stripPhotos(groups, products);

  const specialtyCat = categories.find((c) => c.slug === SPECIALTY_SLUG);
  const specialties = specialtyCat
    ? products.filter((p) => p.isAvailable && p.categoryId === specialtyCat.id).sort(byRank)
    : [];
  const photographed = specialties.filter((p) => p.imageUrl && p.imageUrl !== VISIT_PHOTO_KEY);
  const tall = photographed[0];
  const small = photographed[1];

  const tagline = filled(settings?.tagline);
  const address = filled(settings?.address);
  const hotline = filled(settings?.hotline);
  const zaloUrl = filled(settings?.zaloUrl);
  const facebookUrl = filled(settings?.facebookUrl);
  const mapsUrl = filled(settings?.googleMapsUrl);
  const shippingFee = settings?.defaultShippingFee;
  const freeFrom = settings?.freeShippingThreshold;

  const heroTitle = filled(settings?.heroTitle) || 'Bánh cuốn Tây Sơn Thị Nở';
  const heroLead =
    filled(settings?.heroSubtitle) ||
    'Bánh tráng gạo cuốn thịt nướng, chả lụa và nem chua, kèm chả và nem Bình Định.';

  const loadingOrError = catalogLoading ? (
    <p className="home-menu__note" aria-busy="true">
      Đang tải thực đơn
    </p>
  ) : catalogError ? (
    <div className="home-menu__note" role="alert">
      <p>{catalogError}</p>
      <button type="button" className="link" onClick={reloadCatalog}>
        Tải lại thực đơn
      </button>
    </div>
  ) : null;

  return (
    <main id="top">
      {/* The place hero: the photograph alone under the header, the words on the ground below it. */}
      <section className="hero hero--place" data-enter aria-labelledby="hero-h">
        <img
          className="hero__bg"
          data-phone-fill
          src={HERO_BANNER_IMAGE}
          srcSet={srcSetFor(HERO_BANNER_KEY)}
          sizes="(max-width: 1023px) 210vw, 100vw"
          width={1376}
          height={768}
          alt="Mẹt bánh cuốn Tây Sơn với thịt nướng, trứng, rau sống và chén nước chấm đậu phộng"
          fetchPriority="high"
          data-source="client"
          data-subject="mẹt bánh cuốn Tây Sơn"
        />
        <div className="wrap">
          <div className="hero-text">
            <div className="hero__text">
              <h1 id="hero-h">{heroTitle}</h1>
              <p className="hero__lead">{heroLead}</p>
              <div className="btn-row">
                <Link className="btn btn--primary" to="/menu">
                  {MAIN_ACTION}
                  <Arrow />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Screen 2, the visit block: how to order and what delivery costs, beside a photograph. */}
      <section className="section" id="lien-he" data-place="visit" aria-labelledby="visit-h">
        <div className="wrap">
          <h2 id="visit-h" className="visit-head">
            Liên hệ đặt bánh cuốn
          </h2>
          <div className="grid grid--top">
            <div className="visit visit--card span-6">
              <div className="visit__cols">
                <div className="visit__col stack-4">
                  <p className="t-label">Địa chỉ</p>
                  {address ? (
                    <address className="visit__address">
                      {mapsUrl ? (
                        <a href={mapsUrl} target="_blank" rel="noreferrer">
                          {address}
                        </a>
                      ) : (
                        address
                      )}
                    </address>
                  ) : (
                    <p className="visit__address">Quán nhận đơn trực tuyến và giao tận nơi.</p>
                  )}
                  {hotline && (
                    <a className="btn btn--secondary" href={`tel:${hotline.replace(/\s+/g, '')}`}>
                      Gọi {hotline}
                    </a>
                  )}
                </div>
                <div className="visit__col stack-4">
                  <p className="t-label">Giao hàng</p>
                  <dl className="delivery">
                    {typeof shippingFee === 'number' && (
                      <div>
                        <dt>Phí giao hàng</dt>
                        <dd>{formatVnd(shippingFee)}</dd>
                      </div>
                    )}
                    {typeof freeFrom === 'number' && freeFrom > 0 && (
                      <div>
                        <dt>Miễn phí giao cho đơn từ</dt>
                        <dd>{formatVnd(freeFrom)}</dd>
                      </div>
                    )}
                  </dl>
                </div>
              </div>
              <ul className="visit__rows">
                {zaloUrl && (
                  <li>
                    <span>Zalo</span>
                    <a className="link" href={zaloUrl} target="_blank" rel="noreferrer">
                      Nhắn Zalo cho quán
                    </a>
                  </li>
                )}
                {facebookUrl && (
                  <li>
                    <span>Facebook</span>
                    <a className="link" href={facebookUrl} target="_blank" rel="noreferrer">
                      Xem trang Facebook
                    </a>
                  </li>
                )}
                <li>
                  <span>Đơn đã đặt</span>
                  <Link className="link" to="/track">
                    Theo dõi đơn hàng
                  </Link>
                </li>
              </ul>
            </div>
            <figure className="pl-photo pl-photo--end span-6" style={{ '--pl-r': 1.3333 } as CSSProperties}>
              <img
                loading="lazy"
                src={IMAGE_ASSET_MAP[VISIT_PHOTO_KEY]}
                srcSet={srcSetFor(VISIT_PHOTO_KEY)}
                sizes="(max-width: 1023px) 100vw, 588px"
                width={1200}
                height={1279}
                alt="Mẹt chả thẻ heo gói lá chuối, một thẻ đã bóc lá"
                data-source="client"
                data-subject="chả thẻ heo"
              />
            </figure>
          </div>
        </div>
      </section>

      {/* The offer (dealt composition: strip): the menu in three groups, four photographs under them. */}
      <section className="section" id="thuc-don" aria-labelledby="menu-h">
        <div className="wrap">
          <div className="section-head section-head--row">
            <h2 id="menu-h">Thực đơn bánh cuốn và giá</h2>
            <div className="home-menu__side">
              {tagline && <p>{tagline}.</p>}
              <Link className="link" to="/menu">
                Xem toàn bộ thực đơn
              </Link>
            </div>
          </div>

          {loadingOrError ?? (
            <>
              <div className="grid grid--top home-groups">
                {groups.map((group) => (
                  <div key={group.label} className="span-4">
                    <p className="t-label">{group.label}</p>
                    <ul className="rows">
                      {group.rows.map((product) => (
                        <li key={product.id}>
                          <Link className="rows__name" to={`/menu/${product.slug}`}>
                            {product.name}
                          </Link>
                          <span className="rows__value">{formatVnd(product.price)}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
              <div className="grid home-strip">
                {strip.map((product) => (
                  <Link
                    key={product.id}
                    to={`/menu/${product.slug}`}
                    className="pl-photo m-zoom span-3"
                    style={{ '--pl-r': 1 } as CSSProperties}
                    aria-label={product.name}
                  >
                    <Photo
                      product={product}
                      sizes="(max-width: 639px) 140vw, (max-width: 1023px) 60vw, 376px"
                      height={896}
                    />
                  </Link>
                ))}
              </div>
            </>
          )}
        </div>
      </section>

      {/* The second offer (dealt composition: tall-small), with the page's moment on the tall photograph. */}
      {specialtyCat && specialties.length > 0 && (
        <section className="section" id="dac-san" aria-labelledby="dac-san-h">
          <div className="wrap">
            <div className="section-head">
              <h2 id="dac-san-h">Chả và nem Bình Định</h2>
            </div>
            <div className="grid tall-small">
              <div className="tall-small__text">
                {specialtyCat.description && <p className="tall-small__line">{specialtyCat.description}</p>}
                <ul className="rows">
                  {specialties.slice(0, SPECIALTY_ROWS).map((product) => {
                    const unit = unitOf(product);
                    return (
                      <li key={product.id}>
                        <Link className="rows__name" to={`/menu/${product.slug}`}>
                          {product.name}
                        </Link>
                        <span className="rows__value">
                          {formatVnd(product.price)}
                          {unit && <span className="muted"> / {unit}</span>}
                        </span>
                      </li>
                    );
                  })}
                </ul>
                <Link className="link" to={`/menu?danh-muc=${SPECIALTY_SLUG}`}>
                  Xem đủ {specialties.length} món chả và nem
                </Link>
              </div>
              {tall && (
                <figure
                  className="pl-photo tall-small__tall"
                  style={{ '--pl-r': 0.8 } as CSSProperties}
                  data-moment="picture-develops"
                >
                  <Photo product={tall} sizes="(max-width: 1023px) 100vw, 588px" height={1231} />
                </figure>
              )}
              {small && (
                <Link
                  to={`/menu/${small.slug}`}
                  className="pl-photo m-zoom tall-small__small"
                  style={{ '--pl-r': 1 } as CSSProperties}
                  aria-label={small.name}
                >
                  <Photo product={small} sizes="(max-width: 1023px) 60vw, 282px" height={1521} />
                </Link>
              )}
            </div>
          </div>
        </section>
      )}
    </main>
  );
}
