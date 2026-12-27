import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Search, X } from "lucide-react";
import { useStore } from "../context/StoreContext";
import { ProductCard } from "../components/ProductCard";
import { CartBar } from "../components/CartBar";

export function MenuPage() {
  const {
    settings,
    categories,
    products,
    catalogLoading,
    catalogError,
    reloadCatalog,
    cartCount,
  } = useStore();
  const [selectedCategoryId, setSelectedCategoryId] = useState<number | "all">(
    "all",
  );
  const [searchQuery, setSearchQuery] = useState("");

  // A link to /menu?danh-muc=<slug> opens the menu on that category (the nav's "Chả và nem").
  const [searchParams] = useSearchParams();
  const categoryParam = searchParams.get("danh-muc");
  useEffect(() => {
    const match = categories.find((c) => c.slug === categoryParam);
    if (match) setSelectedCategoryId(match.id);
  }, [categoryParam, categories]);

  const categoryNameMap = useMemo(
    () => new Map(categories.map((c) => [c.id, c.name])),
    [categories],
  );

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products.filter((p) => {
      const matchCat =
        selectedCategoryId === "all" || p.categoryId === selectedCategoryId;
      if (!matchCat) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.ingredients.toLowerCase().includes(q)
      );
    });
  }, [products, selectedCategoryId, searchQuery]);

  const brandName = settings?.brandName || "Thị Nở";

  return (
    <main id="top" className={`app${cartCount > 0 ? " app--bar" : ""}`}>
      <div className="wrap">
        <div className="page-head">
          <h1 className="t-h2">Thực đơn {brandName}</h1>
          <p>
            Bấm Thêm để đưa món vào giỏ, hoặc mở từng món để chọn thêm thịt
            nướng, chả lụa, nem chua, trứng luộc trước khi đặt.
          </p>
        </div>

        <div className="menu-tools">
          <div
            className="filters"
            role="group"
            aria-label="Lọc theo danh mục món ăn"
          >
            <button
              type="button"
              aria-pressed={selectedCategoryId === "all"}
              onClick={() => setSelectedCategoryId("all")}
            >
              Tất cả ({products.length})
            </button>
            {categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                aria-pressed={selectedCategoryId === cat.id}
                onClick={() => setSelectedCategoryId(cat.id)}
              >
                {cat.name}
              </button>
            ))}
          </div>

          <div className="search">
            <label htmlFor="menu-search">Tìm món ăn</label>
            <div className="search__box">
              <Search aria-hidden="true" />
              <input
                id="menu-search"
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Tìm món, thành phần"
              />
              {searchQuery && (
                <button
                  type="button"
                  className="icon-btn"
                  onClick={() => setSearchQuery("")}
                  aria-label="Xóa từ khóa tìm kiếm"
                >
                  <X aria-hidden="true" />
                </button>
              )}
            </div>
          </div>
        </div>

        {catalogLoading ? (
          <div
            className="grid dishes"
            aria-busy="true"
            aria-label="Đang tải thực đơn"
          >
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div key={n} className="dish--skeleton span-4" />
            ))}
          </div>
        ) : catalogError ? (
          <div className="notice notice--error" role="alert">
            <span>{catalogError}</span>
            <button type="button" className="btn-line" onClick={reloadCatalog}>
              Tải lại thực đơn
            </button>
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="empty">
            <p>Không tìm thấy món phù hợp</p>
            <p>Thử đổi từ khóa tìm kiếm hoặc chọn lại danh mục Tất cả.</p>
            <button
              type="button"
              className="btn-line"
              onClick={() => {
                setSelectedCategoryId("all");
                setSearchQuery("");
              }}
            >
              Xem toàn bộ món
            </button>
          </div>
        ) : (
          <div className="grid dishes">
            {filteredProducts.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                categoryName={categoryNameMap.get(product.categoryId)}
              />
            ))}
          </div>
        )}
      </div>

      <CartBar />
    </main>
  );
}
