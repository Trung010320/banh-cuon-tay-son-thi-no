export type OrderStatus =
  | 'pending'
  | 'confirmed'
  | 'preparing'
  | 'delivering'
  | 'completed'
  | 'cancelled';

export type PaymentMethod = 'cod' | 'bank_transfer';

export const ORDER_STATUS_META: Record<
  OrderStatus,
  { label: string; step: number; description: string }
> = {
  pending: {
    label: 'Chờ xác nhận',
    step: 1,
    description: 'Đơn hàng đã được gửi tới bếp và đang chờ nhân viên tiếp nhận.',
  },
  confirmed: {
    label: 'Đã xác nhận',
    step: 2,
    description: 'Quán đã xác nhận đơn hàng và thông tin giao nhận.',
  },
  preparing: {
    label: 'Đang chuẩn bị',
    step: 3,
    description: 'Bếp đang cuốn bánh tươi, chuẩn bị rau sống và nước chấm đậu phộng.',
  },
  delivering: {
    label: 'Đang giao hàng',
    step: 4,
    description: 'Tài xế đang trên đường giao đơn hàng tới địa chỉ của bạn.',
  },
  completed: {
    label: 'Đã hoàn thành',
    step: 5,
    description: 'Đơn hàng đã được giao thành công. Chúc bạn ngon miệng!',
  },
  cancelled: {
    label: 'Đã hủy',
    step: 6,
    description: 'Đơn hàng đã bị hủy.',
  },
};

const VALID_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  pending: ['confirmed', 'preparing', 'cancelled'],
  confirmed: ['preparing', 'delivering', 'cancelled'],
  preparing: ['delivering', 'completed', 'cancelled'],
  delivering: ['completed', 'cancelled'],
  completed: [],
  cancelled: [],
};

export function isValidOrderStatusTransition(
  from: OrderStatus,
  to: OrderStatus,
): boolean {
  if (from === to) return true;
  return VALID_TRANSITIONS[from]?.includes(to) ?? false;
}

export function normalizeVietnamesePhone(raw: string): string {
  const cleaned = raw.replace(/[\s.-]/g, '').trim();
  if (cleaned.startsWith('+84')) {
    return '0' + cleaned.slice(3);
  }
  if (cleaned.startsWith('84') && cleaned.length >= 10) {
    return '0' + cleaned.slice(2);
  }
  return cleaned;
}

export function isValidVietnamesePhone(raw: string): boolean {
  const normalized = normalizeVietnamesePhone(raw);
  return /^0(3|5|7|8|9)\d{8}$/.test(normalized);
}

export function calculateItemLineTotal(
  basePrice: number,
  optionExtraPrices: number[],
  quantity: number,
): number {
  if (!Number.isInteger(quantity) || quantity < 1) {
    throw new Error('Số lượng sản phẩm phải là số nguyên lớn hơn 0.');
  }
  if (basePrice < 0) {
    throw new Error('Đơn giá sản phẩm không hợp lệ.');
  }
  const optionsSum = optionExtraPrices.reduce((sum, p) => {
    if (p < 0) throw new Error('Giá tùy chọn không hợp lệ.');
    return sum + p;
  }, 0);
  return (basePrice + optionsSum) * quantity;
}

export function calculateOrderTotals(
  lineTotals: number[],
  defaultShippingFee: number,
  freeShippingThreshold: number,
): {
  subtotal: number;
  shippingFee: number;
  totalAmount: number;
  qualifiesForFreeShipping: boolean;
} {
  const subtotal = lineTotals.reduce((acc, v) => acc + v, 0);
  const qualifiesForFreeShipping =
    freeShippingThreshold > 0 && subtotal >= freeShippingThreshold;
  const shippingFee =
    subtotal === 0 || qualifiesForFreeShipping ? 0 : Math.max(0, defaultShippingFee);
  return {
    subtotal,
    shippingFee,
    totalAmount: subtotal + shippingFee,
    qualifiesForFreeShipping,
  };
}

export function formatVnd(amount: number): string {
  return `${Math.round(amount).toLocaleString('vi-VN')} đ`;
}

export function generateOrderCode(date: Date = new Date(), suffix?: string): string {
  const yy = String(date.getFullYear()).slice(-2);
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  const codePart =
    suffix ||
    Math.random()
      .toString(36)
      .substring(2, 6)
      .toUpperCase();
  return `BCTS-${yy}${mm}${dd}-${codePart}`;
}

export function slugifyVietnamese(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export interface OrderSummaryForStats {
  status: string;
  totalAmount: number;
  createdAt: Date | string;
}

export function aggregateRevenueByPeriod(
  ordersList: OrderSummaryForStats[],
  now: Date = new Date(),
): {
  todayRevenue: number;
  weekRevenue: number;
  monthRevenue: number;
  totalOrders: number;
  pendingCount: number;
  completedCount: number;
  cancelledCount: number;
} {
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const dayOfWeek = now.getDay(); // 0=Sun..6=Sat
  const diffToMonday = dayOfWeek === 0 ? 6 : dayOfWeek - 1;
  const startOfWeek = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() - diffToMonday,
  );
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

  let todayRevenue = 0;
  let weekRevenue = 0;
  let monthRevenue = 0;
  let pendingCount = 0;
  let completedCount = 0;
  let cancelledCount = 0;

  for (const order of ordersList) {
    if (order.status === 'pending') pendingCount += 1;
    if (order.status === 'completed') completedCount += 1;
    if (order.status === 'cancelled') cancelledCount += 1;

    if (order.status === 'cancelled') continue;

    const created =
      order.createdAt instanceof Date ? order.createdAt : new Date(order.createdAt);

    if (created >= startOfToday) {
      todayRevenue += order.totalAmount;
    }
    if (created >= startOfWeek) {
      weekRevenue += order.totalAmount;
    }
    if (created >= startOfMonth) {
      monthRevenue += order.totalAmount;
    }
  }

  return {
    todayRevenue,
    weekRevenue,
    monthRevenue,
    totalOrders: ordersList.length,
    pendingCount,
    completedCount,
    cancelledCount,
  };
}
