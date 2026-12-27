import { useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import { Search, X } from "lucide-react";
import { useStore } from "../context/StoreContext";
import { ProductCard } from "../components/ProductCard";
import { CartBar } from "../components/CartBar";
import { normalizeQuery } from "../lib/storefront";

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
  const [searchParams, setSearchParams] = useSearchParams();
  const selectedCategoryId = categories.find(c => c.slug === searchParams.get("danh-muc"))?.id ?? "all";
  const searchQuery = searchParams.get("q") || "";

  function filterBy(slug?: string, query = searchQuery, replace = false) {
    const params = new URLSearchParams();
    if (slug) params.set("danh-muc", slug);
    if (query) params.set("q", query);
    setSearchParams(params, { replace });
  }

  function setSearchQuery(value: string) {
    filterBy(searchParams.get("danh-muc") || undefined, value, true);
  }

  const categoryNameMap = useMemo(
    () => new Map(categories.map((c) => [c.id, c.name])),
    [categories],
  );

  const filteredProducts = useMemo(() => {
    const q = normalizeQuery(searchQuery.trim());
    return products.filter((p) => {
      const matchCat =
        selectedCategoryId === "all" || p.categoryId === selectedCategoryId;
      if (!matchCat) return false;
      if (!q) return true;
      return (
        normalizeQuery(p.name).includes(q) ||
        normalizeQuery(p.description).includes(q) ||
        normalizeQuery(p.ingredients).includes(q)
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
            Chọn “Thêm” để đặt nhanh hoặc mở từng món để chọn phần ăn kèm và ghi chú.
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
              onClick={() => filterBy()}
            >
              Tất cả ({products.length})
            </button>
            {categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                aria-pressed={selectedCategoryId === cat.id}
                onClick={() => filterBy(cat.slug)}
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
                filterBy(undefined, "");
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
