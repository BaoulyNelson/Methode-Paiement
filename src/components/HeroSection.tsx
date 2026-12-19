import React from 'react';
import { ArrowRight, Play, ShieldCheck } from 'lucide-react';

interface HeroSectionProps {
  onStartSimulator: () => void;
  onJumpToPos: () => void;
}

export const HeroSection: React.FC<HeroSectionProps> = ({
  onStartSimulator,
  onJumpToPos,
}) => {
  return (
    <section
      id="top"
      className="bg-white border-b border-[#E5E9F0]"
    >
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 lg:py-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
          <div className="lg:col-span-7 min-w-0 flex flex-col justify-center">
            <p className="text-xs font-medium text-[#475569] mb-3 sm:mb-4">
              Visa & Mastercard · Parcours en ligne · Architecture POS Enterprise
            </p>
            <h1 className="font-display text-[1.75rem] sm:text-4xl lg:text-[2.85rem] font-bold tracking-tight text-[#0F172A] leading-[1.15] [text-wrap:balance] max-w-2xl">
              Comprendre et tester le parcours d’un paiement par carte en ligne
            </h1>
            <p className="mt-4 sm:mt-5 text-sm sm:text-[17px] leading-relaxed text-[#475569] max-w-[62ch]">
              Lorsqu’un client achète un ordinateur à <span className="font-semibold text-[#0F172A] tabular-nums">500,00 USD</span> en ligne, six acteurs communiquent en quelques secondes. Explorez chaque étape, simulez les refus ou coupures réseau et reliez ce fonctionnement au module <span className="font-medium text-[#0F172A]">Payment Gateway Integration</span> de POS Enterprise.
            </p>

            <div className="mt-6 sm:mt-8 flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3">
              <button
                type="button"
                onClick={onStartSimulator}
                className="inline-flex items-center justify-center gap-2 px-4 sm:px-5 py-3 sm:py-2.5 text-sm font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4ED8]"
              >
                <Play className="w-4 h-4 fill-current" />
                Lancer la simulation 500 USD
              </button>
              <button
                type="button"
                onClick={onJumpToPos}
                className="inline-flex items-center justify-center gap-2 px-4 sm:px-5 py-3 sm:py-2.5 text-sm font-semibold text-[#0F172A] bg-[#F1F5F9] hover:bg-[#E2E8F0] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4ED8]"
              >
                Architecture POS Enterprise
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="lg:col-span-5 min-w-0 flex flex-col justify-between bg-[#F7F8FA] border border-[#E5E9F0] rounded-2xl p-5 sm:p-7">
            <div>
              <div className="flex items-center justify-between gap-2 text-xs text-[#475569] pb-4 border-b border-[#E5E9F0]">
                <span className="font-medium text-[#0F172A]">Exemple de transaction</span>
                <span className="font-mono tabular-nums">ORD-2026-0841</span>
              </div>

              <div className="mt-5 flex flex-wrap items-baseline justify-between gap-2">
                <div>
                  <p className="text-sm font-medium text-[#0F172A]">Ordinateur portable</p>
                  <p className="text-xs text-[#475569] mt-0.5">Visa / Mastercard · Boutique en ligne</p>
                </div>
                <p className="font-mono text-xl sm:text-2xl font-semibold text-[#0F172A] tabular-nums whitespace-nowrap">
                  500,00 USD
                </p>
              </div>

              <div className="mt-6 space-y-3">
                <div className="flex items-center justify-between gap-3 text-sm">
                  <span className="text-[#475569]">1. Authentification & autorisation</span>
                  <span className="font-mono text-xs font-medium text-[#0F172A] tabular-nums shrink-0">~2 s</span>
                </div>
                <div className="flex items-center justify-between gap-3 text-sm">
                  <span className="text-[#475569]">2. Frais hypothétiques (3,00 %)</span>
                  <span className="font-mono text-xs font-medium text-[#B45309] tabular-nums shrink-0">-15,00 USD</span>
                </div>
                <div className="flex items-center justify-between gap-3 text-sm pt-3 border-t border-[#E5E9F0]">
                  <span className="font-semibold text-[#0F172A]">Versement net au commerçant</span>
                  <span className="font-mono text-sm font-semibold text-[#047857] tabular-nums shrink-0">485,00 USD</span>
                </div>
              </div>
            </div>

            <div className="mt-6 pt-4 border-t border-[#E5E9F0] flex items-start gap-2.5 text-xs text-[#475569]">
              <ShieldCheck className="w-4 h-4 text-[#047857] shrink-0 mt-0.5" />
              <p>
                Aucune donnée complète de carte ni code CVV n’est stocké dans POS Enterprise : tout passe par une passerelle tokenisée.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
