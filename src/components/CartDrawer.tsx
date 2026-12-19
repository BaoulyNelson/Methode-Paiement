import React from 'react';
import { X, Minus, Plus, Trash2, ShoppingBag, ArrowRight } from 'lucide-react';
import {
  CartItem,
  DEFAULT_HTG_RATE,
  StoreProduct,
  formatHtg,
  formatUsd,
} from '../data/storeData';
import { ProductImage } from './ProductImage';

interface CartDrawerProps {
  open: boolean;
  onClose: () => void;
  cart: CartItem[];
  products: StoreProduct[];
  onUpdateQty: (productId: string, delta: number) => void;
  onRemove: (productId: string) => void;
  onClear: () => void;
  onCheckout: () => void;
  onGoToPos: () => void;
}

export const CartDrawer: React.FC<CartDrawerProps> = ({
  open,
  onClose,
  cart,
  products,
  onUpdateQty,
  onRemove,
  onClear,
  onCheckout,
  onGoToPos,
}) => {
  if (!open) return null;

  const lines = cart
    .map((item) => {
      const product = products.find((p) => p.id === item.productId);
      if (!product) return null;
      return { ...item, product, lineTotal: product.priceUsd * item.quantity };
    })
    .filter((l): l is NonNullable<typeof l> => Boolean(l));

  const subtotalUsd = lines.reduce((sum, l) => sum + l.lineTotal, 0);
  const totalItems = lines.reduce((sum, l) => sum + l.quantity, 0);

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-950/50 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Panier d’achats"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-white h-full flex flex-col shadow-2xl border-l border-[#E5E9F0]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-[#E5E9F0] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <ShoppingBag className="w-5 h-5 text-[#1D4ED8] shrink-0" />
            <h2 className="font-display text-base font-bold text-[#0F172A] truncate">
              Votre panier ({totalItems})
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer le panier"
            className="p-2 text-[#475569] hover:text-[#0F172A] hover:bg-[#F1F5F9] rounded-lg cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4">
          {lines.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12">
              <div className="w-14 h-14 rounded-2xl bg-[#F8FAFC] border border-[#E5E9F0] flex items-center justify-center text-[#94A3B8] mb-4">
                <ShoppingBag className="w-6 h-6" />
              </div>
              <p className="font-display text-sm font-semibold text-[#0F172A]">
                Votre panier est vide
              </p>
              <p className="text-xs text-[#64748B] mt-1 max-w-[240px]">
                Ajoutez des articles depuis la boutique pour tester le paiement en ligne ou transférer la commande vers la caisse POS.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-[#E5E9F0]">
              {lines.map(({ product, quantity, lineTotal }) => (
                <li key={product.id} className="py-4 flex items-start gap-3.5">
                  <ProductImage
                    src={product.imageUrl}
                    alt={product.name}
                    category={product.category}
                    aspectClass="w-16 h-16 shrink-0 rounded-lg border border-[#E5E9F0]"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[#0F172A] truncate">
                          {product.name}
                        </p>
                        <p className="text-[11px] font-mono text-[#64748B] mt-0.5 tabular-nums">
                          {product.manufacturerBarcode || product.internalBarcode}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onRemove(product.id)}
                        aria-label={`Retirer ${product.name}`}
                        className="p-1.5 text-[#94A3B8] hover:text-[#B91C1C] cursor-pointer shrink-0"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <div className="mt-2.5 flex items-center justify-between gap-2">
                      <div className="inline-flex items-center border border-[#E2E8F0] rounded-lg bg-[#F8FAFC]">
                        <button
                          type="button"
                          onClick={() => onUpdateQty(product.id, -1)}
                          aria-label="Diminuer la quantité"
                          className="w-8 h-8 flex items-center justify-center text-[#334155] hover:text-[#0F172A] cursor-pointer"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="px-2.5 font-mono text-xs font-semibold text-[#0F172A] tabular-nums">
                          {quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => onUpdateQty(product.id, 1)}
                          aria-label="Augmenter la quantité"
                          className="w-8 h-8 flex items-center justify-center text-[#334155] hover:text-[#0F172A] cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <span className="font-mono text-sm font-semibold text-[#0F172A] tabular-nums whitespace-nowrap">
                        {formatUsd(lineTotal)}
                      </span>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {lines.length > 0 && (
          <div className="px-5 py-4 border-t border-[#E5E9F0] bg-[#F8FAFC] space-y-3">
            <div className="space-y-1.5 text-sm">
              <div className="flex items-center justify-between text-[#475569]">
                <span>Sous-total (USD)</span>
                <span className="font-mono font-semibold text-[#0F172A] tabular-nums">
                  {formatUsd(subtotalUsd)}
                </span>
              </div>
              <div className="flex items-center justify-between text-xs text-[#64748B]">
                <span>Équivalent estimé HTG (133,50)</span>
                <span className="font-mono tabular-nums">
                  {formatHtg(subtotalUsd * DEFAULT_HTG_RATE)}
                </span>
              </div>
              <div className="flex items-center justify-between text-xs text-[#047857]">
                <span>Livraison standard</span>
                <span className="font-semibold">Gratuite</span>
              </div>
            </div>

            <div className="flex flex-col gap-2 pt-1">
              <button
                type="button"
                onClick={onCheckout}
                className="w-full py-3 px-4 text-sm font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-lg inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                Passer au paiement en ligne
                <ArrowRight className="w-4 h-4" />
              </button>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onGoToPos}
                  className="flex-1 py-2.5 px-3 text-xs font-semibold text-[#0F172A] bg-white hover:bg-[#F1F5F9] border border-[#CBD5E1] rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                >
                  Encaisser en caisse POS
                </button>
                <button
                  type="button"
                  onClick={onClear}
                  className="py-2.5 px-3 text-xs font-medium text-[#64748B] hover:text-[#B91C1C] transition-colors cursor-pointer whitespace-nowrap"
                >
                  Vider
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
