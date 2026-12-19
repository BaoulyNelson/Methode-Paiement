/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useState } from 'react';
import { Header, AppView } from './components/Header';
import { EcommerceStorefront } from './components/EcommerceStorefront';
import { PosTerminal } from './components/PosTerminal';
import { AdminDashboard, AdminTabId } from './components/admin/AdminDashboard';
import { CartDrawer } from './components/CartDrawer';
import { EcommerceCheckoutModal } from './components/EcommerceCheckoutModal';
import { HeroSection } from './components/HeroSection';
import { RealCheckoutDemo } from './components/RealCheckoutDemo';
import { ActorsSection } from './components/ActorsSection';
import { PaymentSimulator } from './components/PaymentSimulator';
import { FinancialStagesSection } from './components/FinancialStagesSection';
import { FailureScenariosSection } from './components/FailureScenariosSection';
import { PosEnterpriseSection } from './components/PosEnterpriseSection';
import { Footer } from './components/Footer';
import { ActorId, NetworkBrand, ScenarioId } from './data/paymentData';
import {
  CartItem,
  CompletedOrder,
  Customer,
  INITIAL_CATEGORIES,
  INITIAL_CUSTOMERS,
  INITIAL_MOVEMENTS,
  INITIAL_ORDERS,
  INITIAL_PRODUCTS,
  INITIAL_PROMOS,
  INITIAL_SETTINGS,
  INITIAL_SUPPLIERS,
  OrderStatus,
  PromoCode,
  StockMovement,
  StoreCategory,
  StoreProduct,
  StoreSettings,
  Supplier,
} from './data/storeData';

const KEYS = {
  products: 'payflow_v2_products',
  categories: 'payflow_v2_categories',
  orders: 'payflow_v2_orders',
  customers: 'payflow_v2_customers',
  suppliers: 'payflow_v2_suppliers',
  movements: 'payflow_v2_movements',
  promos: 'payflow_v2_promos',
  settings: 'payflow_v2_settings',
  cart: 'payflow_v2_cart',
};

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function saveJson<T>(key: string, value: T): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors
  }
}

