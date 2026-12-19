import React, { useMemo, useState } from 'react';
import {
  Laptop,
  Lock,
  ShieldCheck,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Loader2,
  ArrowRight,
  Minus,
  Plus,
  RotateCcw,
  Copy,
  Check,
  Clock,
} from 'lucide-react';
import {
  VisaLogo,
  MastercardLogo,
  AmexLogo,
  PayPalLogo,
  ApplePayLogo,
  GooglePayLogo,
  MoncashLogo,
  NatcashLogo,
  SogebankLogo,
  UnibankLogo,
  ZelleLogo,
  CardBadge,
} from './PaymentLogos';
import { NetworkBrand, ScenarioId } from '../data/paymentData';

type OnlinePaymentMethod = 'card' | 'paypal' | 'applepay' | 'googlepay';
type ManualPaymentMethod =
  | 'moncash'
  | 'natcash'
  | 'sogebank_gds'
  | 'sogebank_us'
  | 'unibank_us'
  | 'zelle_usd';

type PaymentMethodOption = OnlinePaymentMethod | ManualPaymentMethod;

type CheckoutState =
  | 'idle'
  | 'processing'
  | 'three_ds'
  | 'manual_verifying'
  | 'succeeded'
  | 'declined'
  | 'timeout';

interface ManualMethodConfig {
  id: ManualPaymentMethod;
  name: string;
  rate: number;
  currency: 'HTG' | 'USD';
  rateLabel: string;
  beneficiary: string;
  accountLabel: string;
  accountValue: string;
  instructions: string;
  referencePlaceholder: string;
}

const MANUAL_METHODS: ManualMethodConfig[] = [
  {
    id: 'moncash',
    name: 'Moncash',
    rate: 133.5,
    currency: 'HTG',
    rateLabel: '1 USD = 133.50 HTG',
    beneficiary: 'TechStore / ClairLivre SARL',
    accountLabel: 'Numéro marchand MonCash',
    accountValue: '+509 3700 4512',
    instructions: 'Composez *202# ou ouvrez l’app MonCash, envoyez le montant exact en HTG puis saisissez l’ID de transaction.',
    referencePlaceholder: 'Ex. MC-9482015',
  },
  {
    id: 'natcash',
    name: 'Natcash',
    rate: 133.5,
    currency: 'HTG',
    rateLabel: '1 USD = 133.50 HTG',
    beneficiary: 'TechStore / ClairLivre SARL',
    accountLabel: 'Compte NatCash Agent / Marchand',
    accountValue: '+509 4120 8890',
    instructions: 'Effectuez le transfert depuis votre portefeuille NatCash en HTG et reportez le numéro de confirmation.',
    referencePlaceholder: 'Ex. NC-6620193',
  },
  {
    id: 'sogebank_gds',
    name: 'Sogebank GDS',
    rate: 133.0,
    currency: 'HTG',
    rateLabel: '1 USD = 133.00 HTG',
    beneficiary: 'TechStore / ClairLivre SARL',
    accountLabel: 'Compte Sogebank (Gourdes)',
    accountValue: '110-045892-1 (HTG)',
    instructions: 'Réalisez le virement ou dépôt en gourdes (HTG) sur ce compte Sogebank puis indiquez la référence du bordereau.',
    referencePlaceholder: 'Ex. SOG-GDS-30194',
  },
  {
    id: 'sogebank_us',
    name: 'Sogebank US',
    rate: 1.0,
    currency: 'USD',
    rateLabel: '1 USD = 1.00 USD',
    beneficiary: 'TechStore / ClairLivre SARL',
    accountLabel: 'Compte Sogebank (Dollars US)',
    accountValue: '210-098431-7 (USD)',
    instructions: 'Effectuez le virement en dollars américains (USD) vers ce compte Sogebank US et renseignez le numéro de référence.',
    referencePlaceholder: 'Ex. SOG-US-77120',
  },
  {
    id: 'unibank_us',
    name: 'Unibank US',
    rate: 1.0,
    currency: 'USD',
    rateLabel: '1 USD = 1.00 USD',
    beneficiary: 'TechStore / ClairLivre SARL',
    accountLabel: 'Compte Unibank (Dollars US)',
    accountValue: '305-221490-4 (USD)',
    instructions: 'Transférez le montant exact en USD via Unibank Online ou en succursale puis saisissez la référence de virement.',
    referencePlaceholder: 'Ex. UNI-US-55012',
  },
  {
    id: 'zelle_usd',
    name: 'ZELLE USD',
    rate: 1.0,
    currency: 'USD',
    rateLabel: '1 USD = 1.00 USD',
    beneficiary: 'ClairLivre Payments LLC',
    accountLabel: 'E-mail Zelle officiel',
    accountValue: 'paiements@clairlivre-demo.com',
    instructions: 'Envoyez le montant exact en USD via Zelle depuis votre banque US et indiquez le code de confirmation Zelle.',
    referencePlaceholder: 'Ex. ZEL-8841920',
  },
];

interface TestCardPreset {
  id: string;
  label: string;
  number: string;
  expiry: string;
  cvv: string;
  network: NetworkBrand;
  scenario: ScenarioId;
}

