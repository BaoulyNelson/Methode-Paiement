import React, { useRef, useState } from 'react';
import {
  Search,
  Globe,
  Barcode,
  Download,
  Printer,
  RefreshCw,
  Plus,
  Trash2,
  Loader2,
  ScanBarcode,
  PackagePlus,
  Edit3,
  X,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import {
  BARCODE_FORMATS,
  BarcodeFormat,
  generateValidBarcode,
  normalizeAndValidateBarcode,
} from '../utils/barcode';
import {
  DEFAULT_HTG_RATE,
  OnlineSuggestion,
  StoreProduct,
  formatHtg,
  formatUsd,
} from '../data/storeData';
import { BarcodeSvg, downloadSvgAsPng, downloadSvgElement } from './BarcodeSvg';
import { ProductImage } from './ProductImage';

interface CatalogBarcodeStudioProps {
  products: StoreProduct[];
  initialTab?: 'search' | 'barcode' | 'catalog';
  focusedProduct?: StoreProduct | null;
  onAddProduct: (product: StoreProduct) => void;
  onUpdateProduct: (product: StoreProduct) => void;
  onDeleteProduct: (productId: string) => void;
}

const QUICK_SEARCH_TERMS = ['laptop', 'phone', 'coca', 'chocolate', 'coffee', 'perfume', 'watch'];

export const CatalogBarcodeStudio: React.FC<CatalogBarcodeStudioProps> = ({
  products,
  initialTab = 'search',
  focusedProduct = null,
  onAddProduct,
  onUpdateProduct,
  onDeleteProduct,
}) => {
  const [activeTab, setActiveTab] = useState<'search' | 'barcode' | 'catalog'>(initialTab);

  // Tab 1: Online Product & Barcode Search
  const [query, setQuery] = useState('');
  const [barcodeLookup, setBarcodeLookup] = useState('');
  const [searching, setSearching] = useState(false);
  const [lookingUpCode, setLookingUpCode] = useState(false);
  const [suggestions, setSuggestions] = useState<OnlineSuggestion[]>([]);
  const [searchMeta, setSearchMeta] = useState<{ sources: string[]; error?: string } | null>(null);
  const [importFeedback, setImportFeedback] = useState<string | null>(null);

  // Tab 2: Barcode Studio
  const [studioProductId, setStudioProductId] = useState<string>(
    focusedProduct?.id ?? products[0]?.id ?? ''
  );
  const [studioFormat, setStudioFormat] = useState<BarcodeFormat>(
    focusedProduct?.barcodeFormat ?? 'EAN13'
  );
  const [studioValue, setStudioValue] = useState<string>(
    focusedProduct?.internalBarcode ?? generateValidBarcode('EAN13')
  );
  const [studioTitle, setStudioTitle] = useState<string>(
    focusedProduct?.name ?? products[0]?.name ?? 'Étiquette produit'
  );
  const [studioPriceUsd, setStudioPriceUsd] = useState<number>(
    focusedProduct?.priceUsd ?? products[0]?.priceUsd ?? 25
  );
  const [barHeight, setBarHeight] = useState<number>(64);
  const [barWidth, setBarWidth] = useState<number>(2);
  const [showText, setShowText] = useState<boolean>(true);
  const [showProductHeader, setShowProductHeader] = useState<boolean>(true);
  const [labelCopies, setLabelCopies] = useState<number>(6);
  const [assignFeedback, setAssignFeedback] = useState<string | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);

  // Editor Modal (for New / Import / Edit Product)
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState<Omit<StoreProduct, 'id'>>({
    name: '',
    brand: '',
    category: 'Catalogue général',
    priceUsd: 19.99,
    stock: 10,
    sku: '',
    manufacturerBarcode: '',
    internalBarcode: generateValidBarcode('EAN13'),
    barcodeFormat: 'EAN13',
    description: '',
    imageUrl: '',
    source: 'Manuel',
  });

  const activeFormatSpec =
    BARCODE_FORMATS.find((f) => f.id === studioFormat) ?? BARCODE_FORMATS[0];
  const studioValidation = normalizeAndValidateBarcode(studioValue, studioFormat);

  const runOnlineSearch = async (term: string) => {
    const clean = term.trim();
    if (clean.length < 2) {
      setSearchMeta({ sources: [], error: 'Saisissez au moins 2 caractères pour rechercher.' });
      return;
    }
    setSearching(true);
    setSearchMeta(null);
    setImportFeedback(null);
    try {
      const res = await fetch(`/api/products/search?q=${encodeURIComponent(clean)}`);
      const data = await res.json();
      if (!res.ok) {
        setSearchMeta({ sources: [], error: data.error || 'Erreur de recherche.' });
        setSuggestions([]);
      } else {
        setSuggestions(Array.isArray(data.suggestions) ? data.suggestions : []);
        setSearchMeta({
          sources: Array.isArray(data.sources) ? data.sources : [],
          error:
            Array.isArray(data.suggestions) && data.suggestions.length === 0
              ? 'Aucun résultat en ligne pour ce mot-clé. Essayez un autre terme.'
              : undefined,
        });
      }
    } catch {
      setSearchMeta({
        sources: [],
        error: 'Le serveur de recherche en ligne est momentanément inaccessible.',
      });
    } finally {
      setSearching(false);
    }
  };

  const runBarcodeLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    const digits = barcodeLookup.replace(/\D/g, '');
    if (digits.length < 8) {
      setSearchMeta({
        sources: [],
        error: 'Saisissez un code-barres fabricant valide (8 à 14 chiffres).',
      });
      return;
    }
    setLookingUpCode(true);
    setSearchMeta(null);
    try {
      const res = await fetch(`/api/products/barcode/${encodeURIComponent(digits)}`);
      const data = await res.json();
      if (res.ok && data.found && data.product) {
        setSuggestions([data.product]);
        setSearchMeta({ sources: ['Open Food Facts'] });
      } else {
        setSearchMeta({
          sources: ['Open Food Facts'],
          error: `Aucun article trouvé pour le code-barres ${digits}.`,
        });
      }
    } catch {
      setSearchMeta({
        sources: [],
        error: 'Impossible de joindre le registre code-barres.',
      });
    } finally {
      setLookingUpCode(false);
    }
  };

  const findExistingMatch = (item: OnlineSuggestion): StoreProduct | null => {
    const itemCode = (item.manufacturerBarcode || '').replace(/\s+/g, '').toLowerCase();
    const itemName = item.name.trim().toLowerCase();
    return (
      products.find((p) => {
        if (itemCode) {
          const pMfg = (p.manufacturerBarcode || '').replace(/\s+/g, '').toLowerCase();
          const pInt = (p.internalBarcode || '').replace(/\s+/g, '').toLowerCase();
          if (pMfg === itemCode || pInt === itemCode) return true;
        }
        return p.name.trim().toLowerCase() === itemName;
      }) ?? null
    );
  };

  const openImportEditor = (item: OnlineSuggestion) => {
    const existing = findExistingMatch(item);
    if (existing) {
      openEditProductEditor(existing);
      setImportFeedback(
        `« ${existing.name} » est déjà présent dans le catalogue — fiche ouverte en mode édition pour éviter un doublon.`
      );
      window.setTimeout(() => setImportFeedback(null), 4000);
      return;
    }
    const fmt = item.barcodeFormat || 'EAN13';
    const internal = generateValidBarcode(fmt);
    setEditingId(null);
    setDraft({
      name: item.name,
      brand: item.brand,
      category: item.category,
      priceUsd: item.estimatedPriceUsd ?? 15,
      stock: 12,
      sku: item.sku || `SKU-${Math.floor(10000 + Math.random() * 89999)}`,
      manufacturerBarcode: item.manufacturerBarcode || '',
      internalBarcode: internal,
      barcodeFormat: fmt,
      description: item.description,
      imageUrl: item.imageUrl || '',
      source: item.source,
    });
    setEditorOpen(true);
  };

  const openNewProductEditor = () => {
    setEditingId(null);
    setDraft({
      name: '',
      brand: '',
      category: 'Catalogue général',
      priceUsd: 25,
      stock: 10,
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

  const openEditProductEditor = (product: StoreProduct) => {
    setEditingId(product.id);
    setDraft({
      name: product.name,
      brand: product.brand,
      category: product.category,
      priceUsd: product.priceUsd,
      stock: product.stock,
      sku: product.sku,
      manufacturerBarcode: product.manufacturerBarcode || '',
      internalBarcode: product.internalBarcode,
      barcodeFormat: product.barcodeFormat,
      description: product.description,
      imageUrl: product.imageUrl || '',
      source: product.source || 'Manuel',
    });
    setEditorOpen(true);
  };

  const handleSaveEditor = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.name.trim()) return;

    const validatedInternal = normalizeAndValidateBarcode(
      draft.internalBarcode,
      draft.barcodeFormat
    );
    const finalInternal = validatedInternal.valid
      ? validatedInternal.value
      : generateValidBarcode(draft.barcodeFormat);

    if (editingId) {
      onUpdateProduct({
        id: editingId,
        ...draft,
        name: draft.name.trim(),
        brand: draft.brand.trim() || 'Marque interne',
        manufacturerBarcode: draft.manufacturerBarcode?.trim() || undefined,
        internalBarcode: finalInternal,
        imageUrl: draft.imageUrl?.trim() || undefined,
      });
      setImportFeedback(`Produit « ${draft.name.trim()} » mis à jour.`);
    } else {
      const mfgNorm = (draft.manufacturerBarcode || '').replace(/\s+/g, '').toLowerCase();
      const nameNorm = draft.name.trim().toLowerCase();
      const duplicate = products.find((p) => {
        if (mfgNorm) {
          const pMfg = (p.manufacturerBarcode || '').replace(/\s+/g, '').toLowerCase();
          if (pMfg === mfgNorm) return true;
        }
        return p.name.trim().toLowerCase() === nameNorm;
      });
      if (duplicate) {
        setImportFeedback(
          `Doublon évité : « ${duplicate.name} » existe déjà dans le catalogue (SKU ${duplicate.sku}).`
        );
        setEditorOpen(false);
        window.setTimeout(() => setImportFeedback(null), 4500);
        return;
      }
      const created: StoreProduct = {
        id: `prod-${Date.now()}`,
        ...draft,
        name: draft.name.trim(),
        brand: draft.brand.trim() || 'Marque interne',
        manufacturerBarcode: draft.manufacturerBarcode?.trim() || undefined,
        internalBarcode: finalInternal,
        imageUrl: draft.imageUrl?.trim() || undefined,
      };
      onAddProduct(created);
      setImportFeedback(
        `« ${created.name} » ajouté ! Il est maintenant visible dans la Boutique et la Caisse POS.`
      );
    }

    setEditorOpen(false);
    window.setTimeout(() => setImportFeedback(null), 4000);
  };

  const handleLoadProductIntoStudio = (productId: string, useManufacturer = false) => {
    const product = products.find((p) => p.id === productId);
    if (!product) return;
    setStudioProductId(product.id);
    setStudioTitle(product.name);
    setStudioPriceUsd(product.priceUsd);
    if (useManufacturer && product.manufacturerBarcode) {
      const m = product.manufacturerBarcode.replace(/\D/g, '');
      const fmt: BarcodeFormat =
        m.length === 13 ? 'EAN13' : m.length === 12 ? 'UPC' : m.length === 8 ? 'EAN8' : 'CODE128';
      setStudioFormat(fmt);
      setStudioValue(product.manufacturerBarcode);
    } else {
      setStudioFormat(product.barcodeFormat);
      setStudioValue(product.internalBarcode);
    }
    setActiveTab('barcode');
  };

  const handleAssignToProduct = () => {
    const target = products.find((p) => p.id === studioProductId);
    if (!target || !studioValidation.valid) return;
    onUpdateProduct({
      ...target,
      internalBarcode: studioValidation.value,
      barcodeFormat: studioFormat,
    });
    setAssignFeedback(
      `Code-barres ${studioFormat} (${studioValidation.value}) enregistré sur « ${target.name} ».`
    );
    window.setTimeout(() => setAssignFeedback(null), 3500);
  };

  return (
    <section className="bg-[#F7F8FA] min-h-[calc(100vh-4rem)] py-6 sm:py-10">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header & Mode Tabs */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-6">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0F172A]">
              Catalogue, Recherche en ligne & Codes-barres
            </h1>
            <p className="text-xs sm:text-sm text-[#64748B] mt-1.5 max-w-2xl">
              Recherchez des articles réels en ligne avec leurs codes-barres fabricants, importez-les dans la boutique et générez des étiquettes prêtes à imprimer au format exact voulu.
            </p>
          </div>

          <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-white border border-[#E5E9F0] rounded-xl self-start lg:self-auto">
            <button
              type="button"
              onClick={() => setActiveTab('search')}
              className={`px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                activeTab === 'search'
                  ? 'bg-[#0F172A] text-white'
                  : 'text-[#475569] hover:text-[#0F172A]'
              }`}
            >
              Recherche en ligne
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('barcode')}
              className={`px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                activeTab === 'barcode'
                  ? 'bg-[#0F172A] text-white'
                  : 'text-[#475569] hover:text-[#0F172A]'
              }`}
            >
              Générateur code-barres
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('catalog')}
              className={`px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer tabular-nums ${
                activeTab === 'catalog'
                  ? 'bg-[#0F172A] text-white'
                  : 'text-[#475569] hover:text-[#0F172A]'
              }`}
            >
              Catalogue ({products.length})
            </button>
          </div>
        </div>

        {importFeedback && (
          <div className="mb-5 flex items-center gap-2 text-xs sm:text-sm font-medium bg-[#ECFDF5] border border-[#A7F3D0] text-[#047857] rounded-xl px-4 py-3">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{importFeedback}</span>
          </div>
        )}

        {/* TAB 1: ONLINE SEARCH */}
        {activeTab === 'search' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
              {/* Name search */}
              <div className="lg:col-span-7 bg-white border border-[#E5E9F0] rounded-2xl p-5">
                <div className="flex items-center gap-2 mb-3">
                  <Globe className="w-4 h-4 text-[#1D4ED8]" />
                  <h2 className="font-display text-sm font-bold text-[#0F172A]">
                    Rechercher un produit par nom (Open Food Facts + DummyJSON)
                  </h2>
                </div>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    runOnlineSearch(query);
                  }}
                  className="flex flex-col sm:flex-row gap-2.5"
                >
                  <div className="relative flex-1">
                    <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      placeholder="Ex. laptop, iphone, coca, chocolat, café..."
                      className="w-full pl-9 pr-3 py-2.5 text-sm bg-[#F8FAFC] border border-[#CBD5E1] rounded-lg focus:outline-none focus:border-[#1D4ED8] focus:bg-white"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={searching}
                    className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] disabled:bg-[#93C5FD] rounded-lg whitespace-nowrap cursor-pointer"
                  >
                    {searching ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        Recherche...
                      </>
                    ) : (
                      'Rechercher'
                    )}
                  </button>
                </form>
                <div className="mt-3 flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] text-[#64748B]">Suggestions rapides :</span>
                  {QUICK_SEARCH_TERMS.map((term) => (
                    <button
                      key={term}
                      type="button"
                      onClick={() => {
                        setQuery(term);
                        runOnlineSearch(term);
                      }}
                      className="px-2.5 py-1 text-[11px] font-medium bg-[#F1F5F9] hover:bg-[#E2E8F0] text-[#334155] rounded-md cursor-pointer"
                    >
                      {term}
                    </button>
                  ))}
                </div>
              </div>

              {/* Direct Manufacturer Barcode Lookup */}
              <div className="lg:col-span-5 bg-white border border-[#E5E9F0] rounded-2xl p-5">
                <div className="flex items-center gap-2 mb-3">
                  <ScanBarcode className="w-4 h-4 text-[#047857]" />
                  <h2 className="font-display text-sm font-bold text-[#0F172A]">
                    Identifier un code-barres fabricant
                  </h2>
                </div>
                <form onSubmit={runBarcodeLookup} className="flex flex-col sm:flex-row gap-2.5">
                  <input
                    type="text"
                    value={barcodeLookup}
                    onChange={(e) => setBarcodeLookup(e.target.value)}
                    placeholder="Ex. 3017620422003"
                    className="flex-1 px-3 py-2.5 text-sm font-mono bg-[#F8FAFC] border border-[#CBD5E1] rounded-lg focus:outline-none focus:border-[#047857] focus:bg-white"
                  />
                  <button
                    type="submit"
                    disabled={lookingUpCode}
                    className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#059669] hover:bg-[#047857] disabled:bg-[#6EE7B7] rounded-lg whitespace-nowrap cursor-pointer"
                  >
                    {lookingUpCode ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Identifier'}
                  </button>
                </form>
                <div className="mt-3 flex flex-wrap items-center gap-2 text-[11px] text-[#64748B]">
                  <span>Tester :</span>
                  <button
                    type="button"
                    onClick={() => setBarcodeLookup('3017620422003')}
                    className="font-mono text-[#1D4ED8] hover:underline cursor-pointer"
                  >
                    3017620422003
                  </button>
                  <button
                    type="button"
                    onClick={() => setBarcodeLookup('5449000000996')}
                    className="font-mono text-[#1D4ED8] hover:underline cursor-pointer"
                  >
                    5449000000996
                  </button>
                </div>
              </div>
            </div>

            {searchMeta?.error && (
              <div className="flex items-center gap-2 text-xs sm:text-sm text-[#B45309] bg-[#FFFBEB] border border-[#FDE68A] rounded-xl px-4 py-3">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{searchMeta.error}</span>
              </div>
            )}

            {searchMeta && searchMeta.sources.length > 0 && (
              <p className="text-xs text-[#64748B]">
                Sources interrogées en direct : {searchMeta.sources.join(' · ')} ·{' '}
                <span className="tabular-nums">{suggestions.length} résultat{suggestions.length > 1 ? 's' : ''}</span>
              </p>
            )}

            {suggestions.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {suggestions.map((item) => {
                  const existingMatch = findExistingMatch(item);
                  const alreadyImported = Boolean(existingMatch);
                  return (
                    <article
                      key={item.id}
                      className={`bg-white border rounded-2xl overflow-hidden flex flex-col transition-colors ${
                        alreadyImported ? 'border-[#6EE7B7] bg-[#F8FAFC]' : 'border-[#E5E9F0]'
                      }`}
                    >
                      <ProductImage
                        src={item.imageUrl}
                        alt={item.name}
                        category={item.category}
                        aspectClass="aspect-[4/3] w-full"
                      />
                      <div className="p-4 flex-1 flex flex-col justify-between gap-3 border-t border-[#F1F5F9]">
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-[11px] text-[#64748B] truncate">
                              {item.source} · {item.brand} · {item.category}
                            </p>
                          </div>
                          <h3 className="mt-1 font-display text-sm font-bold text-[#0F172A] line-clamp-2">
                            {item.name}
                          </h3>
                          {item.manufacturerBarcode ? (
                            <p className="mt-2 font-mono text-[11px] text-[#047857] flex items-center gap-1.5 tabular-nums">
                              <Barcode className="w-3.5 h-3.5 shrink-0" />
                              <span>
                                {item.manufacturerBarcode} ({item.barcodeFormat})
                              </span>
                            </p>
                          ) : (
                            <p className="mt-2 text-[11px] text-[#94A3B8]">
                              Pas de code fabricant — un code interne sera généré
                            </p>
                          )}
                          {alreadyImported && existingMatch && (
                            <p className="mt-2 inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#047857]">
                              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                              <span>Déjà importé (stock : {existingMatch.stock})</span>
                            </p>
                          )}
                        </div>

                        <div className="flex items-center justify-between gap-2 pt-3 border-t border-[#F1F5F9]">
                          <span className="font-mono text-sm font-bold text-[#0F172A] tabular-nums">
                            {alreadyImported && existingMatch
                              ? formatUsd(existingMatch.priceUsd)
                              : item.estimatedPriceUsd !== null
                              ? formatUsd(item.estimatedPriceUsd)
                              : 'Prix à définir'}
                          </span>
                          {alreadyImported && existingMatch ? (
                            <button
                              type="button"
                              onClick={() => openEditProductEditor(existingMatch)}
                              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#047857] bg-[#ECFDF5] hover:bg-[#D1FAE5] rounded-lg whitespace-nowrap cursor-pointer"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                              Déjà importé
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => openImportEditor(item)}
                              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-lg whitespace-nowrap cursor-pointer"
                            >
                              <PackagePlus className="w-3.5 h-3.5" />
                              Importer
                            </button>
                          )}
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            ) : !searching && !lookingUpCode ? (
              <div className="bg-white border border-[#E5E9F0] rounded-2xl p-10 text-center">
                <Globe className="w-8 h-8 text-[#94A3B8] mx-auto mb-3" />
                <p className="font-display text-base font-bold text-[#0F172A]">
                  Tapez un nom de produit ou un code-barres fabricant
                </p>
                <p className="text-sm text-[#64748B] mt-1 max-w-md mx-auto">
                  Les fiches trouvées (nom, marque, photo et code-barres d’origine) peuvent être importées en un clic dans votre boutique e-commerce et votre caisse POS.
                </p>
              </div>
            ) : null}
          </div>
        )}

        {/* TAB 2: BARCODE GENERATOR STUDIO */}
        {activeTab === 'barcode' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Controls */}
            <div className="lg:col-span-6 bg-white border border-[#E5E9F0] rounded-2xl p-5 sm:p-6 space-y-5">
              <div>
                <h2 className="font-display text-base font-bold text-[#0F172A]">
                  1. Choisir un format normalisé
                </h2>
                <div className="mt-3 grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {BARCODE_FORMATS.map((fmt) => {
                    const active = studioFormat === fmt.id;
                    return (
                      <button
                        key={fmt.id}
                        type="button"
                        onClick={() => {
                          setStudioFormat(fmt.id);
                          const currentValid = normalizeAndValidateBarcode(studioValue, fmt.id);
                          if (!currentValid.valid) {
                            setStudioValue(generateValidBarcode(fmt.id));
                          }
                        }}
                        className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                          active
                            ? 'border-[#1D4ED8] bg-[#EFF6FF] ring-1 ring-[#1D4ED8]'
                            : 'border-[#E2E8F0] bg-white hover:border-[#CBD5E1]'
                        }`}
                      >
                        <p className="font-mono text-xs font-bold text-[#0F172A]">{fmt.label}</p>
                        <p className="text-[10px] text-[#64748B] mt-0.5 leading-tight">
                          {fmt.shortDesc}
                        </p>
                      </button>
                    );
                  })}
                </div>
                <p className="mt-2.5 text-xs text-[#64748B]">
                  {activeFormatSpec.usage}. {activeFormatSpec.rule}
                </p>
              </div>

              <div className="space-y-3 pt-4 border-t border-[#E5E9F0]">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-display text-base font-bold text-[#0F172A]">
                    2. Valeur du code-barres
                  </h2>
                  <button
                    type="button"
                    onClick={() => setStudioValue(generateValidBarcode(studioFormat))}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#1D4ED8] bg-[#EFF6FF] hover:bg-[#DBEAFE] rounded-lg cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    Générer un code valide
                  </button>
                </div>

                <input
                  type="text"
                  value={studioValue}
                  onChange={(e) => setStudioValue(e.target.value)}
                  placeholder={`Ex. ${activeFormatSpec.example}`}
                  className="w-full px-3.5 py-2.5 font-mono text-base font-bold bg-[#F8FAFC] border border-[#CBD5E1] rounded-lg focus:outline-none focus:border-[#1D4ED8] focus:bg-white"
                />
                {studioValidation.autoCheckDigit && studioValidation.valid && (
                  <p className="text-xs text-[#047857]">
                    Clé de contrôle GS1 calculée automatiquement :{' '}
                    <span className="font-mono font-bold">{studioValidation.value}</span>
                  </p>
                )}
              </div>

              <div className="space-y-3 pt-4 border-t border-[#E5E9F0]">
                <h2 className="font-display text-base font-bold text-[#0F172A]">
                  3. Lier à un produit du catalogue
                </h2>
                <select
                  value={studioProductId}
                  onChange={(e) => handleLoadProductIntoStudio(e.target.value, false)}
                  className="w-full px-3 py-2.5 text-sm bg-white border border-[#CBD5E1] rounded-lg"
                >
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({formatUsd(p.priceUsd)})
                    </option>
                  ))}
                </select>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label className="block">
                    <span className="text-xs text-[#64748B] block mb-1">Titre sur l’étiquette</span>
                    <input
                      type="text"
                      value={studioTitle}
                      onChange={(e) => setStudioTitle(e.target.value)}
                      className="w-full px-3 py-2 text-sm bg-white border border-[#CBD5E1] rounded-lg"
                    />
                  </label>
                  <label className="block">
                    <span className="text-xs text-[#64748B] block mb-1">Prix affiché (USD)</span>
                    <input
                      type="number"
                      min={0}
                      step={0.01}
                      value={studioPriceUsd}
                      onChange={(e) => setStudioPriceUsd(Number(e.target.value) || 0)}
                      className="w-full px-3 py-2 text-sm font-mono bg-white border border-[#CBD5E1] rounded-lg tabular-nums"
                    />
                  </label>
                </div>
              </div>

              <div className="space-y-3 pt-4 border-t border-[#E5E9F0]">
                <h2 className="font-display text-base font-bold text-[#0F172A]">
                  4. Réglages visuels
                </h2>
                <div className="grid grid-cols-2 gap-4 text-xs">
                  <label className="block">
                    <span className="text-[#475569] flex justify-between mb-1">
                      <span>Hauteur barres</span>
                      <span className="font-mono tabular-nums">{barHeight} px</span>
                    </span>
                    <input
                      type="range"
                      min={36}
                      max={110}
                      value={barHeight}
                      onChange={(e) => setBarHeight(Number(e.target.value))}
                      className="w-full accent-[#1D4ED8]"
                    />
                  </label>
                  <label className="block">
                    <span className="text-[#475569] flex justify-between mb-1">
                      <span>Épaisseur</span>
                      <span className="font-mono tabular-nums">{barWidth.toFixed(1)}×</span>
                    </span>
                    <input
                      type="range"
                      min={1.2}
                      max={3}
                      step={0.2}
                      value={barWidth}
                      onChange={(e) => setBarWidth(Number(e.target.value))}
                      className="w-full accent-[#1D4ED8]"
                    />
                  </label>
                </div>
                <div className="flex flex-wrap items-center gap-4 text-xs text-[#334155]">
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={showText}
                      onChange={(e) => setShowText(e.target.checked)}
                      className="accent-[#1D4ED8]"
                    />
                    Afficher les chiffres sous les barres
                  </label>
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={showProductHeader}
                      onChange={(e) => setShowProductHeader(e.target.checked)}
                      className="accent-[#1D4ED8]"
                    />
                    Afficher nom & prix
                  </label>
                  <label className="inline-flex items-center gap-2">
                    <span>Planche :</span>
                    <input
                      type="number"
                      min={1}
                      max={12}
                      value={labelCopies}
                      onChange={(e) => setLabelCopies(Math.max(1, Math.min(12, Number(e.target.value) || 1)))}
                      className="w-14 px-2 py-1 font-mono bg-[#F8FAFC] border border-[#CBD5E1] rounded"
                    />
                    <span>étq.</span>
                  </label>
                </div>
              </div>
            </div>

            {/* Live Preview & Export */}
            <div className="lg:col-span-6 space-y-4">
              <div className="bg-white border border-[#E5E9F0] rounded-2xl p-6 flex flex-col items-center">
                <p className="text-xs text-[#64748B] mb-4">
                  Aperçu étiquette · Format {activeFormatSpec.label}
                </p>

                <div className="w-full max-w-sm bg-white border border-dashed border-[#94A3B8] rounded-xl p-5 flex flex-col items-center text-center">
                  {showProductHeader && (
                    <div className="mb-3">
                      <p className="font-display text-sm font-bold text-[#0F172A] leading-tight">
                        {studioTitle || 'Étiquette produit'}
                      </p>
                      <p className="font-mono text-xs font-bold text-[#1D4ED8] mt-1 tabular-nums">
                        {formatUsd(studioPriceUsd)} · {formatHtg(studioPriceUsd * DEFAULT_HTG_RATE)}
                      </p>
                    </div>
                  )}
                  <BarcodeSvg
                    svgRefExternal={svgRef}
                    value={studioValue}
                    format={studioFormat}
                    height={barHeight}
                    width={barWidth}
                    displayValue={showText}
                  />
                </div>

                {assignFeedback && (
                  <p className="mt-4 text-xs font-medium text-[#047857] bg-[#ECFDF5] px-3 py-2 rounded-lg">
                    {assignFeedback}
                  </p>
                )}

                <div className="mt-6 w-full grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    disabled={!studioValidation.valid}
                    onClick={() =>
                      downloadSvgElement(
                        svgRef.current,
                        `barcode-${studioFormat}-${studioValidation.value}`
                      )
                    }
                    className="inline-flex items-center justify-center gap-2 py-2.5 px-4 text-xs font-semibold text-[#0F172A] bg-[#F1F5F9] hover:bg-[#E2E8F0] disabled:opacity-50 rounded-lg cursor-pointer"
                  >
                    <Download className="w-4 h-4" />
                    Télécharger SVG
                  </button>
                  <button
                    type="button"
                    disabled={!studioValidation.valid}
                    onClick={() =>
                      downloadSvgAsPng(
                        svgRef.current,
                        `etiquette-${studioFormat}-${studioValidation.value}`,
                        showProductHeader ? studioTitle : undefined,
                        showProductHeader ? formatUsd(studioPriceUsd) : undefined
                      )
                    }
                    className="inline-flex items-center justify-center gap-2 py-2.5 px-4 text-xs font-semibold text-[#0F172A] bg-[#F1F5F9] hover:bg-[#E2E8F0] disabled:opacity-50 rounded-lg cursor-pointer"
                  >
                    <Download className="w-4 h-4" />
                    Télécharger PNG
                  </button>
                  <button
                    type="button"
                    disabled={!studioValidation.valid}
                    onClick={() => window.print()}
                    className="inline-flex items-center justify-center gap-2 py-2.5 px-4 text-xs font-semibold text-white bg-[#0F172A] hover:bg-[#1E293B] disabled:opacity-50 rounded-lg cursor-pointer"
                  >
                    <Printer className="w-4 h-4" />
                    Imprimer la planche
                  </button>
                  <button
                    type="button"
                    disabled={!studioValidation.valid || !studioProductId}
                    onClick={handleAssignToProduct}
                    className="inline-flex items-center justify-center gap-2 py-2.5 px-4 text-xs font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] disabled:opacity-50 rounded-lg cursor-pointer"
                  >
                    <Barcode className="w-4 h-4" />
                    Associer au produit
                  </button>
                </div>
              </div>

              {/* Label Sheet Preview */}
              {studioValidation.valid && (
                <div className="bg-white border border-[#E5E9F0] rounded-2xl p-5">
                  <p className="text-xs font-semibold text-[#0F172A] mb-3">
                    Aperçu planche ({labelCopies} étiquette{labelCopies > 1 ? 's' : ''})
                  </p>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                    {Array.from({ length: labelCopies }).map((_, i) => (
                      <div
                        key={i}
                        className="border border-dashed border-[#CBD5E1] rounded-lg p-2 flex flex-col items-center text-center bg-white"
                      >
                        {showProductHeader && (
                          <p className="text-[10px] font-semibold text-[#0F172A] truncate w-full">
                            {studioTitle}
                          </p>
                        )}
                        <BarcodeSvg
                          value={studioValidation.value}
                          format={studioFormat}
                          height={28}
                          width={1.1}
                          fontSize={9}
                          margin={2}
                          displayValue={showText}
                        />
                        {showProductHeader && (
                          <p className="font-mono text-[9px] font-bold text-[#1D4ED8] tabular-nums">
                            {formatUsd(studioPriceUsd)}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 3: CATALOG MANAGEMENT */}
        {activeTab === 'catalog' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-[#475569]">
                Tous les produits ci-dessous sont partagés en temps réel entre la Boutique E-commerce et la Caisse POS.
              </p>
              <button
                type="button"
                onClick={openNewProductEditor}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-lg cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Nouveau produit
              </button>
            </div>

            <div className="bg-white border border-[#E5E9F0] rounded-2xl overflow-hidden">
              <div className="overflow-x-auto table-scroll">
                <table className="w-full text-left text-sm">
                  <thead className="bg-[#F8FAFC] border-b border-[#E5E9F0] text-xs text-[#64748B]">
                    <tr>
                      <th className="py-3 px-4 font-semibold">Produit</th>
                      <th className="py-3 px-4 font-semibold">Code fabricant</th>
                      <th className="py-3 px-4 font-semibold">Code interne généré</th>
                      <th className="py-3 px-4 font-semibold">Stock</th>
                      <th className="py-3 px-4 font-semibold text-right">Prix USD</th>
                      <th className="py-3 px-4 font-semibold text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F1F5F9]">
                    {products.map((p) => (
                      <tr key={p.id} className="hover:bg-[#F8FAFC]">
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-3 min-w-[200px]">
                            <ProductImage
                              src={p.imageUrl}
                              alt={p.name}
                              category={p.category}
                              aspectClass="w-11 h-11 rounded-lg border border-[#E5E9F0] shrink-0"
                            />
                            <div className="min-w-0">
                              <p className="font-semibold text-[#0F172A] text-xs truncate">{p.name}</p>
                              <p className="text-[11px] text-[#64748B] truncate">
                                {p.brand} · {p.category}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-4 font-mono text-xs text-[#475569] whitespace-nowrap">
                          {p.manufacturerBarcode ? (
                            <button
                              type="button"
                              onClick={() => handleLoadProductIntoStudio(p.id, true)}
                              className="text-[#047857] hover:underline cursor-pointer"
                            >
                              {p.manufacturerBarcode}
                            </button>
                          ) : (
                            <span className="text-[#94A3B8]">—</span>
                          )}
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => handleLoadProductIntoStudio(p.id, false)}
                            className="inline-flex flex-col items-start hover:opacity-80 cursor-pointer"
                          >
                            <span className="font-mono text-xs font-medium text-[#0F172A]">
                              {p.internalBarcode}
                            </span>
                            <span className="text-[10px] text-[#64748B]">{p.barcodeFormat}</span>
                          </button>
                        </td>
                        <td className="py-3 px-4 font-mono text-xs tabular-nums">{p.stock}</td>
                        <td className="py-3 px-4 font-mono text-xs font-bold text-right tabular-nums whitespace-nowrap">
                          {formatUsd(p.priceUsd)}
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => handleLoadProductIntoStudio(p.id, false)}
                              title="Ouvrir le studio code-barres"
                              className="p-2 text-[#1D4ED8] hover:bg-[#EFF6FF] rounded-lg cursor-pointer"
                            >
                              <Barcode className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => openEditProductEditor(p)}
                              title="Modifier"
                              className="p-2 text-[#475569] hover:bg-[#F1F5F9] rounded-lg cursor-pointer"
                            >
                              <Edit3 className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onDeleteProduct(p.id)}
                              title="Supprimer"
                              className="p-2 text-[#94A3B8] hover:text-[#B91C1C] hover:bg-[#FEF2F2] rounded-lg cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Product Create / Import / Edit Modal */}
      {editorOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Fiche produit"
          onClick={() => setEditorOpen(false)}
        >
          <div
            className="bg-white rounded-2xl max-w-xl w-full max-h-[92vh] overflow-y-auto shadow-2xl border border-[#E5E9F0]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-[#E5E9F0] flex items-center justify-between">
              <h2 className="font-display text-base font-bold text-[#0F172A]">
                {editingId ? 'Modifier le produit' : 'Ajouter / importer un produit'}
              </h2>
              <button
                type="button"
                onClick={() => setEditorOpen(false)}
                className="p-1.5 text-[#475569] hover:bg-[#F1F5F9] rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveEditor} className="p-5 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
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
                  <input
                    type="text"
                    value={draft.category}
                    onChange={(e) => setDraft({ ...draft, category: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg"
                  />
                </label>
                <label className="block">
                  <span className="text-xs text-[#64748B] block mb-1">Prix de vente (USD) *</span>
                  <input
                    required
                    type="number"
                    min={0.01}
                    step={0.01}
                    value={draft.priceUsd}
                    onChange={(e) => setDraft({ ...draft, priceUsd: Number(e.target.value) || 0 })}
                    className="w-full px-3 py-2 text-sm font-mono border border-[#CBD5E1] rounded-lg tabular-nums"
                  />
                </label>
                <label className="block">
                  <span className="text-xs text-[#64748B] block mb-1">Stock initial</span>
                  <input
                    type="number"
                    min={0}
                    value={draft.stock}
                    onChange={(e) => setDraft({ ...draft, stock: Number(e.target.value) || 0 })}
                    className="w-full px-3 py-2 text-sm font-mono border border-[#CBD5E1] rounded-lg tabular-nums"
                  />
                </label>
                <label className="block">
                  <span className="text-xs text-[#64748B] block mb-1">Code-barres fabricant (optionnel)</span>
                  <input
                    type="text"
                    value={draft.manufacturerBarcode}
                    onChange={(e) => setDraft({ ...draft, manufacturerBarcode: e.target.value })}
                    placeholder="EAN-13 / UPC d’origine"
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
                    className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg"
                  >
                    {BARCODE_FORMATS.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.label} — {f.shortDesc}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="sm:col-span-2 block">
                  <span className="text-xs text-[#64748B] block mb-1">Code-barres interne généré</span>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={draft.internalBarcode}
                      onChange={(e) => setDraft({ ...draft, internalBarcode: e.target.value })}
                      className="flex-1 px-3 py-2 text-sm font-mono border border-[#CBD5E1] rounded-lg"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setDraft({ ...draft, internalBarcode: generateValidBarcode(draft.barcodeFormat) })
                      }
                      className="px-3 py-2 text-xs font-semibold text-[#1D4ED8] bg-[#EFF6FF] hover:bg-[#DBEAFE] rounded-lg cursor-pointer whitespace-nowrap"
                    >
                      Régénérer
                    </button>
                  </div>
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
                  {editingId ? 'Enregistrer' : 'Ajouter à la boutique & au POS'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
};
