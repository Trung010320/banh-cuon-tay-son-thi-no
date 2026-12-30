import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  User,
} from 'firebase/auth';
import { auth, googleAuthProvider } from '../lib/firebase';
import { calculateItemLineTotal, calculateOrderTotals } from '../lib/commerce';
import { buildCartKey, syncCart } from '../lib/storefront';
import {
  CartItem,
  Category,
  OrderRecord,
  Product,
  StoreSettings,
} from '../types';

interface ProfileInfo {
  id: number;
  uid: string;
  email: string;
  displayName: string;
  role: string;
}

interface StoreContextValue {
  settings: StoreSettings | null;
  categories: Category[];
  products: Product[];
  catalogLoading: boolean;
  catalogError: string | null;
  reloadCatalog: () => Promise<void>;
  cart: CartItem[];
  cartCount: number;
  cartSubtotal: number;
  cartShippingFee: number;
  cartTotal: number;
  qualifiesForFreeShipping: boolean;
  isCartOpen: boolean;
  setIsCartOpen: (open: boolean) => void;
  addToCart: (item: Omit<CartItem, 'cartKey'>, openDrawer?: boolean) => void;
  updateCartItemQuantity: (cartKey: string, quantity: number) => void;
  removeFromCart: (cartKey: string) => void;
  clearCart: () => void;
  /** Reloads the menu and brings the cart in line with it; tells what was taken out and the new total. */
  refreshCart: () => Promise<{ removed: string[]; total: number }>;
  lastPlacedOrder: OrderRecord | null;
  setLastPlacedOrder: (order: OrderRecord | null) => void;
  user: User | null;
  profile: ProfileInfo | null;
  idToken: string | null;
  authLoading: boolean;
  authError: string | null;
  signInWithGoogle: () => Promise<void>;
  signOutUser: () => Promise<void>;
}

const StoreContext = createContext<StoreContextValue | undefined>(undefined);

