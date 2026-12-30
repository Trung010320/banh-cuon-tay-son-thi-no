import type { TrackedOrder, OrderRecord, StoreSettings } from '../types/index.ts';
import { filled } from './settings.ts';

/** A problem with the order itself: its message is safe to show to the customer. */
export class OrderInputError extends Error {
  readonly status: number;
  readonly code?: string;

  constructor(message: string, status = 400, code?: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

/** The order no longer matches the menu (price, fee or availability): the customer has to confirm again. */
export const CART_CHANGED = 'CART_CHANGED';

export function cartChanged(message: string): OrderInputError {
  return new OrderInputError(message, 409, CART_CHANGED);
}

/** Bank transfer is offered only when the customer would know exactly where to send the money. */
export function bankTransferReady(
  settings?: Pick<StoreSettings, 'bankName' | 'bankAccountNumber' | 'bankAccountHolder'> | null,
): boolean {
  return Boolean(
    filled(settings?.bankName) &&
      filled(settings?.bankAccountNumber) &&
      filled(settings?.bankAccountHolder),
  );
}

export function maskName(name: string): string {
  const words = name.trim().split(/\s+/);
  const last = words[words.length - 1] || '';
  return words.length > 1 ? `••• ${last}` : `${[...last][0] ?? ''}•••`;
}

export function maskPhone(phone: string): string {
  return `••• ••• ${phone.slice(-4)}`;
}

/** Keeps the ward and district (at most the last two parts), never the house or the street. */
export function maskAddress(address: string): string {
  const parts = address.split(',').map((p) => p.trim()).filter(Boolean);
  if (parts.length < 2) return 'Địa chỉ đã được ẩn';
  return ['•••', ...parts.slice(parts.length > 2 ? -2 : -1)].join(', ');
}

type StoredOrder = Omit<OrderRecord, 'createdAt' | 'updatedAt' | 'status' | 'paymentMethod'> & {
  createdAt: Date | string;
  status: string;
  paymentMethod: string;
};

/** What the public lookup may return: the order's progress, with the customer's contact details masked. */
export function toTrackedOrder(order: StoredOrder): TrackedOrder {
  return {
    orderCode: order.orderCode,
    status: order.status as TrackedOrder['status'],
    paymentMethod: order.paymentMethod as TrackedOrder['paymentMethod'],
    customerName: maskName(order.customerName),
    customerPhone: maskPhone(order.customerPhone),
    deliveryAddress: maskAddress(order.deliveryAddress),
    subtotal: order.subtotal,
    shippingFee: order.shippingFee,
    totalAmount: order.totalAmount,
    items: order.items.map((item) => ({
      id: item.id,
      productNameSnapshot: item.productNameSnapshot,
      quantity: item.quantity,
      selectedOptionsJson: item.selectedOptionsJson,
      itemNote: item.itemNote,
      lineTotal: item.lineTotal,
    })),
  };
}

/**
 * Runs the work for a key once: a repeat of the same request (a lost connection, a second tap) gets the
 * first result back instead of a second order. A failure is forgotten, so it can be retried. The memory is
 * this server process only.
 */
export class RequestReplay<T> {
  private readonly runs = new Map<string, { result: Promise<T>; expiresAt: number }>();
  private readonly ttlMs: number;

  constructor(ttlMs: number) {
    this.ttlMs = ttlMs;
  }

  get(key: string, now: number = Date.now()): Promise<T> | undefined {
    const run = this.runs.get(key);
    return run && run.expiresAt > now ? run.result : undefined;
  }

  run(key: string, work: () => Promise<T>, now: number = Date.now()): Promise<T> {
    const known = this.get(key, now);
    if (known) return known;
    for (const [k, run] of this.runs) if (run.expiresAt <= now) this.runs.delete(k);
    const result = work();
    this.runs.set(key, { result, expiresAt: now + this.ttlMs });
    result.catch(() => {
      if (this.runs.get(key)?.result === result) this.runs.delete(key);
    });
    return result;
  }
}
