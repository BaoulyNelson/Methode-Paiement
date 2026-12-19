import React, { useMemo, useState } from 'react';
import {
  X,
  Lock,
  CheckCircle2,
  Loader2,
  Copy,
  Check,
  Clock,
  ArrowRight,
} from 'lucide-react';
import {
  CartItem,
  CompletedOrder,
  MANUAL_METHODS_META,
  PosPaymentLeg,
  PromoCode,
  StoreProduct,
  StoreSettings,
  formatHtg,
  formatUsd,
} from '../data/storeData';
import {
  VisaLogo,
  MastercardLogo,
  PayPalLogo,
  ApplePayLogo,
  GooglePayLogo,
  MoncashLogo,
  NatcashLogo,
  SogebankLogo,
  UnibankLogo,
  ZelleLogo,
} from './PaymentLogos';
import { ScenarioId } from '../data/paymentData';

type OnlineOpt = 'card' | 'paypal' | 'applepay' | 'googlepay';
type ManualOpt = 'moncash' | 'natcash' | 'sogebank_gds' | 'sogebank_us' | 'unibank_us' | 'zelle_usd';
type MethodOpt = OnlineOpt | ManualOpt;

interface EcommerceCheckoutModalProps {
  open: boolean;
  onClose: () => void;
  cart: CartItem[];
  products: StoreProduct[];
  promos?: PromoCode[];
  settings?: StoreSettings;
  onOrderComplete: (order: CompletedOrder) => void;
  onInspectInSimulator: (scenario: ScenarioId, amountUsd: number) => void;
}

const renderManualLogo = (id: ManualOpt, className = 'h-6 w-auto') => {
  if (id === 'moncash') return <MoncashLogo className={className} />;
  if (id === 'natcash') return <NatcashLogo className={className} />;
  if (id === 'sogebank_gds') return <SogebankLogo variant="gds" className={className} />;
  if (id === 'sogebank_us') return <SogebankLogo variant="usd" className={className} />;
  if (id === 'unibank_us') return <UnibankLogo variant="usd" className={className} />;
  return <ZelleLogo className={className} />;
};