const CART_STORAGE_KEY = 'bcts_cart_v1';

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [settings, setSettings] = useState<StoreSettings | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [catalogLoading, setCatalogLoading] = useState(true);
  const [catalogError, setCatalogError] = useState<string | null>(null);

  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const raw = sessionStorage.getItem(CART_STORAGE_KEY);
      if (raw) return JSON.parse(raw) as CartItem[];
    } catch {
      // Ignore storage failures
    }
    return [];
  });
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [lastPlacedOrder, setLastPlacedOrder] = useState<OrderRecord | null>(null);

  const [user, setUser] = useState<User | null>(null);
  const [idToken, setIdToken] = useState<string | null>(null);
  const [profile, setProfile] = useState<ProfileInfo | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    try {
      sessionStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // Ignore storage failures
    }
  }, [cart]);

  const reloadCatalog = useCallback(async () => {
    setCatalogLoading(true);
    setCatalogError(null);
    try {
      const res = await fetch('/api/catalog');
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Không thể tải thực đơn.');
      }
      setSettings(data.settings || null);
      setCategories(data.categories || []);
      setProducts(data.products || []);
    } catch (err) {
      setCatalogError(
        err instanceof Error ? err.message : 'Lỗi kết nối máy chủ.',
      );
    } finally {
      setCatalogLoading(false);
    }
  }, []);

  useEffect(() => {
    reloadCatalog();
  }, [reloadCatalog]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      setAuthError(null);
      if (!firebaseUser) {
        setIdToken(null);
        setProfile(null);
        setAuthLoading(false);
        return;
      }

      try {
        const token = await firebaseUser.getIdToken();
        setIdToken(token);
        const res = await fetch('/api/auth/me', {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.ok) {
          const data = await res.json();
          setProfile(data.profile || null);
        } else {
          setProfile(null);
        }
      } catch (err) {
        setAuthError(
          err instanceof Error ? err.message : 'Lỗi xác thực tài khoản.',
        );
      } finally {
        setAuthLoading(false);
      }
    });

    return () => unsubscribe();
  }, []);

  const signInWithGoogle = useCallback(async () => {
    setAuthError(null);
    try {
      const result = await signInWithPopup(auth, googleAuthProvider);
      const token = await result.user.getIdToken();
      setIdToken(token);
      const res = await fetch('/api/auth/me', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setProfile(data.profile || null);
      }
    } catch (err) {
      setAuthError(
        err instanceof Error
          ? err.message
          : 'Không thể đăng nhập bằng Google. Vui lòng thử lại.',
      );
    }
  }, []);

  const signOutUser = useCallback(async () => {
    await signOut(auth);
    setIdToken(null);
    setProfile(null);
  }, []);

  const addToCart = useCallback(
    (incoming: Omit<CartItem, 'cartKey'>, openDrawer = false) => {
      const cartKey = buildCartKey(
        incoming.productId,
        incoming.selectedOptions.map((o) => o.optionId),
        incoming.itemNote,
      );
      setCart((prev) => {
        const idx = prev.findIndex((i) => i.cartKey === cartKey);
        if (idx >= 0) {
          const next = [...prev];
          next[idx] = {
            ...next[idx],
            quantity: Math.min(99, next[idx].quantity + incoming.quantity),
          };
          return next;
        }
        return [...prev, { ...incoming, cartKey }];
      });
      if (openDrawer) {
        setIsCartOpen(true);
      }
    },
    [],
  );

  const updateCartItemQuantity = useCallback((cartKey: string, quantity: number) => {
    setCart((prev) => {
      if (quantity <= 0) {
        return prev.filter((item) => item.cartKey !== cartKey);
      }
      return prev.map((item) =>
        item.cartKey === cartKey
          ? { ...item, quantity: Math.min(99, quantity) }
          : item,
      );
    });
  }, []);

  const removeFromCart = useCallback((cartKey: string) => {
    setCart((prev) => prev.filter((item) => item.cartKey !== cartKey));
  }, []);

  const clearCart = useCallback(() => {
    setCart([]);
  }, []);

  const refreshCart = useCallback(async () => {
    const res = await fetch('/api/catalog', { cache: 'no-store' });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Không thể tải thực đơn.');
    const synced = syncCart(cart, data.products || []);
    setSettings(data.settings || null);
    setCategories(data.categories || []);
    setProducts(data.products || []);
    setCart(synced.cart);
    const totals = calculateOrderTotals(
      synced.cart.map((item) =>
        calculateItemLineTotal(item.unitPrice, item.selectedOptions.map((o) => o.extraPrice), item.quantity),
      ),
      data.settings?.defaultShippingFee ?? 15000,
      data.settings?.freeShippingThreshold ?? 200000,
    );
    return { removed: synced.removed, total: totals.totalAmount };
  }, [cart]);

  const cartSummary = useMemo(() => {
    const lineTotals = cart.map((item) =>
      calculateItemLineTotal(
        item.unitPrice,
        item.selectedOptions.map((o) => o.extraPrice),
        item.quantity,
      ),
    );
    const defaultShipping = settings?.defaultShippingFee ?? 15000;
    const freeThreshold = settings?.freeShippingThreshold ?? 200000;
    const totals = calculateOrderTotals(
      lineTotals,
      defaultShipping,
      freeThreshold,
    );
    const count = cart.reduce((acc, i) => acc + i.quantity, 0);
    return { ...totals, count };
  }, [cart, settings]);

  return (
    <StoreContext.Provider
      value={{
        settings,
        categories,
        products,
        catalogLoading,
        catalogError,
        reloadCatalog,
        cart,
        cartCount: cartSummary.count,
        cartSubtotal: cartSummary.subtotal,
        cartShippingFee: cartSummary.shippingFee,
        cartTotal: cartSummary.totalAmount,
        qualifiesForFreeShipping: cartSummary.qualifiesForFreeShipping,
        isCartOpen,
        setIsCartOpen,
        addToCart,
        updateCartItemQuantity,
        removeFromCart,
        clearCart,
        refreshCart,
        lastPlacedOrder,
        setLastPlacedOrder,
        user,
        profile,
        idToken,
        authLoading,
        authError,
        signInWithGoogle,
        signOutUser,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) {
    throw new Error('useStore must be used inside StoreProvider');
  }
  return ctx;
}
