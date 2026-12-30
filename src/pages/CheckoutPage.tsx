import React, { useLayoutEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, Minus, Plus, Trash2 } from "lucide-react";
import { useStore } from "../context/StoreContext";
import {
  calculateItemLineTotal,
  formatVnd,
  isValidVietnamesePhone,
  PaymentMethod,
} from "../lib/commerce";
import { OrderRecord } from "../types";
import { SafeImage } from "../components/SafeImage";
import { Arrow } from "../components/Arrow";
import { bankTransferReady, CART_CHANGED } from "../lib/orders";
import { newRequestId } from "../lib/storefront";

export function CheckoutPage() {
  const {
    cart,
    cartSubtotal,
    cartShippingFee,
    cartTotal,
    settings,
    updateCartItemQuantity,
    removeFromCart,
    clearCart,
    refreshCart,
    setLastPlacedOrder,
  } = useStore();
  const navigate = useNavigate();

  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [deliveryAddress, setDeliveryAddress] = useState("");
  const [orderNote, setOrderNote] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("cod");

  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [createdOrder, setCreatedOrder] = useState<OrderRecord | null>(null);

  const receipt = useRef<HTMLHeadingElement>(null);
  const errorBox = useRef<HTMLDivElement>(null);
  const [attempt, setAttempt] = useState(0);
  const [fieldId, setFieldId] = useState('');
  // The menu changed while the customer held the cart: what changed, for them to confirm again.
  const [cartNotice, setCartNotice] = useState('');
  const noticeBox = useRef<HTMLDivElement>(null);
  // One id per order as written, so sending the same order again after a lost connection never makes two.
  const lastRequest = useRef({ order: '', id: '' });

  useLayoutEffect(() => {
    if (createdOrder) {
      window.scrollTo(0, 0);
      receipt.current?.focus({ preventScroll: true });
    } else if (formError) {
      const target = document.getElementById(fieldId) || errorBox.current;
      target?.focus({ preventScroll: true });
      target?.scrollIntoView({ block: 'center' });
    }
  }, [createdOrder, formError, fieldId, attempt]);

  useLayoutEffect(() => {
    if (!cartNotice) return;
    noticeBox.current?.focus({ preventScroll: true });
    noticeBox.current?.scrollIntoView({ block: 'center' });
  }, [cartNotice, attempt]);

  function fieldProps(id: string) {
    const invalid = fieldId === id && Boolean(formError);
    return {
      id,
      'aria-invalid': invalid,
      'aria-describedby': invalid ? 'checkout-error' : undefined,
      onInput: () => { if (invalid) setFormError(null); },
    };
  }

  function fieldError(id: string) {
    return fieldId === id && formError ? (
      <small id="checkout-error" role="alert" style={{ color: "var(--terracotta)" }}>{formError}</small>
    ) : null;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAttempt(n => n + 1);
    setFormError(null);
    setFieldId("");
    setCartNotice("");

    if (cart.length === 0) {
      setFormError("Giỏ hàng của bạn đang trống.");
      return;
    }
    if (customerName.trim().length < 2) {
      setFieldId("customer-name");
      setFormError("Vui lòng nhập họ tên người nhận (ít nhất 2 ký tự).");
      return;
    }
    if (!isValidVietnamesePhone(customerPhone)) {
      setFieldId("customer-phone");
      setFormError(
        "Số điện thoại chưa đúng định dạng di động Việt Nam (10 số, ví dụ 0905123456).",
      );
      return;
    }
    if (deliveryAddress.trim().length < 5) {
      setFieldId("delivery-address");
      setFormError("Vui lòng nhập địa chỉ giao hàng chi tiết.");
      return;
    }

    if (paymentMethod === "bank_transfer" && !bankReady) {
      setFormError("Quán chưa có thông tin chuyển khoản. Vui lòng chọn tiền mặt.");
      return;
    }
    setSubmitting(true);
    try {
      const payload = {
        customerName: customerName.trim(),
        customerPhone: customerPhone.trim(),
        deliveryAddress: deliveryAddress.trim(),
        orderNote: orderNote.trim(),
        paymentMethod,
        expectedTotal: cartTotal,
        items: cart.map((item) => ({
          productId: item.productId,
          quantity: item.quantity,
          optionIds: item.selectedOptions.map((o) => o.optionId),
          itemNote: item.itemNote,
        })),
      };

      const order = JSON.stringify(payload);
      if (lastRequest.current.order !== order) {
        lastRequest.current = { order, id: newRequestId() };
      }

      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...payload, requestId: lastRequest.current.id }),
      });
      const data = await res.json();
      if (data.code === CART_CHANGED) {
        const { removed, total } = await refreshCart();
        setCartNotice(
          [
            data.error,
            removed.length ? `Đã bỏ khỏi giỏ: ${removed.join(", ")}.` : "",
            total > 0 ? `Tổng mới là ${formatVnd(total)}. Vui lòng xem lại rồi xác nhận đặt hàng.` : "",
          ].filter(Boolean).join(" "),
        );
        return;
      }
      if (!res.ok) {
        throw new Error(data.error || "Không thể hoàn tất đơn hàng.");
      }

      setCreatedOrder(data.order);
      setLastPlacedOrder(data.order);
      clearCart();
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : "Có lỗi xảy ra khi đặt hàng.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  // The seed's bracketed bank placeholders are not shown to customers (display only).
  const bankReady = bankTransferReady(settings);

  if (createdOrder) {
    const phoneLast4 = createdOrder.customerPhone.slice(-4);
    return (
      <main id="top" className="app">
        <div className="wrap">
          <div className="receipt">
            <div className="page-head">
              <h1 ref={receipt} tabIndex={-1} className="t-h2">Đặt hàng thành công</h1>
              <p>
                Đơn hàng của bạn đã được ghi nhận vào hệ thống bếp. Hãy lưu mã
                đơn để theo dõi trạng thái giao hàng.
              </p>
            </div>

            <div className="receipt__code">
              <div>
                <p>Mã đơn hàng</p>
                <p>{createdOrder.orderCode}</p>
              </div>
              <div>
                <p>Tổng thanh toán</p>
                <p>{formatVnd(createdOrder.totalAmount)}</p>
              </div>
            </div>

            {createdOrder.paymentMethod === "bank_transfer" && (
              <div className="dish-page__part">
                <p className="t-label">Thông tin chuyển khoản ngân hàng</p>
                {bankReady ? (
                  <dl className="facts facts--box">
                    <dt>Ngân hàng</dt>
                    <dd>{settings?.bankName}</dd>
                    <dt>Số tài khoản</dt>
                    <dd className="tnum">{settings?.bankAccountNumber}</dd>
                    <dt>Chủ tài khoản</dt>
                    <dd>{settings?.bankAccountHolder}</dd>
                    <dt>Nội dung chuyển khoản</dt>
                    <dd>{createdOrder.orderCode}</dd>
                  </dl>
                ) : (
                  <p className="facts--box">
                    Quán chưa cập nhật thông tin chuyển khoản.
                  </p>
                )}
              </div>
            )}

            <dl className="facts">
              <dt>Người nhận</dt>
              <dd>
                {createdOrder.customerName} ·{" "}
                <span className="tnum">{createdOrder.customerPhone}</span>
              </dd>
              <dt>Địa chỉ giao</dt>
              <dd>{createdOrder.deliveryAddress}</dd>
              {createdOrder.orderNote && (
                <>
                  <dt>Ghi chú đơn</dt>
                  <dd>{createdOrder.orderNote}</dd>
                </>
              )}
            </dl>

            <div className="dish-page__part">
              <p className="t-label">Chi tiết món</p>
              <ul className="items">
                {createdOrder.items.map((item) => (
                  <li key={item.id}>
                    <div>
                      <p>
                        {item.quantity}x {item.productNameSnapshot}
                      </p>
                      {item.selectedOptionsJson?.length > 0 && (
                        <small>
                          {item.selectedOptionsJson
                            .map((o) => o.name)
                            .join(", ")}
                        </small>
                      )}
                      {item.itemNote && <small>Ghi chú: {item.itemNote}</small>}
                    </div>
                    <span className="tnum">{formatVnd(item.lineTotal)}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="btn-row">
              <button
                type="button"
                className="btn btn--primary"
                onClick={() =>
                  navigate("/track", {
                    state: { code: createdOrder.orderCode, last4: phoneLast4 },
                  })
                }
              >
                Theo dõi trạng thái đơn hàng
                <Arrow />
              </button>
              <Link to="/menu" className="btn btn--secondary">
                Đặt thêm món khác
              </Link>
            </div>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main id="top" className="app">
      <div className="wrap">
        <Link to="/menu" className="back-link">
          <ArrowLeft aria-hidden="true" />
          Quay lại thực đơn
        </Link>

        <div className="page-head">
          <h1 className="t-h2">Giỏ hàng và thanh toán</h1>
        </div>

        {cartNotice && (
          <div ref={noticeBox} tabIndex={-1} role="alert" className="notice cart-notice">
            {cartNotice}
          </div>
        )}

        {cart.length === 0 ? (
          <div className="empty">
            <p>Giỏ hàng của bạn đang trống</p>
            <p>Hãy chọn bánh cuốn Tây Sơn hoặc combo trước khi thanh toán.</p>
            <Link to="/menu" className="btn btn--primary">
              Xem thực đơn
              <Arrow />
            </Link>
          </div>
        ) : (
          <div className="grid order-grid">
            {/* Left: delivery form and payment */}
            <form onSubmit={handleSubmit} className="order-form span-7">
              <h2 className="t-h3">Thông tin giao hàng</h2>
              <p className="muted">Không cần đăng ký tài khoản.</p>

              {formError && !fieldId && (
                <div ref={errorBox} tabIndex={-1} id="checkout-error" role="alert" className="notice notice--error">
                  {formError}
                </div>
              )}

              <div className="form">
                <div className="field">
                  <label htmlFor="customer-name">Họ và tên người nhận *</label>
                  <input
                    {...fieldProps("customer-name")} maxLength={100}
                    type="text"
                    required
                    autoComplete="name"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Nguyễn Văn A"
                  />
                  {fieldError("customer-name")}
                </div>

                <div className="field">
                  <label htmlFor="customer-phone">Số điện thoại *</label>
                  <input
                    {...fieldProps("customer-phone")} maxLength={20}
                    type="tel"
                    required
                    autoComplete="tel"
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="0905123456"
                  />
                  {fieldError("customer-phone")}
                </div>

                <div className="field field--full">
                  <label htmlFor="delivery-address">Địa chỉ giao hàng *</label>
                  <input
                    {...fieldProps("delivery-address")} maxLength={300}
                    type="text"
                    required
                    autoComplete="street-address"
                    value={deliveryAddress}
                    onChange={(e) => setDeliveryAddress(e.target.value)}
                    placeholder="Số nhà, tên đường, phường/xã, quận/huyện"
                  />
                  {fieldError("delivery-address")}
                </div>

                <div className="field field--full">
                  <label htmlFor="order-note">Ghi chú đơn hàng</label>
                  <textarea
                    id="order-note" maxLength={500}
                    rows={2}
                    value={orderNote}
                    onChange={(e) => setOrderNote(e.target.value)}
                    placeholder="Thời gian mong muốn nhận hàng, ghi chú cho tài xế"
                  />
                </div>
              </div>

              <fieldset className="pay">
                <legend>Phương thức thanh toán</legend>
                <div className="pay__options">
                  <label className="pay__option">
                    <input
                      type="radio"
                      name="paymentMethod"
                      value="cod"
                      checked={paymentMethod === "cod"}
                      onChange={() => setPaymentMethod("cod")}
                    />
                    <span>
                      <strong>Tiền mặt (COD)</strong>
                      <small>Thanh toán trực tiếp khi nhận bánh.</small>
                    </span>
                  </label>

                  <label className="pay__option">
                    <input
                      type="radio"
                      name="paymentMethod"
                      value="bank_transfer"
                      disabled={!bankReady}
                      checked={paymentMethod === "bank_transfer"}
                      onChange={() => setPaymentMethod("bank_transfer")}
                    />
                    <span>
                      <strong>Chuyển khoản</strong>
                      <small>
                        {bankReady ? "Chuyển theo thông tin bên dưới." : "Tạm thời chưa khả dụng."}
                      </small>
                    </span>
                  </label>
                </div>

                {paymentMethod === "bank_transfer" &&
                  settings &&
                  !bankReady && (
                    <p className="facts--box">
                      Quán chưa cập nhật thông tin chuyển khoản.
                    </p>
                  )}
                {paymentMethod === "bank_transfer" && settings && bankReady && (
                  <dl className="facts facts--box">
                    <dt>Ngân hàng</dt>
                    <dd>{settings.bankName}</dd>
                    <dt>Số tài khoản</dt>
                    <dd className="tnum">{settings.bankAccountNumber}</dd>
                    <dt>Chủ tài khoản</dt>
                    <dd>{settings.bankAccountHolder}</dd>
                  </dl>
                )}
              </fieldset>

              <button
                type="submit"
                disabled={submitting}
                className="btn btn--primary btn--full"
              >
                {submitting ? (
                  "Đang xử lý đơn hàng"
                ) : (
                  <>
                    Xác nhận đặt hàng
                    <span className="tnum">· {formatVnd(cartTotal)}</span>
                    <Arrow />
                  </>
                )}
              </button>
            </form>

            {/* Right: cart items and the server-authoritative preview */}
            <aside className="summary span-5">
              <h2>Món đã chọn ({cart.reduce((s, i) => s + i.quantity, 0)})</h2>

              <div className="lines">
                {cart.map((item) => {
                  const lineTotal = calculateItemLineTotal(
                    item.unitPrice,
                    item.selectedOptions.map((o) => o.extraPrice),
                    item.quantity,
                  );
                  return (
                    <div key={item.cartKey} className="line">
                      <SafeImage
                        src={item.imageUrl}
                        alt={item.name}
                        className="line__photo"
                      />
                      <div className="line__body">
                        <div className="line__head">
                          <p>{item.name}</p>
                          <button
                            type="button"
                            className="icon-btn"
                            onClick={() => removeFromCart(item.cartKey)}
                            aria-label={`Xóa ${item.name}`}
                          >
                            <Trash2 aria-hidden="true" />
                          </button>
                        </div>
                        {item.selectedOptions.length > 0 && (
                          <p className="line__note">
                            +
                            {item.selectedOptions.map((o) => o.name).join(", ")}
                          </p>
                        )}
                        {item.itemNote && (
                          <p className="line__note">Ghi chú: {item.itemNote}</p>
                        )}
                        <div className="line__foot">
                          <div className="qty">
                            <button
                              type="button"
                              onClick={() =>
                                updateCartItemQuantity(
                                  item.cartKey,
                                  item.quantity - 1,
                                )
                              }
                              aria-label={`Giảm số lượng ${item.name}`}
                            >
                              <Minus aria-hidden="true" />
                            </button>
                            <span>{item.quantity}</span>
                            <button
                              type="button"
                              onClick={() =>
                                updateCartItemQuantity(
                                  item.cartKey,
                                  item.quantity + 1,
                                )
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

              <dl className="totals">
                <div>
                  <dt>Tạm tính</dt>
                  <dd>{formatVnd(cartSubtotal)}</dd>
                </div>
                <div>
                  <dt>Phí giao hàng</dt>
                  <dd>
                    {cartShippingFee === 0
                      ? "Miễn phí"
                      : formatVnd(cartShippingFee)}
                  </dd>
                </div>
                <div className="totals__sum">
                  <dt>Tổng thanh toán</dt>
                  <dd>{formatVnd(cartTotal)}</dd>
                </div>
              </dl>
            </aside>
          </div>
        )}
      </div>
    </main>
  );
}
