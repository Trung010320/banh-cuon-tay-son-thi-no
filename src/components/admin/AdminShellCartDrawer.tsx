import { useNavigate } from 'react-router-dom';
import { ArrowRight, Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { calculateItemLineTotal, formatVnd } from '../../lib/commerce';
import { SafeImage } from '../SafeImage';

export function AdminShellCartDrawer() {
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

  if (!isCartOpen) return null;

  const freeThreshold = settings?.freeShippingThreshold ?? 200000;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="Giỏ hàng của bạn"
    >
      <div
        className="fixed inset-0 bg-black/35 backdrop-blur-[1px]"
        onClick={() => setIsCartOpen(false)}
      />

      <aside className="relative w-full max-w-md bg-[#FAFBF9] h-full flex flex-col border-l border-[#E2E8E4] shadow-xl">
        <div className="px-5 py-4 border-b border-[#E2E8E4] flex items-center justify-between bg-white">
          <div className="flex items-center gap-2">
            <ShoppingBag className="w-5 h-5 text-[#2D6A4F]" />
            <h2 className="text-base font-bold text-[#181C19]">
              Giỏ hàng ({cartCount})
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setIsCartOpen(false)}
            aria-label="Đóng giỏ hàng"
            className="w-10 h-10 rounded-lg flex items-center justify-center text-[#525B54] hover:bg-[#F1F5F2] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {cart.length === 0 ? (
            <div className="py-16 text-center">
              <ShoppingBag className="w-10 h-10 text-[#525B54]/40 mx-auto mb-3" />
              <p className="text-sm font-medium text-[#181C19]">
                Giỏ hàng đang trống
              </p>
              <p className="mt-1 text-xs text-[#525B54]">
                Hãy chọn bánh cuốn Tây Sơn hoặc combo yêu thích từ thực đơn.
              </p>
              <button
                type="button"
                onClick={() => {
                  setIsCartOpen(false);
                  navigate('/menu');
                }}
                className="mt-5 px-4 py-2.5 rounded-lg bg-[#2D6A4F] text-white text-sm font-medium hover:bg-[#1B4332] cursor-pointer"
              >
                Xem thực đơn
              </button>
            </div>
          ) : (
            cart.map((item) => {
              const lineTotal = calculateItemLineTotal(
                item.unitPrice,
                item.selectedOptions.map((o) => o.extraPrice),
                item.quantity,
              );
              return (
                <div
                  key={item.cartKey}
                  className="bg-white border border-[#E2E8E4] rounded-xl p-3.5 flex gap-3.5"
                >
                  <SafeImage
                    src={item.imageUrl}
                    alt={item.name}
                    className="w-20 h-16 rounded-lg object-cover shrink-0 bg-[#F1F5F2]"
                  />

                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-sm font-semibold text-[#181C19] leading-snug">
                        {item.name}
                      </p>
                      <button
                        type="button"
                        onClick={() => removeFromCart(item.cartKey)}
                        aria-label={`Xóa ${item.name} khỏi giỏ`}
                        className="text-[#525B54] hover:text-red-600 p-1 cursor-pointer shrink-0"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    {item.selectedOptions.length > 0 && (
                      <p className="mt-1 text-xs text-[#525B54]">
                        Thêm: {item.selectedOptions.map((o) => o.name).join(', ')}
                      </p>
                    )}

                    {item.itemNote && (
                      <p className="mt-1 text-xs text-[#2D6A4F]">
                        Ghi chú: {item.itemNote}
                      </p>
                    )}

                    <div className="mt-3 flex items-center justify-between gap-2">
                      <div className="flex items-center border border-[#E2E8E4] rounded-lg bg-[#FAFBF9]">
                        <button
                          type="button"
                          onClick={() =>
                            updateCartItemQuantity(item.cartKey, item.quantity - 1)
                          }
                          aria-label={`Giảm số lượng ${item.name}`}
                          className="w-8 h-8 flex items-center justify-center text-[#525B54] hover:text-[#181C19] cursor-pointer"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="w-7 text-center text-xs font-mono tabular-nums font-medium">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            updateCartItemQuantity(item.cartKey, item.quantity + 1)
                          }
                          aria-label={`Tăng số lượng ${item.name}`}
                          className="w-8 h-8 flex items-center justify-center text-[#525B54] hover:text-[#181C19] cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <span className="font-mono tabular-nums text-sm font-semibold text-[#181C19]">
                        {formatVnd(lineTotal)}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {cart.length > 0 && (
          <div className="p-5 border-t border-[#E2E8E4] bg-white space-y-3">
            {freeThreshold > 0 && !qualifiesForFreeShipping && (
              <p className="text-xs text-[#2D6A4F] bg-[#F1F5F2] px-3 py-2 rounded-lg">
                Đặt thêm{' '}
                <span className="font-mono tabular-nums font-semibold">
                  {formatVnd(freeThreshold - cartSubtotal)}
                </span>{' '}
                để được miễn phí giao hàng.
              </p>
            )}
            {qualifiesForFreeShipping && (
              <p className="text-xs text-[#1B4332] bg-[#F1F5F2] px-3 py-2 rounded-lg font-medium">
                Đơn hàng đã đủ điều kiện miễn phí giao hàng.
              </p>
            )}

            <div className="space-y-1.5 text-sm">
              <div className="flex justify-between text-[#525B54]">
                <span>Tạm tính</span>
                <span className="font-mono tabular-nums">{formatVnd(cartSubtotal)}</span>
              </div>
              <div className="flex justify-between text-[#525B54]">
                <span>Phí giao hàng dự kiến</span>
                <span className="font-mono tabular-nums">
                  {cartShippingFee === 0 ? 'Miễn phí' : formatVnd(cartShippingFee)}
                </span>
              </div>
              <div className="flex justify-between text-base font-bold text-[#181C19] pt-2 border-t border-[#E2E8E4]">
                <span>Tổng cộng</span>
                <span className="font-mono tabular-nums text-[#2D6A4F]">
                  {formatVnd(cartTotal)}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                setIsCartOpen(false);
                navigate('/checkout');
              }}
              className="w-full py-3 px-4 rounded-xl bg-[#2D6A4F] hover:bg-[#1B4332] text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <span>Đặt hàng ngay</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </aside>
    </div>
  );
}