const TEST_CARDS: TestCardPreset[] = [
  {
    id: 'visa-ok',
    label: 'Visa · Autorisé',
    number: '4242 4242 4242 4242',
    expiry: '12/28',
    cvv: '424',
    network: 'Visa',
    scenario: 'approved',
  },
  {
    id: 'mc-ok',
    label: 'Mastercard · Autorisé',
    number: '5412 7512 3412 3456',
    expiry: '09/29',
    cvv: '821',
    network: 'Mastercard',
    scenario: 'approved',
  },
  {
    id: 'insufficient',
    label: 'Fonds insuffisants',
    number: '4000 0025 0000 0002',
    expiry: '08/28',
    cvv: '311',
    network: 'Visa',
    scenario: 'insufficient_funds',
  },
  {
    id: 'expired',
    label: 'Carte expirée',
    number: '5105 1051 5100 0069',
    expiry: '02/24',
    cvv: '904',
    network: 'Mastercard',
    scenario: 'expired_card',
  },
  {
    id: '3ds',
    label: 'Test 3D Secure',
    number: '4000 0027 6000 3155',
    expiry: '11/28',
    cvv: '552',
    network: 'Visa',
    scenario: 'three_ds_failed',
  },
  {
    id: 'timeout',
    label: 'Coupure réseau',
    number: '4000 0099 0000 9999',
    expiry: '06/29',
    cvv: '777',
    network: 'Visa',
    scenario: 'connection_dropped',
  },
];

interface RealCheckoutDemoProps {
  network: NetworkBrand;
  onNetworkChange: (network: NetworkBrand) => void;
  amount: number;
  onAmountChange: (amount: number) => void;
  onScenarioTriggered: (scenarioId: ScenarioId) => void;
}

const formatCardNumber = (raw: string) => {
  const digits = raw.replace(/\D/g, '').slice(0, 16);
  return digits.replace(/(\d{4})(?=\d)/g, '$1 ');
};

const formatExpiry = (raw: string) => {
  const digits = raw.replace(/\D/g, '').slice(0, 4);
  if (digits.length >= 3) return `${digits.slice(0, 2)}/${digits.slice(2)}`;
  return digits;
};

const detectBrandFromNumber = (num: string): 'Visa' | 'Mastercard' | 'Amex' | 'unknown' => {
  const digits = num.replace(/\D/g, '');
  if (digits.startsWith('4')) return 'Visa';
  if (/^(5[1-5]|2[2-7])/.test(digits)) return 'Mastercard';
  if (/^3[47]/.test(digits)) return 'Amex';
  return 'unknown';
};

const renderManualLogo = (id: ManualPaymentMethod, className = 'h-7 w-auto') => {
  if (id === 'moncash') return <MoncashLogo className={className} />;
  if (id === 'natcash') return <NatcashLogo className={className} />;
  if (id === 'sogebank_gds') return <SogebankLogo variant="gds" className={className} />;
  if (id === 'sogebank_us') return <SogebankLogo variant="usd" className={className} />;
  if (id === 'unibank_us') return <UnibankLogo variant="usd" className={className} />;
  return <ZelleLogo className={className} />;
};