export const EcommerceCheckoutModal: React.FC<EcommerceCheckoutModalProps> = ({
  open,
  onClose,
  cart,
  products,
  promos = [],
  settings,
  onOrderComplete,
  onInspectInSimulator,
}) => {
  const [customerName, setCustomerName] = useState('Jean-Baptiste Pierre');
  const [customerEmail, setCustomerEmail] = useState('client@payflow-store.ht');
  const [customerPhone, setCustomerPhone] = useState('+509 3700 0000');
  const [deliveryMode, setDeliveryMode] = useState<'delivery' | 'pickup'>('delivery');
  const [shippingAddress, setShippingAddress] = useState('Pétion-Ville, Port-au-Prince');
  const [promoInput, setPromoInput] = useState('');
  const [appliedPromo, setAppliedPromo] = useState<PromoCode | null>(null);
  const [promoError, setPromoError] = useState<string | null>(null);

  const [method, setMethod] = useState<MethodOpt>('card');
  const [cardNumber, setCardNumber] = useState('4242 4242 4242 4242');
  const [expiry, setExpiry] = useState('12/28');
  const [cvv, setCvv] = useState('424');
  const [proofRef, setProofRef] = useState('');
  const [copied, setCopied] = useState(false);
  const [step, setStep] = useState<'form' | 'processing' | 'done'>('form');
  const [createdOrder, setCreatedOrder] = useState<CompletedOrder | null>(null);

  const lines = useMemo(
    () =>
      cart
        .map((c) => {
          const p = products.find((item) => item.id === c.productId);
          if (!p) return null;
          return { ...c, product: p, lineTotal: p.priceUsd * c.quantity };
        })
        .filter((l): l is NonNullable<typeof l> => Boolean(l)),
    [cart, products]
  );

  const subtotalUsd = lines.reduce((s, l) => s + l.lineTotal, 0);
  const discountUsd = useMemo(() => {
    if (!appliedPromo || subtotalUsd < appliedPromo.minOrderUsd) return 0;
    const raw =
      appliedPromo.type === 'percent'
        ? subtotalUsd * (appliedPromo.value / 100)
        : appliedPromo.value;
    return Math.min(subtotalUsd, Math.round(raw * 100) / 100);
  }, [appliedPromo, subtotalUsd]);
  const totalUsd = Math.max(0, Math.round((subtotalUsd - discountUsd) * 100) / 100);

  const manualMeta = useMemo(
    () => MANUAL_METHODS_META.find((m) => m.id === method) ?? null,
    [method]
  );

  const effectiveRate =
    manualMeta?.currency === 'HTG'
      ? settings?.htgRate && manualMeta.id !== 'sogebank_gds'
        ? settings.htgRate
        : manualMeta.rate
      : 1;

  const convertedLabel = manualMeta
    ? manualMeta.currency === 'HTG'
      ? formatHtg(totalUsd * effectiveRate)
      : formatUsd(totalUsd)
    : formatUsd(totalUsd);

  const handleApplyPromo = () => {
    const code = promoInput.trim().toUpperCase();
    const found = promos.find((p) => p.active && p.code.toUpperCase() === code);
    if (!found) {
      setAppliedPromo(null);
      setPromoError('Code promo introuvable ou inactif.');
      return;
    }
    if (subtotalUsd < found.minOrderUsd) {
      setAppliedPromo(null);
      setPromoError(`Minimum requis : ${formatUsd(found.minOrderUsd)}`);
      return;
    }
    setAppliedPromo(found);
    setPromoError(null);
  };

  if (!open) return null;

  const handleClose = () => {
    setStep('form');
    setCreatedOrder(null);
    onClose();
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (lines.length === 0) return;

    setStep('processing');
    window.setTimeout(() => {
      const orderId = `WEB-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 8999)}`;
      const leg: PosPaymentLeg = manualMeta
        ? {
            id: `leg-${Date.now()}`,
            method: manualMeta.id === 'sogebank_gds'
              ? 'transfer_sogebank_gds'
              : manualMeta.id === 'sogebank_us'
              ? 'transfer_sogebank_us'
              : manualMeta.id === 'unibank_us'
              ? 'transfer_unibank_us'
              : manualMeta.id === 'zelle_usd'
              ? 'transfer_zelle'
              : manualMeta.id,
            label: manualMeta.name,
            amountUsd: totalUsd,
            currency: manualMeta.currency,
            amountInCurrency: Math.round(totalUsd * effectiveRate * 100) / 100,
            reference: proofRef.trim() || `REF-${Math.floor(100000 + Math.random() * 899999)}`,
          }
        : {
            id: `leg-${Date.now()}`,
            method: 'card',
            label:
              method === 'card'
                ? `Carte •••• ${cardNumber.replace(/\D/g, '').slice(-4) || '4242'}`
                : method === 'paypal'
                ? 'PayPal'
                : method === 'applepay'
                ? 'Apple Pay'
                : 'Google Pay',
            amountUsd: totalUsd,
            currency: 'USD',
            amountInCurrency: totalUsd,
            reference: `TX-${Math.floor(100000 + Math.random() * 899999)}`,
          };

      const order: CompletedOrder = {
        id: orderId,
        channel: 'ecommerce',
        createdAt: new Date().toISOString(),
        customerName: customerName.trim() || 'Client boutique',
        customerEmail: customerEmail.trim() || undefined,
        customerPhone: customerPhone.trim() || undefined,
        deliveryMode,
        shippingAddress: deliveryMode === 'delivery' ? shippingAddress.trim() : 'Retrait magasin',
        promoCode: appliedPromo?.code,
        items: lines.map((l) => ({
          productId: l.product.id,
          name: l.product.name,
          quantity: l.quantity,
          unitPriceUsd: l.product.priceUsd,
          barcode: l.product.manufacturerBarcode || l.product.internalBarcode,
        })),
        subtotalUsd,
        discountUsd,
        taxUsd: 0,
        totalUsd,
        payments: [leg],
        status: manualMeta ? 'pending_verification' : 'paid',
      };

      onOrderComplete(order);
      setCreatedOrder(order);
      setStep('done');
    }, 1050);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Finaliser la commande en ligne"
      onClick={handleClose}
    >
      <div
        className="bg-white rounded-2xl max-w-3xl w-full max-h-[92vh] overflow-y-auto shadow-2xl border border-[#E5E9F0]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-[#E5E9F0] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Lock className="w-4 h-4 text-[#047857]" />
            <h2 className="font-display text-base font-bold text-[#0F172A]">
              Paiement sécurisé Boutique
            </h2>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Fermer"
            className="p-1.5 text-[#475569] hover:bg-[#F1F5F9] rounded-lg cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {step === 'processing' && (
          <div className="py-16 px-6 text-center flex flex-col items-center">
            <Loader2 className="w-10 h-10 text-[#1D4ED8] animate-spin mb-4" />
            <p className="font-display text-lg font-bold text-[#0F172A]">
              Traitement de votre commande...
            </p>
            <p className="text-sm text-[#64748B] mt-1 font-mono tabular-nums">{convertedLabel}</p>
          </div>
        )}

        {step === 'done' && createdOrder && (
          <div className="p-6 sm:p-8 space-y-5">
            <div className="flex items-start gap-3">
              {createdOrder.status === 'paid' ? (
                <CheckCircle2 className="w-8 h-8 text-[#047857] shrink-0" />
              ) : (
                <Clock className="w-8 h-8 text-[#B45309] shrink-0" />
              )}
              <div>
                <h3 className="font-display text-xl font-bold text-[#0F172A]">
                  {createdOrder.status === 'paid'
                    ? 'Commande confirmée et payée'
                    : 'Preuve enregistrée — En attente de vérification'}
                </h3>
                <p className="text-sm text-[#475569] mt-1">
                  Référence <span className="font-mono font-semibold text-[#0F172A]">{createdOrder.id}</span> · Ajoutée automatiquement à l’historique partagé Boutique / POS.
                </p>
              </div>
            </div>

            <div className="bg-[#F8FAFC] border border-[#E5E9F0] rounded-xl p-4 space-y-2 text-sm">
              {createdOrder.items.map((it, idx) => (
                <div key={idx} className="flex justify-between gap-2 text-xs">
                  <span className="text-[#334155]">
                    {it.quantity}× {it.name}
                  </span>
                  <span className="font-mono font-semibold tabular-nums">
                    {formatUsd(it.unitPriceUsd * it.quantity)}
                  </span>
                </div>
              ))}
              <div className="pt-2 border-t border-[#E5E9F0] flex justify-between font-bold">
                <span>Total</span>
                <span className="font-mono text-[#1D4ED8] tabular-nums">{convertedLabel}</span>
              </div>
            </div>

            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={() => {
                  const total = createdOrder.totalUsd;
                  handleClose();
                  onInspectInSimulator('approved', total);
                }}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-lg cursor-pointer"
              >
                Simuler ce flux bancaire
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={handleClose}
                className="px-4 py-2.5 text-sm font-semibold text-[#334155] bg-[#F1F5F9] hover:bg-[#E2E8F0] rounded-lg cursor-pointer"
              >
                Retour à la boutique
              </button>
            </div>
          </div>
        )}

        {step === 'form' && (
          <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-12">
            {/* Summary */}
            <div className="md:col-span-5 bg-[#F8FAFC] p-5 border-b md:border-b-0 md:border-r border-[#E5E9F0] space-y-4">
              <h3 className="font-display text-sm font-bold text-[#0F172A]">
                Articles ({lines.reduce((s, l) => s + l.quantity, 0)})
              </h3>
              <ul className="space-y-2.5 text-xs">
                {lines.map(({ product, quantity, lineTotal }) => (
                  <li key={product.id} className="flex justify-between gap-2">
                    <span className="text-[#334155] truncate">
                      {quantity}× {product.name}
                    </span>
                    <span className="font-mono font-semibold tabular-nums shrink-0">
                      {formatUsd(lineTotal)}
                    </span>
                  </li>
                ))}
              </ul>
              <div className="pt-3 border-t border-[#E5E9F0] space-y-2">
                <div className="flex gap-1.5">
                  <input
                    type="text"
                    value={promoInput}
                    onChange={(e) => setPromoInput(e.target.value.toUpperCase())}
                    placeholder="Code promo (ex. BIENVENUE10)"
                    className="flex-1 px-2.5 py-1.5 text-xs font-mono bg-white border border-[#CBD5E1] rounded-md min-w-0"
                  />
                  <button
                    type="button"
                    onClick={handleApplyPromo}
                    className="px-2.5 py-1.5 text-xs font-semibold text-[#0F172A] bg-white border border-[#CBD5E1] hover:bg-[#F1F5F9] rounded-md cursor-pointer shrink-0"
                  >
                    OK
                  </button>
                </div>
                {promoError && <p className="text-[11px] text-[#B91C1C]">{promoError}</p>}
                {appliedPromo && discountUsd > 0 && (
                  <p className="text-[11px] text-[#047857] font-medium">
                    Code {appliedPromo.code} appliqué (-{formatUsd(discountUsd)})
                  </p>
                )}
              </div>

              <div className="pt-3 border-t border-[#E5E9F0] space-y-1">
                {discountUsd > 0 && (
                  <div className="flex justify-between text-xs text-[#047857]">
                    <span>Remise promo</span>
                    <span className="font-mono tabular-nums">-{formatUsd(discountUsd)}</span>
                  </div>
                )}
                <div className="flex justify-between text-sm font-bold text-[#0F172A]">
                  <span>Total à payer</span>
                  <span className="font-mono text-[#1D4ED8] tabular-nums">{convertedLabel}</span>
                </div>
                {manualMeta && (
                  <p className="text-[11px] font-mono text-[#64748B] text-right">
                    Taux : 1 USD = {effectiveRate.toFixed(2)} {manualMeta.currency}
                  </p>
                )}
              </div>
            </div>

            {/* Payment Selection */}
            <div className="md:col-span-7 p-5 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="block">
                  <span className="text-xs text-[#64748B] block mb-1">Nom complet</span>
                  <input
                    required
                    type="text"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg"
                  />
                </label>
                <label className="block">
                  <span className="text-xs text-[#64748B] block mb-1">Téléphone</span>
                  <input
                    type="tel"
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg"
                  />
                </label>
                <label className="sm:col-span-2 block">
                  <span className="text-xs text-[#64748B] block mb-1">E-mail</span>
                  <input
                    required
                    type="email"
                    value={customerEmail}
                    onChange={(e) => setCustomerEmail(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg"
                  />
                </label>
              </div>

              <div className="space-y-2">
                <div className="inline-flex items-center p-1 bg-[#F1F5F9] rounded-lg text-xs">
                  <button
                    type="button"
                    onClick={() => setDeliveryMode('delivery')}
                    className={`px-3 py-1.5 font-semibold rounded-md cursor-pointer ${
                      deliveryMode === 'delivery' ? 'bg-white text-[#0F172A] shadow-xs' : 'text-[#64748B]'
                    }`}
                  >
                    Livraison à domicile
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeliveryMode('pickup')}
                    className={`px-3 py-1.5 font-semibold rounded-md cursor-pointer ${
                      deliveryMode === 'pickup' ? 'bg-white text-[#0F172A] shadow-xs' : 'text-[#64748B]'
                    }`}
                  >
                    Retrait magasin
                  </button>
                </div>
                {deliveryMode === 'delivery' && (
                  <input
                    type="text"
                    value={shippingAddress}
                    onChange={(e) => setShippingAddress(e.target.value)}
                    placeholder="Adresse / Quartier / Ville"
                    className="w-full px-3 py-2 text-xs border border-[#CBD5E1] rounded-lg"
                  />
                )}
              </div>

              <div className="space-y-2.5">
                <p className="text-xs font-semibold text-[#0F172A]">Moyens en ligne (USD)</p>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {(
                    [
                      { id: 'card', label: 'Carte' },
                      { id: 'paypal', label: 'PayPal' },
                      { id: 'applepay', label: 'Apple Pay' },
                      { id: 'googlepay', label: 'Google Pay' },
                    ] as Array<{ id: OnlineOpt; label: string }>
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setMethod(opt.id)}
                      className={`p-2.5 rounded-xl border text-left cursor-pointer flex flex-col gap-1.5 ${
                        method === opt.id ? 'border-[#1D4ED8] bg-[#EFF6FF]' : 'border-[#E2E8F0] bg-white'
                      }`}
                    >
                      <div className="h-5 flex items-center gap-1">
                        {opt.id === 'card' && (
                          <>
                            <VisaLogo className="h-3 w-auto" />
                            <MastercardLogo className="h-3 w-auto" />
                          </>
                        )}
                        {opt.id === 'paypal' && <PayPalLogo className="h-4 w-auto" />}
                        {opt.id === 'applepay' && <ApplePayLogo className="h-4 w-auto" />}
                        {opt.id === 'googlepay' && <GooglePayLogo className="h-4 w-auto" />}
                      </div>
                      <span className="text-[11px] font-bold text-[#0F172A]">{opt.label}</span>
                    </button>
                  ))}
                </div>

                <p className="text-xs font-semibold text-[#0F172A] pt-1">
                  Mobile Money & virements locaux
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {MANUAL_METHODS_META.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setMethod(m.id)}
                      className={`p-2.5 rounded-xl border text-left cursor-pointer flex flex-col gap-1 ${
                        method === m.id ? 'border-[#1D4ED8] bg-[#EFF6FF]' : 'border-[#E2E8F0] bg-white'
                      }`}
                    >
                      <div className="h-6 flex items-center">
                        {renderManualLogo(m.id, 'h-6 max-w-[82px] w-auto')}
                      </div>
                      <span className="text-[11px] font-bold text-[#0F172A] truncate">{m.name}</span>
                      <span className="text-[10px] font-mono text-[#64748B] truncate">{m.rateLabel}</span>
                    </button>
                  ))}
                </div>
              </div>

              {method === 'card' && (
                <div className="grid grid-cols-2 gap-3 pt-1">
                  <label className="col-span-2 block">
                    <span className="text-xs text-[#64748B] block mb-1">Numéro de carte (test)</span>
                    <input
                      type="text"
                      value={cardNumber}
                      onChange={(e) => setCardNumber(e.target.value)}
                      className="w-full px-3 py-2 text-sm font-mono border border-[#CBD5E1] rounded-lg"
                    />
                  </label>
                  <label className="block">
                    <span className="text-xs text-[#64748B] block mb-1">Expiration</span>
                    <input
                      type="text"
                      value={expiry}
                      onChange={(e) => setExpiry(e.target.value)}
                      className="w-full px-3 py-2 text-sm font-mono border border-[#CBD5E1] rounded-lg"
                    />
                  </label>
                  <label className="block">
                    <span className="text-xs text-[#64748B] block mb-1">CVV</span>
                    <input
                      type="text"
                      value={cvv}
                      onChange={(e) => setCvv(e.target.value)}
                      className="w-full px-3 py-2 text-sm font-mono border border-[#CBD5E1] rounded-lg"
                    />
                  </label>
                </div>
              )}

              {manualMeta && (
                <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-[11px] text-[#64748B]">{manualMeta.accountLabel}</p>
                      <p className="font-mono text-sm font-semibold text-[#0F172A] truncate">
                        {manualMeta.accountValue}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        if (navigator.clipboard) navigator.clipboard.writeText(manualMeta.accountValue).catch(() => {});
                        setCopied(true);
                        window.setTimeout(() => setCopied(false), 1500);
                      }}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#1D4ED8] shrink-0 cursor-pointer"
                    >
                      {copied ? <Check className="w-3.5 h-3.5 text-[#047857]" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copied ? 'Copié' : 'Copier'}</span>
                    </button>
                  </div>
                  <input
                    type="text"
                    value={proofRef}
                    onChange={(e) => setProofRef(e.target.value)}
                    placeholder={manualMeta.referencePlaceholder}
                    className="w-full px-3 py-2 text-xs font-mono bg-white border border-[#CBD5E1] rounded-lg"
                  />
                </div>
              )}

              <button
                type="submit"
                className="w-full py-3 px-4 text-sm font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-lg cursor-pointer"
              >
                {manualMeta ? `Envoyer ma preuve (${convertedLabel})` : `Payer ${convertedLabel}`}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
