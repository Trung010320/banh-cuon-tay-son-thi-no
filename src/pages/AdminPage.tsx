import React, { useCallback, useEffect, useState } from 'react';
import {
  BarChart3,
  Edit3,
  FolderTree,
  LogIn,
  LogOut,
  Package,
  Plus,
  Settings,
  ShoppingBag,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import {
  formatVnd,
  isValidOrderStatusTransition,
  ORDER_STATUS_META,
  OrderStatus,
} from '../lib/commerce';
import { PRESET_IMAGE_OPTIONS } from '../lib/images';
import {
  Category,
  CustomerSummary,
  OrderRecord,
  Product,
  StoreSettings,
} from '../types';

type AdminTab =
  | 'dashboard'
  | 'orders'
  | 'products'
  | 'categories'
  | 'customers'
  | 'settings';

interface DashboardData {
  stats: {
    todayRevenue: number;
    weekRevenue: number;
    monthRevenue: number;
    totalOrders: number;
    pendingCount: number;
    completedCount: number;
    cancelledCount: number;
  };
  topProducts: Array<{ name: string; quantity: number; revenue: number }>;
  recentOrders: OrderRecord[];
}

interface ProductFormState {
  id?: number;
  categoryId: number;
  name: string;
  description: string;
  ingredients: string;
  price: number;
  imageUrl: string;
  isFeatured: boolean;
  isBestSeller: boolean;
  isAvailable: boolean;
  sortOrder: number;
  options: Array<{ groupName: string; name: string; extraPrice: number }>;
}

const ALL_STATUSES: OrderStatus[] = [
  'pending',
  'confirmed',
  'preparing',
  'delivering',
  'completed',
  'cancelled',
];

export function AdminPage() {
  const {
    user,
    profile,
    idToken,
    authLoading,
    authError,
    signInWithGoogle,
    signOutUser,
    reloadCatalog,
  } = useStore();

  const [activeTab, setActiveTab] = useState<AdminTab>('dashboard');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [dashboard, setDashboard] = useState<DashboardData | null>(null);
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [orderFilter, setOrderFilter] = useState<string>('all');
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [customers, setCustomers] = useState<CustomerSummary[]>([]);
  const [settingsForm, setSettingsForm] = useState<StoreSettings | null>(null);

  // Modals / Forms
  const [productModalOpen, setProductModalOpen] = useState(false);
  const [productForm, setProductForm] = useState<ProductFormState>({
    categoryId: 1,
    name: '',
    description: '',
    ingredients: '',
    price: 45000,
    imageUrl: PRESET_IMAGE_OPTIONS[0].value,
    isFeatured: false,
    isBestSeller: false,
    isAvailable: true,
    sortOrder: 0,
    options: [],
  });

  const [newCategoryName, setNewCategoryName] = useState('');
  const [newCategoryDesc, setNewCategoryDesc] = useState('');
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);

  const isAuthorized =
    profile?.role === 'admin' || profile?.role === 'staff';

  const authFetch = useCallback(
    async (url: string, options: RequestInit = {}) => {
      if (!idToken) throw new Error('Chưa có phiên đăng nhập.');
      const res = await fetch(url, {
        ...options,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
          ...(options.headers || {}),
        },
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Yêu cầu quản trị thất bại.');
      }
      return data;
    },
    [idToken],
  );

  const loadTabData = useCallback(
    async (tab: AdminTab) => {
      if (!idToken || !isAuthorized) return;
      setLoading(true);
      setError(null);
      try {
        if (tab === 'dashboard') {
          const data = await authFetch('/api/admin/dashboard');
          setDashboard(data);
        } else if (tab === 'orders') {
          const data = await authFetch(
            `/api/admin/orders?status=${encodeURIComponent(orderFilter)}`,
          );
          setOrders(data.orders || []);
        } else if (tab === 'products') {
          const [prodData, catData] = await Promise.all([
            authFetch('/api/admin/products'),
            authFetch('/api/admin/categories'),
          ]);
          setProducts(prodData.products || []);
          setCategories(catData.categories || []);
        } else if (tab === 'categories') {
          const catData = await authFetch('/api/admin/categories');
          setCategories(catData.categories || []);
        } else if (tab === 'customers') {
          const custData = await authFetch('/api/admin/customers');
          setCustomers(custData.customers || []);
        } else if (tab === 'settings') {
          const sData = await authFetch('/api/admin/settings');
          setSettingsForm(sData.settings || null);
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Lỗi tải dữ liệu quản trị.');
      } finally {
        setLoading(false);
      }
    },
    [idToken, isAuthorized, authFetch, orderFilter],
  );

  useEffect(() => {
    if (isAuthorized && idToken) {
      loadTabData(activeTab);
    }
  }, [activeTab, isAuthorized, idToken, loadTabData]);

  const showSuccessNotice = (msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice(null), 4000);
  };

  const handleStatusChange = async (orderId: number, status: OrderStatus) => {
    setError(null);
    try {
      await authFetch(`/api/admin/orders/${orderId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      showSuccessNotice(
        `Đã cập nhật trạng thái đơn hàng thành "${ORDER_STATUS_META[status].label}".`,
      );
      loadTabData('orders');
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Không thể cập nhật trạng thái.',
      );
    }
  };

  const openCreateProductModal = () => {
    setProductForm({
      categoryId: categories[0]?.id ?? 1,
      name: '',
      description: '',
      ingredients: '',
      price: 45000,
      imageUrl: PRESET_IMAGE_OPTIONS[0].value,
      isFeatured: false,
      isBestSeller: false,
      isAvailable: true,
      sortOrder: products.length + 1,
      options: [],
    });
    setProductModalOpen(true);
  };

  const openEditProductModal = (p: Product) => {
    setProductForm({
      id: p.id,
      categoryId: p.categoryId,
      name: p.name,
      description: p.description,
      ingredients: p.ingredients,
      price: p.price,
      imageUrl: p.imageUrl || PRESET_IMAGE_OPTIONS[0].value,
      isFeatured: p.isFeatured,
      isBestSeller: p.isBestSeller,
      isAvailable: p.isAvailable,
      sortOrder: p.sortOrder,
      options: (p.options || []).map((o) => ({
        groupName: o.groupName,
        name: o.name,
        extraPrice: o.extraPrice,
      })),
    });
    setProductModalOpen(true);
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      if (productForm.id) {
        await authFetch(`/api/admin/products/${productForm.id}`, {
          method: 'PUT',
          body: JSON.stringify(productForm),
        });
        showSuccessNotice('Đã cập nhật món ăn thành công.');
      } else {
        await authFetch('/api/admin/products', {
          method: 'POST',
          body: JSON.stringify(productForm),
        });
        showSuccessNotice('Đã thêm món ăn mới vào thực đơn.');
      }
      setProductModalOpen(false);
      await Promise.all([loadTabData('products'), reloadCatalog()]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể lưu món ăn.');
    }
  };

  const handleDeleteProduct = async (product: Product) => {
    setError(null);
    try {
      const res = await authFetch(`/api/admin/products/${product.id}`, {
        method: 'DELETE',
      });
      showSuccessNotice(
        res.softDeleted
          ? `Món "${product.name}" đã chuyển sang trạng thái tạm ngưng bán (vì đã có trong đơn hàng cũ).`
          : `Đã xóa món "${product.name}".`,
      );
      await Promise.all([loadTabData('products'), reloadCatalog()]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể xóa món.');
    }
  };

  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      if (editingCategory) {
        await authFetch(`/api/admin/categories/${editingCategory.id}`, {
          method: 'PUT',
          body: JSON.stringify({
            name: editingCategory.name,
            description: editingCategory.description,
            sortOrder: editingCategory.sortOrder,
            isActive: editingCategory.isActive,
          }),
        });
        setEditingCategory(null);
        showSuccessNotice('Đã cập nhật danh mục.');
      } else {
        await authFetch('/api/admin/categories', {
          method: 'POST',
          body: JSON.stringify({
            name: newCategoryName,
            description: newCategoryDesc,
            sortOrder: categories.length + 1,
            isActive: true,
          }),
        });
        setNewCategoryName('');
        setNewCategoryDesc('');
        showSuccessNotice('Đã tạo danh mục mới.');
      }
      await Promise.all([loadTabData('categories'), reloadCatalog()]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể lưu danh mục.');
    }
  };

  const handleDeleteCategory = async (id: number) => {
    setError(null);
    try {
      await authFetch(`/api/admin/categories/${id}`, { method: 'DELETE' });
      showSuccessNotice('Đã xóa danh mục.');
      await Promise.all([loadTabData('categories'), reloadCatalog()]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể xóa danh mục.');
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settingsForm) return;
    setError(null);
    try {
      await authFetch('/api/admin/settings', {
        method: 'PUT',
        body: JSON.stringify(settingsForm),
      });
      showSuccessNotice('Đã lưu cấu hình thương hiệu và đồng bộ lên trang bán hàng.');
      await reloadCatalog();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể lưu cấu hình.');
    }
  };

  if (authLoading) {
    return (
      <main className="max-w-3xl mx-auto px-4 py-16 text-center text-sm text-[#525B54]">
        Đang kiểm tra phiên đăng nhập quản trị...
      </main>
    );
  }

  if (!user) {
    return (
      <main className="max-w-md mx-auto px-4 py-16">
        <div className="bg-white border border-[#E2E8E4] rounded-2xl p-8 text-center">
          <h1 className="text-2xl font-bold text-[#181C19]">
            Đăng nhập Trang Quản Trị
          </h1>
          <p className="mt-2 text-sm text-[#525B54] leading-relaxed">
            Sử dụng tài khoản Google của chủ cửa hàng để quản lý đơn hàng, thực
            đơn, doanh thu và cấu hình thương hiệu.
          </p>
          {authError && (
            <p className="mt-4 p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
              {authError}
            </p>
          )}
          <button
            type="button"
            onClick={signInWithGoogle}
            className="mt-6 w-full h-11 px-5 rounded-xl bg-[#2D6A4F] hover:bg-[#1B4332] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <LogIn className="w-4 h-4" />
            <span>Đăng nhập với Google</span>
          </button>
        </div>
      </main>
    );
  }

  if (!isAuthorized) {
    return (
      <main className="max-w-md mx-auto px-4 py-16">
        <div className="bg-white border border-[#E2E8E4] rounded-2xl p-8 text-center">
          <h1 className="text-xl font-bold text-[#181C19]">
            Chưa có quyền quản trị
          </h1>
          <p className="mt-2 text-sm text-[#525B54]">
            Tài khoản <strong className="text-[#181C19]">{user.email}</strong> hiện
            đang ở quyền khách hàng nên không thể truy cập khu vực quản trị.
          </p>
          <button
            type="button"
            onClick={signOutUser}
            className="mt-6 px-5 py-2.5 rounded-xl border border-[#E2E8E4] text-sm font-medium text-[#181C19] hover:bg-[#F1F5F2] inline-flex items-center gap-2 cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>Đăng xuất</span>
          </button>
        </div>
      </main>
    );
  }

  const navTabs: Array<{
    id: AdminTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { id: 'dashboard', label: 'Doanh thu & Tổng quan', icon: BarChart3 },
    { id: 'orders', label: 'Quản lý Đơn hàng', icon: ShoppingBag },
    { id: 'products', label: 'Sản phẩm & Giá bán', icon: Package },
    { id: 'categories', label: 'Danh mục', icon: FolderTree },
    { id: 'customers', label: 'Khách hàng', icon: Users },
    { id: 'settings', label: 'Cấu hình Thương hiệu', icon: Settings },
  ];

  return (
    <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
      <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-[#E2E8E4]">
        <div>
          <p className="text-xs text-[#525B54]">
            Quản trị viên · {profile?.email}
          </p>
          <h1 className="text-2xl font-bold text-[#181C19] tracking-tight">
            Bảng điều khiển cửa hàng
          </h1>
        </div>

        <button
          type="button"
          onClick={signOutUser}
          className="px-4 py-2 rounded-xl border border-[#E2E8E4] bg-white hover:bg-[#F1F5F2] text-xs font-medium text-[#181C19] inline-flex items-center gap-2 cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>Đăng xuất</span>
        </button>
      </div>

      <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Sidebar Navigation (240px equivalent on desktop) */}
        <aside className="lg:col-span-3 flex lg:flex-col gap-1.5 overflow-x-auto pb-2 lg:pb-0">
          {navTabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-medium whitespace-nowrap shrink-0 text-left transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#2D6A4F] text-white'
                    : 'text-[#525B54] hover:bg-[#F1F5F2] hover:text-[#181C19]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </aside>

        {/* Main Workspace */}
        <section className="lg:col-span-9 space-y-5">
          {notice && (
            <div className="p-3.5 rounded-xl bg-[#F1F5F2] border border-[#2D6A4F]/40 text-sm text-[#1B4332]">
              {notice}
            </div>
          )}
          {error && (
            <div
              role="alert"
              className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700"
            >
              {error}
            </div>
          )}

          {loading && (
            <div className="p-8 rounded-xl border border-[#E2E8E4] bg-white text-sm text-[#525B54]">
              Đang tải dữ liệu...
            </div>
          )}

          {/* TAB 1: DASHBOARD */}
          {!loading && activeTab === 'dashboard' && dashboard && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="bg-white border border-[#E2E8E4] rounded-xl p-5">
                  <p className="text-xs text-[#525B54]">Doanh thu hôm nay</p>
                  <p className="mt-2 font-mono tabular-nums text-2xl font-bold text-[#2D6A4F]">
                    {formatVnd(dashboard.stats.todayRevenue)}
                  </p>
                </div>
                <div className="bg-white border border-[#E2E8E4] rounded-xl p-5">
                  <p className="text-xs text-[#525B54]">Doanh thu tuần này</p>
                  <p className="mt-2 font-mono tabular-nums text-2xl font-bold text-[#181C19]">
                    {formatVnd(dashboard.stats.weekRevenue)}
                  </p>
                </div>
                <div className="bg-white border border-[#E2E8E4] rounded-xl p-5">
                  <p className="text-xs text-[#525B54]">Doanh thu tháng này</p>
                  <p className="mt-2 font-mono tabular-nums text-2xl font-bold text-[#181C19]">
                    {formatVnd(dashboard.stats.monthRevenue)}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <div className="bg-[#FAFBF9] border border-[#E2E8E4] rounded-xl p-4">
                  <p className="text-xs text-[#525B54]">Tổng đơn hàng</p>
                  <p className="mt-1 font-mono tabular-nums text-xl font-bold">
                    {dashboard.stats.totalOrders}
                  </p>
                </div>
                <div className="bg-[#FAFBF9] border border-[#E2E8E4] rounded-xl p-4">
                  <p className="text-xs text-[#525B54]">Chờ xác nhận</p>
                  <p className="mt-1 font-mono tabular-nums text-xl font-bold text-amber-700">
                    {dashboard.stats.pendingCount}
                  </p>
                </div>
                <div className="bg-[#FAFBF9] border border-[#E2E8E4] rounded-xl p-4">
                  <p className="text-xs text-[#525B54]">Đã hoàn thành</p>
                  <p className="mt-1 font-mono tabular-nums text-xl font-bold text-[#2D6A4F]">
                    {dashboard.stats.completedCount}
                  </p>
                </div>
                <div className="bg-[#FAFBF9] border border-[#E2E8E4] rounded-xl p-4">
                  <p className="text-xs text-[#525B54]">Đã hủy</p>
                  <p className="mt-1 font-mono tabular-nums text-xl font-bold text-red-600">
                    {dashboard.stats.cancelledCount}
                  </p>
                </div>
              </div>

              <div className="bg-white border border-[#E2E8E4] rounded-xl overflow-hidden">
                <div className="px-5 py-4 border-b border-[#E2E8E4]">
                  <h2 className="text-base font-bold text-[#181C19]">
                    Món bán chạy
                  </h2>
                </div>
                {dashboard.topProducts.length === 0 ? (
                  <p className="p-5 text-sm text-[#525B54]">
                    Chưa có dữ liệu bán hàng.
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead className="bg-[#FAFBF9] text-xs text-[#525B54]">
                        <tr>
                          <th className="text-left px-5 py-3 font-medium">Tên món</th>
                          <th className="text-right px-5 py-3 font-medium">Số lượng</th>
                          <th className="text-right px-5 py-3 font-medium">Doanh thu</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#E2E8E4]">
                        {dashboard.topProducts.map((tp) => (
                          <tr key={tp.name}>
                            <td className="px-5 py-3 font-medium text-[#181C19]">
                              {tp.name}
                            </td>
                            <td className="px-5 py-3 text-right font-mono tabular-nums">
                              {tp.quantity}
                            </td>
                            <td className="px-5 py-3 text-right font-mono tabular-nums font-semibold">
                              {formatVnd(tp.revenue)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 2: ORDERS */}
          {!loading && activeTab === 'orders' && (
            <div className="space-y-4">
              <div className="flex items-center gap-1.5 p-1 bg-[#F1F5F2] rounded-xl overflow-x-auto">
                <button
                  type="button"
                  onClick={() => setOrderFilter('all')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap cursor-pointer ${
                    orderFilter === 'all' ? 'bg-white text-[#181C19]' : 'text-[#525B54]'
                  }`}
                >
                  Tất cả
                </button>
                {ALL_STATUSES.map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setOrderFilter(st)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap cursor-pointer ${
                      orderFilter === st ? 'bg-white text-[#181C19]' : 'text-[#525B54]'
                    }`}
                  >
                    {ORDER_STATUS_META[st].label}
                  </button>
                ))}
              </div>

              {orders.length === 0 ? (
                <div className="bg-white border border-[#E2E8E4] rounded-xl p-10 text-center text-sm text-[#525B54]">
                  Chưa có đơn hàng nào ở trạng thái này.
                </div>
              ) : (
                <div className="space-y-4">
                  {orders.map((ord) => (
                    <div
                      key={ord.id}
                      className="bg-white border border-[#E2E8E4] rounded-xl p-5 space-y-3"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#E2E8E4]">
                        <div>
                          <span className="font-mono tabular-nums font-bold text-[#181C19]">
                            {ord.orderCode}
                          </span>
                          <span className="mx-2 text-[#525B54]">·</span>
                          <span className="text-xs text-[#525B54]">
                            {new Date(ord.createdAt).toLocaleString('vi-VN')}
                          </span>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="text-xs font-semibold text-[#2D6A4F]">
                            {ORDER_STATUS_META[ord.status]?.label}
                          </span>
                          <span className="font-mono tabular-nums text-sm font-bold">
                            {formatVnd(ord.totalAmount)}
                          </span>
                        </div>
                      </div>

                      <div className="text-xs text-[#525B54] space-y-1">
                        <p>
                          Khách:{' '}
                          <strong className="text-[#181C19]">{ord.customerName}</strong>{' '}
                          · <span className="font-mono tabular-nums">{ord.customerPhone}</span>
                        </p>
                        <p>Địa chỉ: {ord.deliveryAddress}</p>
                        {ord.orderNote && <p>Ghi chú đơn: {ord.orderNote}</p>}
                      </div>

                      <div className="bg-[#FAFBF9] border border-[#E2E8E4] rounded-lg p-3 space-y-1.5 text-xs">
                        {ord.items.map((it) => (
                          <div key={it.id} className="flex justify-between gap-3">
                            <span>
                              {it.quantity}x {it.productNameSnapshot}
                              {it.selectedOptionsJson?.length > 0
                                ? ` (+${it.selectedOptionsJson.map((o) => o.name).join(', ')})`
                                : ''}
                              {it.itemNote ? ` [${it.itemNote}]` : ''}
                            </span>
                            <span className="font-mono tabular-nums shrink-0">
                              {formatVnd(it.lineTotal)}
                            </span>
                          </div>
                        ))}
                      </div>

                      <div className="flex flex-wrap gap-2 pt-1">
                        {ALL_STATUSES.filter(
                          (target) =>
                            target !== ord.status &&
                            isValidOrderStatusTransition(ord.status, target),
                        ).map((target) => (
                          <button
                            key={target}
                            type="button"
                            onClick={() => handleStatusChange(ord.id, target)}
                            className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer border ${
                              target === 'cancelled'
                                ? 'border-red-200 text-red-700 hover:bg-red-50'
                                : 'border-[#2D6A4F] text-[#2D6A4F] hover:bg-[#F1F5F2]'
                            }`}
                          >
                            Chuyển: {ORDER_STATUS_META[target].label}
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 3: PRODUCTS */}
          {!loading && activeTab === 'products' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-[#181C19]">
                  Danh sách sản phẩm & giá bán ({products.length})
                </h2>
                <button
                  type="button"
                  onClick={openCreateProductModal}
                  className="px-4 py-2 rounded-xl bg-[#2D6A4F] hover:bg-[#1B4332] text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Thêm món mới</span>
                </button>
              </div>

              <div className="bg-white border border-[#E2E8E4] rounded-xl overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-[#FAFBF9] text-xs text-[#525B54] border-b border-[#E2E8E4]">
                    <tr>
                      <th className="text-left px-4 py-3 font-medium">Món ăn</th>
                      <th className="text-right px-4 py-3 font-medium">Giá bán</th>
                      <th className="text-left px-4 py-3 font-medium">Trạng thái</th>
                      <th className="text-right px-4 py-3 font-medium">Thao tác</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2E8E4]">
                    {products.map((p) => (
                      <tr key={p.id}>
                        <td className="px-4 py-3">
                          <p className="font-semibold text-[#181C19]">{p.name}</p>
                          <p className="text-xs text-[#525B54]">
                            {categories.find((c) => c.id === p.categoryId)?.name} ·{' '}
                            {p.options?.length || 0} topping
                            {p.isSample ? ' · Món mẫu' : ''}
                          </p>
                        </td>
                        <td className="px-4 py-3 text-right font-mono tabular-nums font-semibold">
                          {formatVnd(p.price)}
                        </td>
                        <td className="px-4 py-3 text-xs">
                          <span
                            className={
                              p.isAvailable
                                ? 'text-[#2D6A4F] font-medium'
                                : 'text-[#525B54]'
                            }
                          >
                            {p.isAvailable ? 'Đang bán' : 'Tạm ngưng'}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right whitespace-nowrap space-x-2">
                          <button
                            type="button"
                            onClick={() => openEditProductModal(p)}
                            aria-label={`Sửa ${p.name}`}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#E2E8E4] text-xs hover:bg-[#F1F5F2] cursor-pointer"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                            <span>Sửa</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteProduct(p)}
                            aria-label={`Xóa ${p.name}`}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-red-200 text-xs text-red-700 hover:bg-red-50 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Xóa</span>
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 4: CATEGORIES */}
          {!loading && activeTab === 'categories' && (
            <div className="space-y-5">
              <form
                onSubmit={handleSaveCategory}
                className="bg-white border border-[#E2E8E4] rounded-xl p-5 space-y-3"
              >
                <h2 className="text-sm font-bold text-[#181C19]">
                  {editingCategory ? 'Chỉnh sửa danh mục' : 'Thêm danh mục mới'}
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    required
                    value={editingCategory ? editingCategory.name : newCategoryName}
                    onChange={(e) =>
                      editingCategory
                        ? setEditingCategory({
                            ...editingCategory,
                            name: e.target.value,
                          })
                        : setNewCategoryName(e.target.value)
                    }
                    placeholder="Tên danh mục..."
                    className="h-10 px-3 rounded-lg border border-[#E2E8E4] bg-[#FAFBF9] text-sm"
                  />
                  <input
                    type="text"
                    value={
                      editingCategory
                        ? editingCategory.description
                        : newCategoryDesc
                    }
                    onChange={(e) =>
                      editingCategory
                        ? setEditingCategory({
                            ...editingCategory,
                            description: e.target.value,
                          })
                        : setNewCategoryDesc(e.target.value)
                    }
                    placeholder="Mô tả ngắn..."
                    className="h-10 px-3 rounded-lg border border-[#E2E8E4] bg-[#FAFBF9] text-sm"
                  />
                </div>
                <div className="flex gap-2">
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-lg bg-[#2D6A4F] text-white text-xs font-semibold cursor-pointer"
                  >
                    {editingCategory ? 'Cập nhật danh mục' : 'Thêm danh mục'}
                  </button>
                  {editingCategory && (
                    <button
                      type="button"
                      onClick={() => setEditingCategory(null)}
                      className="px-4 py-2 rounded-lg border border-[#E2E8E4] text-xs cursor-pointer"
                    >
                      Hủy
                    </button>
                  )}
                </div>
              </form>

              <div className="bg-white border border-[#E2E8E4] rounded-xl divide-y divide-[#E2E8E4]">
                {categories.map((cat) => (
                  <div
                    key={cat.id}
                    className="p-4 flex items-center justify-between gap-4"
                  >
                    <div>
                      <p className="font-semibold text-sm text-[#181C19]">
                        {cat.name}
                      </p>
                      <p className="text-xs text-[#525B54]">{cat.description}</p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => setEditingCategory(cat)}
                        className="px-3 py-1.5 rounded-lg border border-[#E2E8E4] text-xs cursor-pointer"
                      >
                        Sửa
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteCategory(cat.id)}
                        className="px-3 py-1.5 rounded-lg border border-red-200 text-xs text-red-700 cursor-pointer"
                      >
                        Xóa
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 5: CUSTOMERS */}
          {!loading && activeTab === 'customers' && (
            <div className="bg-white border border-[#E2E8E4] rounded-xl overflow-x-auto">
              <div className="px-5 py-4 border-b border-[#E2E8E4]">
                <h2 className="text-base font-bold text-[#181C19]">
                  Khách hàng đã đặt món ({customers.length})
                </h2>
              </div>
              {customers.length === 0 ? (
                <p className="p-6 text-sm text-[#525B54]">
                  Chưa có dữ liệu khách hàng.
                </p>
              ) : (
                <table className="w-full text-sm">
                  <thead className="bg-[#FAFBF9] text-xs text-[#525B54] border-b border-[#E2E8E4]">
                    <tr>
                      <th className="text-left px-4 py-3 font-medium">Khách hàng</th>
                      <th className="text-left px-4 py-3 font-medium">SĐT</th>
                      <th className="text-right px-4 py-3 font-medium">Số đơn</th>
                      <th className="text-right px-4 py-3 font-medium">Tổng chi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2E8E4]">
                    {customers.map((c) => (
                      <tr key={c.id}>
                        <td className="px-4 py-3">
                          <p className="font-medium text-[#181C19]">{c.fullName}</p>
                          <p className="text-xs text-[#525B54]">{c.defaultAddress}</p>
                        </td>
                        <td className="px-4 py-3 font-mono tabular-nums text-xs">
                          {c.phone}
                        </td>
                        <td className="px-4 py-3 text-right font-mono tabular-nums">
                          {c.orderCount}
                        </td>
                        <td className="px-4 py-3 text-right font-mono tabular-nums font-semibold">
                          {formatVnd(c.totalSpent)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          )}

          {/* TAB 6: STORE SETTINGS */}
          {!loading && activeTab === 'settings' && settingsForm && (
            <form
              onSubmit={handleSaveSettings}
              className="bg-white border border-[#E2E8E4] rounded-xl p-6 space-y-5"
            >
              <h2 className="text-base font-bold text-[#181C19]">
                Cấu hình thương hiệu, địa chỉ & thanh toán
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#181C19]">
                    Tên thương hiệu
                  </label>
                  <input
                    type="text"
                    required
                    value={settingsForm.brandName}
                    onChange={(e) =>
                      setSettingsForm({ ...settingsForm, brandName: e.target.value })
                    }
                    className="mt-1 w-full h-10 px-3 rounded-lg border border-[#E2E8E4] bg-[#FAFBF9] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#181C19]">
                    Khẩu hiệu (Tagline)
                  </label>
                  <input
                    type="text"
                    required
                    value={settingsForm.tagline}
                    onChange={(e) =>
                      setSettingsForm({ ...settingsForm, tagline: e.target.value })
                    }
                    className="mt-1 w-full h-10 px-3 rounded-lg border border-[#E2E8E4] bg-[#FAFBF9] text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#181C19]">
                  Tiêu đề Banner trang chủ
                </label>
                <input
                  type="text"
                  required
                  value={settingsForm.heroTitle}
                  onChange={(e) =>
                    setSettingsForm({ ...settingsForm, heroTitle: e.target.value })
                  }
                  className="mt-1 w-full h-10 px-3 rounded-lg border border-[#E2E8E4] bg-[#FAFBF9] text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#181C19]">
                  Mô tả Banner trang chủ
                </label>
                <textarea
                  rows={2}
                  required
                  value={settingsForm.heroSubtitle}
                  onChange={(e) =>
                    setSettingsForm({
                      ...settingsForm,
                      heroSubtitle: e.target.value,
                    })
                  }
                  className="mt-1 w-full p-3 rounded-lg border border-[#E2E8E4] bg-[#FAFBF9] text-sm"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#181C19]">
                    Địa chỉ cửa hàng
                  </label>
                  <input
                    type="text"
                    required
                    value={settingsForm.address}
                    onChange={(e) =>
                      setSettingsForm({ ...settingsForm, address: e.target.value })
                    }
                    className="mt-1 w-full h-10 px-3 rounded-lg border border-[#E2E8E4] bg-[#FAFBF9] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#181C19]">
                    Hotline
                  </label>
                  <input
                    type="text"
                    required
                    value={settingsForm.hotline}
                    onChange={(e) =>
                      setSettingsForm({ ...settingsForm, hotline: e.target.value })
                    }
                    className="mt-1 w-full h-10 px-3 rounded-lg border border-[#E2E8E4] bg-[#FAFBF9] font-mono text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#181C19]">
                    Link Zalo
                  </label>
                  <input
                    type="text"
                    value={settingsForm.zaloUrl}
                    onChange={(e) =>
                      setSettingsForm({ ...settingsForm, zaloUrl: e.target.value })
                    }
                    className="mt-1 w-full h-10 px-3 rounded-lg border border-[#E2E8E4] bg-[#FAFBF9] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#181C19]">
                    Link Facebook
                  </label>
                  <input
                    type="text"
                    value={settingsForm.facebookUrl}
                    onChange={(e) =>
                      setSettingsForm({
                        ...settingsForm,
                        facebookUrl: e.target.value,
                      })
                    }
                    className="mt-1 w-full h-10 px-3 rounded-lg border border-[#E2E8E4] bg-[#FAFBF9] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#181C19]">
                    Link Google Maps
                  </label>
                  <input
                    type="text"
                    value={settingsForm.googleMapsUrl}
                    onChange={(e) =>
                      setSettingsForm({
                        ...settingsForm,
                        googleMapsUrl: e.target.value,
                      })
                    }
                    className="mt-1 w-full h-10 px-3 rounded-lg border border-[#E2E8E4] bg-[#FAFBF9] text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#181C19]">
                    Tên ngân hàng
                  </label>
                  <input
                    type="text"
                    value={settingsForm.bankName}
                    onChange={(e) =>
                      setSettingsForm({ ...settingsForm, bankName: e.target.value })
                    }
                    className="mt-1 w-full h-10 px-3 rounded-lg border border-[#E2E8E4] bg-[#FAFBF9] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#181C19]">
                    Số tài khoản
                  </label>
                  <input
                    type="text"
                    value={settingsForm.bankAccountNumber}
                    onChange={(e) =>
                      setSettingsForm({
                        ...settingsForm,
                        bankAccountNumber: e.target.value,
                      })
                    }
                    className="mt-1 w-full h-10 px-3 rounded-lg border border-[#E2E8E4] bg-[#FAFBF9] font-mono text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#181C19]">
                    Chủ tài khoản
                  </label>
                  <input
                    type="text"
                    value={settingsForm.bankAccountHolder}
                    onChange={(e) =>
                      setSettingsForm({
                        ...settingsForm,
                        bankAccountHolder: e.target.value,
                      })
                    }
                    className="mt-1 w-full h-10 px-3 rounded-lg border border-[#E2E8E4] bg-[#FAFBF9] text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#181C19]">
                    Phí giao hàng mặc định (VNĐ)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={settingsForm.defaultShippingFee}
                    onChange={(e) =>
                      setSettingsForm({
                        ...settingsForm,
                        defaultShippingFee: Number(e.target.value) || 0,
                      })
                    }
                    className="mt-1 w-full h-10 px-3 rounded-lg border border-[#E2E8E4] bg-[#FAFBF9] font-mono tabular-nums text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#181C19]">
                    Ngưỡng miễn phí giao hàng (VNĐ)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={settingsForm.freeShippingThreshold}
                    onChange={(e) =>
                      setSettingsForm({
                        ...settingsForm,
                        freeShippingThreshold: Number(e.target.value) || 0,
                      })
                    }
                    className="mt-1 w-full h-10 px-3 rounded-lg border border-[#E2E8E4] bg-[#FAFBF9] font-mono tabular-nums text-sm"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="px-5 py-2.5 rounded-xl bg-[#2D6A4F] hover:bg-[#1B4332] text-white text-sm font-semibold cursor-pointer"
              >
                Lưu cấu hình cửa hàng
              </button>
            </form>
          )}
        </section>
      </div>

      {/* Product Create / Edit Modal */}
      {productModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white border border-[#E2E8E4] rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#E2E8E4]">
              <h3 className="text-lg font-bold text-[#181C19]">
                {productForm.id ? 'Chỉnh sửa món ăn' : 'Thêm món ăn mới'}
              </h3>
              <button
                type="button"
                onClick={() => setProductModalOpen(false)}
                aria-label="Đóng hộp thoại"
                className="p-1.5 rounded-lg hover:bg-[#F1F5F2] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveProduct} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#181C19]">
                    Tên món *
                  </label>
                  <input
                    type="text"
                    required
                    value={productForm.name}
                    onChange={(e) =>
                      setProductForm({ ...productForm, name: e.target.value })
                    }
                    className="mt-1 w-full h-10 px-3 rounded-lg border border-[#E2E8E4] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#181C19]">
                    Danh mục *
                  </label>
                  <select
                    value={productForm.categoryId}
                    onChange={(e) =>
                      setProductForm({
                        ...productForm,
                        categoryId: Number(e.target.value),
                      })
                    }
                    className="mt-1 w-full h-10 px-3 rounded-lg border border-[#E2E8E4] text-sm bg-white"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#181C19]">
                    Giá bán (VNĐ) *
                  </label>
                  <input
                    type="number"
                    min={0}
                    step={1000}
                    required
                    value={productForm.price}
                    onChange={(e) =>
                      setProductForm({
                        ...productForm,
                        price: Number(e.target.value) || 0,
                      })
                    }
                    className="mt-1 w-full h-10 px-3 rounded-lg border border-[#E2E8E4] font-mono tabular-nums text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#181C19]">
                    Chọn ảnh mẫu có sẵn
                  </label>
                  <select
                    value={productForm.imageUrl}
                    onChange={(e) =>
                      setProductForm({ ...productForm, imageUrl: e.target.value })
                    }
                    className="mt-1 w-full h-10 px-3 rounded-lg border border-[#E2E8E4] text-sm bg-white"
                  >
                    {PRESET_IMAGE_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#181C19]">
                  Hoặc nhập URL ảnh riêng
                </label>
                <input
                  type="text"
                  value={productForm.imageUrl}
                  onChange={(e) =>
                    setProductForm({ ...productForm, imageUrl: e.target.value })
                  }
                  className="mt-1 w-full h-10 px-3 rounded-lg border border-[#E2E8E4] text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#181C19]">
                  Mô tả ngắn
                </label>
                <textarea
                  rows={2}
                  value={productForm.description}
                  onChange={(e) =>
                    setProductForm({ ...productForm, description: e.target.value })
                  }
                  className="mt-1 w-full p-3 rounded-lg border border-[#E2E8E4] text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#181C19]">
                  Thành phần chi tiết
                </label>
                <textarea
                  rows={2}
                  value={productForm.ingredients}
                  onChange={(e) =>
                    setProductForm({ ...productForm, ingredients: e.target.value })
                  }
                  className="mt-1 w-full p-3 rounded-lg border border-[#E2E8E4] text-sm"
                />
              </div>

              <div className="flex flex-wrap gap-5 text-sm">
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={productForm.isAvailable}
                    onChange={(e) =>
                      setProductForm({
                        ...productForm,
                        isAvailable: e.target.checked,
                      })
                    }
                    className="accent-[#2D6A4F]"
                  />
                  <span>Đang bán</span>
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={productForm.isFeatured}
                    onChange={(e) =>
                      setProductForm({
                        ...productForm,
                        isFeatured: e.target.checked,
                      })
                    }
                    className="accent-[#2D6A4F]"
                  />
                  <span>Hiện trên trang chủ</span>
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={productForm.isBestSeller}
                    onChange={(e) =>
                      setProductForm({
                        ...productForm,
                        isBestSeller: e.target.checked,
                      })
                    }
                    className="accent-[#2D6A4F]"
                  />
                  <span>Bán chạy</span>
                </label>
              </div>

              <div className="pt-2 border-t border-[#E2E8E4] space-y-2.5">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold text-[#181C19]">
                    Tùy chọn thêm / Topping
                  </p>
                  <button
                    type="button"
                    onClick={() =>
                      setProductForm({
                        ...productForm,
                        options: [
                          ...productForm.options,
                          {
                            groupName: 'Topping thêm',
                            name: '',
                            extraPrice: 10000,
                          },
                        ],
                      })
                    }
                    className="text-xs font-semibold text-[#2D6A4F] hover:underline cursor-pointer"
                  >
                    + Thêm topping
                  </button>
                </div>

                {productForm.options.map((opt, idx) => (
                  <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                    <input
                      type="text"
                      placeholder="Nhóm"
                      value={opt.groupName}
                      onChange={(e) => {
                        const next = [...productForm.options];
                        next[idx] = { ...next[idx], groupName: e.target.value };
                        setProductForm({ ...productForm, options: next });
                      }}
                      className="col-span-3 h-9 px-2.5 rounded-lg border border-[#E2E8E4] text-xs"
                    />
                    <input
                      type="text"
                      placeholder="Tên topping"
                      required
                      value={opt.name}
                      onChange={(e) => {
                        const next = [...productForm.options];
                        next[idx] = { ...next[idx], name: e.target.value };
                        setProductForm({ ...productForm, options: next });
                      }}
                      className="col-span-5 h-9 px-2.5 rounded-lg border border-[#E2E8E4] text-xs"
                    />
                    <input
                      type="number"
                      min={0}
                      step={1000}
                      value={opt.extraPrice}
                      onChange={(e) => {
                        const next = [...productForm.options];
                        next[idx] = {
                          ...next[idx],
                          extraPrice: Number(e.target.value) || 0,
                        };
                        setProductForm({ ...productForm, options: next });
                      }}
                      className="col-span-3 h-9 px-2.5 rounded-lg border border-[#E2E8E4] font-mono text-xs"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setProductForm({
                          ...productForm,
                          options: productForm.options.filter((_, i) => i !== idx),
                        })
                      }
                      className="col-span-1 text-red-600 flex justify-center cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>

              <div className="pt-3 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setProductModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-[#E2E8E4] text-sm cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-[#2D6A4F] hover:bg-[#1B4332] text-white text-sm font-semibold cursor-pointer"
                >
                  Lưu sản phẩm
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}
