import React, { useMemo, useRef, useState } from 'react';
import {
  Search,
  ScanBarcode,
  Minus,
  Plus,
  Trash2,
  Banknote,
  CreditCard,
  Building2,
  FileCheck2,
  Smartphone,
  Printer,
  CheckCircle2,
  X,
  RotateCcw,
  Receipt,
  Copy,
  Check,
  AlertCircle,
} from 'lucide-react';
import {
  CompletedOrder,
  Customer,
  DEFAULT_HTG_RATE,
  MANUAL_METHODS_META,
  PosPaymentLeg,
  PosPaymentMethodId,
  StoreProduct,
  StoreSettings,
  formatHtg,
  formatUsd,
} from '../data/storeData';
import { ProductImage } from './ProductImage';
import { BarcodeSvg } from './BarcodeSvg';
import {
  VisaLogo,
  MastercardLogo,
  AmexLogo,
  MoncashLogo,
  NatcashLogo,
  SogebankLogo,
  UnibankLogo,
  ZelleLogo,
} from './PaymentLogos';

interface PosTerminalProps {
  products: StoreProduct[];
  orders: CompletedOrder[];
  customers?: Customer[];
  settings?: StoreSettings;
  initialCart?: Array<{ productId: string; quantity: number }>;
  onCompleteOrder: (order: CompletedOrder) => void;
}

type PosCategory = 'cash' | 'card' | 'transfer' | 'check' | 'mobile';

const PAYMENT_CATEGORIES: Array<{
  id: PosCategory;
  label: string;
  desc: string;
  icon: React.FC<{ className?: string }>;
}> = [
  { id: 'cash', label: 'Espèces', desc: 'USD ou HTG · Rendu auto', icon: Banknote },
  { id: 'card', label: 'Carte TPE', desc: 'Visa · Mastercard · Amex', icon: CreditCard },
  { id: 'transfer', label: 'Virement', desc: 'Sogebank · Unibank · Zelle', icon: Building2 },
  { id: 'check', label: 'Chèque', desc: 'Banque & N° de chèque', icon: FileCheck2 },
  { id: 'mobile', label: 'Mobile Money', desc: 'MonCash · NatCash', icon: Smartphone },
];

const BANK_TRANSFER_OPTIONS = [
  { id: 'transfer_sogebank_gds' as PosPaymentMethodId, metaId: 'sogebank_gds' as const },
  { id: 'transfer_sogebank_us' as PosPaymentMethodId, metaId: 'sogebank_us' as const },
  { id: 'transfer_unibank_us' as PosPaymentMethodId, metaId: 'unibank_us' as const },
  { id: 'transfer_zelle' as PosPaymentMethodId, metaId: 'zelle_usd' as const },
];