export const RealCheckoutDemo: React.FC<RealCheckoutDemoProps> = ({
  network,
  onNetworkChange,
  amount,
  onAmountChange,
  onScenarioTriggered,
}) => {
  const unitPrice = 500;
  const [quantity, setQuantity] = useState<number>(Math.max(1, Math.round(amount / unitPrice)));
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethodOption>('card');

  const [customerName, setCustomerName] = useState('Jean-Baptiste Pierre');
  const [customerEmail, setCustomerEmail] = useState('client@boutique-demo.ht');
  const [shippingCity, setShippingCity] = useState('Port-au-Prince, Haïti');

  const [cardNumber, setCardNumber] = useState('4242 4242 4242 4242');
  const [expiry, setExpiry] = useState('12/28');
  const [cvv, setCvv] = useState('424');
  const [activeScenario, setActiveScenario] = useState<ScenarioId>('approved');

  const [proofReference, setProofReference] = useState('');
  const [proofNote, setProofNote] = useState('');
  const [copiedAccount, setCopiedAccount] = useState(false);

  const [checkoutState, setCheckoutState] = useState<CheckoutState>('idle');
  const [processingLabel, setProcessingLabel] = useState('');
  const [lastOrderRef, setLastOrderRef] = useState('ORD-2026-0841');

  const totalAmount = quantity * unitPrice;

  const selectedManualMethod = useMemo(
    () => MANUAL_METHODS.find((m) => m.id === paymentMethod) ?? null,
    [paymentMethod]
  );

  const convertedAmount = useMemo(() => {
    if (!selectedManualMethod) return totalAmount;
    return Math.round(totalAmount * selectedManualMethod.rate * 100) / 100;
  }, [selectedManualMethod, totalAmount]);

  const formattedConvertedTotal = useMemo(() => {
    if (!selectedManualMethod) {
      return `${totalAmount.toLocaleString('fr-FR', { minimumFractionDigits: 2 })} USD`;
    }
    return `${convertedAmount.toLocaleString('fr-FR', { minimumFractionDigits: 2 })} ${selectedManualMethod.currency}`;
  }, [selectedManualMethod, convertedAmount, totalAmount]);

  const detectedBrand = useMemo(() => {
    const detected = detectBrandFromNumber(cardNumber);
    if (detected !== 'unknown') return detected;
    return network;
  }, [cardNumber, network]);

  const handleQuantityChange = (delta: number) => {
    const nextQty = Math.max(1, Math.min(5, quantity + delta));
    setQuantity(nextQty);
    onAmountChange(nextQty * unitPrice);
  };

  const applyPreset = (preset: TestCardPreset) => {
    setPaymentMethod('card');
    setCardNumber(preset.number);
    setExpiry(preset.expiry);
    setCvv(preset.cvv);
    setActiveScenario(preset.scenario);
    onNetworkChange(preset.network);
    setCheckoutState('idle');
  };

  const handleCardInput = (value: string) => {
    const formatted = formatCardNumber(value);
    setCardNumber(formatted);
    const detected = detectBrandFromNumber(formatted);
    if (detected === 'Visa' || detected === 'Mastercard') {
      onNetworkChange(detected);
    }
    const matchingPreset = TEST_CARDS.find((c) => c.number === formatted);
    if (matchingPreset) {
      setActiveScenario(matchingPreset.scenario);
    } else {
      setActiveScenario('approved');
    }
  };

  const handleCopyAccount = (value: string) => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(value).catch(() => {});
    }
    setCopiedAccount(true);
    window.setTimeout(() => setCopiedAccount(false), 1800);
  };

  const handlePaySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const randomRef = `ORD-2026-${Math.floor(1000 + Math.random() * 8999)}`;
    setLastOrderRef(randomRef);

    if (selectedManualMethod) {
      setCheckoutState('processing');
      setProcessingLabel(`Enregistrement de votre preuve ${selectedManualMethod.name}...`);
      window.setTimeout(() => {
        setCheckoutState('manual_verifying');
      }, 900);
      return;
    }

    setCheckoutState('processing');
    setProcessingLabel('Chiffrement et transmission à la passerelle...');

    window.setTimeout(() => {
      setProcessingLabel(`Routage sécurisé via le réseau ${network}...`);
    }, 650);

    window.setTimeout(() => {
      if (paymentMethod === 'card' && activeScenario === 'three_ds_failed') {
        setCheckoutState('three_ds');
        return;
      }
      setProcessingLabel('Vérification auprès de la banque émettrice...');
    }, 1300);

    window.setTimeout(() => {
      if (paymentMethod !== 'card') {
        setCheckoutState('succeeded');
        return;
      }
      if (activeScenario === 'three_ds_failed') return;
      if (activeScenario === 'approved') {
        setCheckoutState('succeeded');
      } else if (activeScenario === 'connection_dropped') {
        setCheckoutState('timeout');
      } else {
        setCheckoutState('declined');
      }
    }, 2000);
  };

  const handleVerifyTimeoutStatus = () => {
    setCheckoutState('processing');
    setProcessingLabel('Vérification du statut auprès du prestataire (idempotence)...');
    window.setTimeout(() => {
      setCheckoutState('succeeded');
    }, 1100);
  };

  const handleInspectFlow = () => {
    onScenarioTriggered(paymentMethod === 'card' ? activeScenario : 'approved');
  };

  const feeEstimate = selectedManualMethod ? 0 : Math.round(totalAmount * 0.03 * 100) / 100;
  const netEstimate = Math.round((totalAmount - feeEstimate) * 100) / 100;

  return (
    <section
      id="boutique"
      className="py-10 sm:py-14 lg:py-20 bg-[#F7F8FA] border-b border-[#E5E9F0]"
    >
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-7 sm:mb-10">
          <div className="max-w-2xl">
            <p className="text-xs font-medium text-[#475569] mb-2">
              Expérience réelle · Caisse e-commerce & paiements locaux
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0F172A] [text-wrap:balance]">
              Testez une vraie page de paiement en ligne
            </h2>
            <p className="mt-2.5 sm:mt-3 text-sm sm:text-base text-[#475569] leading-relaxed">
              Choisissez un moyen de paiement international (<span className="font-medium text-[#0F172A]">Visa, Mastercard, Amex, PayPal, Apple Pay, Google Pay</span>) ou local (<span className="font-medium text-[#0F172A]">Moncash, Natcash, Sogebank, Unibank, Zelle</span>) avec conversion automatique HTG/USD.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5" aria-label="Moyens de paiement acceptés">
            <CardBadge brand="Visa" />
            <CardBadge brand="Mastercard" />
            <CardBadge brand="Amex" />
            <CardBadge brand="PayPal" />
            <CardBadge brand="Moncash" />
            <CardBadge brand="Natcash" />
            <CardBadge brand="Sogebank" />
            <CardBadge brand="Unibank" />
            <CardBadge brand="Zelle" />
          </div>
        </div>

        <div className="bg-white border border-[#E5E9F0] rounded-2xl overflow-hidden shadow-[0_8px_30px_rgba(15,23,42,0.04)]">
          <div className="bg-[#F8FAFC] border-b border-[#E5E9F0] px-4 sm:px-5 py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 font-medium text-[#0F172A]">
              <Lock className="w-3.5 h-3.5 text-[#047857] shrink-0" />
              <span>TechStore · Paiement sécurisé</span>
            </div>
            <span className="font-mono text-[11px] sm:text-xs text-[#64748B] truncate max-w-full">
              checkout.pos-enterprise.demo/payer
            </span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12">
            {/* Left Column: Product & Order Summary */}
            <div className="lg:col-span-5 min-w-0 bg-[#F8FAFC] p-4 sm:p-6 lg:p-8 border-b lg:border-b-0 lg:border-r border-[#E5E9F0] flex flex-col justify-between">
              <div>
                <h3 className="font-display text-sm font-bold text-[#0F172A] mb-5">
                  Récapitulatif de votre commande
                </h3>

                <div className="flex items-start gap-4 pb-5 border-b border-[#E5E9F0]">
                  <div className="w-16 h-16 rounded-xl bg-white border border-[#E5E9F0] flex items-center justify-center text-[#1D4ED8] shrink-0">
                    <Laptop className="w-8 h-8" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-display text-sm font-bold text-[#0F172A]">
                      Ordinateur portable Pro 14"
                    </p>
                    <p className="text-xs text-[#64748B] mt-0.5">
                      16 Go RAM · SSD 512 Go · Garantie 2 ans
                    </p>
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                      <div className="inline-flex items-center bg-white border border-[#E2E8F0] rounded-lg">
                        <button
                          type="button"
                          onClick={() => handleQuantityChange(-1)}
                          aria-label="Réduire la quantité"
                          className="min-w-[36px] min-h-[36px] sm:min-w-[30px] sm:min-h-[30px] flex items-center justify-center text-[#475569] hover:text-[#0F172A] cursor-pointer"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="px-2.5 font-mono text-xs font-semibold text-[#0F172A] tabular-nums">
                          {quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleQuantityChange(1)}
                          aria-label="Augmenter la quantité"
                          className="min-w-[36px] min-h-[36px] sm:min-w-[30px] sm:min-h-[30px] flex items-center justify-center text-[#475569] hover:text-[#0F172A] cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <span className="font-mono text-sm font-semibold text-[#0F172A] tabular-nums whitespace-nowrap">
                        {totalAmount.toLocaleString('fr-FR', { minimumFractionDigits: 2 })} USD
                      </span>
                    </div>
                  </div>
                </div>

                <div className="py-4 sm:py-5 space-y-2.5 text-sm border-b border-[#E5E9F0]">
                  <div className="flex items-center justify-between gap-3 text-[#475569]">
                    <span>Sous-total (USD)</span>
                    <span className="font-mono tabular-nums whitespace-nowrap">
                      {totalAmount.toLocaleString('fr-FR', { minimumFractionDigits: 2 })} USD
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-3 text-[#475569]">
                    <span>Livraison standard</span>
                    <span className="font-medium text-[#047857]">Gratuite</span>
                  </div>
                  {selectedManualMethod && (
                    <div className="flex items-center justify-between gap-3 text-[#475569]">
                      <span className="truncate">Taux ({selectedManualMethod.name})</span>
                      <span className="font-mono text-xs text-[#0F172A] tabular-nums whitespace-nowrap">
                        {selectedManualMethod.rateLabel}
                      </span>
                    </div>
                  )}
                  <div className="flex items-baseline justify-between gap-3 text-[#0F172A] font-bold pt-2">
                    <span>Total à payer</span>
                    <span className="font-mono text-base sm:text-lg text-[#1D4ED8] tabular-nums whitespace-nowrap">
                      {formattedConvertedTotal}
                    </span>
                  </div>
                </div>

                {/* Live visual bank card preview */}
                {paymentMethod === 'card' && (
                  <div className="mt-5 sm:mt-6 rounded-xl bg-gradient-to-br from-[#0F172A] via-[#1E293B] to-[#1E3A8A] p-4 sm:p-5 text-white shadow-md">
                    <div className="flex items-center justify-between mb-5 sm:mb-6">
                      <div className="w-9 h-6 rounded bg-[#FDE68A]/85 border border-[#F59E0B]/40" />
                      <div className="bg-white rounded px-1.5 py-0.5 flex items-center">
                        {detectedBrand === 'Mastercard' ? (
                          <MastercardLogo className="h-4 w-auto" />
                        ) : detectedBrand === 'Amex' ? (
                          <AmexLogo className="h-4 w-auto" />
                        ) : (
                          <VisaLogo className="h-3.5 w-auto" />
                        )}
                      </div>
                    </div>
                    <p className="font-mono text-sm sm:text-lg tracking-[0.08em] sm:tracking-[0.14em] tabular-nums whitespace-nowrap overflow-hidden text-ellipsis">
                      {cardNumber || '•••• •••• •••• ••••'}
                    </p>
                    <div className="mt-4 sm:mt-5 flex items-end justify-between text-[11px] text-slate-300">
                      <div className="min-w-0 pr-3">
                        <p className="text-[10px] text-slate-400">Titulaire</p>
                        <p className="font-medium text-white truncate uppercase mt-0.5">
                          {customerName || 'NOM DU CLIENT'}
                        </p>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="text-[10px] text-slate-400">Expire</p>
                        <p className="font-mono font-medium text-white mt-0.5 tabular-nums">
                          {expiry || 'MM/AA'}
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {/* Local / Transfer Method Info Card on left */}
                {selectedManualMethod && (
                  <div className="mt-6 bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-3">
                    <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#E5E9F0]">
                      <div className="h-9 flex items-center">
                        {renderManualLogo(selectedManualMethod.id, 'h-9 max-w-[120px] w-auto')}
                      </div>
                      <span className="font-mono text-xs font-medium text-[#475569] tabular-nums">
                        {selectedManualMethod.rateLabel}
                      </span>
                    </div>
                    <div>
                      <p className="text-[11px] text-[#64748B]">Bénéficiaire</p>
                      <p className="text-sm font-semibold text-[#0F172A]">
                        {selectedManualMethod.beneficiary}
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] text-[#64748B]">
                        {selectedManualMethod.accountLabel}
                      </p>
                      <div className="mt-1 flex items-center justify-between gap-2 bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg px-3 py-2">
                        <span className="font-mono text-xs sm:text-sm font-semibold text-[#0F172A] truncate">
                          {selectedManualMethod.accountValue}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleCopyAccount(selectedManualMethod.accountValue)}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-[#1D4ED8] hover:text-[#1E40AF] shrink-0 cursor-pointer"
                        >
                          {copiedAccount ? (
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
                    </div>
                  </div>
                )}
              </div>

              <div className="mt-6 pt-4 border-t border-[#E5E9F0] flex items-start gap-2 text-xs text-[#64748B]">
                <ShieldCheck className="w-4 h-4 text-[#047857] shrink-0 mt-0.5" />
                <p>
                  Simulation pédagogique : les moyens en ligne passent par passerelle chiffrée ; les transferts locaux passent en vérification de preuve avant confirmation.
                </p>
              </div>
            </div>

            {/* Right Column: Real Interactive Checkout Form */}
            <div className="lg:col-span-7 min-w-0 p-4 sm:p-6 lg:p-8">
              {checkoutState === 'processing' && (
                <div className="h-full min-h-[280px] sm:min-h-[420px] flex flex-col items-center justify-center text-center py-8 sm:py-10">
                  <Loader2 className="w-10 h-10 text-[#1D4ED8] animate-spin mb-4" />
                  <h3 className="font-display text-lg font-bold text-[#0F172A]">
                    Traitement du paiement en cours
                  </h3>
                  <p className="mt-2 text-sm text-[#475569] max-w-sm">
                    {processingLabel}
                  </p>
                  <p className="mt-4 font-mono text-xs text-[#64748B] tabular-nums">
                    {formattedConvertedTotal}
                  </p>
                </div>
              )}

              {checkoutState === 'three_ds' && (
                <div className="h-full min-h-[420px] flex flex-col items-center justify-center text-center py-6">
                  <div className="max-w-sm w-full bg-[#F8FAFC] border border-[#E2E8F0] rounded-2xl p-6 text-left">
                    <div className="flex items-center justify-between pb-3 border-b border-[#E2E8F0]">
                      <span className="text-xs font-bold text-[#0F172A]">
                        Vérification 3D Secure
                      </span>
                      <VisaLogo className="h-3.5 w-auto" />
                    </div>
                    <p className="mt-4 text-sm text-[#334155] leading-relaxed">
                      Votre banque émettrice demande de confirmer cet achat de{' '}
                      <span className="font-mono font-semibold text-[#0F172A] tabular-nums">
                        {totalAmount.toFixed(2)} USD
                      </span>{' '}
                      chez <span className="font-semibold">TechStore</span>.
                    </p>
                    <p className="mt-2 text-xs text-[#64748B]">
                      Testez le résultat en choisissant l’action ci-dessous :
                    </p>
                    <div className="mt-5 flex flex-col gap-2.5">
                      <button
                        type="button"
                        onClick={() => setCheckoutState('succeeded')}
                        className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-[#059669] hover:bg-[#047857] rounded-lg transition-colors cursor-pointer"
                      >
                        Valider dans l’app bancaire
                      </button>
                      <button
                        type="button"
                        onClick={() => setCheckoutState('declined')}
                        className="w-full py-2.5 px-4 text-sm font-semibold text-[#B91C1C] bg-[#FEF2F2] hover:bg-[#FEE2E2] border border-[#FECACA] rounded-lg transition-colors cursor-pointer"
                      >
                        Annuler / Simuler l’échec
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {checkoutState === 'manual_verifying' && selectedManualMethod && (
                <div className="h-full min-h-[420px] flex flex-col justify-center py-4">
                  <div className="flex items-center gap-3 text-[#B45309] mb-3">
                    <Clock className="w-7 h-7 shrink-0" />
                    <h3 className="font-display text-xl font-bold text-[#0F172A]">
                      Preuve envoyée — En vérification
                    </h3>
                  </div>
                  <p className="text-sm text-[#475569] leading-relaxed">
                    Votre justificatif <span className="font-semibold text-[#0F172A]">{selectedManualMethod.name}</span> pour la commande{' '}
                    <span className="font-mono font-semibold text-[#0F172A]">{lastOrderRef}</span> est bien enregistré avec le statut{' '}
                    <span className="font-mono text-xs bg-[#FFFBEB] text-[#B45309] px-1.5 py-0.5 rounded">EN_VERIFICATION</span>.
                  </p>

                  <div className="mt-6 bg-[#F8FAFC] border border-[#E5E9F0] rounded-xl p-5 space-y-2.5 text-sm">
                    <div className="flex justify-between">
                      <span className="text-[#64748B]">Méthode</span>
                      <span className="font-semibold text-[#0F172A]">{selectedManualMethod.name}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#64748B]">Montant converti</span>
                      <span className="font-mono font-semibold text-[#0F172A] tabular-nums">{formattedConvertedTotal}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#64748B]">Référence transmise</span>
                      <span className="font-mono text-[#0F172A]">{proofReference || 'REF-DEMO-2026'}</span>
                    </div>
                  </div>

                  <div className="mt-6 flex flex-wrap gap-3">
                    <button
                      type="button"
                      onClick={() => setCheckoutState('succeeded')}
                      className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#059669] hover:bg-[#047857] rounded-lg transition-colors cursor-pointer"
                    >
                      Simuler la validation admin (REUSSI)
                    </button>
                    <button
                      type="button"
                      onClick={() => setCheckoutState('idle')}
                      className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-[#334155] bg-[#F1F5F9] hover:bg-[#E2E8F0] rounded-lg transition-colors cursor-pointer"
                    >
                      <RotateCcw className="w-4 h-4" />
                      Nouvel essai
                    </button>
                  </div>
                </div>
              )}

              {checkoutState === 'succeeded' && (
                <div className="h-full min-h-[420px] flex flex-col justify-center py-4">
                  <div className="flex items-center gap-3 text-[#047857] mb-3">
                    <CheckCircle2 className="w-7 h-7 shrink-0" />
                    <h3 className="font-display text-xl font-bold text-[#0F172A]">
                      {selectedManualMethod
                        ? 'Paiement vérifié et commande confirmée'
                        : 'Paiement autorisé et commande confirmée'}
                    </h3>
                  </div>
                  <p className="text-sm text-[#475569] leading-relaxed">
                    {selectedManualMethod
                      ? `La réception des fonds via ${selectedManualMethod.name} a été confirmée pour la commande ${lastOrderRef}.`
                      : `La banque émettrice a retourné son autorisation. POS Enterprise peut confirmer la commande ${lastOrderRef} et préparer le suivi de règlement.`}
                  </p>

                  <div className="mt-6 bg-[#F8FAFC] border border-[#E5E9F0] rounded-xl p-5 space-y-2.5 text-sm">
                    <div className="flex justify-between">
                      <span className="text-[#64748B]">Mode de paiement</span>
                      <span className="font-semibold text-[#0F172A]">
                        {selectedManualMethod
                          ? selectedManualMethod.name
                          : paymentMethod === 'card'
                          ? `${network} ·••• ${cardNumber.slice(-4)}`
                          : paymentMethod.toUpperCase()}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#64748B]">Montant validé</span>
                      <span className="font-mono font-semibold text-[#0F172A] tabular-nums">
                        {formattedConvertedTotal}
                      </span>
                    </div>
                    {!selectedManualMethod && (
                      <div className="flex justify-between">
                        <span className="text-[#64748B]">Frais estimés (3 %)</span>
                        <span className="font-mono text-[#B45309] tabular-nums">
                          -{feeEstimate.toFixed(2)} USD
                        </span>
                      </div>
                    )}
                    <div className="flex justify-between pt-2.5 border-t border-[#E5E9F0] font-semibold">
                      <span className="text-[#0F172A]">
                        {selectedManualMethod ? 'Équivalent comptable net' : 'Versement net futur (J+1 à J+3)'}
                      </span>
                      <span className="font-mono text-[#047857] tabular-nums">
                        {netEstimate.toFixed(2)} USD
                      </span>
                    </div>
                  </div>

                  <div className="mt-6 flex flex-wrap gap-3">
                    <button
                      type="button"
                      onClick={handleInspectFlow}
                      className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-lg transition-colors cursor-pointer"
                    >
                      Voir le trajet dans le simulateur
                      <ArrowRight className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setCheckoutState('idle')}
                      className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-[#334155] bg-[#F1F5F9] hover:bg-[#E2E8F0] rounded-lg transition-colors cursor-pointer"
                    >
                      <RotateCcw className="w-4 h-4" />
                      Nouvel essai
                    </button>
                  </div>
                </div>
              )}

              {checkoutState === 'declined' && (
                <div className="h-full min-h-[420px] flex flex-col justify-center py-4">
                  <div className="flex items-center gap-3 text-[#B91C1C] mb-3">
                    <XCircle className="w-7 h-7 shrink-0" />
                    <h3 className="font-display text-xl font-bold text-[#0F172A]">
                      Paiement refusé
                    </h3>
                  </div>
                  <p className="text-sm text-[#475569] leading-relaxed">
                    {activeScenario === 'insufficient_funds'
                      ? 'La banque émettrice a refusé la transaction pour fonds insuffisants.'
                      : activeScenario === 'expired_card'
                      ? 'La carte utilisée est expirée. Aucun montant n’a été prélevé.'
                      : 'La vérification de sécurité 3D Secure a échoué ou a été annulée.'}
                  </p>
                  <p className="mt-2 text-xs text-[#64748B]">
                    La commande {lastOrderRef} reste en attente et n’est pas confirmée dans POS Enterprise.
                  </p>

                  <div className="mt-6 flex flex-wrap gap-3">
                    <button
                      type="button"
                      onClick={handleInspectFlow}
                      className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-lg transition-colors cursor-pointer"
                    >
                      Comprendre pourquoi dans le simulateur
                      <ArrowRight className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setCheckoutState('idle')}
                      className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-[#334155] bg-[#F1F5F9] hover:bg-[#E2E8F0] rounded-lg transition-colors cursor-pointer"
                    >
                      Changer de carte
                    </button>
                  </div>
                </div>
              )}

              {checkoutState === 'timeout' && (
                <div className="h-full min-h-[420px] flex flex-col justify-center py-4">
                  <div className="flex items-center gap-3 text-[#B45309] mb-3">
                    <AlertTriangle className="w-7 h-7 shrink-0" />
                    <h3 className="font-display text-xl font-bold text-[#0F172A]">
                      Connexion interrompue — statut inconnu
                    </h3>
                  </div>
                  <p className="text-sm text-[#475569] leading-relaxed">
                    La réponse n’a pas pu revenir avant l’expiration du délai. Ne relancez pas un nouveau paiement immédiatement pour éviter un double débit !
                  </p>

                  <div className="mt-6 flex flex-wrap gap-3">
                    <button
                      type="button"
                      onClick={handleVerifyTimeoutStatus}
                      className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#B45309] hover:bg-[#92400E] rounded-lg transition-colors cursor-pointer"
                    >
                      Vérifier le statut réel auprès du prestataire
                    </button>
                    <button
                      type="button"
                      onClick={handleInspectFlow}
                      className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-[#334155] bg-[#F1F5F9] hover:bg-[#E2E8F0] rounded-lg transition-colors cursor-pointer"
                    >
                      Voir le flux complet
                    </button>
                  </div>
                </div>
              )}

              {checkoutState === 'idle' && (
                <form onSubmit={handlePaySubmit} className="space-y-5">
                  <div>
                    <h3 className="font-display text-sm font-bold text-[#0F172A] mb-3">
                      1. Informations client
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <label className="block">
                        <span className="text-xs text-[#64748B] block mb-1">Nom complet</span>
                        <input
                          type="text"
                          value={customerName}
                          onChange={(e) => setCustomerName(e.target.value)}
                          className="w-full px-3.5 py-2 text-sm text-[#0F172A] bg-white border border-[#CBD5E1] rounded-lg focus:outline-none focus:border-[#1D4ED8]"
                          required
                        />
                      </label>
                      <label className="block">
                        <span className="text-xs text-[#64748B] block mb-1">E-mail</span>
                        <input
                          type="email"
                          value={customerEmail}
                          onChange={(e) => setCustomerEmail(e.target.value)}
                          className="w-full px-3.5 py-2 text-sm text-[#0F172A] bg-white border border-[#CBD5E1] rounded-lg focus:outline-none focus:border-[#1D4ED8]"
                          required
                        />
                      </label>
                    </div>
                  </div>

                  {/* 2. Mode de paiement: Online + Local */}
                  <div className="space-y-4">
                    <h3 className="font-display text-sm font-bold text-[#0F172A]">
                      2. Mode de paiement
                    </h3>

                    <div>
                      <p className="text-xs text-[#64748B] mb-2">
                        Paiement instantané en ligne (USD)
                      </p>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                        <button
                          type="button"
                          onClick={() => setPaymentMethod('card')}
                          className={`p-3 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between gap-2 min-w-0 ${
                            paymentMethod === 'card'
                              ? 'border-[#1D4ED8] bg-[#EFF6FF]/60 ring-1 ring-[#1D4ED8]'
                              : 'border-[#E2E8F0] bg-white hover:border-[#CBD5E1]'
                          }`}
                        >
                          <div className="flex items-center gap-1 max-w-full overflow-hidden">
                            <VisaLogo className="h-3.5 w-auto shrink-0" />
                            <MastercardLogo className="h-3.5 w-auto shrink-0" />
                          </div>
                          <span className="text-xs font-semibold text-[#0F172A] truncate">
                            Carte bancaire
                          </span>
                        </button>

                        <button
                          type="button"
                          onClick={() => setPaymentMethod('paypal')}
                          className={`p-3 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between gap-2 min-w-0 ${
                            paymentMethod === 'paypal'
                              ? 'border-[#1D4ED8] bg-[#EFF6FF]/60 ring-1 ring-[#1D4ED8]'
                              : 'border-[#E2E8F0] bg-white hover:border-[#CBD5E1]'
                          }`}
                        >
                          <PayPalLogo className="h-4 max-w-full w-auto" />
                          <span className="text-xs font-semibold text-[#0F172A] truncate">
                            PayPal
                          </span>
                        </button>

                        <button
                          type="button"
                          onClick={() => setPaymentMethod('applepay')}
                          className={`p-3 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between gap-2 min-w-0 ${
                            paymentMethod === 'applepay'
                              ? 'border-[#1D4ED8] bg-[#EFF6FF]/60 ring-1 ring-[#1D4ED8]'
                              : 'border-[#E2E8F0] bg-white hover:border-[#CBD5E1]'
                          }`}
                        >
                          <ApplePayLogo className="h-4 max-w-full w-auto" />
                          <span className="text-xs font-semibold text-[#0F172A] truncate">
                            Apple Pay
                          </span>
                        </button>

                        <button
                          type="button"
                          onClick={() => setPaymentMethod('googlepay')}
                          className={`p-3 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between gap-2 min-w-0 ${
                            paymentMethod === 'googlepay'
                              ? 'border-[#1D4ED8] bg-[#EFF6FF]/60 ring-1 ring-[#1D4ED8]'
                              : 'border-[#E2E8F0] bg-white hover:border-[#CBD5E1]'
                          }`}
                        >
                          <GooglePayLogo className="h-4 max-w-full w-auto" />
                          <span className="text-xs font-semibold text-[#0F172A] truncate">
                            Google Pay
                          </span>
                        </button>
                      </div>
                    </div>

                    <div>
                      <p className="text-xs text-[#64748B] mb-2">
                        Mobile Money & virements bancaires (Haïti / USD)
                      </p>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                        {MANUAL_METHODS.map((method) => {
                          const isSelected = paymentMethod === method.id;
                          return (
                            <button
                              key={method.id}
                              type="button"
                              onClick={() => setPaymentMethod(method.id)}
                              className={`p-3 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between gap-1.5 min-w-0 ${
                                isSelected
                                  ? 'border-[#1D4ED8] bg-[#EFF6FF]/60 ring-1 ring-[#1D4ED8]'
                                  : 'border-[#E2E8F0] bg-white hover:border-[#CBD5E1]'
                              }`}
                            >
                              <div className="h-7 flex items-center justify-start max-w-full overflow-hidden">
                                {renderManualLogo(method.id, 'h-7 max-w-[88px] w-auto')}
                              </div>
                              <div className="min-w-0">
                                <p className="text-xs font-bold text-[#0F172A] leading-tight truncate">
                                  {method.name}
                                </p>
                                <p className="text-[11px] font-mono text-[#64748B] tabular-nums mt-0.5 truncate">
                                  {method.rateLabel}
                                </p>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  {/* Card Details Form */}
                  {paymentMethod === 'card' && (
                    <div className="space-y-4">
                      <div>
                        <p className="text-xs text-[#64748B] mb-2">
                          Cartes de test rapides (cliquez pour remplir) :
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                          {TEST_CARDS.map((preset) => {
                            const selected = cardNumber === preset.number;
                            return (
                              <button
                                key={preset.id}
                                type="button"
                                onClick={() => applyPreset(preset)}
                                className={`px-2.5 py-1 text-[11px] font-medium rounded-md border transition-colors cursor-pointer ${
                                  selected
                                    ? 'bg-[#0F172A] text-white border-[#0F172A]'
                                    : 'bg-[#F8FAFC] text-[#334155] border-[#E2E8F0] hover:bg-[#F1F5F9]'
                                }`}
                              >
                                {preset.label}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div className="space-y-3">
                        <label className="block">
                          <span className="text-xs text-[#64748B] block mb-1">
                            Numéro de carte
                          </span>
                          <div className="relative">
                            <input
                              type="text"
                              inputMode="numeric"
                              value={cardNumber}
                              onChange={(e) => handleCardInput(e.target.value)}
                              placeholder="1234 5678 9012 3456"
                              className="w-full pl-3.5 pr-20 py-2.5 text-sm font-mono text-[#0F172A] bg-white border border-[#CBD5E1] rounded-lg focus:outline-none focus:border-[#1D4ED8] tabular-nums"
                              required
                            />
                            <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-1 pointer-events-none">
                              {detectedBrand === 'Mastercard' ? (
                                <MastercardLogo className="h-4 w-auto" />
                              ) : detectedBrand === 'Amex' ? (
                                <AmexLogo className="h-4 w-auto" />
                              ) : (
                                <VisaLogo className="h-3.5 w-auto" />
                              )}
                            </div>
                          </div>
                        </label>

                        <div className="grid grid-cols-2 gap-3">
                          <label className="block">
                            <span className="text-xs text-[#64748B] block mb-1">
                              Expiration (MM/AA)
                            </span>
                            <input
                              type="text"
                              inputMode="numeric"
                              value={expiry}
                              onChange={(e) => setExpiry(formatExpiry(e.target.value))}
                              placeholder="MM/AA"
                              className="w-full px-3.5 py-2.5 text-sm font-mono text-[#0F172A] bg-white border border-[#CBD5E1] rounded-lg focus:outline-none focus:border-[#1D4ED8] tabular-nums"
                              required
                            />
                          </label>
                          <label className="block">
                            <span className="text-xs text-[#64748B] block mb-1">
                              Code de sécurité (CVV)
                            </span>
                            <input
                              type="text"
                              inputMode="numeric"
                              maxLength={4}
                              value={cvv}
                              onChange={(e) => setCvv(e.target.value.replace(/\D/g, '').slice(0, 4))}
                              placeholder="123"
                              className="w-full px-3.5 py-2.5 text-sm font-mono text-[#0F172A] bg-white border border-[#CBD5E1] rounded-lg focus:outline-none focus:border-[#1D4ED8] tabular-nums"
                              required
                            />
                          </label>
                        </div>

                        <label className="block">
                          <span className="text-xs text-[#64748B] block mb-1">
                            Ville de livraison
                          </span>
                          <input
                            type="text"
                            value={shippingCity}
                            onChange={(e) => setShippingCity(e.target.value)}
                            className="w-full px-3.5 py-2 text-sm text-[#0F172A] bg-white border border-[#CBD5E1] rounded-lg focus:outline-none focus:border-[#1D4ED8]"
                          />
                        </label>
                      </div>
                    </div>
                  )}

                  {/* Wallet Redirect Info */}
                  {(paymentMethod === 'paypal' ||
                    paymentMethod === 'applepay' ||
                    paymentMethod === 'googlepay') && (
                    <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl p-4 text-sm text-[#475569] leading-relaxed">
                      En cliquant sur le bouton ci-dessous, vous serez redirigé de manière sécurisée vers{' '}
                      <span className="font-semibold text-[#0F172A]">
                        {paymentMethod === 'paypal'
                          ? 'PayPal'
                          : paymentMethod === 'applepay'
                          ? 'Apple Pay'
                          : 'Google Pay'}
                      </span>{' '}
                      pour valider votre paiement de{' '}
                      <span className="font-mono font-semibold text-[#0F172A] tabular-nums">
                        {totalAmount.toFixed(2)} USD
                      </span>
                      .
                    </div>
                  )}

                  {/* Manual / Local Transfer Proof Form */}
                  {selectedManualMethod && (
                    <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl p-4 sm:p-5 space-y-3.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-bold text-[#0F172A]">
                          Instructions · {selectedManualMethod.name}
                        </span>
                        <span className="font-mono text-xs font-semibold text-[#1D4ED8] tabular-nums">
                          Montant exact : {formattedConvertedTotal}
                        </span>
                      </div>
                      <p className="text-xs text-[#475569] leading-relaxed">
                        {selectedManualMethod.instructions}
                      </p>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                        <label className="block">
                          <span className="text-xs text-[#64748B] block mb-1">
                            Référence de la transaction
                          </span>
                          <input
                            type="text"
                            value={proofReference}
                            onChange={(e) => setProofReference(e.target.value)}
                            placeholder={selectedManualMethod.referencePlaceholder}
                            className="w-full px-3.5 py-2 text-sm font-mono text-[#0F172A] bg-white border border-[#CBD5E1] rounded-lg focus:outline-none focus:border-[#1D4ED8]"
                            required
                          />
                        </label>
                        <label className="block">
                          <span className="text-xs text-[#64748B] block mb-1">
                            Note (optionnel)
                          </span>
                          <input
                            type="text"
                            value={proofNote}
                            onChange={(e) => setProofNote(e.target.value)}
                            placeholder="Nom expéditeur ou heure"
                            className="w-full px-3.5 py-2 text-sm text-[#0F172A] bg-white border border-[#CBD5E1] rounded-lg focus:outline-none focus:border-[#1D4ED8]"
                          />
                        </label>
                      </div>
                    </div>
                  )}

                  <button
                    type="submit"
                    className="w-full inline-flex items-center justify-center gap-2 py-3 px-5 text-sm font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] active:scale-[0.99] rounded-xl transition-all cursor-pointer shadow-sm"
                  >
                    <Lock className="w-4 h-4" />
                    {selectedManualMethod
                      ? `Envoyer la preuve (${formattedConvertedTotal})`
                      : `Payer ${formattedConvertedTotal}`}
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
