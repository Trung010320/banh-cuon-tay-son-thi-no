import { useLayoutEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Minus, Plus, Trash2, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { calculateItemLineTotal, formatVnd } from '../lib/commerce';
import { SafeImage } from './SafeImage';
import { Arrow } from './Arrow';

export function CartDrawer() {
  const {
    cart,
    cartCount,
    cartSubtotal,
    cartShippingFee,
    cartTotal,
    qualifiesForFreeShipping,
    settings,
    isCartOpen,
    setIsCartOpen,
    updateCartItemQuantity,
    removeFromCart,
  } = useStore();
  const navigate = useNavigate();

  const dialog = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const modal = dialog.current;
    if (!isCartOpen || !modal) return;
    const previous = document.activeElement;
    modal.showModal();
    modal.querySelector<HTMLButtonElement>('.drawer__head button')?.focus();
    return () => {
      modal.close();
      if (previous instanceof HTMLElement && previous.isConnected) previous.focus({ preventScroll: true });
    };
  }, [isCartOpen]);

  if (!isCartOpen) return null;

  const freeThreshold = settings?.freeShippingThreshold ?? 200000;

  return (
    <dialog ref={dialog} className="drawer" aria-label="Giỏ hàng của bạn"
      onCancel={() => setIsCartOpen(false)}>
      <button
        type="button"
        className="drawer__shade"
        aria-label="Đóng giỏ hàng"
        tabIndex={-1}
        onClick={() => setIsCartOpen(false)}
      />

      <aside className="drawer__panel">
        <div className="drawer__head">
          <h2>Giỏ hàng ({cartCount})</h2>
          <button
            type="button"
            className="icon-btn"
            onClick={() => setIsCartOpen(false)}
            aria-label="Đóng giỏ hàng"
          >
            <X aria-hidden="true" />
          </button>
        </div>

        <div className="drawer__body">
          {cart.length === 0 ? (
            <div className="empty">
              <p>Giỏ hàng đang trống</p>
              <p>Hãy chọn bánh cuốn Tây Sơn hoặc combo từ thực đơn.</p>
              <button
                type="button"
                className="btn-line"
                onClick={() => {
                  setIsCartOpen(false);
                  navigate('/menu');
                }}
              >
                Xem thực đơn
              </button>
            </div>
          ) : (
            <div className="lines">
              {cart.map((item) => {
                const lineTotal = calculateItemLineTotal(
                  item.unitPrice,
                  item.selectedOptions.map((o) => o.extraPrice),
                  item.quantity,
                );
                return (
                  <div key={item.cartKey} className="line">
                    <SafeImage src={item.imageUrl} alt={item.name} className="line__photo" />

                    <div className="line__body">
                      <div className="line__head">
                        <p>{item.name}</p>
                        <button
                          type="button"
                          className="icon-btn"
                          onClick={() => removeFromCart(item.cartKey)}
                          aria-label={`Xóa ${item.name} khỏi giỏ`}
                        >
                          <Trash2 aria-hidden="true" />
                        </button>
                      </div>

                      {item.selectedOptions.length > 0 && (
                        <p className="line__note">
                          {item.selectedOptions.map((o) => o.name).join(', ')}
                        </p>
                      )}

                      {item.itemNote && <p className="line__note">Ghi chú: {item.itemNote}</p>}

                      <div className="line__foot">
                        <div className="qty">
                          <button
                            type="button"
                            onClick={() =>
                              updateCartItemQuantity(item.cartKey, item.quantity - 1)
                            }
                            aria-label={`Giảm số lượng ${item.name}`}
                          >
                            <Minus aria-hidden="true" />
                          </button>
                          <span>{item.quantity}</span>
                          <button
                            type="button"
                            onClick={() =>
                              updateCartItemQuantity(item.cartKey, item.quantity + 1)
                            }
                            aria-label={`Tăng số lượng ${item.name}`}
                          >
                            <Plus aria-hidden="true" />
                          </button>
                        </div>

                        <span className="tnum">{formatVnd(lineTotal)}</span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {cart.length > 0 && (
          <div className="drawer__foot">
            {freeThreshold > 0 && !qualifiesForFreeShipping && (
              <p className="line__note">
                Đặt thêm <span className="tnum">{formatVnd(freeThreshold - cartSubtotal)}</span> để
                được miễn phí giao hàng.
              </p>
            )}
            {qualifiesForFreeShipping && (
              <p className="line__note">Đơn hàng đã đủ điều kiện miễn phí giao hàng.</p>
            )}

            <dl className="totals">
              <div>
                <dt>Tạm tính</dt>
                <dd>{formatVnd(cartSubtotal)}</dd>
              </div>
              <div>
                <dt>Phí giao hàng dự kiến</dt>
                <dd>{cartShippingFee === 0 ? 'Miễn phí' : formatVnd(cartShippingFee)}</dd>
              </div>
              <div className="totals__sum">
                <dt>Tổng cộng</dt>
                <dd>{formatVnd(cartTotal)}</dd>
              </div>
            </dl>

            <button
              type="button"
              className="btn btn--primary btn--full"
              onClick={() => {
                setIsCartOpen(false);
                navigate('/checkout');
              }}
            >
              Thanh toán
              <Arrow />
            </button>
          </div>
        )}
      </aside>
    </dialog>
  );
}
