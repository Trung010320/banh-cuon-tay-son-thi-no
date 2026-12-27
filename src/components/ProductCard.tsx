import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Minus, Plus } from 'lucide-react';
import { formatVnd } from '../lib/commerce';
import { Product } from '../types';
import { useStore } from '../context/StoreContext';
import { SafeImage } from './SafeImage';

interface ProductCardProps {
  product: Product;
  categoryName?: string;
}

export function ProductCard({ product, categoryName }: ProductCardProps) {
  const { addToCart } = useStore();
  const [quantity, setQuantity] = useState(1);

  const handleQuickAdd = () => {
    addToCart({
      productId: product.id,
      slug: product.slug,
      name: product.name,
      imageUrl: product.imageUrl,
      unitPrice: product.price,
      quantity,
      selectedOptions: [],
      itemNote: '',
    });
    setQuantity(1);
  };

  const meta = [
    categoryName,
    product.isBestSeller ? 'Bán chạy' : null,
    product.isSample ? 'Món mẫu' : null,
  ].filter(Boolean);

  return (
    <article className="dish span-4">
      <Link to={`/menu/${product.slug}`} className="dish__photo" aria-label={product.name}>
        <SafeImage src={product.imageUrl} alt={product.name} />
      </Link>

      {meta.length > 0 && <p className="dish__meta">{meta.join(' · ')}</p>}

      <h2 className="dish__name">
        <Link to={`/menu/${product.slug}`}>{product.name}</Link>
      </h2>

      <p className="dish__text">{product.description}</p>

      <div className="dish__foot">
        <span className="dish__price">{formatVnd(product.price)}</span>

        <div className="dish__buy">
          <div className="qty">
            <button
              type="button"
              onClick={() => setQuantity((q) => Math.max(1, q - 1))}
              aria-label={`Giảm số lượng ${product.name}`}
            >
              <Minus aria-hidden="true" />
            </button>
            <span>{quantity}</span>
            <button
              type="button"
              onClick={() => setQuantity((q) => Math.min(99, q + 1))}
              aria-label={`Tăng số lượng ${product.name}`}
            >
              <Plus aria-hidden="true" />
            </button>
          </div>

          <button
            type="button"
            className="btn-line"
            onClick={handleQuickAdd}
            aria-label={`Thêm ${product.name} vào giỏ`}
          >
            Thêm
          </button>
        </div>
      </div>
    </article>
  );
}
