import { OrderStatus, PaymentMethod } from '../lib/commerce';

export interface StoreSettings {
  id: number;
  brandName: string;
  tagline: string;
  heroTitle: string;
  heroSubtitle: string;
  address: string;
  hotline: string;
  zaloUrl: string;
  facebookUrl: string;
  googleMapsUrl: string;
  bankName: string;
  bankAccountNumber: string;
  bankAccountHolder: string;
  defaultShippingFee: number;
  freeShippingThreshold: number;
}

export interface Category {
  id: number;
  name: string;
  slug: string;
  description: string;
  sortOrder: number;
  isActive: boolean;
}

export interface ProductOption {
  id: number;
  productId: number;
  groupName: string;
  name: string;
  extraPrice: number;
  isRequired: boolean;
  isAvailable: boolean;
}

export interface Product {
  id: number;
  categoryId: number;
  name: string;
  slug: string;
  description: string;
  ingredients: string;
  price: number;
  imageUrl: string;
  isFeatured: boolean;
  isBestSeller: boolean;
  isAvailable: boolean;
  isSample: boolean;
  sortOrder: number;
  options: ProductOption[];
  category?: Category | null;
}

export interface CartItem {
  cartKey: string;
  productId: number;
  slug: string;
  name: string;
  imageUrl: string;
  unitPrice: number;
  quantity: number;
  selectedOptions: Array<{
    optionId: number;
    groupName: string;
    name: string;
    extraPrice: number;
  }>;
  itemNote: string;
}

export interface OrderItemRecord {
  id: number;
  orderId: number;
  productId: number;
  productNameSnapshot: string;
  unitPriceSnapshot: number;
  quantity: number;
  selectedOptionsJson: Array<{
    optionId: number;
    groupName: string;
    name: string;
    extraPrice: number;
  }>;
  itemNote: string;
  lineTotal: number;
}

export interface OrderRecord {
  id: number;
  orderCode: string;
  customerId: number;
  customerName: string;
  customerPhone: string;
  deliveryAddress: string;
  orderNote: string;
  paymentMethod: PaymentMethod;
  status: OrderStatus;
  subtotal: number;
  shippingFee: number;
  totalAmount: number;
  branchId: string;
  createdAt: string;
  updatedAt: string;
  items: OrderItemRecord[];
}

/** The public order lookup: progress and items, the customer's contact details masked by the server. */
export type TrackedOrder = Pick<
  OrderRecord,
  | 'orderCode' | 'status' | 'paymentMethod' | 'customerName' | 'customerPhone' | 'deliveryAddress'
  | 'subtotal' | 'shippingFee' | 'totalAmount'
> & {
  items: Array<
    Pick<
      OrderItemRecord,
      'id' | 'productNameSnapshot' | 'quantity' | 'selectedOptionsJson' | 'itemNote' | 'lineTotal'
    >
  >;
};

export interface CustomerSummary {
  id: number;
  fullName: string;
  phone: string;
  defaultAddress: string;
  createdAt: string;
  orderCount: number;
  totalSpent: number;
  lastOrderAt: string | null;
}
