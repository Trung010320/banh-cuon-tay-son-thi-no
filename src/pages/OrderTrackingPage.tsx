import React, { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useStore } from '../context/StoreContext';
import {
  formatVnd,
  ORDER_STATUS_META,
  OrderStatus,
} from '../lib/commerce';
import { OrderRecord } from '../types';

const PIPELINE_STEPS: OrderStatus[] = [
  'pending',
  'confirmed',
  'preparing',
  'delivering',
  'completed',
];

export function OrderTrackingPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { lastPlacedOrder } = useStore();

  const initialCode =
    searchParams.get('code') || lastPlacedOrder?.orderCode || '';
  const initialLast4 =
    searchParams.get('last4') ||
    (lastPlacedOrder ? lastPlacedOrder.customerPhone.slice(-4) : '');

  const [code, setCode] = useState(initialCode);
  const [last4, setLast4] = useState(initialLast4);
  const [order, setOrder] = useState<OrderRecord | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const performLookup = useCallback(
    async (lookupCode: string, lookupLast4: string) => {
      if (!lookupCode.trim() || !lookupLast4.trim()) return;
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(
          `/api/orders/track?code=${encodeURIComponent(lookupCode.trim())}&last4=${encodeURIComponent(lookupLast4.trim())}`,
        );
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || 'Không tìm thấy đơn hàng.');
        }
        setOrder(data.order);
      } catch (err) {
        setOrder(null);
        setError(
          err instanceof Error ? err.message : 'Lỗi tra cứu đơn hàng.',
        );
      } finally {
        setLoading(false);
      }
    },
    [],
  );

  useEffect(() => {
    if (initialCode && initialLast4) {
      performLookup(initialCode, initialLast4);
    }
  }, [initialCode, initialLast4, performLookup]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSearchParams({ code: code.trim(), last4: last4.trim() });
    performLookup(code, last4);
  };

  const currentStep = order ? ORDER_STATUS_META[order.status]?.step ?? 1 : 0;

  return (
    <main id="top" className="app">
      <div className="wrap">
        <div className="page-head">
          <h1 className="t-h2">Theo dõi đơn hàng</h1>
          <p>
            Nhập mã đơn hàng và 4 số cuối điện thoại để xem đơn đang được chuẩn bị hay đang
            giao.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="track-form">
          <div className="field">
            <label htmlFor="track-code">Mã đơn hàng</label>
            <input
              id="track-code"
              type="text"
              required
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="BCTS-261115-ABCD"
            />
          </div>

          <div className="field">
            <label htmlFor="track-last4">4 số cuối điện thoại</label>
            <input
              id="track-last4"
              type="text"
              inputMode="numeric"
              required
              maxLength={4}
              value={last4}
              onChange={(e) => setLast4(e.target.value.replace(/\D/g, '').slice(0, 4))}
              placeholder="3456"
            />
          </div>

          <button type="submit" disabled={loading} className="btn btn--primary">
            {loading ? 'Đang tìm' : 'Tra cứu đơn'}
          </button>
        </form>

        {error && (
          <div role="alert" className="notice notice--error" style={{ marginTop: 'var(--s-5)' }}>
            {error}
          </div>
        )}

        {order && (
          <div className="track">
            <div className="track__head">
              <div>
                <p>Mã đơn hàng</p>
                <p className="tnum">{order.orderCode}</p>
              </div>
              <div>
                <p>Trạng thái hiện tại</p>
                <p>{ORDER_STATUS_META[order.status]?.label || order.status}</p>
              </div>
            </div>

            {order.status === 'cancelled' ? (
              <div className="notice notice--error">{ORDER_STATUS_META.cancelled.description}</div>
            ) : (
              <ol className="steps">
                {PIPELINE_STEPS.map((key) => {
                  const meta = ORDER_STATUS_META[key];
                  const isDone = currentStep >= meta.step;
                  const isCurrent = order.status === key;
                  return (
                    <li
                      key={key}
                      className={`${isDone ? 'is-done' : ''}${isCurrent ? ' is-current' : ''}`}
                      aria-current={isCurrent ? 'step' : undefined}
                    >
                      <span>0{meta.step}</span>
                      <strong>{meta.label}</strong>
                    </li>
                  );
                })}
              </ol>
            )}

            <div className="track__cols">
              <div>
                <p className="t-label">Người nhận và địa chỉ</p>
                <p>
                  {order.customerName} · <span className="tnum">{order.customerPhone}</span>
                </p>
                <p>{order.deliveryAddress}</p>
              </div>
              <div>
                <p className="t-label">Thanh toán</p>
                <p>
                  {order.paymentMethod === 'bank_transfer'
                    ? 'Chuyển khoản ngân hàng'
                    : 'Thanh toán khi nhận hàng (COD)'}
                </p>
                {order.orderNote && <p>Ghi chú: {order.orderNote}</p>}
              </div>
            </div>

            <div className="dish-page__part">
              <p className="t-label">Chi tiết đơn hàng</p>
              <ul className="items">
                {order.items.map((item) => (
                  <li key={item.id}>
                    <div>
                      <p>
                        {item.quantity}x {item.productNameSnapshot}
                      </p>
                      {item.selectedOptionsJson?.length > 0 && (
                        <small>
                          Thêm: {item.selectedOptionsJson.map((o) => o.name).join(', ')}
                        </small>
                      )}
                      {item.itemNote && <small>Ghi chú: {item.itemNote}</small>}
                    </div>
                    <span className="tnum">{formatVnd(item.lineTotal)}</span>
                  </li>
                ))}
              </ul>
              <dl className="totals" style={{ marginTop: 'var(--s-4)' }}>
                <div>
                  <dt>Tạm tính</dt>
                  <dd>{formatVnd(order.subtotal)}</dd>
                </div>
                <div>
                  <dt>Phí giao hàng</dt>
                  <dd>{order.shippingFee === 0 ? 'Miễn phí' : formatVnd(order.shippingFee)}</dd>
                </div>
                <div className="totals__sum">
                  <dt>Tổng cộng</dt>
                  <dd>{formatVnd(order.totalAmount)}</dd>
                </div>
              </dl>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
