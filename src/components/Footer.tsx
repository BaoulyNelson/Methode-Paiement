import React, { useState } from 'react';
import { Lock, ShieldCheck, Globe, X } from 'lucide-react';
import { CardBadge } from './PaymentLogos';

type InfoModalKey = 'terms' | 'privacy' | 'refunds' | 'security' | null;

const INFO_CONTENT: Record<
  Exclude<InfoModalKey, null>,
  { title: string; body: string[] }
> = {
  terms: {
    title: 'Conditions d’utilisation',
    body: [
      'PayFlow Lab est un environnement interactif de démonstration et de formation dédié à la compréhension des paiements en ligne (cartes internationales, portefeuilles numériques et transferts locaux).',
      'Aucune transaction réelle n’est exécutée depuis cette boutique de test : les montants, références et codes d’autorisation affichés sont simulés à des fins pédagogiques.',
    ],
  },
  privacy: {
    title: 'Politique de confidentialité',
    body: [
      'Aucune donnée personnelle sensible ni information bancaire réelle n’est transmise à un serveur tiers ou stockée en base de données.',
      'Dans une mise en production réelle (ex. ClairLivre / POS Enterprise), la collecte et le traitement des données respectent l’isolation multi-tenant et les règles strictes de confidentialité.',
    ],
  },
  refunds: {
    title: 'Politique de remboursement',
    body: [
      'Les paiements par carte autorisés et réglés peuvent faire l’objet d’un remboursement total ou partiel via le module Refund Management, en déclenchant un retour de fonds vers la carte émettrice.',
      'Pour les transferts locaux (MonCash, NatCash, Sogebank, Unibank, Zelle), le remboursement intervient après vérification comptable de la référence de preuve.',
    ],
  },
  security: {
    title: 'Sécurité & conformité PCI-DSS',
    body: [
      'Ne stockez jamais de numéro complet de carte (PAN) ni de code de sécurité (CVV) dans votre backend Django ou votre base PostgreSQL.',
      'Utilisez systématiquement les champs hébergés du prestataire (Stripe Payment Element, PayPal Buttons), la vérification HMAC des webhooks côté serveur et des clés d’idempotence uniques.',
    ],
  },
};

const INTERNATIONAL_BRANDS = [
  'Visa',
  'Mastercard',
  'Amex',
  'PayPal',
  'ApplePay',
  'GooglePay',
] as const;

const LOCAL_BRANDS = [
  'Moncash',
  'Natcash',
  'Sogebank',
  'Unibank',
  'Zelle',
] as const;

interface FooterProps {
  onSelectPaymentSection: () => void;
  onNavigateView?: (view: 'boutique' | 'pos' | 'admin' | 'lab') => void;
}

