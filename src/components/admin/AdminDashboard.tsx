import React, { useMemo, useState } from 'react';
import {
  LayoutDashboard,
  Package,
  Tags,
  ShoppingCart,
  Users,
  Truck,
  Percent,
  ScanBarcode,
  Settings,
  Plus,
  Search,
  Edit3,
  Copy,
  Trash2,
  Eye,
  EyeOff,
  Download,
  X,
  Upload,
  Minus,
  AlertTriangle,
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from 'recharts';
import {
  CompletedOrder,
  Customer,
  ORDER_STATUS_META,
  OrderStatus,
  PromoCode,
  StockMovement,
  StoreCategory,
  StoreProduct,
  StoreSettings,
  Supplier,
  formatHtg,
  formatUsd,
} from '../../data/storeData';
import { BARCODE_FORMATS, BarcodeFormat, generateValidBarcode } from '../../utils/barcode';
import { exportToCsv } from '../../utils/exportCsv';
import { ProductImage } from '../ProductImage';
import { BarcodeSvg } from '../BarcodeSvg';
import { CatalogBarcodeStudio } from '../CatalogBarcodeStudio';
import {
  AdminCategoriesPanel,
  AdminCustomersPanel,
  AdminOrdersPanel,
  AdminPromosPanel,
  AdminSettingsPanel,
  AdminSuppliersPanel,
} from './AdminOperationsPanels';

export type AdminTabId =
  | 'overview'
  | 'products'
  | 'orders'
  | 'categories'
  | 'customers'
  | 'suppliers'
  | 'promos'
  | 'barcodes'
  | 'settings';

interface AdminDashboardProps {
  initialTab?: AdminTabId;
  focusedBarcodeProduct?: StoreProduct | null;
  products: StoreProduct[];
  categories: StoreCategory[];
  orders: CompletedOrder[];
  customers: Customer[];
  suppliers: Supplier[];
  movements: StockMovement[];
  promos: PromoCode[];
  settings: StoreSettings;
  onAddProduct: (p: StoreProduct) => void;
  onUpdateProduct: (p: StoreProduct) => void;
  onDeleteProduct: (id: string) => void;
  onAdjustStock: (productId: string, delta: number, reason: string) => void;
  onAddCategory: (c: StoreCategory) => void;
  onUpdateCategory: (c: StoreCategory, oldName: string) => void;
  onDeleteCategory: (id: string) => void;
  onUpdateOrderStatus: (orderId: string, nextStatus: OrderStatus) => void;
  onAddCustomer: (c: Customer) => void;
  onUpdateCustomer: (c: Customer) => void;
  onDeleteCustomer: (id: string) => void;
  onAddSupplier: (s: Supplier) => void;
  onDeleteSupplier: (id: string) => void;
  onRestockProduct: (productId: string, qty: number, supplierName: string, ref: string) => void;
  onAddPromo: (p: PromoCode) => void;
  onTogglePromo: (id: string) => void;
  onDeletePromo: (id: string) => void;
  onSaveSettings: (s: StoreSettings) => void;
  onResetDemoData: () => void;
}

const SIDEBAR_ITEMS: Array<{ id: AdminTabId; label: string; icon: React.FC<{ className?: string }> }> = [
  { id: 'overview', label: 'Tableau de bord', icon: LayoutDashboard },
  { id: 'products', label: 'Produits (CRUD)', icon: Package },
  { id: 'orders', label: 'Commandes & Ventes', icon: ShoppingCart },
  { id: 'categories', label: 'Catégories', icon: Tags },
  { id: 'customers', label: 'Clients (CRM)', icon: Users },
  { id: 'suppliers', label: 'Fournisseurs & Stock', icon: Truck },
  { id: 'promos', label: 'Codes promo', icon: Percent },
  { id: 'barcodes', label: 'Import & Codes-barres', icon: ScanBarcode },
  { id: 'settings', label: 'Paramètres', icon: Settings },
];

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  initialTab = 'overview',
  focusedBarcodeProduct = null,
  products,
  categories,
  orders,
  customers,
  suppliers,
  movements,
  promos,
  settings,
  onAddProduct,
  onUpdateProduct,
  onDeleteProduct,
  onAdjustStock,
  onAddCategory,
  onUpdateCategory,
  onDeleteCategory,
  onUpdateOrderStatus,
  onAddCustomer,
  onUpdateCustomer,
  onDeleteCustomer,
  onAddSupplier,
  onDeleteSupplier,
  onRestockProduct,
  onAddPromo,
  onTogglePromo,
  onDeletePromo,
  onSaveSettings,
  onResetDemoData,
}) => {
  const [activeTab, setActiveTab] = useState<AdminTabId>(initialTab);
  const [studioSubTab, setStudioSubTab] = useState<'search' | 'barcode'>(
    focusedBarcodeProduct ? 'barcode' : 'search'
  );
  const [studioFocus, setStudioFocus] = useState<StoreProduct | null>(focusedBarcodeProduct);

  // Products CRUD State
  const [prodSearch, setProdSearch] = useState('');
  const [prodCatFilter, setProdCatFilter] = useState('Toutes');
  const [stockFilter, setStockFilter] = useState<'all' | 'low' | 'out' | 'hidden'>('all');
  const [deleteTarget, setDeleteTarget] = useState<StoreProduct | null>(null);

  const [editorOpen, setEditorOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState<Omit<StoreProduct, 'id'>>({
    name: '',
    brand: '',
    category: categories[0]?.name ?? 'Informatique',
    priceUsd: 25,
    costPriceUsd: 15,
    stock: 10,
    minStock: settings.lowStockDefault,
    published: true,
    sku: '',
    manufacturerBarcode: '',
    internalBarcode: generateValidBarcode('EAN13'),
    barcodeFormat: 'EAN13',
    description: '',
    imageUrl: '',
    source: 'Manuel',
  });

  // KPIs
  const validOrders = useMemo(() => orders.filter((o) => o.status !== 'refunded'), [orders]);
  const totalRevenueUsd = useMemo(
    () => validOrders.reduce((s, o) => s + o.totalUsd, 0),
    [validOrders]
  );
  const pendingVerificationCount = useMemo(
    () => orders.filter((o) => o.status === 'pending_verification').length,
    [orders]
  );
  const stockValueUsd = useMemo(
    () => products.reduce((s, p) => s + p.stock * (p.costPriceUsd ?? p.priceUsd * 0.7), 0),
    [products]
  );
  const lowStockProducts = useMemo(
    () => products.filter((p) => p.stock <= (p.minStock ?? settings.lowStockDefault)),
    [products, settings.lowStockDefault]
  );

  // Revenue by day (last 6 days) for chart
  const chartData = useMemo(() => {
    const map = new Map<string, { label: string; web: number; pos: number }>();
    for (let i = 5; i >= 0; i -= 1) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const key = d.toISOString().slice(0, 10);
      const label = d.toLocaleDateString('fr-FR', { day: '2-digit', month: 'short' });
      map.set(key, { label, web: 0, pos: 0 });
    }
    validOrders.forEach((o) => {
      const key = o.createdAt.slice(0, 10);
      const bucket = map.get(key);
      if (bucket) {
        if (o.channel === 'ecommerce') bucket.web = Math.round((bucket.web + o.totalUsd) * 100) / 100;
        else bucket.pos = Math.round((bucket.pos + o.totalUsd) * 100) / 100;
      }
    });
    return Array.from(map.values());
  }, [validOrders]);

  const paymentBreakdown = useMemo(() => {
    const map = new Map<string, number>();
    validOrders.forEach((o) => {
      o.payments.forEach((p) => {
        const key = p.label.split(' (')[0];
        map.set(key, Math.round(((map.get(key) ?? 0) + p.amountUsd) * 100) / 100);
      });
    });
    return Array.from(map.entries()).sort((a, b) => b[1] - a[1]);
  }, [validOrders]);

  // Filtered products for CRUD table
  const filteredProducts = useMemo(() => {
    const q = prodSearch.trim().toLowerCase();
    return products.filter((p) => {
      if (prodCatFilter !== 'Toutes' && p.category !== prodCatFilter) return false;
      const min = p.minStock ?? settings.lowStockDefault;
      if (stockFilter === 'low' && p.stock > min) return false;
      if (stockFilter === 'out' && p.stock > 0) return false;
      if (stockFilter === 'hidden' && p.published !== false) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.brand.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        (p.manufacturerBarcode ?? '').toLowerCase().includes(q) ||
        p.internalBarcode.toLowerCase().includes(q)
      );
    });
  }, [products, prodSearch, prodCatFilter, stockFilter, settings.lowStockDefault]);

  const openNewProduct = () => {
    setEditingId(null);
    setDraft({
      name: '',
      brand: '',
      category: categories[0]?.name ?? 'Informatique',
      priceUsd: 29.99,
      costPriceUsd: 18,
      stock: 10,
      minStock: settings.lowStockDefault,
      published: true,
      sku: `PL-${Math.floor(1000 + Math.random() * 8999)}`,
      manufacturerBarcode: '',
      internalBarcode: generateValidBarcode('EAN13'),
      barcodeFormat: 'EAN13',
      description: '',
      imageUrl: '',
      source: 'Manuel',
    });
    setEditorOpen(true);
  };

  const openEditProduct = (p: StoreProduct) => {
    setEditingId(p.id);
    setDraft({
      name: p.name,
      brand: p.brand,
      category: p.category,
      priceUsd: p.priceUsd,
      costPriceUsd: p.costPriceUsd ?? Math.round(p.priceUsd * 0.7 * 100) / 100,
      stock: p.stock,
      minStock: p.minStock ?? settings.lowStockDefault,
      published: p.published !== false,
      sku: p.sku,
      manufacturerBarcode: p.manufacturerBarcode || '',
      internalBarcode: p.internalBarcode,
      barcodeFormat: p.barcodeFormat,
      description: p.description,
      imageUrl: p.imageUrl || '',
      source: p.source || 'Manuel',
    });
    setEditorOpen(true);
  };

  const handleDuplicateProduct = (p: StoreProduct) => {
    onAddProduct({
      ...p,
      id: `prod-${Date.now()}`,
      name: `${p.name} (copie)`,
      sku: `${p.sku}-CP`,
      internalBarcode: generateValidBarcode(p.barcodeFormat),
    });
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 1_500_000) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setDraft((prev) => ({ ...prev, imageUrl: reader.result as string }));
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSaveProduct = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.name.trim()) return;
    const payload: StoreProduct = {
      id: editingId ?? `prod-${Date.now()}`,
      ...draft,
      name: draft.name.trim(),
      brand: draft.brand.trim() || 'Marque interne',
      sku: draft.sku.trim() || `PL-${Math.floor(1000 + Math.random() * 8999)}`,
      manufacturerBarcode: draft.manufacturerBarcode?.trim() || undefined,
      imageUrl: draft.imageUrl?.trim() || undefined,
      published: draft.published !== false,
    };
    if (editingId) {
      onUpdateProduct(payload);
    } else {
      onAddProduct(payload);
    }
    setEditorOpen(false);
  };

  const handleExportProductsCsv = () => {
    exportToCsv(
      'catalogue-produits',
      ['SKU', 'Produit', 'Marque', 'Catégorie', 'Prix vente USD', 'Prix achat USD', 'Stock', 'Seuil alerte', 'Publié', 'Code fabricant', 'Code interne', 'Format'],
      filteredProducts.map((p) => [
        p.sku,
        p.name,
        p.brand,
        p.category,
        p.priceUsd.toFixed(2),
        (p.costPriceUsd ?? 0).toFixed(2),
        p.stock,
        p.minStock ?? settings.lowStockDefault,
        p.published === false ? 'Masqué' : 'Publié',
        p.manufacturerBarcode ?? '',
        p.internalBarcode,
        p.barcodeFormat,
      ])
    );
  };

  const activeLabel = SIDEBAR_ITEMS.find((i) => i.id === activeTab)?.label ?? 'Admin';
  const marginPreview =
    draft.priceUsd > 0 && typeof draft.costPriceUsd === 'number'
      ? ((draft.priceUsd - draft.costPriceUsd) / draft.priceUsd) * 100
      : 0;

  return (
    <div className="bg-[#F7F8FA] min-h-[calc(100vh-4rem)] flex flex-col lg:flex-row">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-60 xl:w-64 shrink-0 bg-white border-r border-[#E5E9F0] p-4">
        <div className="px-3 pb-4 mb-3 border-b border-[#E5E9F0]">
          <p className="font-display text-sm font-bold text-[#0F172A] truncate">
            {settings.storeName}
          </p>
          <p className="text-[11px] text-[#64748B] truncate">
            Back-office E-commerce & POS
          </p>
        </div>
        <nav className="space-y-1 flex-1" aria-label="Navigation administration">
          {SIDEBAR_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#0F172A] text-white'
                    : 'text-[#475569] hover:text-[#0F172A] hover:bg-[#F8FAFC]'
                }`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </span>
                {item.id === 'orders' && pendingVerificationCount > 0 && (
                  <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-[#B45309] text-white tabular-nums">
                    {pendingVerificationCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
        <div className="pt-4 mt-4 border-t border-[#E5E9F0] px-3 text-[11px] text-[#64748B]">
          Taux actif : <span className="font-mono font-semibold text-[#0F172A]">1 USD = {settings.htgRate.toFixed(2)} HTG</span>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Mobile Navigation Strip */}
        <div className="lg:hidden bg-white border-b border-[#E5E9F0] px-3 py-2 flex items-center gap-1.5 overflow-x-auto">
          {SIDEBAR_ITEMS.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`px-3 py-2 text-xs font-semibold rounded-lg whitespace-nowrap shrink-0 cursor-pointer ${
                  active ? 'bg-[#0F172A] text-white' : 'text-[#475569] bg-[#F8FAFC]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        {/* Top Breadcrumb Bar */}
        <div className="bg-white border-b border-[#E5E9F0] px-4 sm:px-6 lg:px-8 py-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-[11px] text-[#64748B]">Administration / {activeLabel}</p>
            <h1 className="font-display text-lg sm:text-xl font-bold text-[#0F172A]">
              {activeLabel}
            </h1>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setStudioSubTab('search');
                setStudioFocus(null);
                setActiveTab('barcodes');
              }}
              className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#0F172A] bg-[#F1F5F9] hover:bg-[#E2E8F0] rounded-lg cursor-pointer whitespace-nowrap"
            >
              <ScanBarcode className="w-3.5 h-3.5" />
              Importer en ligne
            </button>
            <button
              type="button"
              onClick={openNewProduct}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-lg cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              Nouveau produit
            </button>
          </div>
        </div>

        {/* Viewport Body */}
        <div className="p-4 sm:p-6 lg:p-8 flex-1">
          {/* OVERVIEW */}
          {activeTab === 'overview' && (
            <div className="space-y-6">
              {/* 4 KPI Strip */}
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                <div className="bg-white border border-[#E5E9F0] rounded-xl p-5">
                  <p className="text-xs text-[#64748B]">Chiffre d’affaires validé / en cours</p>
                  <p className="mt-2 font-mono text-2xl font-bold text-[#0F172A] tabular-nums">
                    {formatUsd(totalRevenueUsd)}
                  </p>
                  <p className="mt-1 font-mono text-[11px] text-[#64748B] tabular-nums">
                    {formatHtg(totalRevenueUsd * settings.htgRate)}
                  </p>
                </div>
                <div className="bg-white border border-[#E5E9F0] rounded-xl p-5">
                  <p className="text-xs text-[#64748B]">Commandes E-commerce & POS</p>
                  <p className="mt-2 font-mono text-2xl font-bold text-[#0F172A] tabular-nums">
                    {orders.length}
                  </p>
                  <p className="mt-1 text-[11px] text-[#B45309] font-medium tabular-nums">
                    {pendingVerificationCount} paiement{pendingVerificationCount > 1 ? 's' : ''} à vérifier
                  </p>
                </div>
                <div className="bg-white border border-[#E5E9F0] rounded-xl p-5">
                  <p className="text-xs text-[#64748B]">Valeur du stock (coût d’achat)</p>
                  <p className="mt-2 font-mono text-2xl font-bold text-[#0F172A] tabular-nums">
                    {formatUsd(stockValueUsd)}
                  </p>
                  <p className="mt-1 text-[11px] text-[#64748B] tabular-nums">
                    {products.length} références · {products.reduce((s, p) => s + p.stock, 0)} unités
                  </p>
                </div>
                <div className="bg-white border border-[#E5E9F0] rounded-xl p-5">
                  <p className="text-xs text-[#64748B]">Alertes stock bas</p>
                  <p className="mt-2 font-mono text-2xl font-bold text-[#B91C1C] tabular-nums">
                    {lowStockProducts.length}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setStockFilter('low');
                      setActiveTab('products');
                    }}
                    className="mt-1 text-[11px] font-semibold text-[#1D4ED8] hover:underline cursor-pointer"
                  >
                    Voir les articles à réapprovisionner
                  </button>
                </div>
              </div>

              {/* Charts Row */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                <div className="lg:col-span-8 bg-white border border-[#E5E9F0] rounded-xl p-5">
                  <div className="flex items-center justify-between gap-2 mb-4">
                    <div>
                      <h2 className="font-display text-sm font-bold text-[#0F172A]">
                        Ventes des 6 derniers jours (USD)
                      </h2>
                      <p className="text-[11px] text-[#64748B]">
                        Comparaison E-commerce vs Caisse POS
                      </p>
                    </div>
                  </div>
                  <div className="h-64 w-full min-w-0">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={chartData}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#E5E9F0" vertical={false} />
                        <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                        <YAxis tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                        <Tooltip
                          formatter={(val: unknown) => formatUsd(Number(val) || 0)}
                          contentStyle={{ borderRadius: 10, borderColor: '#E5E9F0', fontSize: 12 }}
                        />
                        <Bar dataKey="web" name="E-commerce" fill="#1D4ED8" radius={[4, 4, 0, 0]} />
                        <Bar dataKey="pos" name="Caisse POS" fill="#059669" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="lg:col-span-4 bg-white border border-[#E5E9F0] rounded-xl p-5 flex flex-col">
                  <h2 className="font-display text-sm font-bold text-[#0F172A]">
                    Encaissements par moyen
                  </h2>
                  <p className="text-[11px] text-[#64748B] mb-4">
                    Cumul USD (commandes actives)
                  </p>
                  <div className="space-y-3 flex-1">
                    {paymentBreakdown.map(([label, val]) => {
                      const pct = totalRevenueUsd > 0 ? Math.min(100, (val / totalRevenueUsd) * 100) : 0;
                      return (
                        <div key={label} className="space-y-1">
                          <div className="flex justify-between text-xs">
                            <span className="text-[#334155] font-medium truncate pr-2">{label}</span>
                            <span className="font-mono font-semibold text-[#0F172A] tabular-nums shrink-0">
                              {formatUsd(val)}
                            </span>
                          </div>
                          <div className="h-2 bg-[#F1F5F9] rounded-full overflow-hidden">
                            <div
                              className="h-full bg-[#1D4ED8] rounded-full"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Recent Orders & Low Stock */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                <div className="lg:col-span-7 bg-white border border-[#E5E9F0] rounded-xl overflow-hidden">
                  <div className="px-5 py-3.5 border-b border-[#E5E9F0] flex items-center justify-between">
                    <h2 className="font-display text-sm font-bold text-[#0F172A]">
                      Commandes récentes
                    </h2>
                    <button
                      type="button"
                      onClick={() => setActiveTab('orders')}
                      className="text-xs font-semibold text-[#1D4ED8] hover:underline cursor-pointer"
                    >
                      Tout voir
                    </button>
                  </div>
                  <div className="divide-y divide-[#F1F5F9]">
                    {orders.slice(0, 5).map((o) => (
                      <div key={o.id} className="px-5 py-3 flex items-center justify-between gap-3 text-xs">
                        <div className="min-w-0">
                          <p className="font-semibold text-[#0F172A] truncate">
                            {o.id} · {o.customerName}
                          </p>
                          <p className="text-[11px] text-[#64748B] truncate">
                            {o.channel === 'pos' ? 'POS' : 'Web'} · {o.payments.map((p) => p.label).join(' + ')}
                          </p>
                        </div>
                        <div className="text-right shrink-0">
                          <p className="font-mono font-bold text-[#0F172A] tabular-nums">
                            {formatUsd(o.totalUsd)}
                          </p>
                          <p className="text-[10px] font-medium text-[#64748B]">
                            {ORDER_STATUS_META[o.status].label}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="lg:col-span-5 bg-white border border-[#E5E9F0] rounded-xl overflow-hidden">
                  <div className="px-5 py-3.5 border-b border-[#E5E9F0] flex items-center justify-between">
                    <h2 className="font-display text-sm font-bold text-[#0F172A] flex items-center gap-1.5">
                      <AlertTriangle className="w-4 h-4 text-[#B45309]" />
                      Stock à surveiller
                    </h2>
                    <button
                      type="button"
                      onClick={() => setActiveTab('suppliers')}
                      className="text-xs font-semibold text-[#1D4ED8] hover:underline cursor-pointer"
                    >
                      Réapprovisionner
                    </button>
                  </div>
                  {lowStockProducts.length === 0 ? (
                    <p className="p-5 text-xs text-[#047857]">Tous les produits ont un stock suffisant.</p>
                  ) : (
                    <div className="divide-y divide-[#F1F5F9]">
                      {lowStockProducts.map((p) => (
                        <div key={p.id} className="px-5 py-3 flex items-center justify-between gap-3 text-xs">
                          <div className="min-w-0">
                            <p className="font-semibold text-[#0F172A] truncate">{p.name}</p>
                            <p className="font-mono text-[10px] text-[#64748B]">{p.sku}</p>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <span className="font-mono font-bold text-[#B91C1C] tabular-nums">
                              {p.stock} rest.
                            </span>
                            <button
                              type="button"
                              onClick={() => onAdjustStock(p.id, 10, 'Réapprovisionnement rapide')}
                              className="px-2 py-1 text-[11px] font-semibold text-[#047857] bg-[#ECFDF5] hover:bg-[#D1FAE5] rounded cursor-pointer"
                            >
                              +10
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* PRODUCTS FULL CRUD */}
          {activeTab === 'products' && (
            <div className="space-y-4">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="search"
                      value={prodSearch}
                      onChange={(e) => setProdSearch(e.target.value)}
                      placeholder="Nom, SKU, code-barres..."
                      className="pl-8 pr-3 py-2 text-xs bg-white border border-[#CBD5E1] rounded-lg w-56"
                    />
                  </div>
                  <select
                    value={prodCatFilter}
                    onChange={(e) => setProdCatFilter(e.target.value)}
                    className="px-3 py-2 text-xs bg-white border border-[#CBD5E1] rounded-lg"
                  >
                    <option value="Toutes">Toutes catégories</option>
                    {categories.map((c) => (
                      <option key={c.id} value={c.name}>{c.name}</option>
                    ))}
                  </select>
                  <select
                    value={stockFilter}
                    onChange={(e) => setStockFilter(e.target.value as typeof stockFilter)}
                    className="px-3 py-2 text-xs bg-white border border-[#CBD5E1] rounded-lg"
                  >
                    <option value="all">Tous statuts</option>
                    <option value="low">Stock bas</option>
                    <option value="out">Rupture (0)</option>
                    <option value="hidden">Masqués boutique</option>
                  </select>
                </div>

                <button
                  type="button"
                  onClick={handleExportProductsCsv}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#0F172A] bg-white hover:bg-[#F8FAFC] border border-[#CBD5E1] rounded-lg cursor-pointer self-start md:self-auto"
                >
                  <Download className="w-3.5 h-3.5" />
                  Exporter CSV
                </button>
              </div>

              <div className="bg-white border border-[#E5E9F0] rounded-xl overflow-hidden">
                <div className="overflow-x-auto table-scroll">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-[#F8FAFC] border-b border-[#E5E9F0] text-[#64748B]">
                      <tr>
                        <th className="py-3 px-4 font-semibold">Produit</th>
                        <th className="py-3 px-4 font-semibold">Code-barres</th>
                        <th className="py-3 px-4 font-semibold text-right">Achat / Vente</th>
                        <th className="py-3 px-4 font-semibold text-right">Marge</th>
                        <th className="py-3 px-4 font-semibold text-center">Stock</th>
                        <th className="py-3 px-4 font-semibold text-center">Boutique</th>
                        <th className="py-3 px-4 font-semibold text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#F1F5F9]">
                      {filteredProducts.map((p) => {
                        const cost = p.costPriceUsd ?? p.priceUsd * 0.7;
                        const marginPct = p.priceUsd > 0 ? ((p.priceUsd - cost) / p.priceUsd) * 100 : 0;
                        const isLow = p.stock <= (p.minStock ?? settings.lowStockDefault);
                        const isPublished = p.published !== false;
                        return (
                          <tr key={p.id} className="hover:bg-[#F8FAFC]">
                            <td className="py-3 px-4">
                              <div className="flex items-center gap-3 min-w-[210px]">
                                <ProductImage
                                  src={p.imageUrl}
                                  alt={p.name}
                                  category={p.category}
                                  aspectClass="w-10 h-10 rounded-lg border border-[#E5E9F0] shrink-0"
                                />
                                <div className="min-w-0">
                                  <p className="font-semibold text-[#0F172A] truncate">{p.name}</p>
                                  <p className="text-[11px] text-[#64748B] truncate">
                                    {p.brand} · {p.category} · {p.sku}
                                  </p>
                                </div>
                              </div>
                            </td>
                            <td className="py-3 px-4 whitespace-nowrap font-mono">
                              <div className="text-[#0F172A]">{p.internalBarcode}</div>
                              <div className="text-[10px] text-[#64748B]">
                                {p.manufacturerBarcode ? `Fab. ${p.manufacturerBarcode}` : p.barcodeFormat}
                              </div>
                            </td>
                            <td className="py-3 px-4 text-right font-mono tabular-nums whitespace-nowrap">
                              <div className="font-bold text-[#0F172A]">{formatUsd(p.priceUsd)}</div>
                              <div className="text-[10px] text-[#64748B]">Coût {formatUsd(cost)}</div>
                            </td>
                            <td className="py-3 px-4 text-right font-mono tabular-nums whitespace-nowrap">
                              <span className={marginPct >= 20 ? 'text-[#047857] font-semibold' : 'text-[#B45309] font-semibold'}>
                                {marginPct.toFixed(0)} %
                              </span>
                            </td>
                            <td className="py-3 px-4 text-center whitespace-nowrap">
                              <div className="inline-flex items-center gap-1 border border-[#E2E8F0] rounded-md bg-[#F8FAFC]">
                                <button
                                  type="button"
                                  onClick={() => onAdjustStock(p.id, -1, 'Ajustement manuel')}
                                  disabled={p.stock <= 0}
                                  className="w-6 h-6 flex items-center justify-center text-[#475569] hover:text-[#0F172A] disabled:opacity-30 cursor-pointer"
                                  aria-label="Retirer 1"
                                >
                                  <Minus className="w-3 h-3" />
                                </button>
                                <span
                                  className={`px-1.5 font-mono font-bold tabular-nums ${
                                    p.stock === 0 ? 'text-[#B91C1C]' : isLow ? 'text-[#B45309]' : 'text-[#0F172A]'
                                  }`}
                                >
                                  {p.stock}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => onAdjustStock(p.id, 1, 'Ajustement manuel')}
                                  className="w-6 h-6 flex items-center justify-center text-[#475569] hover:text-[#0F172A] cursor-pointer"
                                  aria-label="Ajouter 1"
                                >
                                  <Plus className="w-3 h-3" />
                                </button>
                              </div>
                            </td>
                            <td className="py-3 px-4 text-center whitespace-nowrap">
                              <button
                                type="button"
                                onClick={() => onUpdateProduct({ ...p, published: !isPublished })}
                                title={isPublished ? 'Masquer de la boutique' : 'Publier en boutique'}
                                className={`inline-flex items-center gap-1 px-2 py-1 text-[11px] font-semibold rounded-md cursor-pointer ${
                                  isPublished
                                    ? 'bg-[#ECFDF5] text-[#047857]'
                                    : 'bg-[#F1F5F9] text-[#64748B]'
                                }`}
                              >
                                {isPublished ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                                {isPublished ? 'Publié' : 'Masqué'}
                              </button>
                            </td>
                            <td className="py-3 px-4 text-right whitespace-nowrap">
                              <div className="inline-flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setStudioFocus(p);
                                    setStudioSubTab('barcode');
                                    setActiveTab('barcodes');
                                  }}
                                  title="Étiquette code-barres"
                                  className="p-1.5 text-[#1D4ED8] hover:bg-[#EFF6FF] rounded-md cursor-pointer"
                                >
                                  <ScanBarcode className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => openEditProduct(p)}
                                  title="Modifier"
                                  className="p-1.5 text-[#475569] hover:bg-[#F1F5F9] rounded-md cursor-pointer"
                                >
                                  <Edit3 className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDuplicateProduct(p)}
                                  title="Dupliquer"
                                  className="p-1.5 text-[#475569] hover:bg-[#F1F5F9] rounded-md cursor-pointer"
                                >
                                  <Copy className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setDeleteTarget(p)}
                                  title="Supprimer"
                                  className="p-1.5 text-[#94A3B8] hover:text-[#B91C1C] hover:bg-[#FEF2F2] rounded-md cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'orders' && (
            <AdminOrdersPanel
              orders={orders}
              settings={settings}
              onUpdateOrderStatus={onUpdateOrderStatus}
            />
          )}

          {activeTab === 'categories' && (
            <AdminCategoriesPanel
              categories={categories}
              products={products}
              onAdd={onAddCategory}
              onUpdate={onUpdateCategory}
              onDelete={onDeleteCategory}
            />
          )}

          {activeTab === 'customers' && (
            <AdminCustomersPanel
              customers={customers}
              orders={orders}
              onAdd={onAddCustomer}
              onUpdate={onUpdateCustomer}
              onDelete={onDeleteCustomer}
            />
          )}

          {activeTab === 'suppliers' && (
            <AdminSuppliersPanel
              suppliers={suppliers}
              products={products}
              movements={movements}
              onAddSupplier={onAddSupplier}
              onDeleteSupplier={onDeleteSupplier}
              onRestockProduct={onRestockProduct}
            />
          )}

          {activeTab === 'promos' && (
            <AdminPromosPanel
              promos={promos}
              onAdd={onAddPromo}
              onToggle={onTogglePromo}
              onDelete={onDeletePromo}
            />
          )}

          {activeTab === 'barcodes' && (
            <div className="-m-4 sm:-m-6 lg:-m-8">
              <CatalogBarcodeStudio
                key={`${studioSubTab}-${studioFocus?.id ?? 'none'}`}
                products={products}
                initialTab={studioSubTab}
                focusedProduct={studioFocus}
                onAddProduct={onAddProduct}
                onUpdateProduct={onUpdateProduct}
                onDeleteProduct={onDeleteProduct}
              />
            </div>
          )}

          {activeTab === 'settings' && (
            <AdminSettingsPanel
              settings={settings}
              onSave={onSaveSettings}
              onResetDemoData={onResetDemoData}
            />
          )}
        </div>
      </div>

      {/* Product Create / Edit Modal */}
      {editorOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setEditorOpen(false)}
        >
          <div
            className="bg-white rounded-2xl max-w-2xl w-full max-h-[92vh] overflow-y-auto shadow-2xl border border-[#E5E9F0]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-[#E5E9F0] flex items-center justify-between">
              <h2 className="font-display text-base font-bold text-[#0F172A]">
                {editingId ? 'Modifier le produit' : 'Ajouter un nouveau produit'}
              </h2>
              <button
                type="button"
                onClick={() => setEditorOpen(false)}
                className="p-1.5 text-[#475569] hover:bg-[#F1F5F9] rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveProduct} className="p-5 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <label className="sm:col-span-2 block">
                  <span className="text-xs text-[#64748B] block mb-1">Nom du produit *</span>
                  <input
                    required
                    type="text"
                    value={draft.name}
                    onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg"
                  />
                </label>
                <label className="block">
                  <span className="text-xs text-[#64748B] block mb-1">Marque</span>
                  <input
                    type="text"
                    value={draft.brand}
                    onChange={(e) => setDraft({ ...draft, brand: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg"
                  />
                </label>
                <label className="block">
                  <span className="text-xs text-[#64748B] block mb-1">Catégorie</span>
                  <select
                    value={draft.category}
                    onChange={(e) => setDraft({ ...draft, category: e.target.value })}
                    className="w-full px-3 py-2 text-sm bg-white border border-[#CBD5E1] rounded-lg"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.name}>{c.name}</option>
                    ))}
                  </select>
                </label>
                <label className="block">
                  <span className="text-xs text-[#64748B] block mb-1">Prix d’achat / Coût (USD)</span>
                  <input
                    type="number"
                    min={0}
                    step={0.01}
                    value={draft.costPriceUsd ?? 0}
                    onChange={(e) => setDraft({ ...draft, costPriceUsd: Number(e.target.value) || 0 })}
                    className="w-full px-3 py-2 text-sm font-mono border border-[#CBD5E1] rounded-lg tabular-nums"
                  />
                </label>
                <label className="block">
                  <span className="text-xs text-[#64748B] block mb-1">
                    Prix de vente (USD) * · Marge :{' '}
                    <strong className={marginPreview >= 20 ? 'text-[#047857]' : 'text-[#B45309]'}>
                      {marginPreview.toFixed(0)} %
                    </strong>
                  </span>
                  <input
                    required
                    type="number"
                    min={0.01}
                    step={0.01}
                    value={draft.priceUsd}
                    onChange={(e) => setDraft({ ...draft, priceUsd: Number(e.target.value) || 0 })}
                    className="w-full px-3 py-2 text-sm font-mono font-bold border border-[#CBD5E1] rounded-lg tabular-nums"
                  />
                </label>
                <label className="block">
                  <span className="text-xs text-[#64748B] block mb-1">Stock disponible</span>
                  <input
                    type="number"
                    min={0}
                    value={draft.stock}
                    onChange={(e) => setDraft({ ...draft, stock: Number(e.target.value) || 0 })}
                    className="w-full px-3 py-2 text-sm font-mono border border-[#CBD5E1] rounded-lg tabular-nums"
                  />
                </label>
                <label className="block">
                  <span className="text-xs text-[#64748B] block mb-1">Seuil d’alerte stock bas</span>
                  <input
                    type="number"
                    min={0}
                    value={draft.minStock ?? settings.lowStockDefault}
                    onChange={(e) => setDraft({ ...draft, minStock: Number(e.target.value) || 0 })}
                    className="w-full px-3 py-2 text-sm font-mono border border-[#CBD5E1] rounded-lg tabular-nums"
                  />
                </label>
                <label className="block">
                  <span className="text-xs text-[#64748B] block mb-1">SKU interne</span>
                  <input
                    type="text"
                    value={draft.sku}
                    onChange={(e) => setDraft({ ...draft, sku: e.target.value })}
                    className="w-full px-3 py-2 text-sm font-mono border border-[#CBD5E1] rounded-lg"
                  />
                </label>
                <label className="block">
                  <span className="text-xs text-[#64748B] block mb-1">Code-barres fabricant</span>
                  <input
                    type="text"
                    value={draft.manufacturerBarcode}
                    onChange={(e) => setDraft({ ...draft, manufacturerBarcode: e.target.value })}
                    placeholder="EAN-13 / UPC"
                    className="w-full px-3 py-2 text-sm font-mono border border-[#CBD5E1] rounded-lg"
                  />
                </label>
                <label className="block">
                  <span className="text-xs text-[#64748B] block mb-1">Format code-barres interne</span>
                  <select
                    value={draft.barcodeFormat}
                    onChange={(e) => {
                      const fmt = e.target.value as BarcodeFormat;
                      setDraft({
                        ...draft,
                        barcodeFormat: fmt,
                        internalBarcode: generateValidBarcode(fmt),
                      });
                    }}
                    className="w-full px-3 py-2 text-sm bg-white border border-[#CBD5E1] rounded-lg"
                  >
                    {BARCODE_FORMATS.map((f) => (
                      <option key={f.id} value={f.id}>{f.label} — {f.shortDesc}</option>
                    ))}
                  </select>
                </label>
                <div className="block">
                  <span className="text-xs text-[#64748B] block mb-1">Code-barres interne</span>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={draft.internalBarcode}
                      onChange={(e) => setDraft({ ...draft, internalBarcode: e.target.value })}
                      className="flex-1 px-3 py-2 text-sm font-mono border border-[#CBD5E1] rounded-lg min-w-0"
                    />
                    <button
                      type="button"
                      onClick={() => setDraft({ ...draft, internalBarcode: generateValidBarcode(draft.barcodeFormat) })}
                      className="px-2.5 py-2 text-xs font-semibold text-[#1D4ED8] bg-[#EFF6FF] rounded-lg cursor-pointer shrink-0"
                    >
                      Générer
                    </button>
                  </div>
                </div>
                <div className="sm:col-span-2 flex justify-center p-2 bg-[#F8FAFC] border border-[#E5E9F0] rounded-xl">
                  <BarcodeSvg value={draft.internalBarcode} format={draft.barcodeFormat} height={34} width={1.4} fontSize={10} margin={2} background="#F8FAFC" />
                </div>
                <div className="sm:col-span-2 space-y-2">
                  <span className="text-xs text-[#64748B] block">Image produit (URL ou fichier local)</span>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      type="text"
                      value={draft.imageUrl || ''}
                      onChange={(e) => setDraft({ ...draft, imageUrl: e.target.value })}
                      placeholder="https://... ou importer une image"
                      className="flex-1 px-3 py-2 text-xs border border-[#CBD5E1] rounded-lg"
                    />
                    <label className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#0F172A] bg-[#F1F5F9] hover:bg-[#E2E8F0] rounded-lg cursor-pointer shrink-0">
                      <Upload className="w-3.5 h-3.5" />
                      Charger image
                      <input type="file" accept="image/*" onChange={handleImageUpload} className="hidden" />
                    </label>
                  </div>
                </div>
                <label className="sm:col-span-2 block">
                  <span className="text-xs text-[#64748B] block mb-1">Description</span>
                  <textarea
                    rows={2}
                    value={draft.description}
                    onChange={(e) => setDraft({ ...draft, description: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg"
                  />
                </label>
                <label className="sm:col-span-2 inline-flex items-center gap-2 text-xs font-medium text-[#0F172A] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={draft.published !== false}
                    onChange={(e) => setDraft({ ...draft, published: e.target.checked })}
                    className="accent-[#1D4ED8]"
                  />
                  Visible / publié dans la Boutique E-commerce
                </label>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-[#E5E9F0]">
                <button
                  type="button"
                  onClick={() => setEditorOpen(false)}
                  className="px-4 py-2 text-sm font-semibold text-[#475569] bg-[#F1F5F9] rounded-lg cursor-pointer"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 text-sm font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-lg cursor-pointer"
                >
                  {editingId ? 'Enregistrer les modifications' : 'Créer le produit'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4"
          onClick={() => setDeleteTarget(null)}
        >
          <div
            className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-2xl border border-[#E5E9F0]"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="font-display text-base font-bold text-[#0F172A]">
              Supprimer ce produit ?
            </h3>
            <p className="mt-2 text-xs text-[#64748B]">
              « {deleteTarget.name} » sera retiré de la Boutique, de la Caisse POS et du Catalogue.
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="px-3.5 py-2 text-xs font-semibold text-[#475569] bg-[#F1F5F9] rounded-lg cursor-pointer"
              >
                Annuler
              </button>
              <button
                type="button"
                onClick={() => {
                  onDeleteProduct(deleteTarget.id);
                  setDeleteTarget(null);
                }}
                className="px-3.5 py-2 text-xs font-semibold text-white bg-[#B91C1C] hover:bg-[#991B1B] rounded-lg cursor-pointer"
              >
                Supprimer
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
