import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Minus, Plus } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { calculateItemLineTotal, formatVnd } from '../lib/commerce';
import { Product } from '../types';
import { SafeImage } from '../components/SafeImage';
import { Arrow } from '../components/Arrow';

export function ProductDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  return <DishDetails key={slug} slug={slug!} />;
}

function DishDetails({ slug }: { slug: string }) {
  const { products, categories, addToCart } = useStore();

  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [selectedOptionIds, setSelectedOptionIds] = useState<number[]>([]);
  const [quantity, setQuantity] = useState(1);
  const [itemNote, setItemNote] = useState('');

  useEffect(() => {
    let active = true;
    const localMatch = products.find((p) => p.slug === slug);
    if (localMatch) {
      setProduct(localMatch);
      setLoading(false);
    }

    async function fetchDetail() {
      if (!slug) return;
      try {
        const res = await fetch(`/api/products/${encodeURIComponent(slug)}`);
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || 'Không tìm thấy món ăn.');
        }
        if (active) {
          setProduct(data.product);
          setError(null);

        }
      } catch (err) {
        if (active && !localMatch) {
          setError(err instanceof Error ? err.message : 'Lỗi tải món ăn.');
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    fetchDetail();
    return () => {
      active = false;
    };
  }, [slug, products]);

  useEffect(() => {
    document.title = (product?.name || 'Chi tiết món') + ' · Bánh cuốn Tây Sơn';
  }, [product]);

  const categoryName = useMemo(() => {
    if (!product) return '';
    return (
      product.category?.name ||
      categories.find((c) => c.id === product.categoryId)?.name ||
      'Thực đơn'
    );
  }, [product, categories]);

  const groupedOptions = useMemo(() => {
    if (!product?.options) return [];
    const map = new Map<string, typeof product.options>();
    for (const opt of product.options) {
      const list = map.get(opt.groupName) ?? [];
      list.push(opt);
      map.set(opt.groupName, list);
    }
    return [...map.entries()];
  }, [product]);

  const toggleOption = (optionId: number) => {
    setSelectedOptionIds((prev) =>
      prev.includes(optionId)
        ? prev.filter((id) => id !== optionId)
        : [...prev, optionId],
    );
  };

  const selectedOptionsList = useMemo(() => {
    if (!product) return [];
    return product.options.filter((o) => selectedOptionIds.includes(o.id));
  }, [product, selectedOptionIds]);

  const currentLineTotal = useMemo(() => {
    if (!product) return 0;
    return calculateItemLineTotal(
      product.price,
      selectedOptionsList.map((o) => o.extraPrice),
      quantity,
    );
  }, [product, selectedOptionsList, quantity]);

  const handleAddToCart = () => {
    if (!product) return;
    addToCart(
      {
        productId: product.id,
        slug: product.slug,
        name: product.name,
        imageUrl: product.imageUrl,
        unitPrice: product.price,
        quantity,
        selectedOptions: selectedOptionsList.map((o) => ({
          optionId: o.id,
          groupName: o.groupName,
          name: o.name,
          extraPrice: o.extraPrice,
        })),
        itemNote: itemNote.trim(),
      },
      true,
    );
  };


  const quantityStepper = (
    <div className="qty">
      <button
        type="button"
        onClick={() => setQuantity((q) => Math.max(1, q - 1))}
        aria-label="Giảm số lượng"
      >
        <Minus aria-hidden="true" />
      </button>
      <span>{quantity}</span>
      <button
        type="button"
        onClick={() => setQuantity((q) => Math.min(99, q + 1))}
        aria-label="Tăng số lượng"
      >
        <Plus aria-hidden="true" />
      </button>
    </div>
  );

  if (loading) {
    return (
      <main id="top" className="app">
        <div className="wrap grid dish-page" aria-busy="true" aria-label="Đang tải món ăn">
          <div className="dish-page__photo span-6" />
        </div>
      </main>
    );
  }

  if (error || !product || !product.isAvailable) {
    return (
      <main id="top" className="app">
        <div className="wrap">
          <div className="empty">
            <h1 className="t-h3">Không tìm thấy món ăn</h1>
            <p>{error || 'Món ăn này có thể đã tạm ngưng phục vụ.'}</p>
            <Link to="/menu" className="back-link">
              <ArrowLeft aria-hidden="true" />
              Quay lại thực đơn
            </Link>
          </div>
        </div>
      </main>
    );
  }

  const meta = [
    categoryName,
    product.isBestSeller ? 'Bán chạy' : null,
    product.isSample ? 'Món mẫu' : null,
  ].filter(Boolean);

  return (
    <main id="top" className="app app--buy">
      <div className="wrap">
        <nav aria-label="Đường dẫn" className="crumbs">
          <Link to="/menu" className="back-link">
            <ArrowLeft aria-hidden="true" />
            Thực đơn
          </Link>
          <span aria-hidden="true">/</span>
          <span>{categoryName}</span>
        </nav>

        <div className="grid dish-page">
          <div className="dish-page__photo span-6">
            <SafeImage src={product.imageUrl} alt={product.name} />
          </div>

          <div className="dish-page__body span-6">
            <p className="dish__meta">{meta.join(' · ')}</p>

            <h1 className="t-h2">{product.name}</h1>

            <p className="dish-page__price">{formatVnd(product.price)}</p>

            <p>{product.description}</p>

            {product.ingredients && (
              <div className="dish-page__part">
                <p className="t-label">Thành phần món ăn</p>
                <p>{product.ingredients}</p>
              </div>
            )}

            {/* Selectable topping / add-on options */}
            {groupedOptions.map(([groupName, opts]) => (
              <fieldset key={groupName} className="options">
                <legend>{groupName} (tùy chọn thêm)</legend>
                {opts.map((opt) => (
                  <label key={opt.id} className="option">
                    <span>
                      <input
                        type="checkbox"
                        checked={selectedOptionIds.includes(opt.id)}
                        onChange={() => toggleOption(opt.id)}
                      />
                      {opt.name}
                    </span>
                    <span className="tnum">+{formatVnd(opt.extraPrice)}</span>
                  </label>
                ))}
              </fieldset>
            ))}

            {/* Custom item note */}
            <div className="field">
              <label htmlFor="item-note">Ghi chú riêng cho món này</label>
              <textarea
                id="item-note"
                rows={2}
                value={itemNote}
                onChange={(e) => setItemNote(e.target.value)}
                maxLength={200}
                placeholder="Ví dụ: không hành phi, ít ớt, để rau riêng"
              />
            </div>

            {/* Quantity and add to cart (tablet and desktop) */}
            <div className="buy-row">
              {quantityStepper}
              <button type="button" className="btn btn--primary" onClick={handleAddToCart}>
                Thêm vào giỏ hàng
                <span className="tnum">· {formatVnd(currentLineTotal)}</span>
                <Arrow />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* The phone's buy bar */}
      <div className="buybar">
        {quantityStepper}
        <button type="button" className="btn btn--primary" onClick={handleAddToCart}>
          Thêm
          <span className="tnum">· {formatVnd(currentLineTotal)}</span>
        </button>
      </div>
    </main>
  );
}
