import React, { useMemo, useState } from 'react';
import {
  Search,
  ShoppingBag,
  Barcode,
  X,
  Plus,
  Minus,
  Check,
  Store,
  Sparkles,
  ArrowRight,
  ScanBarcode,
} from 'lucide-react';
import {
  DEFAULT_HTG_RATE,
  StoreProduct,
  formatHtg,
  formatUsd,
} from '../data/storeData';
import { ProductImage } from './ProductImage';
import { BarcodeSvg } from './BarcodeSvg';

interface EcommerceStorefrontProps {
  products: StoreProduct[];
  htgRate?: number;
  onAddToCart: (productId: string, qty?: number) => void;
  onOpenCart: () => void;
  onOpenPos: () => void;
  onOpenCatalog: () => void;
  onInspectBarcodeInStudio: (product: StoreProduct) => void;
  cartCount: number;
}

export const EcommerceStorefront: React.FC<EcommerceStorefrontProps> = ({
  products,
  htgRate = DEFAULT_HTG_RATE,
  onAddToCart,
  onOpenCart,
  onOpenPos,
  onOpenCatalog,
  onInspectBarcodeInStudio,
  cartCount,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<string>('Toutes');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeProduct, setActiveProduct] = useState<StoreProduct | null>(null);
  const [pdpQty, setPdpQty] = useState(1);
  const [justAddedId, setJustAddedId] = useState<string | null>(null);

  const visibleProducts = useMemo(
    () => products.filter((p) => p.published !== false),
    [products]
  );

  const categories = useMemo(() => {
    const unique = Array.from(new Set(visibleProducts.map((p) => p.category)));
    return ['Toutes', ...unique];
  }, [visibleProducts]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return visibleProducts.filter((p) => {
      const catOk = selectedCategory === 'Toutes' || p.category === selectedCategory;
      if (!catOk) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.brand.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        (p.manufacturerBarcode ?? '').toLowerCase().includes(q) ||
        p.internalBarcode.toLowerCase().includes(q)
      );
    });
  }, [visibleProducts, selectedCategory, searchQuery]);

  const handleQuickAdd = (product: StoreProduct, qty = 1) => {
    onAddToCart(product.id, qty);
    setJustAddedId(product.id);
    window.setTimeout(() => {
      setJustAddedId((curr) => (curr === product.id ? null : curr));
    }, 1100);
  };

  return (
    <section className="bg-[#F7F8FA] min-h-[calc(100vh-4rem)]">
      {/* Storefront Hero Banner */}
      <div className="bg-white border-b border-[#E5E9F0]">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
            <div className="lg:col-span-7 flex flex-col justify-center min-w-0">
              <p className="text-xs font-medium text-[#475569] mb-3">
                Boutique en ligne connectée à la caisse POS · USD / HTG
              </p>
              <h1 className="font-display text-3xl sm:text-4xl lg:text-[2.75rem] font-bold tracking-tight text-[#0F172A] leading-[1.15] [text-wrap:balance]">
                E-commerce complet, caisse comptoir et gestion des codes-barres
              </h1>
              <p className="mt-4 text-sm sm:text-base text-[#475569] leading-relaxed max-w-[60ch]">
                Ajoutez vos articles au panier, payez par carte internationale, MonCash, NatCash ou virement, ou basculez instantanément vers la caisse POS pour encaisser en espèces, chèque et virement.
              </p>

              <div className="mt-6 flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    const el = document.getElementById('catalogue-grid');
                    el?.scrollIntoView({ behavior: 'smooth' });
                  }}
                  className="inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                >
                  Explorer le catalogue
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={onOpenPos}
                  className="inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-[#0F172A] bg-[#F1F5F9] hover:bg-[#E2E8F0] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                >
                  <Store className="w-4 h-4" />
                  Ouvrir la caisse POS
                </button>
                <button
                  type="button"
                  onClick={onOpenCatalog}
                  className="inline-flex items-center justify-center gap-2 px-4 py-3 text-sm font-medium text-[#334155] hover:text-[#0F172A] transition-colors whitespace-nowrap cursor-pointer"
                >
                  <ScanBarcode className="w-4 h-4" />
                  Dashboard Admin & CRUD
                </button>
              </div>
            </div>

            <div className="lg:col-span-5 min-w-0">
              {products[0] && (
                <div className="h-full bg-[#F8FAFC] border border-[#E5E9F0] rounded-2xl overflow-hidden flex flex-col">
                  <ProductImage
                    src={products[0].imageUrl}
                    alt={products[0].name}
                    category={products[0].category}
                    aspectClass="aspect-[4/3] w-full"
                  />
                  <div className="p-4 sm:p-5 flex items-center justify-between gap-3 border-t border-[#E5E9F0] bg-white">
                    <div className="min-w-0">
                      <p className="text-xs text-[#64748B]">Produit vedette · {products[0].brand}</p>
                      <p className="font-display text-sm font-bold text-[#0F172A] truncate">
                        {products[0].name}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleQuickAdd(products[0], 1)}
                      className="px-3.5 py-2 text-xs font-semibold text-white bg-[#0F172A] hover:bg-[#1E293B] rounded-lg shrink-0 whitespace-nowrap cursor-pointer tabular-nums"
                    >
                      {formatUsd(products[0].priceUsd)}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Product Catalog Grid */}
      <div id="catalogue-grid" className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
          <div>
            <h2 className="font-display text-xl sm:text-2xl font-bold text-[#0F172A]">
              Catalogue Boutique
            </h2>
            <p className="text-xs text-[#64748B] mt-1 tabular-nums">
              {filteredProducts.length} article{filteredProducts.length > 1 ? 's' : ''} disponible{filteredProducts.length > 1 ? 's' : ''} · Synchronisé avec la caisse POS
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
            <div className="relative flex-1 sm:w-64">
              <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Nom, SKU ou code-barres..."
                className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-[#CBD5E1] rounded-lg focus:outline-none focus:border-[#1D4ED8]"
              />
            </div>

            <button
              type="button"
              onClick={onOpenCart}
              className="inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-semibold text-[#0F172A] bg-white hover:bg-[#F8FAFC] border border-[#CBD5E1] rounded-lg whitespace-nowrap cursor-pointer tabular-nums"
            >
              <ShoppingBag className="w-4 h-4 text-[#1D4ED8]" />
              Panier ({cartCount})
            </button>
          </div>
        </div>

        {/* Category Filter Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-2 mb-6">
          {categories.map((cat) => {
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`px-3.5 py-2 text-xs font-semibold rounded-lg whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#0F172A] text-white'
                    : 'bg-white text-[#475569] border border-[#E5E9F0] hover:border-[#CBD5E1] hover:text-[#0F172A]'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>

        {filteredProducts.length === 0 ? (
          <div className="bg-white border border-[#E5E9F0] rounded-2xl p-10 text-center">
            <p className="font-display text-base font-bold text-[#0F172A]">
              Aucun produit trouvé dans le catalogue local
            </p>
            <p className="text-sm text-[#64748B] mt-1.5">
              Recherchez cet article en ligne pour l’importer directement avec son code-barres fabricant.
            </p>
            <button
              type="button"
              onClick={onOpenCatalog}
              className="mt-4 inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-lg cursor-pointer"
            >
              <Sparkles className="w-4 h-4" />
              Rechercher « {searchQuery || 'un produit'} » en ligne
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
            {filteredProducts.map((product) => {
              const isAdded = justAddedId === product.id;
              return (
                <article
                  key={product.id}
                  className="group bg-white border border-[#E5E9F0] rounded-2xl overflow-hidden flex flex-col transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_12px_28px_rgba(15,23,42,0.06)]"
                >
                  <button
                    type="button"
                    onClick={() => {
                      setActiveProduct(product);
                      setPdpQty(1);
                    }}
                    className="w-full text-left cursor-pointer"
                  >
                    <ProductImage
                      src={product.imageUrl}
                      alt={product.name}
                      category={product.category}
                      aspectClass="aspect-[4/3] w-full"
                    />
                  </button>

                  <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between gap-4 border-t border-[#F1F5F9]">
                    <div>
                      <p className="text-xs text-[#64748B] flex items-center gap-1.5 truncate">
                        <span>{product.brand}</span>
                        <span aria-hidden="true">·</span>
                        <span>{product.category}</span>
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          setActiveProduct(product);
                          setPdpQty(1);
                        }}
                        className="mt-1 font-display text-base font-semibold text-[#0F172A] hover:text-[#1D4ED8] text-left leading-snug cursor-pointer line-clamp-2"
                      >
                        {product.name}
                      </button>
                      <p className="mt-2 font-mono text-[11px] text-[#64748B] tabular-nums flex items-center gap-1.5 truncate">
                        <Barcode className="w-3.5 h-3.5 shrink-0 text-[#94A3B8]" />
                        <span>{product.manufacturerBarcode || product.internalBarcode}</span>
                      </p>
                    </div>

                    <div className="flex items-end justify-between gap-3 pt-3 border-t border-[#F1F5F9]">
                      <div className="min-w-0">
                        <p className="font-mono text-base font-bold text-[#0F172A] tabular-nums whitespace-nowrap">
                          {formatUsd(product.priceUsd)}
                        </p>
                        <p className="font-mono text-[11px] text-[#64748B] tabular-nums whitespace-nowrap">
                          {formatHtg(product.priceUsd * htgRate)}
                        </p>
                        {product.stock === 0 ? (
                          <p className="text-[11px] font-semibold text-[#B91C1C] mt-0.5">Rupture</p>
                        ) : product.stock <= (product.minStock ?? 5) ? (
                          <p className="text-[11px] font-medium text-[#B45309] mt-0.5">Plus que {product.stock}</p>
                        ) : null}
                      </div>

                      <button
                        type="button"
                        disabled={product.stock === 0}
                        onClick={() => handleQuickAdd(product, 1)}
                        className={`inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:bg-[#CBD5E1] disabled:cursor-not-allowed ${
                          isAdded
                            ? 'bg-[#059669] text-white'
                            : 'bg-[#1D4ED8] hover:bg-[#1E40AF] text-white'
                        }`}
                      >
                        {product.stock === 0 ? (
                          'Épuisé'
                        ) : isAdded ? (
                          <>
                            <Check className="w-3.5 h-3.5" />
                            Ajouté
                          </>
                        ) : (
                          <>
                            <Plus className="w-3.5 h-3.5" />
                            Ajouter
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* Product Detail Modal (PDP) */}
      {activeProduct && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="pdp-title"
          onClick={() => setActiveProduct(null)}
        >
          <div
            className="bg-white rounded-2xl max-w-3xl w-full max-h-[92vh] overflow-y-auto shadow-2xl border border-[#E5E9F0]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="grid grid-cols-1 md:grid-cols-12">
              <div className="md:col-span-6 bg-[#F8FAFC] border-b md:border-b-0 md:border-r border-[#E5E9F0]">
                <ProductImage
                  src={activeProduct.imageUrl}
                  alt={activeProduct.name}
                  category={activeProduct.category}
                  aspectClass="aspect-[4/3] md:h-full w-full"
                />
              </div>

              <div className="md:col-span-6 p-5 sm:p-6 flex flex-col justify-between gap-5">
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <p className="text-xs text-[#64748B]">
                      {activeProduct.brand} · {activeProduct.category}
                    </p>
                    <button
                      type="button"
                      onClick={() => setActiveProduct(null)}
                      aria-label="Fermer la fiche produit"
                      className="p-1.5 text-[#475569] hover:text-[#0F172A] hover:bg-[#F1F5F9] rounded-lg cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  <h3 id="pdp-title" className="mt-1.5 font-display text-xl font-bold text-[#0F172A]">
                    {activeProduct.name}
                  </h3>

                  <div className="mt-3 flex items-baseline gap-3">
                    <span className="font-mono text-2xl font-bold text-[#1D4ED8] tabular-nums">
                      {formatUsd(activeProduct.priceUsd)}
                    </span>
                    <span className="font-mono text-xs text-[#64748B] tabular-nums">
                      {formatHtg(activeProduct.priceUsd * DEFAULT_HTG_RATE)}
                    </span>
                  </div>

                  <p className="mt-3 text-sm text-[#475569] leading-relaxed">
                    {activeProduct.description}
                  </p>

                  <div className="mt-4 pt-4 border-t border-[#E5E9F0] space-y-1.5 text-xs text-[#475569]">
                    <div className="flex justify-between">
                      <span>Référence SKU</span>
                      <span className="font-mono font-medium text-[#0F172A]">{activeProduct.sku}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Stock disponible</span>
                      <span className="font-mono font-medium text-[#047857] tabular-nums">
                        {activeProduct.stock} unité{activeProduct.stock > 1 ? 's' : ''}
                      </span>
                    </div>
                    {activeProduct.manufacturerBarcode && (
                      <div className="flex justify-between">
                        <span>Code-barres fabricant</span>
                        <span className="font-mono font-medium text-[#0F172A] tabular-nums">
                          {activeProduct.manufacturerBarcode}
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="mt-4 p-3 bg-[#F8FAFC] border border-[#E5E9F0] rounded-xl flex flex-col items-center">
                    <BarcodeSvg
                      value={activeProduct.internalBarcode}
                      format={activeProduct.barcodeFormat}
                      height={42}
                      width={1.6}
                      fontSize={11}
                      margin={4}
                      background="#F8FAFC"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const p = activeProduct;
                        setActiveProduct(null);
                        onInspectBarcodeInStudio(p);
                      }}
                      className="mt-2 text-[11px] font-semibold text-[#1D4ED8] hover:underline cursor-pointer"
                    >
                      Ouvrir dans le générateur d’étiquettes
                    </button>
                  </div>
                </div>

                <div className="space-y-2.5">
                  <div className="flex items-center gap-3">
                    <div className="inline-flex items-center border border-[#CBD5E1] rounded-lg bg-[#F8FAFC]">
                      <button
                        type="button"
                        onClick={() => setPdpQty((q) => Math.max(1, q - 1))}
                        aria-label="Réduire la quantité"
                        className="w-10 h-10 flex items-center justify-center text-[#334155] hover:text-[#0F172A] cursor-pointer"
                      >
                        <Minus className="w-4 h-4" />
                      </button>
                      <span className="px-3 font-mono text-sm font-semibold tabular-nums">
                        {pdpQty}
                      </span>
                      <button
                        type="button"
                        onClick={() => setPdpQty((q) => Math.min(activeProduct.stock || 99, q + 1))}
                        aria-label="Augmenter la quantité"
                        className="w-10 h-10 flex items-center justify-center text-[#334155] hover:text-[#0F172A] cursor-pointer"
                      >
                        <Plus className="w-4 h-4" />
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        handleQuickAdd(activeProduct, pdpQty);
                        setActiveProduct(null);
                        onOpenCart();
                      }}
                      className="flex-1 h-10 px-4 text-sm font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                    >
                      Ajouter au panier
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