export default function App() {
  const [activeView, setActiveView] = useState<AppView>('boutique');
  const [adminInitialTab, setAdminInitialTab] = useState<AdminTabId>('overview');
  const [focusedBarcodeProduct, setFocusedBarcodeProduct] = useState<StoreProduct | null>(null);

  // Full Back-Office & Storefront Persistent State
  const [products, setProducts] = useState<StoreProduct[]>(() =>
    readJson<StoreProduct[]>(KEYS.products, INITIAL_PRODUCTS)
  );
  const [categories, setCategories] = useState<StoreCategory[]>(() =>
    readJson<StoreCategory[]>(KEYS.categories, INITIAL_CATEGORIES)
  );
  const [orders, setOrders] = useState<CompletedOrder[]>(() =>
    readJson<CompletedOrder[]>(KEYS.orders, INITIAL_ORDERS)
  );
  const [customers, setCustomers] = useState<Customer[]>(() =>
    readJson<Customer[]>(KEYS.customers, INITIAL_CUSTOMERS)
  );
  const [suppliers, setSuppliers] = useState<Supplier[]>(() =>
    readJson<Supplier[]>(KEYS.suppliers, INITIAL_SUPPLIERS)
  );
  const [movements, setMovements] = useState<StockMovement[]>(() =>
    readJson<StockMovement[]>(KEYS.movements, INITIAL_MOVEMENTS)
  );
  const [promos, setPromos] = useState<PromoCode[]>(() =>
    readJson<PromoCode[]>(KEYS.promos, INITIAL_PROMOS)
  );
  const [settings, setSettings] = useState<StoreSettings>(() =>
    readJson<StoreSettings>(KEYS.settings, INITIAL_SETTINGS)
  );
  const [cart, setCart] = useState<CartItem[]>(() =>
    readJson<CartItem[]>(KEYS.cart, [])
  );

  const [cartOpen, setCartOpen] = useState(false);
  const [checkoutModalOpen, setCheckoutModalOpen] = useState(false);
  const [posHandoffCart, setPosHandoffCart] = useState<CartItem[]>([]);

  // Payment Lab Simulator state
  const [selectedActorId, setSelectedActorId] = useState<ActorId>('cardholder');
  const [network, setNetwork] = useState<NetworkBrand>('Visa');
  const [amount, setAmount] = useState<number>(500);
  const [scenarioId, setScenarioId] = useState<ScenarioId>('approved');
  const [autoPlaySignal, setAutoPlaySignal] = useState<number>(0);

  useEffect(() => saveJson(KEYS.products, products), [products]);
  useEffect(() => saveJson(KEYS.categories, categories), [categories]);
  useEffect(() => saveJson(KEYS.orders, orders), [orders]);
  useEffect(() => saveJson(KEYS.customers, customers), [customers]);
  useEffect(() => saveJson(KEYS.suppliers, suppliers), [suppliers]);
  useEffect(() => saveJson(KEYS.movements, movements), [movements]);
  useEffect(() => saveJson(KEYS.promos, promos), [promos]);
  useEffect(() => saveJson(KEYS.settings, settings), [settings]);
  useEffect(() => saveJson(KEYS.cart, cart), [cart]);

  const cartCount = cart.reduce((s, item) => s + item.quantity, 0);

  const switchView = (view: AppView) => {
    setActiveView(view);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openAdminAt = (tab: AdminTabId, barcodeProduct: StoreProduct | null = null) => {
    setAdminInitialTab(tab);
    setFocusedBarcodeProduct(barcodeProduct);
    switchView('admin');
  };

  const scrollToSection = (id: string) => {
    if (activeView !== 'lab') {
      setActiveView('lab');
      window.setTimeout(() => {
        document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 100);
      return;
    }
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const logStockMovement = (productId: string, productName: string, delta: number, reason: string, reference?: string) => {
    setMovements((prev) => [
      {
        id: `mov-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        productId,
        productName,
        delta,
        reason,
        reference,
        createdAt: new Date().toISOString(),
      },
      ...prev,
    ]);
  };

  const handleAdjustStock = (productId: string, delta: number, reason: string, reference?: string) => {
    const prod = products.find((p) => p.id === productId);
    if (!prod) return;
    setProducts((prev) =>
      prev.map((p) => (p.id === productId ? { ...p, stock: Math.max(0, p.stock + delta) } : p))
    );
    logStockMovement(productId, prod.name, delta, reason, reference);
  };

  const handleAddToCart = (productId: string, qty = 1) => {
    setCart((prev) => {
      const existing = prev.find((i) => i.productId === productId);
      if (existing) {
        return prev.map((i) =>
          i.productId === productId ? { ...i, quantity: i.quantity + qty } : i
        );
      }
      return [...prev, { productId, quantity: qty }];
    });
  };

  const handleUpdateCartQty = (productId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((i) => (i.productId === productId ? { ...i, quantity: i.quantity + delta } : i))
        .filter((i) => i.quantity > 0)
    );
  };

  const handleCompleteOrder = (order: CompletedOrder) => {
    setOrders((prev) => [order, ...prev]);

    // Decrement stock & log stock movement
    order.items.forEach((it) => {
      logStockMovement(
        it.productId,
        it.name,
        -it.quantity,
        order.channel === 'pos' ? 'Vente Caisse POS' : 'Vente E-commerce',
        order.id
      );
    });
    setProducts((prev) =>
      prev.map((p) => {
        const sold = order.items.find((it) => it.productId === p.id);
        if (!sold) return p;
        return { ...p, stock: Math.max(0, p.stock - sold.quantity) };
      })
    );

    // Increment promo usage counter if applied
    if (order.promoCode) {
      setPromos((prev) =>
        prev.map((pr) =>
          pr.code.toUpperCase() === order.promoCode?.toUpperCase()
            ? { ...pr, usageCount: pr.usageCount + 1 }
            : pr
        )
      );
    }

    // Auto-create CRM record on new web customers
    if (order.channel === 'ecommerce' && order.customerName.trim() !== '') {
      const exists = customers.some(
        (c) =>
          c.name.toLowerCase() === order.customerName.toLowerCase() ||
          (order.customerEmail && c.email.toLowerCase() === order.customerEmail.toLowerCase())
      );
      if (!exists) {
        setCustomers((prev) => [
          {
            id: `cust-${Date.now()}`,
            name: order.customerName,
            email: order.customerEmail || '',
            phone: order.customerPhone || '',
            city: order.shippingAddress || 'Port-au-Prince',
            address: order.shippingAddress,
            notes: `Créé automatiquement depuis la commande ${order.id}`,
            createdAt: new Date().toISOString(),
          },
          ...prev,
        ]);
      }
      setCart([]);
    }
  };

  const handleUpdateOrderStatus = (orderId: string, nextStatus: OrderStatus) => {
    const existing = orders.find((o) => o.id === orderId);
    if (!existing || existing.status === nextStatus) return;

    // Restock items automatically if refunded
    if (nextStatus === 'refunded' && existing.status !== 'refunded') {
      existing.items.forEach((it) => {
        logStockMovement(it.productId, it.name, it.quantity, 'Remboursement / Retour stock', orderId);
      });
      setProducts((prev) =>
        prev.map((p) => {
          const sold = existing.items.find((it) => it.productId === p.id);
          if (!sold) return p;
          return { ...p, stock: p.stock + sold.quantity };
        })
      );
    }

    setOrders((prev) =>
      prev.map((o) => (o.id === orderId ? { ...o, status: nextStatus } : o))
    );
  };

  const handleUpdateCategory = (updated: StoreCategory, oldName: string) => {
    setCategories((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
    if (oldName !== updated.name) {
      setProducts((prev) =>
        prev.map((p) => (p.category === oldName ? { ...p, category: updated.name } : p))
      );
    }
  };

  const handleRestockProduct = (productId: string, qty: number, supplierName: string, ref: string) => {
    handleAdjustStock(productId, qty, `Réception ${supplierName}`, ref);
  };

  const handleResetDemoData = () => {
    setProducts(INITIAL_PRODUCTS);
    setCategories(INITIAL_CATEGORIES);
    setOrders(INITIAL_ORDERS);
    setCustomers(INITIAL_CUSTOMERS);
    setSuppliers(INITIAL_SUPPLIERS);
    setMovements(INITIAL_MOVEMENTS);
    setPromos(INITIAL_PROMOS);
    setSettings(INITIAL_SETTINGS);
    setCart([]);
  };

  const handleStartSimulator = () => {
    scrollToSection('simulateur');
    setAutoPlaySignal((n) => n + 1);
  };

  const handleTestScenario = (nextScenario: ScenarioId, customAmount?: number) => {
    if (typeof customAmount === 'number' && customAmount > 0) {
      setAmount(Math.round(customAmount * 100) / 100);
    }
    setScenarioId(nextScenario);
    setActiveView('lab');
    window.setTimeout(() => {
      document.getElementById('simulateur')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      setAutoPlaySignal((n) => n + 1);
    }, 140);
  };

  return (
    <div className="min-h-screen bg-[#F7F8FA] text-[#0F172A] flex flex-col">
      <Header
        activeView={activeView}
        onSelectView={(v) => {
          if (v === 'admin') {
            openAdminAt('overview', null);
          } else {
            switchView(v);
          }
        }}
        cartCount={cartCount}
        onOpenCart={() => setCartOpen(true)}
      />

      <main className="flex-1">
        {activeView === 'boutique' && (
          <EcommerceStorefront
            products={products}
            htgRate={settings.htgRate}
            cartCount={cartCount}
            onAddToCart={handleAddToCart}
            onOpenCart={() => setCartOpen(true)}
            onOpenPos={() => {
              setPosHandoffCart([]);
              switchView('pos');
            }}
            onOpenCatalog={() => openAdminAt('products', null)}
            onInspectBarcodeInStudio={(product) => openAdminAt('barcodes', product)}
          />
        )}

        {activeView === 'pos' && (
          <PosTerminal
            key={posHandoffCart.length > 0 ? `handoff-${posHandoffCart.length}` : 'pos-default'}
            products={products}
            orders={orders}
            customers={customers}
            settings={settings}
            initialCart={posHandoffCart}
            onCompleteOrder={handleCompleteOrder}
          />
        )}

        {activeView === 'admin' && (
          <AdminDashboard
            key={`${adminInitialTab}-${focusedBarcodeProduct?.id ?? 'none'}`}
            initialTab={adminInitialTab}
            focusedBarcodeProduct={focusedBarcodeProduct}
            products={products}
            categories={categories}
            orders={orders}
            customers={customers}
            suppliers={suppliers}
            movements={movements}
            promos={promos}
            settings={settings}
            onAddProduct={(p) => {
              setProducts((prev) => [p, ...prev]);
              logStockMovement(p.id, p.name, p.stock, 'Création produit', p.sku);
            }}
            onUpdateProduct={(updated) =>
              setProducts((prev) => prev.map((p) => (p.id === updated.id ? updated : p)))
            }
            onDeleteProduct={(id) => {
              setProducts((prev) => prev.filter((p) => p.id !== id));
              setCart((prev) => prev.filter((c) => c.productId !== id));
            }}
            onAdjustStock={handleAdjustStock}
            onAddCategory={(c) => setCategories((prev) => [...prev, c])}
            onUpdateCategory={handleUpdateCategory}
            onDeleteCategory={(id) => setCategories((prev) => prev.filter((c) => c.id !== id))}
            onUpdateOrderStatus={handleUpdateOrderStatus}
            onAddCustomer={(c) => setCustomers((prev) => [c, ...prev])}
            onUpdateCustomer={(c) =>
              setCustomers((prev) => prev.map((item) => (item.id === c.id ? c : item)))
            }
            onDeleteCustomer={(id) => setCustomers((prev) => prev.filter((c) => c.id !== id))}
            onAddSupplier={(s) => setSuppliers((prev) => [s, ...prev])}
            onDeleteSupplier={(id) => setSuppliers((prev) => prev.filter((s) => s.id !== id))}
            onRestockProduct={handleRestockProduct}
            onAddPromo={(p) => setPromos((prev) => [p, ...prev])}
            onTogglePromo={(id) =>
              setPromos((prev) =>
                prev.map((p) => (p.id === id ? { ...p, active: !p.active } : p))
              )
            }
            onDeletePromo={(id) => setPromos((prev) => prev.filter((p) => p.id !== id))}
            onSaveSettings={setSettings}
            onResetDemoData={handleResetDemoData}
          />
        )}

        {activeView === 'lab' && (
          <>
            <HeroSection
              onStartSimulator={handleStartSimulator}
              onJumpToPos={() => scrollToSection('pos-enterprise')}
            />

            <RealCheckoutDemo
              network={network}
              onNetworkChange={setNetwork}
              amount={amount}
              onAmountChange={setAmount}
              onScenarioTriggered={(s) => handleTestScenario(s)}
            />

            <ActorsSection
              selectedActorId={selectedActorId}
              onSelectActor={setSelectedActorId}
            />

            <PaymentSimulator
              network={network}
              onNetworkChange={setNetwork}
              amount={amount}
              onAmountChange={setAmount}
              scenarioId={scenarioId}
              onScenarioChange={setScenarioId}
              autoPlaySignal={autoPlaySignal}
            />

            <FinancialStagesSection amount={amount} onAmountChange={setAmount} />

            <FailureScenariosSection onTestScenario={(s) => handleTestScenario(s)} />

            <PosEnterpriseSection />
          </>
        )}
      </main>

      <Footer
        onSelectPaymentSection={() => switchView('boutique')}
        onNavigateView={(v) => {
          if (v === 'admin') openAdminAt('overview', null);
          else switchView(v);
        }}
      />

      <CartDrawer
        open={cartOpen}
        onClose={() => setCartOpen(false)}
        cart={cart}
        products={products}
        onUpdateQty={handleUpdateCartQty}
        onRemove={(id) => setCart((prev) => prev.filter((i) => i.productId !== id))}
        onClear={() => setCart([])}
        onCheckout={() => {
          setCartOpen(false);
          setCheckoutModalOpen(true);
        }}
        onGoToPos={() => {
          setPosHandoffCart(cart);
          setCartOpen(false);
          switchView('pos');
        }}
      />

      <EcommerceCheckoutModal
        open={checkoutModalOpen}
        onClose={() => setCheckoutModalOpen(false)}
        cart={cart}
        products={products}
        promos={promos}
        settings={settings}
        onOrderComplete={handleCompleteOrder}
        onInspectInSimulator={(s, total) => handleTestScenario(s, total)}
      />
    </div>
  );
}