export const Footer: React.FC<FooterProps> = ({ onSelectPaymentSection, onNavigateView }) => {
  const [activeModal, setActiveModal] = useState<InfoModalKey>(null);

  return (
    <footer className="bg-[#0F172A] text-slate-300 border-t border-slate-800">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 pt-12 sm:pt-16 pb-8 sm:pb-10">
        {/* Top Columns */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-8 lg:gap-10 pb-10 sm:pb-12 border-b border-slate-800">
          {/* Brand Column */}
          <div className="lg:col-span-4 min-w-0">
            <a
              href="#top"
              className="font-display text-xl font-bold tracking-tight text-white inline-block"
            >
              PayFlow Lab
            </a>
            <p className="mt-3 text-sm text-slate-400 leading-relaxed max-w-sm">
              Guide visuel interactif et banc d’essai pour comprendre les paiements par carte bancaire, mobile money et virements locaux dans une architecture SaaS type POS Enterprise.
            </p>
            <div className="mt-5 space-y-2 text-xs text-slate-400">
              <div className="flex items-center gap-2">
                <Lock className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                <span>Connexion chiffrée & tokenisation sécurisée</span>
              </div>
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                <span>Zéro stockage PAN / CVV (standard PCI-DSS)</span>
              </div>
            </div>
          </div>

          {/* Navigation Column */}
          <div className="lg:col-span-2 min-w-0">
            <h3 className="font-display text-xs font-semibold text-white tracking-wide mb-4">
              Parcours
            </h3>
            <ul className="space-y-2.5 text-sm">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigateView?.('boutique')}
                  className="text-slate-400 hover:text-white transition-colors text-left cursor-pointer"
                >
                  Boutique e-commerce
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigateView?.('pos')}
                  className="text-slate-400 hover:text-white transition-colors text-left cursor-pointer"
                >
                  Caisse POS
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigateView?.('admin')}
                  className="text-slate-400 hover:text-white transition-colors text-left cursor-pointer"
                >
                  Dashboard Admin & CRUD
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigateView?.('lab')}
                  className="text-slate-400 hover:text-white transition-colors text-left cursor-pointer"
                >
                  Lab Paiements
                </button>
              </li>
            </ul>
          </div>

          {/* Architecture Column */}
          <div className="lg:col-span-3 min-w-0">
            <h3 className="font-display text-xs font-semibold text-white tracking-wide mb-4">
              POS Enterprise
            </h3>
            <ul className="space-y-2.5 text-sm">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigateView?.('pos')}
                  className="text-slate-400 hover:text-white transition-colors text-left cursor-pointer"
                >
                  Espèces, virement & chèque
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigateView?.('admin')}
                  className="text-slate-400 hover:text-white transition-colors text-left cursor-pointer"
                >
                  Recherche produits en ligne
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => setActiveModal('security')}
                  className="text-slate-400 hover:text-white transition-colors text-left cursor-pointer"
                >
                  Conformité & sécurité
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={onSelectPaymentSection}
                  className="text-slate-400 hover:text-white transition-colors text-left cursor-pointer"
                >
                  Tester un paiement
                </button>
              </li>
            </ul>
          </div>

          {/* Legal / Trust Column */}
          <div className="lg:col-span-3 min-w-0">
            <h3 className="font-display text-xs font-semibold text-white tracking-wide mb-4">
              Informations
            </h3>
            <ul className="space-y-2.5 text-sm">
              <li>
                <button
                  type="button"
                  onClick={() => setActiveModal('terms')}
                  className="text-slate-400 hover:text-white transition-colors text-left cursor-pointer"
                >
                  Conditions d’utilisation
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => setActiveModal('privacy')}
                  className="text-slate-400 hover:text-white transition-colors text-left cursor-pointer"
                >
                  Confidentialité
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => setActiveModal('refunds')}
                  className="text-slate-400 hover:text-white transition-colors text-left cursor-pointer"
                >
                  Politique de remboursement
                </button>
              </li>
            </ul>
            <p className="mt-4 text-xs text-slate-500 flex items-center gap-1.5">
              <Globe className="w-3.5 h-3.5 shrink-0" />
              <span>Haïti & International · USD / HTG</span>
            </p>
          </div>
        </div>

        {/* Accepted Payment Methods Band */}
        <div className="py-7 sm:py-8 border-b border-slate-800">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
            <div className="shrink-0">
              <h3 className="font-display text-sm font-bold text-white">
                Nous acceptons
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Paiements sécurisés internationaux & locaux
              </p>
            </div>

            <div className="flex flex-col sm:flex-row sm:flex-wrap lg:justify-end gap-4 sm:gap-6">
              {/* International */}
              <div className="min-w-0">
                <p className="text-[11px] font-medium text-slate-400 mb-2">
                  Cartes & portefeuilles internationaux
                </p>
                <div className="flex flex-wrap items-center gap-2">
                  {INTERNATIONAL_BRANDS.map((brand) => (
                    <button
                      key={brand}
                      type="button"
                      onClick={onSelectPaymentSection}
                      title={`Tester ${brand} dans la boutique`}
                      className="rounded-md transition-transform hover:-translate-y-0.5 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#60A5FA]"
                    >
                      <CardBadge
                        brand={brand}
                        className="h-8 px-2.5 border-slate-200/90 shadow-sm"
                      />
                    </button>
                  ))}
                </div>
              </div>

              {/* Local & Transfers */}
              <div className="min-w-0">
                <p className="text-[11px] font-medium text-slate-400 mb-2">
                  Mobile Money & virements locaux
                </p>
                <div className="flex flex-wrap items-center gap-2">
                  {LOCAL_BRANDS.map((brand) => (
                    <button
                      key={brand}
                      type="button"
                      onClick={onSelectPaymentSection}
                      title={`Tester ${brand} dans la boutique`}
                      className="rounded-md transition-transform hover:-translate-y-0.5 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#60A5FA]"
                    >
                      <CardBadge
                        brand={brand}
                        className="h-8 px-2.5 border-slate-200/90 shadow-sm"
                      />
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Copyright Bar */}
        <div className="pt-6 sm:pt-7 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-400 text-center sm:text-left">
          <p>
            © 2026 PayFlow Lab. Tous droits réservés.
          </p>
          <p>
            Environnement de démonstration pédagogique · Aucune carte réelle débitée
          </p>
        </div>
      </div>

      {/* Info Modal */}
      {activeModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="footer-modal-title"
          onClick={() => setActiveModal(null)}
        >
          <div
            className="bg-white text-[#0F172A] rounded-2xl max-w-md w-full p-6 shadow-2xl border border-[#E5E9F0]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 pb-3 border-b border-[#E5E9F0]">
              <h4
                id="footer-modal-title"
                className="font-display text-lg font-bold text-[#0F172A]"
              >
                {INFO_CONTENT[activeModal].title}
              </h4>
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                aria-label="Fermer la fenêtre"
                className="p-1.5 text-[#475569] hover:text-[#0F172A] hover:bg-[#F1F5F9] rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="mt-4 space-y-3 text-sm text-[#475569] leading-relaxed">
              {INFO_CONTENT[activeModal].body.map((paragraph, i) => (
                <p key={i}>{paragraph}</p>
              ))}
            </div>
            <div className="mt-6 flex justify-end">
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                className="px-4 py-2 text-sm font-semibold text-white bg-[#0F172A] hover:bg-[#1E293B] rounded-lg transition-colors cursor-pointer"
              >
                Compris
              </button>
            </div>
          </div>
        </div>
      )}
    </footer>
  );
};