export const PosTerminal: React.FC<PosTerminalProps> = ({
  products,
  orders,
  customers = [],
  settings,
  initialCart = [],
  onCompleteOrder,
}) => {
  const [subTab, setSubTab] = useState<'register' | 'history'>('register');
  const [cart, setCart] = useState<Array<{ productId: string; quantity: number }>>(initialCart);
  const [searchQuery, setSearchQuery] = useState('');
  const [scanInput, setScanInput] = useState('');
  const [scanFeedback, setScanFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [selectedCategory, setSelectedCategory] = useState('Toutes');
  const [discountPct, setDiscountPct] = useState<number>(0);
  const [taxPct, setTaxPct] = useState<number>(settings?.defaultTaxPct ?? 0);
  const [customerName, setCustomerName] = useState('Client comptoir');

  // Checkout Modal State
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [activeCategory, setActiveCategory] = useState<PosCategory>('cash');
  const [paymentLegs, setPaymentLegs] = useState<PosPaymentLeg[]>([]);
  const [legAmountInput, setLegAmountInput] = useState<string>('');

  // Method-specific fields
  const [cashCurrency, setCashCurrency] = useState<'USD' | 'HTG'>('USD');
  const [cashTenderedInput, setCashTenderedInput] = useState<string>('');
  const [cardLast4, setCardLast4] = useState('4242');
  const [cardNetwork, setCardNetwork] = useState<'Visa' | 'Mastercard' | 'Amex'>('Visa');
  const [selectedBankId, setSelectedBankId] = useState<PosPaymentMethodId>('transfer_sogebank_gds');
  const [transferRef, setTransferRef] = useState('');
  const [checkNumber, setCheckNumber] = useState('');
  const [checkBank, setCheckBank] = useState('Sogebank');
  const [mobileProvider, setMobileProvider] = useState<'moncash' | 'natcash'>('moncash');
  const [mobileRef, setMobileRef] = useState('');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Completed Receipt State
  const [receiptOrder, setReceiptOrder] = useState<CompletedOrder | null>(null);
  const scanRef = useRef<HTMLInputElement | null>(null);

  const categories = useMemo(
    () => ['Toutes', ...Array.from(new Set(products.map((p) => p.category)))],
    [products]
  );

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products.filter((p) => {
      if (selectedCategory !== 'Toutes' && p.category !== selectedCategory) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.brand.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        (p.manufacturerBarcode ?? '').toLowerCase().includes(q) ||
        p.internalBarcode.toLowerCase().includes(q)
      );
    });
  }, [products, selectedCategory, searchQuery]);

  const cartLines = useMemo(
    () =>
      cart
        .map((item) => {
          const product = products.find((p) => p.id === item.productId);
          if (!product) return null;
          return { ...item, product, lineTotal: product.priceUsd * item.quantity };
        })
        .filter((l): l is NonNullable<typeof l> => Boolean(l)),
    [cart, products]
  );

  const subtotalUsd = cartLines.reduce((sum, l) => sum + l.lineTotal, 0);
  const discountUsd = Math.round(subtotalUsd * (discountPct / 100) * 100) / 100;
  const taxable = Math.max(0, subtotalUsd - discountUsd);
  const taxUsd = Math.round(taxable * (taxPct / 100) * 100) / 100;
  const totalUsd = Math.round((taxable + taxUsd) * 100) / 100;

  const totalPaidUsd = Math.round(paymentLegs.reduce((s, l) => s + l.amountUsd, 0) * 100) / 100;
  const remainingUsd = Math.max(0, Math.round((totalUsd - totalPaidUsd) * 100) / 100);

  const addProductToCart = (productId: string) => {
    setCart((prev) => {
      const existing = prev.find((item) => item.productId === productId);
      if (existing) {
        return prev.map((item) =>
          item.productId === productId ? { ...item, quantity: item.quantity + 1 } : item
        );
      }
      return [...prev, { productId, quantity: 1 }];
    });
  };

  const updateCartQty = (productId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) =>
          item.productId === productId ? { ...item, quantity: item.quantity + delta } : item
        )
        .filter((item) => item.quantity > 0)
    );
  };

  const handleSelectProductTile = (product: StoreProduct) => {
    const code = product.manufacturerBarcode || product.internalBarcode;
    addProductToCart(product.id);
    setScanInput(`${product.name} — ${code}`);
    setScanFeedback({ type: 'ok', text: `Ajouté : ${product.name} · ${code}` });
    window.setTimeout(() => setScanFeedback(null), 2600);
  };

  const handleScanSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const raw = scanInput.trim();
    if (!raw) return;

    // Support both raw barcode/SKU and formatted "Product Name — CODE" value
    const extracted = raw.includes('—') ? raw.split('—').pop()?.trim() ?? raw : raw;
    const code = extracted.toLowerCase();
    const fullLower = raw.toLowerCase();

    const match = products.find(
      (p) =>
        (p.manufacturerBarcode ?? '').toLowerCase() === code ||
        p.internalBarcode.toLowerCase() === code ||
        p.sku.toLowerCase() === code ||
        p.name.toLowerCase() === fullLower
    );

    if (match) {
      const displayCode = match.manufacturerBarcode || match.internalBarcode;
      addProductToCart(match.id);
      setScanInput(`${match.name} — ${displayCode}`);
      setScanFeedback({ type: 'ok', text: `Ajouté : ${match.name} · ${displayCode}` });
    } else {
      setScanFeedback({
        type: 'err',
        text: `Aucun produit avec le code « ${raw} »`,
      });
    }

    window.setTimeout(() => setScanFeedback(null), 2600);
  };

  const openCheckout = () => {
    if (cartLines.length === 0) return;
    setPaymentLegs([]);
    setLegAmountInput(totalUsd.toFixed(2));
    setCashTenderedInput(totalUsd.toFixed(2));
    setTransferRef('');
    setCheckNumber('');
    setMobileRef('');
    setActiveCategory('cash');
    setCheckoutOpen(true);
  };

  const parsedLegUsd = useMemo(() => {
    const num = Number(legAmountInput.replace(',', '.'));
    if (!Number.isFinite(num) || num <= 0) return remainingUsd;
    return Math.min(remainingUsd, Math.round(num * 100) / 100);
  }, [legAmountInput, remainingUsd]);

  const selectedBankConfig = useMemo(() => {
    const found = BANK_TRANSFER_OPTIONS.find((b) => b.id === selectedBankId) ?? BANK_TRANSFER_OPTIONS[0];
    return MANUAL_METHODS_META.find((m) => m.id === found.metaId)!;
  }, [selectedBankId]);

  const selectedMobileConfig = useMemo(
    () => MANUAL_METHODS_META.find((m) => m.id === mobileProvider)!,
    [mobileProvider]
  );

  const activeHtgRate = settings?.htgRate ?? DEFAULT_HTG_RATE;
  const cashRate = cashCurrency === 'HTG' ? activeHtgRate : 1;
  const cashDueInCurrency = Math.round(parsedLegUsd * cashRate * 100) / 100;
  const cashTenderedInCurrency = Number(cashTenderedInput.replace(',', '.')) || 0;
  const cashShortfallInCurrency = Math.max(
    0,
    Math.round((cashDueInCurrency - cashTenderedInCurrency) * 100) / 100
  );
  const cashChangeInCurrency = Math.max(
    0,
    Math.round((cashTenderedInCurrency - cashDueInCurrency) * 100) / 100
  );
  const cashChangeUsd = Math.round((cashChangeInCurrency / cashRate) * 100) / 100;
  const cashTenderedUsdLive = Math.round((cashTenderedInCurrency / cashRate) * 100) / 100;

  const priorTenderedUsd = paymentLegs.reduce(
    (s, l) => s + (typeof l.tenderedUsd === 'number' ? l.tenderedUsd : l.amountUsd),
    0
  );
  const priorChangeUsd = paymentLegs.reduce((s, l) => s + (l.changeUsd ?? 0), 0);
  const liveTotalReceivedUsd =
    Math.round(
      (priorTenderedUsd +
        (remainingUsd > 0
          ? activeCategory === 'cash'
            ? cashTenderedUsdLive
            : parsedLegUsd
          : 0)) *
        100
    ) / 100;
  const liveTotalChangeUsd =
    Math.round(
      (priorChangeUsd + (remainingUsd > 0 && activeCategory === 'cash' ? cashChangeUsd : 0)) * 100
    ) / 100;

  const handleCopyText = (val: string, key: string) => {
    if (navigator.clipboard) navigator.clipboard.writeText(val).catch(() => {});
    setCopiedKey(key);
    window.setTimeout(() => setCopiedKey(null), 1600);
  };

  const buildCurrentLeg = (): PosPaymentLeg | null => {
    if (remainingUsd <= 0 || parsedLegUsd <= 0) return null;
    const id = `leg-${Date.now()}-${Math.floor(Math.random() * 1000)}`;

    if (activeCategory === 'cash') {
      const tendered = cashTenderedInCurrency >= cashDueInCurrency ? cashTenderedInCurrency : cashDueInCurrency;
      const changeCur = Math.max(0, Math.round((tendered - cashDueInCurrency) * 100) / 100);
      return {
        id,
        method: 'cash',
        label: `Espèces (${cashCurrency})`,
        amountUsd: parsedLegUsd,
        currency: cashCurrency,
        amountInCurrency: cashDueInCurrency,
        tenderedUsd: Math.round((tendered / cashRate) * 100) / 100,
        changeUsd: Math.round((changeCur / cashRate) * 100) / 100,
        tenderedInCurrency: Math.round(tendered * 100) / 100,
        changeInCurrency: changeCur,
      };
    }

    if (activeCategory === 'card') {
      return {
        id,
        method: 'card',
        label: `Carte TPE (${cardNetwork} •••• ${cardLast4.slice(-4) || '0000'})`,
        amountUsd: parsedLegUsd,
        currency: 'USD',
        amountInCurrency: parsedLegUsd,
        reference: `AUTH-${Math.floor(100000 + Math.random() * 899999)}`,
      };
    }

    if (activeCategory === 'transfer') {
      const inCur = Math.round(parsedLegUsd * selectedBankConfig.rate * 100) / 100;
      return {
        id,
        method: selectedBankId,
        label: `Virement ${selectedBankConfig.name}`,
        amountUsd: parsedLegUsd,
        currency: selectedBankConfig.currency,
        amountInCurrency: inCur,
        reference: transferRef.trim() || `VIR-${Math.floor(10000 + Math.random() * 89999)}`,
      };
    }

    if (activeCategory === 'check') {
      return {
        id,
        method: 'check',
        label: `Chèque ${checkBank.trim() || 'Banque'}`,
        amountUsd: parsedLegUsd,
        currency: 'USD',
        amountInCurrency: parsedLegUsd,
        bankName: checkBank.trim() || 'Non précisée',
        checkNumber: checkNumber.trim() || `CHQ-${Math.floor(1000 + Math.random() * 8999)}`,
      };
    }

    const inCur = Math.round(parsedLegUsd * selectedMobileConfig.rate * 100) / 100;
    return {
      id,
      method: mobileProvider,
      label: selectedMobileConfig.name,
      amountUsd: parsedLegUsd,
      currency: selectedMobileConfig.currency,
      amountInCurrency: inCur,
      reference: mobileRef.trim() || `${mobileProvider === 'moncash' ? 'MC' : 'NC'}-${Math.floor(100000 + Math.random() * 899999)}`,
    };
  };

  const handleAddPaymentLeg = () => {
    const leg = buildCurrentLeg();
    if (!leg) return;
    const nextLegs = [...paymentLegs, leg];
    setPaymentLegs(nextLegs);
    const nextRemaining = Math.max(
      0,
      Math.round((totalUsd - nextLegs.reduce((s, l) => s + l.amountUsd, 0)) * 100) / 100
    );
    setLegAmountInput(nextRemaining.toFixed(2));
    setCashTenderedInput((nextRemaining * cashRate).toFixed(2));
    setTransferRef('');
    setCheckNumber('');
    setMobileRef('');
  };

  const handleFinalizeSale = () => {
    let finalLegs = paymentLegs;
    if (remainingUsd > 0) {
      const leg = buildCurrentLeg();
      if (!leg) return;
      finalLegs = [...paymentLegs, leg];
    }

    const hasPendingCheckOrTransfer = finalLegs.some(
      (l) => l.method === 'check' || l.method.startsWith('transfer_')
    );

    const order: CompletedOrder = {
      id: `POS-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 8999)}`,
      channel: 'pos',
      createdAt: new Date().toISOString(),
      customerName: customerName.trim() || 'Client comptoir',
      items: cartLines.map((l) => ({
        productId: l.product.id,
        name: l.product.name,
        quantity: l.quantity,
        unitPriceUsd: l.product.priceUsd,
        barcode: l.product.manufacturerBarcode || l.product.internalBarcode,
      })),
      subtotalUsd,
      discountUsd,
      taxUsd,
      totalUsd,
      payments: finalLegs,
      status: hasPendingCheckOrTransfer ? 'pending_verification' : 'paid',
    };

    onCompleteOrder(order);
    setCheckoutOpen(false);
    setReceiptOrder(order);
    setCart([]);
    setDiscountPct(0);
    setPaymentLegs([]);
  };

  const summaryByMethod = useMemo(() => {
    const map = new Map<string, number>();
    orders.forEach((o) => {
      o.payments.forEach((p) => {
        const key = p.label.split(' (')[0];
        map.set(key, Math.round(((map.get(key) ?? 0) + p.amountUsd) * 100) / 100);
      });
    });
    return Array.from(map.entries()).sort((a, b) => b[1] - a[1]);
  }, [orders]);

  return (
    <section className="bg-[#F7F8FA] min-h-[calc(100vh-4rem)] py-6 sm:py-8">
      <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8">
        {/* Workspace Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0F172A]">
              Caisse POS Comptoir
            </h1>
            <p className="text-xs sm:text-sm text-[#64748B] mt-1">
              Encaissement rapide par scan code-barres · Espèces, Carte TPE, Virement, Chèque, MonCash et NatCash
            </p>
          </div>

          <div className="inline-flex items-center p-1 bg-white border border-[#E5E9F0] rounded-xl self-start sm:self-auto">
            <button
              type="button"
              onClick={() => setSubTab('register')}
              className={`px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                subTab === 'register'
                  ? 'bg-[#0F172A] text-white'
                  : 'text-[#475569] hover:text-[#0F172A]'
              }`}
            >
              Caisse active
            </button>
            <button
              type="button"
              onClick={() => setSubTab('history')}
              className={`px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer tabular-nums ${
                subTab === 'history'
                  ? 'bg-[#0F172A] text-white'
                  : 'text-[#475569] hover:text-[#0F172A]'
              }`}
            >
              Historique ({orders.length})
            </button>
          </div>
        </div>

        {subTab === 'register' ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* LEFT: Scanner + Products Grid */}
            <div className="lg:col-span-7 xl:col-span-8 min-w-0 space-y-4">
              {/* Scan & Search Bar */}
              <div className="bg-white border border-[#E5E9F0] rounded-2xl p-4 space-y-3">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <form onSubmit={handleScanSubmit} className="relative">
                    <ScanBarcode className="w-4 h-4 text-[#1D4ED8] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      ref={scanRef}
                      type="text"
                      value={scanInput}
                      onChange={(e) => setScanInput(e.target.value)}
                      placeholder="Scanner code-barres + Entrée (ex. 3017620422003)"
                      className="w-full pl-9 pr-20 py-2.5 text-sm font-mono bg-[#F8FAFC] border border-[#CBD5E1] rounded-lg focus:outline-none focus:border-[#1D4ED8] focus:bg-white"
                    />
                    <button
                      type="submit"
                      className="absolute right-1.5 top-1/2 -translate-y-1/2 px-2.5 py-1.5 text-xs font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-md cursor-pointer"
                    >
                      Ajouter
                    </button>
                  </form>

                  <div className="relative">
                    <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="search"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Filtrer par nom, marque ou SKU..."
                      className="w-full pl-9 pr-3 py-2.5 text-sm bg-[#F8FAFC] border border-[#CBD5E1] rounded-lg focus:outline-none focus:border-[#1D4ED8] focus:bg-white"
                    />
                  </div>
                </div>

                {scanFeedback && (
                  <div
                    className={`flex items-center gap-2 text-xs font-medium px-3 py-2 rounded-lg ${
                      scanFeedback.type === 'ok'
                        ? 'bg-[#ECFDF5] text-[#047857]'
                        : 'bg-[#FEF2F2] text-[#B91C1C]'
                    }`}
                  >
                    {scanFeedback.type === 'ok' ? (
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                    ) : (
                      <AlertCircle className="w-4 h-4 shrink-0" />
                    )}
                    <span>{scanFeedback.text}</span>
                  </div>
                )}

                <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                  {categories.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setSelectedCategory(cat)}
                      className={`px-3 py-1.5 text-xs font-semibold rounded-lg whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                        selectedCategory === cat
                          ? 'bg-[#1D4ED8] text-white'
                          : 'bg-[#F8FAFC] text-[#475569] hover:bg-[#E2E8F0]'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>

              {/* Compact Clickable Product Tiles */}
              <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-3">
                {filteredProducts.map((product) => {
                  const inCart = cart.find((i) => i.productId === product.id)?.quantity ?? 0;
                  return (
                    <button
                      key={product.id}
                      type="button"
                      onClick={() => handleSelectProductTile(product)}
                      className={`group text-left bg-white rounded-xl border overflow-hidden transition-all cursor-pointer flex flex-col ${
                        inCart > 0
                          ? 'border-[#1D4ED8] ring-1 ring-[#1D4ED8]/30'
                          : 'border-[#E5E9F0] hover:border-[#94A3B8]'
                      }`}
                    >
                      <div className="relative w-full">
                        <ProductImage
                          src={product.imageUrl}
                          alt={product.name}
                          category={product.category}
                          aspectClass="aspect-[4/3] w-full"
                        />
                        {inCart > 0 && (
                          <span className="absolute top-2 right-2 bg-[#1D4ED8] text-white font-mono text-[11px] font-bold px-2 py-0.5 rounded-md tabular-nums">
                            ×{inCart}
                          </span>
                        )}
                      </div>
                      <div className="p-3 flex-1 flex flex-col justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-[#0F172A] line-clamp-2 leading-snug">
                            {product.name}
                          </p>
                          <p className="mt-1 font-mono text-[10px] text-[#64748B] truncate tabular-nums">
                            {product.manufacturerBarcode || product.internalBarcode}
                          </p>
                        </div>
                        <div className="flex items-baseline justify-between gap-1 pt-1">
                          <span className="font-mono text-sm font-bold text-[#1D4ED8] tabular-nums whitespace-nowrap">
                            {formatUsd(product.priceUsd)}
                          </span>
                          <span className="text-[10px] text-[#64748B] tabular-nums">
                            Stock {product.stock}
                          </span>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* RIGHT: Active Register Cart */}
            <div className="lg:col-span-5 xl:col-span-4 min-w-0 lg:sticky lg:top-20">
              <div className="bg-white border border-[#E5E9F0] rounded-2xl overflow-hidden flex flex-col">
                <div className="px-4 sm:px-5 py-3.5 bg-[#0F172A] text-white flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <Receipt className="w-4 h-4 text-slate-300 shrink-0" />
                    <h2 className="font-display text-sm font-bold truncate">
                      Ticket en cours ({cartLines.reduce((s, l) => s + l.quantity, 0)})
                    </h2>
                  </div>
                  {cartLines.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setCart([])}
                      className="text-xs text-slate-300 hover:text-white cursor-pointer whitespace-nowrap"
                    >
                      Vider
                    </button>
                  )}
                </div>

                <div className="p-4 border-b border-[#E5E9F0] space-y-2">
                  <label className="block">
                    <span className="text-[11px] font-medium text-[#64748B] block mb-1">
                      Client / Compte CRM
                    </span>
                    <select
                      value={customers.some((c) => c.name === customerName) ? customerName : '__custom__'}
                      onChange={(e) => {
                        if (e.target.value !== '__custom__') setCustomerName(e.target.value);
                      }}
                      className="w-full px-3 py-2 text-xs bg-white border border-[#CBD5E1] rounded-lg mb-1.5"
                    >
                      <option value="Client comptoir">Client comptoir (anonyme)</option>
                      {customers.map((c) => (
                        <option key={c.id} value={c.name}>
                          {c.name} · {c.city}
                        </option>
                      ))}
                      <option value="__custom__">Autre nom libre...</option>
                    </select>
                    <input
                      type="text"
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder="Nom sur le ticket"
                      className="w-full px-3 py-1.5 text-xs bg-[#F8FAFC] border border-[#CBD5E1] rounded-lg focus:outline-none focus:border-[#1D4ED8]"
                    />
                  </label>
                </div>

                <div className="max-h-[300px] overflow-y-auto px-4 divide-y divide-[#F1F5F9]">
                  {cartLines.length === 0 ? (
                    <div className="py-10 text-center">
                      <p className="text-sm font-medium text-[#475569]">Ticket vide</p>
                      <p className="text-xs text-[#94A3B8] mt-1">
                        Cliquez sur un produit ou scannez un code-barres pour commencer.
                      </p>
                    </div>
                  ) : (
                    cartLines.map(({ product, quantity, lineTotal }) => (
                      <div key={product.id} className="py-3 flex items-center gap-2.5">
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-semibold text-[#0F172A] truncate">
                            {product.name}
                          </p>
                          <p className="font-mono text-[11px] text-[#64748B] tabular-nums">
                            {formatUsd(product.priceUsd)} / unité
                          </p>
                        </div>
                        <div className="inline-flex items-center border border-[#E2E8F0] rounded-lg bg-[#F8FAFC] shrink-0">
                          <button
                            type="button"
                            onClick={() => updateCartQty(product.id, -1)}
                            className="w-7 h-7 flex items-center justify-center text-[#334155] hover:text-[#0F172A] cursor-pointer"
                            aria-label="Réduire"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="px-2 font-mono text-xs font-semibold tabular-nums">
                            {quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => updateCartQty(product.id, 1)}
                            className="w-7 h-7 flex items-center justify-center text-[#334155] hover:text-[#0F172A] cursor-pointer"
                            aria-label="Augmenter"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>
                        <div className="text-right shrink-0 w-20">
                          <p className="font-mono text-xs font-bold text-[#0F172A] tabular-nums">
                            {formatUsd(lineTotal).replace(' USD', '')}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => updateCartQty(product.id, -quantity)}
                          aria-label="Supprimer"
                          className="p-1 text-[#94A3B8] hover:text-[#B91C1C] cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))
                  )}
                </div>

                {/* Totals & Discount */}
                <div className="p-4 sm:p-5 bg-[#F8FAFC] border-t border-[#E5E9F0] space-y-3">
                  <div className="grid grid-cols-2 gap-2.5">
                    <label className="block">
                      <span className="text-[11px] text-[#64748B] block mb-1">Remise (%)</span>
                      <input
                        type="number"
                        min={0}
                        max={50}
                        step={1}
                        value={discountPct}
                        onChange={(e) => setDiscountPct(Math.max(0, Math.min(50, Number(e.target.value) || 0)))}
                        className="w-full px-2.5 py-1.5 text-xs font-mono bg-white border border-[#CBD5E1] rounded-lg tabular-nums"
                      />
                    </label>
                    <label className="block">
                      <span className="text-[11px] text-[#64748B] block mb-1">Taxe TCA (%)</span>
                      <input
                        type="number"
                        min={0}
                        max={25}
                        step={0.5}
                        value={taxPct}
                        onChange={(e) => setTaxPct(Math.max(0, Math.min(25, Number(e.target.value) || 0)))}
                        className="w-full px-2.5 py-1.5 text-xs font-mono bg-white border border-[#CBD5E1] rounded-lg tabular-nums"
                      />
                    </label>
                  </div>

                  <div className="space-y-1.5 text-xs pt-2 border-t border-[#E5E9F0]">
                    <div className="flex justify-between text-[#475569]">
                      <span>Sous-total</span>
                      <span className="font-mono tabular-nums">{formatUsd(subtotalUsd)}</span>
                    </div>
                    {discountUsd > 0 && (
                      <div className="flex justify-between text-[#B45309]">
                        <span>Remise ({discountPct}%)</span>
                        <span className="font-mono tabular-nums">-{formatUsd(discountUsd)}</span>
                      </div>
                    )}
                    {taxUsd > 0 && (
                      <div className="flex justify-between text-[#475569]">
                        <span>Taxe ({taxPct}%)</span>
                        <span className="font-mono tabular-nums">+{formatUsd(taxUsd)}</span>
                      </div>
                    )}
                    <div className="flex items-baseline justify-between pt-2 border-t border-[#E5E9F0]">
                      <span className="text-sm font-bold text-[#0F172A]">Total à encaisser</span>
                      <span className="font-mono text-xl font-bold text-[#1D4ED8] tabular-nums">
                        {formatUsd(totalUsd)}
                      </span>
                    </div>
                    <div className="flex justify-between text-[11px] text-[#64748B]">
                      <span>Équivalent gourdes (133,50)</span>
                      <span className="font-mono tabular-nums">
                        {formatHtg(totalUsd * DEFAULT_HTG_RATE)}
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={cartLines.length === 0}
                    onClick={openCheckout}
                    className="w-full py-3 px-4 text-sm font-semibold text-white bg-[#059669] hover:bg-[#047857] disabled:bg-[#CBD5E1] disabled:cursor-not-allowed rounded-lg transition-colors cursor-pointer"
                  >
                    Encaisser {cartLines.length > 0 ? formatUsd(totalUsd) : ''}
                  </button>
                </div>
              </div>
            </div>
          </div>
        ) : (
          /* HISTORY TAB */
          <div className="space-y-6">
            {summaryByMethod.length > 0 && (
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
                {summaryByMethod.map(([label, total]) => (
                  <div key={label} className="bg-white border border-[#E5E9F0] rounded-xl p-4">
                    <p className="text-xs text-[#64748B] truncate">{label}</p>
                    <p className="mt-1 font-mono text-lg font-bold text-[#0F172A] tabular-nums">
                      {formatUsd(total)}
                    </p>
                  </div>
                ))}
              </div>
            )}

            <div className="bg-white border border-[#E5E9F0] rounded-2xl overflow-hidden">
              {orders.length === 0 ? (
                <div className="p-10 text-center">
                  <p className="font-display text-base font-bold text-[#0F172A]">
                    Aucune vente enregistrée pour le moment
                  </p>
                  <p className="text-sm text-[#64748B] mt-1">
                    Validez un encaissement en caisse POS ou une commande boutique pour voir apparaître le journal ici.
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto table-scroll">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-[#F8FAFC] border-b border-[#E5E9F0] text-xs text-[#64748B]">
                      <tr>
                        <th className="py-3 px-4 font-semibold">Référence</th>
                        <th className="py-3 px-4 font-semibold">Canal</th>
                        <th className="py-3 px-4 font-semibold">Client</th>
                        <th className="py-3 px-4 font-semibold">Moyens utilisés</th>
                        <th className="py-3 px-4 font-semibold">Statut</th>
                        <th className="py-3 px-4 font-semibold text-right">Total</th>
                        <th className="py-3 px-4 font-semibold text-right">Ticket</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#F1F5F9]">
                      {orders.map((order) => (
                        <tr key={order.id} className="hover:bg-[#F8FAFC]">
                          <td className="py-3 px-4 font-mono text-xs font-semibold text-[#0F172A] whitespace-nowrap">
                            {order.id}
                          </td>
                          <td className="py-3 px-4 text-xs text-[#475569] whitespace-nowrap">
                            {order.channel === 'pos' ? 'Caisse POS' : 'E-commerce'}
                          </td>
                          <td className="py-3 px-4 text-xs text-[#0F172A] whitespace-nowrap">
                            {order.customerName}
                          </td>
                          <td className="py-3 px-4 text-xs text-[#475569]">
                            {order.payments.map((p) => p.label).join(' + ')}
                          </td>
                          <td className="py-3 px-4 text-xs font-medium whitespace-nowrap">
                            {order.status === 'paid' ? (
                              <span className="text-[#047857]">Payé</span>
                            ) : (
                              <span className="text-[#B45309]">À vérifier</span>
                            )}
                          </td>
                          <td className="py-3 px-4 font-mono text-xs font-bold text-[#0F172A] text-right tabular-nums whitespace-nowrap">
                            {formatUsd(order.totalUsd)}
                          </td>
                          <td className="py-3 px-4 text-right">
                            <button
                              type="button"
                              onClick={() => setReceiptOrder(order)}
                              className="text-xs font-semibold text-[#1D4ED8] hover:underline cursor-pointer"
                            >
                              Voir
                            </button>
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
      </div>

      {/* POS Multi-Method Payment Modal */}
      {checkoutOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Encaissement caisse POS"
          onClick={() => setCheckoutOpen(false)}
        >
          <div
            className="bg-white rounded-2xl max-w-4xl w-full max-h-[92vh] overflow-y-auto shadow-2xl border border-[#E5E9F0]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-[#E5E9F0] flex items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-lg font-bold text-[#0F172A]">
                  Encaissement caisse POS
                </h2>
                <p className="text-xs text-[#64748B]">
                  Payez en une seule méthode ou combinez plusieurs paiements (paiement mixte)
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCheckoutOpen(false)}
                className="p-2 text-[#475569] hover:text-[#0F172A] hover:bg-[#F1F5F9] rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12">
              {/* Left: Method Selector + Details */}
              <div className="lg:col-span-8 p-5 space-y-5 border-b lg:border-b-0 lg:border-r border-[#E5E9F0]">
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                  {PAYMENT_CATEGORIES.map((cat) => {
                    const Icon = cat.icon;
                    const active = activeCategory === cat.id;
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => setActiveCategory(cat.id)}
                        className={`p-3 rounded-xl border text-left transition-all cursor-pointer flex flex-col gap-1.5 ${
                          active
                            ? 'border-[#1D4ED8] bg-[#EFF6FF] ring-1 ring-[#1D4ED8]'
                            : 'border-[#E2E8F0] bg-white hover:border-[#CBD5E1]'
                        }`}
                      >
                        <Icon className={`w-4 h-4 ${active ? 'text-[#1D4ED8]' : 'text-[#475569]'}`} />
                        <span className="text-xs font-bold text-[#0F172A]">{cat.label}</span>
                        <span className="text-[10px] text-[#64748B] leading-tight">{cat.desc}</span>
                      </button>
                    );
                  })}
                </div>

                {/* Amount to allocate in this payment leg */}
                <div className="bg-[#F8FAFC] border border-[#E5E9F0] rounded-xl p-4 flex flex-col sm:flex-row sm:items-end gap-3">
                  <label className="flex-1 block">
                    <span className="text-xs font-medium text-[#475569] block mb-1">
                      Montant à régler par ce moyen (USD)
                    </span>
                    <input
                      type="number"
                      min={0.01}
                      max={remainingUsd}
                      step={0.01}
                      value={legAmountInput}
                      onChange={(e) => {
                        setLegAmountInput(e.target.value);
                        const v = Number(e.target.value) || 0;
                        if (activeCategory === 'cash') {
                          setCashTenderedInput((v * cashRate).toFixed(2));
                        }
                      }}
                      className="w-full px-3 py-2 text-base font-mono font-bold bg-white border border-[#CBD5E1] rounded-lg tabular-nums"
                    />
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setLegAmountInput(remainingUsd.toFixed(2));
                      setCashTenderedInput((remainingUsd * cashRate).toFixed(2));
                    }}
                    className="px-3.5 py-2.5 text-xs font-semibold text-[#1D4ED8] bg-white hover:bg-[#EFF6FF] border border-[#BFDBFE] rounded-lg whitespace-nowrap cursor-pointer"
                  >
                    Tout le reste ({formatUsd(remainingUsd)})
                  </button>
                </div>

                {/* CASH PANEL */}
                {activeCategory === 'cash' && (
                  <div className="space-y-4">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-medium text-[#475569]">Devise reçue :</span>
                      {(['USD', 'HTG'] as const).map((cur) => (
                        <button
                          key={cur}
                          type="button"
                          onClick={() => {
                            setCashCurrency(cur);
                            const rate = cur === 'HTG' ? DEFAULT_HTG_RATE : 1;
                            setCashTenderedInput((parsedLegUsd * rate).toFixed(2));
                          }}
                          className={`px-3 py-1.5 text-xs font-semibold rounded-lg cursor-pointer ${
                            cashCurrency === cur
                              ? 'bg-[#0F172A] text-white'
                              : 'bg-[#F1F5F9] text-[#475569] hover:text-[#0F172A]'
                          }`}
                        >
                          {cur}
                        </button>
                      ))}
                      {cashCurrency === 'HTG' && (
                        <span className="text-[11px] font-mono text-[#64748B]">
                          1 USD = 133,50 HTG
                        </span>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <label className="block">
                        <span className="text-xs text-[#64748B] block mb-1">
                          Montant remis par le client ({cashCurrency})
                        </span>
                        <input
                          type="number"
                          min={0}
                          step={cashCurrency === 'HTG' ? 50 : 1}
                          value={cashTenderedInput}
                          onChange={(e) => setCashTenderedInput(e.target.value)}
                          className="w-full px-3 py-2.5 text-base font-mono font-bold bg-white border border-[#CBD5E1] rounded-lg tabular-nums"
                        />
                      </label>
                      <div
                        className={`rounded-lg px-3.5 py-2.5 flex flex-col justify-center border ${
                          cashShortfallInCurrency > 0
                            ? 'bg-[#FFFBEB] border-[#FDE68A]'
                            : 'bg-[#ECFDF5] border-[#A7F3D0]'
                        }`}
                      >
                        <span
                          className={`text-[11px] font-medium ${
                            cashShortfallInCurrency > 0 ? 'text-[#B45309]' : 'text-[#047857]'
                          }`}
                        >
                          {cashShortfallInCurrency > 0
                            ? 'Montant manquant'
                            : 'Monnaie à rendre (temps réel)'}
                        </span>
                        <span
                          className={`font-mono text-lg font-bold tabular-nums ${
                            cashShortfallInCurrency > 0 ? 'text-[#B45309]' : 'text-[#047857]'
                          }`}
                        >
                          {cashShortfallInCurrency > 0
                            ? cashCurrency === 'USD'
                              ? formatUsd(cashShortfallInCurrency)
                              : formatHtg(cashShortfallInCurrency)
                            : cashCurrency === 'USD'
                            ? formatUsd(cashChangeInCurrency)
                            : formatHtg(cashChangeInCurrency)}
                        </span>
                        {cashCurrency === 'HTG' && (
                          <span
                            className={`font-mono text-[10px] tabular-nums ${
                              cashShortfallInCurrency > 0 ? 'text-[#B45309]/80' : 'text-[#047857]/80'
                            }`}
                          >
                            ≈{' '}
                            {formatUsd(
                              cashShortfallInCurrency > 0
                                ? cashShortfallInCurrency / cashRate
                                : cashChangeUsd
                            )}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {(cashCurrency === 'USD' ? [10, 20, 50, 100, 500] : [500, 1000, 2500, 5000, 10000]).map(
                        (bill) => (
                          <button
                            key={bill}
                            type="button"
                            onClick={() => setCashTenderedInput(String(bill))}
                            className="px-3 py-1.5 text-xs font-mono font-semibold bg-[#F8FAFC] hover:bg-[#E2E8F0] border border-[#CBD5E1] rounded-lg cursor-pointer tabular-nums"
                          >
                            {bill.toLocaleString('fr-FR')} {cashCurrency}
                          </button>
                        )
                      )}
                      <button
                        type="button"
                        onClick={() => setCashTenderedInput(cashDueInCurrency.toFixed(2))}
                        className="px-3 py-1.5 text-xs font-semibold text-[#1D4ED8] bg-[#EFF6FF] hover:bg-[#DBEAFE] rounded-lg cursor-pointer"
                      >
                        Montant exact
                      </button>
                    </div>
                  </div>
                )}

                {/* CARD TPE PANEL */}
                {activeCategory === 'card' && (
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center gap-2">
                      {(['Visa', 'Mastercard', 'Amex'] as const).map((brand) => (
                        <button
                          key={brand}
                          type="button"
                          onClick={() => setCardNetwork(brand)}
                          className={`inline-flex items-center gap-2 px-3 py-2 rounded-xl border cursor-pointer ${
                            cardNetwork === brand
                              ? 'border-[#1D4ED8] bg-[#EFF6FF]'
                              : 'border-[#E2E8F0] bg-white'
                          }`}
                        >
                          {brand === 'Visa' && <VisaLogo className="h-3.5 w-auto" />}
                          {brand === 'Mastercard' && <MastercardLogo className="h-4 w-auto" />}
                          {brand === 'Amex' && <AmexLogo className="h-4 w-auto" />}
                          <span className="text-xs font-semibold text-[#0F172A]">{brand}</span>
                        </button>
                      ))}
                    </div>
                    <label className="block max-w-xs">
                      <span className="text-xs text-[#64748B] block mb-1">
                        4 derniers chiffres du ticket TPE
                      </span>
                      <input
                        type="text"
                        maxLength={4}
                        value={cardLast4}
                        onChange={(e) => setCardLast4(e.target.value.replace(/\D/g, '').slice(0, 4))}
                        className="w-full px-3 py-2 font-mono text-sm bg-white border border-[#CBD5E1] rounded-lg"
                      />
                    </label>
                  </div>
                )}

                {/* BANK TRANSFER PANEL */}
                {activeCategory === 'transfer' && (
                  <div className="space-y-3">
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {BANK_TRANSFER_OPTIONS.map((opt) => {
                        const meta = MANUAL_METHODS_META.find((m) => m.id === opt.metaId)!;
                        const active = selectedBankId === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => setSelectedBankId(opt.id)}
                            className={`p-2.5 rounded-xl border text-left cursor-pointer flex flex-col gap-1.5 ${
                              active ? 'border-[#1D4ED8] bg-[#EFF6FF]' : 'border-[#E2E8F0] bg-white'
                            }`}
                          >
                            <div className="h-6 flex items-center">
                              {opt.metaId === 'sogebank_gds' && <SogebankLogo variant="gds" className="h-5 w-auto" />}
                              {opt.metaId === 'sogebank_us' && <SogebankLogo variant="usd" className="h-5 w-auto" />}
                              {opt.metaId === 'unibank_us' && <UnibankLogo variant="usd" className="h-5 w-auto" />}
                              {opt.metaId === 'zelle_usd' && <ZelleLogo className="h-4 w-auto" />}
                            </div>
                            <span className="text-[11px] font-bold text-[#0F172A] truncate">{meta.name}</span>
                            <span className="text-[10px] font-mono text-[#64748B] truncate">{meta.rateLabel}</span>
                          </button>
                        );
                      })}
                    </div>

                    <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl p-3.5 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-[11px] text-[#64748B]">{selectedBankConfig.accountLabel}</p>
                        <p className="font-mono text-sm font-semibold text-[#0F172A] truncate">
                          {selectedBankConfig.accountValue}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleCopyText(selectedBankConfig.accountValue, selectedBankId)}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#1D4ED8] shrink-0 cursor-pointer"
                      >
                        {copiedKey === selectedBankId ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-[#047857]" />
                            <span className="text-[#047857]">Copié</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" />
                            <span>Copier</span>
                          </>
                        )}
                      </button>
                    </div>

                    <label className="block">
                      <span className="text-xs text-[#64748B] block mb-1">
                        Référence du virement / bordereau (à vérifier)
                      </span>
                      <input
                        type="text"
                        value={transferRef}
                        onChange={(e) => setTransferRef(e.target.value)}
                        placeholder={selectedBankConfig.referencePlaceholder}
                        className="w-full px-3 py-2 text-sm font-mono bg-white border border-[#CBD5E1] rounded-lg"
                      />
                    </label>
                  </div>
                )}

                {/* CHECK PANEL */}
                {activeCategory === 'check' && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <label className="block">
                      <span className="text-xs text-[#64748B] block mb-1">Banque émettrice</span>
                      <select
                        value={checkBank}
                        onChange={(e) => setCheckBank(e.target.value)}
                        className="w-full px-3 py-2 text-sm bg-white border border-[#CBD5E1] rounded-lg"
                      >
                        <option value="Sogebank">Sogebank</option>
                        <option value="Unibank">Unibank</option>
                        <option value="BNC">BNC</option>
                        <option value="BUH">BUH</option>
                        <option value="Capital Bank">Capital Bank</option>
                        <option value="Autre banque">Autre banque</option>
                      </select>
                    </label>
                    <label className="block">
                      <span className="text-xs text-[#64748B] block mb-1">Numéro du chèque</span>
                      <input
                        type="text"
                        value={checkNumber}
                        onChange={(e) => setCheckNumber(e.target.value)}
                        placeholder="Ex. 0004821"
                        className="w-full px-3 py-2 text-sm font-mono bg-white border border-[#CBD5E1] rounded-lg"
                      />
                    </label>
                    <p className="sm:col-span-2 text-xs text-[#B45309] bg-[#FFFBEB] border border-[#FDE68A] rounded-lg px-3 py-2">
                      Un règlement par chèque marque la vente « À vérifier » jusqu’à confirmation d’encaissement bancaire.
                    </p>
                  </div>
                )}

                {/* MOBILE MONEY PANEL */}
                {activeCategory === 'mobile' && (
                  <div className="space-y-3">
                    <div className="grid grid-cols-2 gap-2.5">
                      {(['moncash', 'natcash'] as const).map((prov) => {
                        const meta = MANUAL_METHODS_META.find((m) => m.id === prov)!;
                        return (
                          <button
                            key={prov}
                            type="button"
                            onClick={() => setMobileProvider(prov)}
                            className={`p-3 rounded-xl border text-left cursor-pointer flex items-center gap-3 ${
                              mobileProvider === prov
                                ? 'border-[#1D4ED8] bg-[#EFF6FF]'
                                : 'border-[#E2E8F0] bg-white'
                            }`}
                          >
                            {prov === 'moncash' ? (
                              <MoncashLogo className="h-7 w-auto" />
                            ) : (
                              <NatcashLogo className="h-7 w-auto" />
                            )}
                            <div className="min-w-0">
                              <p className="text-xs font-bold text-[#0F172A]">{meta.name}</p>
                              <p className="text-[11px] font-mono text-[#64748B]">
                                {formatHtg(parsedLegUsd * meta.rate)}
                              </p>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                    <label className="block">
                      <span className="text-xs text-[#64748B] block mb-1">
                        ID de transaction {selectedMobileConfig.name}
                      </span>
                      <input
                        type="text"
                        value={mobileRef}
                        onChange={(e) => setMobileRef(e.target.value)}
                        placeholder={selectedMobileConfig.referencePlaceholder}
                        className="w-full px-3 py-2 text-sm font-mono bg-white border border-[#CBD5E1] rounded-lg"
                      />
                    </label>
                  </div>
                )}

                <div className="pt-2 flex flex-wrap gap-2">
                  {remainingUsd > 0 && parsedLegUsd < remainingUsd && (
                    <button
                      type="button"
                      onClick={handleAddPaymentLeg}
                      className="px-4 py-2.5 text-xs font-semibold text-[#0F172A] bg-[#F1F5F9] hover:bg-[#E2E8F0] rounded-lg cursor-pointer"
                    >
                      Ajouter ce paiement partiel ({formatUsd(parsedLegUsd)})
                    </button>
                  )}
                </div>
              </div>

              {/* Right: Payment Summary & Split Legs */}
              <div className="lg:col-span-4 p-5 bg-[#F8FAFC] flex flex-col justify-between gap-5">
                <div className="space-y-4">
                  <div className="space-y-1.5 text-sm">
                    <div className="flex justify-between text-[#475569]">
                      <span>Total ticket</span>
                      <span className="font-mono font-bold text-[#0F172A] tabular-nums">
                        {formatUsd(totalUsd)}
                      </span>
                    </div>
                    <div className="flex justify-between text-[#047857]">
                      <span>Déjà saisi</span>
                      <span className="font-mono font-semibold tabular-nums">
                        {formatUsd(totalPaidUsd)}
                      </span>
                    </div>
                    <div className="flex justify-between pt-2 border-t border-[#E5E9F0] font-bold">
                      <span className="text-[#0F172A]">Reste à payer</span>
                      <span className="font-mono text-[#1D4ED8] tabular-nums">
                        {formatUsd(remainingUsd)}
                      </span>
                    </div>
                  </div>

                  {/* Live Amount Received & Change Due Card */}
                  <div className="bg-white border border-[#E2E8F0] rounded-xl p-3.5 space-y-2 text-xs">
                    <p className="font-semibold text-[#0F172A]">Suivi temps réel</p>
                    <div className="flex justify-between gap-2 text-[#334155]">
                      <span>Montant reçu</span>
                      <span className="font-mono font-bold text-[#0F172A] tabular-nums text-right">
                        {activeCategory === 'cash' && cashCurrency === 'HTG' && paymentLegs.length === 0
                          ? formatHtg(cashTenderedInCurrency)
                          : formatUsd(liveTotalReceivedUsd)}
                      </span>
                    </div>
                    {activeCategory === 'cash' && cashCurrency === 'HTG' && paymentLegs.length === 0 && (
                      <div className="flex justify-end font-mono text-[10px] text-[#64748B] tabular-nums -mt-1">
                        ≈ {formatUsd(cashTenderedUsdLive)}
                      </div>
                    )}
                    <div className="flex justify-between gap-2 pt-2 border-t border-[#F1F5F9]">
                      <span
                        className={`font-semibold ${
                          activeCategory === 'cash' && cashShortfallInCurrency > 0
                            ? 'text-[#B45309]'
                            : 'text-[#047857]'
                        }`}
                      >
                        {activeCategory === 'cash' && cashShortfallInCurrency > 0
                          ? 'Manque'
                          : 'Monnaie à rendre'}
                      </span>
                      <span
                        className={`font-mono text-sm font-bold tabular-nums text-right ${
                          activeCategory === 'cash' && cashShortfallInCurrency > 0
                            ? 'text-[#B45309]'
                            : 'text-[#047857]'
                        }`}
                      >
                        {activeCategory === 'cash' && cashShortfallInCurrency > 0
                          ? cashCurrency === 'HTG'
                            ? formatHtg(cashShortfallInCurrency)
                            : formatUsd(cashShortfallInCurrency)
                          : activeCategory === 'cash' && cashCurrency === 'HTG' && paymentLegs.length === 0
                          ? formatHtg(cashChangeInCurrency)
                          : formatUsd(liveTotalChangeUsd)}
                      </span>
                    </div>
                    {activeCategory === 'cash' &&
                      cashCurrency === 'HTG' &&
                      paymentLegs.length === 0 &&
                      cashShortfallInCurrency === 0 && (
                        <div className="flex justify-end font-mono text-[10px] text-[#047857]/80 tabular-nums -mt-1">
                          ≈ {formatUsd(cashChangeUsd)}
                        </div>
                      )}
                  </div>

                  {paymentLegs.length > 0 && (
                    <div className="space-y-2">
                      <p className="text-[11px] font-semibold text-[#64748B]">Paiements ajoutés</p>
                      {paymentLegs.map((leg) => (
                        <div
                          key={leg.id}
                          className="bg-white border border-[#E2E8F0] rounded-lg px-3 py-2 flex items-center justify-between gap-2 text-xs"
                        >
                          <div className="min-w-0">
                            <p className="font-semibold text-[#0F172A] truncate">{leg.label}</p>
                            {leg.method === 'cash' && (
                              <p className="font-mono text-[10px] text-[#64748B] truncate">
                                Reçu :{' '}
                                {leg.currency === 'HTG'
                                  ? formatHtg(leg.tenderedInCurrency ?? leg.amountInCurrency)
                                  : formatUsd(leg.tenderedUsd ?? leg.amountUsd)}
                                {(leg.changeUsd ?? 0) > 0
                                  ? ` · Rendu : ${
                                      leg.currency === 'HTG'
                                        ? formatHtg(leg.changeInCurrency ?? 0)
                                        : formatUsd(leg.changeUsd ?? 0)
                                    }`
                                  : ''}
                              </p>
                            )}
                            {leg.reference && (
                              <p className="font-mono text-[10px] text-[#64748B] truncate">
                                Réf. {leg.reference}
                              </p>
                            )}
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <span className="font-mono font-semibold tabular-nums">
                              {formatUsd(leg.amountUsd)}
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                const next = paymentLegs.filter((p) => p.id !== leg.id);
                                setPaymentLegs(next);
                                const rem = Math.max(
                                  0,
                                  Math.round((totalUsd - next.reduce((s, l) => s + l.amountUsd, 0)) * 100) / 100
                                );
                                setLegAmountInput(rem.toFixed(2));
                              }}
                              className="text-[#94A3B8] hover:text-[#B91C1C] cursor-pointer"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  onClick={handleFinalizeSale}
                  className="w-full py-3 px-4 text-sm font-semibold text-white bg-[#059669] hover:bg-[#047857] rounded-lg transition-colors cursor-pointer"
                >
                  Valider et éditer le ticket
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Printable Thermal Receipt Modal */}
      {receiptOrder && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Ticket de caisse"
          onClick={() => setReceiptOrder(null)}
        >
          <div
            className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-2xl border border-[#E5E9F0] max-h-[92vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="text-center pb-4 border-b border-dashed border-[#CBD5E1]">
              <p className="font-display text-lg font-bold text-[#0F172A]">PayFlow Store</p>
              <p className="text-xs text-[#64748B]">Ticket de caisse · POS Comptoir</p>
              <p className="font-mono text-xs font-semibold text-[#0F172A] mt-2">
                {receiptOrder.id}
              </p>
              <p className="text-[11px] text-[#64748B]">
                {new Date(receiptOrder.createdAt).toLocaleString('fr-FR')}
              </p>
              <p className="text-xs text-[#475569] mt-1">Client : {receiptOrder.customerName}</p>
            </div>

            <div className="py-4 border-b border-dashed border-[#CBD5E1] space-y-2 text-xs">
              {receiptOrder.items.map((item, idx) => (
                <div key={idx} className="flex justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-medium text-[#0F172A] truncate">
                      {item.quantity}× {item.name}
                    </p>
                    <p className="font-mono text-[10px] text-[#64748B]">{item.barcode}</p>
                  </div>
                  <span className="font-mono font-semibold text-[#0F172A] tabular-nums shrink-0">
                    {formatUsd(item.unitPriceUsd * item.quantity)}
                  </span>
                </div>
              ))}
            </div>

            <div className="py-4 border-b border-dashed border-[#CBD5E1] space-y-1.5 text-xs">
              <div className="flex justify-between text-[#475569]">
                <span>Sous-total</span>
                <span className="font-mono tabular-nums">{formatUsd(receiptOrder.subtotalUsd)}</span>
              </div>
              {receiptOrder.discountUsd > 0 && (
                <div className="flex justify-between text-[#B45309]">
                  <span>Remise</span>
                  <span className="font-mono tabular-nums">-{formatUsd(receiptOrder.discountUsd)}</span>
                </div>
              )}
              {receiptOrder.taxUsd > 0 && (
                <div className="flex justify-between text-[#475569]">
                  <span>Taxes</span>
                  <span className="font-mono tabular-nums">+{formatUsd(receiptOrder.taxUsd)}</span>
                </div>
              )}
              <div className="flex justify-between text-sm font-bold text-[#0F172A] pt-1">
                <span>TOTAL</span>
                <span className="font-mono tabular-nums">{formatUsd(receiptOrder.totalUsd)}</span>
              </div>
              <div className="flex justify-between text-[11px] text-[#64748B]">
                <span>Équivalent HTG</span>
                <span className="font-mono tabular-nums">
                  {formatHtg(receiptOrder.totalUsd * DEFAULT_HTG_RATE)}
                </span>
              </div>
            </div>

            <div className="py-3 border-b border-dashed border-[#CBD5E1] space-y-2 text-xs">
              <p className="font-semibold text-[#0F172A]">Règlement(s) :</p>
              {receiptOrder.payments.map((p) => (
                <div key={p.id} className="space-y-0.5">
                  <div className="flex justify-between">
                    <span className="text-[#475569]">{p.label}</span>
                    <span className="font-mono font-semibold tabular-nums">
                      {p.currency === 'HTG' ? formatHtg(p.amountInCurrency) : formatUsd(p.amountUsd)}
                    </span>
                  </div>
                  {(p.reference || p.checkNumber) && (
                    <p className="font-mono text-[10px] text-[#64748B]">
                      {p.checkNumber ? `Chèque N° ${p.checkNumber}` : `Réf. ${p.reference}`}
                    </p>
                  )}
                  {p.method === 'cash' && (
                    <div className="font-mono text-[11px] bg-[#F8FAFC] rounded px-2 py-1 mt-1 space-y-0.5">
                      <div className="flex justify-between text-[#334155]">
                        <span>Montant reçu</span>
                        <span className="font-semibold tabular-nums">
                          {p.currency === 'HTG'
                            ? formatHtg(p.tenderedInCurrency ?? p.amountInCurrency)
                            : formatUsd(p.tenderedUsd ?? p.amountUsd)}
                        </span>
                      </div>
                      <div className="flex justify-between text-[#047857]">
                        <span>Monnaie rendue</span>
                        <span className="font-bold tabular-nums">
                          {p.currency === 'HTG'
                            ? formatHtg(p.changeInCurrency ?? 0)
                            : formatUsd(p.changeUsd ?? 0)}
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              ))}

              {/* Totals summary of received & change due across all legs */}
              {(() => {
                const totalRec = receiptOrder.payments.reduce(
                  (s, p) => s + (typeof p.tenderedUsd === 'number' ? p.tenderedUsd : p.amountUsd),
                  0
                );
                const totalChg = receiptOrder.payments.reduce(
                  (s, p) => s + (p.changeUsd ?? 0),
                  0
                );
                return (
                  <div className="pt-2 mt-2 border-t border-dotted border-[#CBD5E1] space-y-1 text-xs">
                    <div className="flex justify-between text-[#0F172A] font-semibold">
                      <span>Total montant reçu</span>
                      <span className="font-mono tabular-nums">{formatUsd(totalRec)}</span>
                    </div>
                    <div className="flex justify-between text-[#047857] font-bold">
                      <span>Total monnaie rendue</span>
                      <span className="font-mono tabular-nums">{formatUsd(totalChg)}</span>
                    </div>
                  </div>
                );
              })()}
            </div>

            <div className="pt-4 flex flex-col items-center">
              <BarcodeSvg
                value={receiptOrder.id}
                format="CODE128"
                height={38}
                width={1.5}
                fontSize={10}
                margin={4}
              />
              <p className="text-[11px] text-[#64748B] mt-2">
                {receiptOrder.status === 'paid'
                  ? 'Merci pour votre achat !'
                  : 'Statut : en attente de vérification bancaire'}
              </p>
            </div>

            <div className="mt-5 flex gap-2">
              <button
                type="button"
                onClick={() => window.print()}
                className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 px-3 text-xs font-semibold text-white bg-[#0F172A] hover:bg-[#1E293B] rounded-lg cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                Imprimer
              </button>
              <button
                type="button"
                onClick={() => setReceiptOrder(null)}
                className="inline-flex items-center justify-center gap-1.5 py-2.5 px-3 text-xs font-semibold text-[#334155] bg-[#F1F5F9] hover:bg-[#E2E8F0] rounded-lg cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Nouvelle vente
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
