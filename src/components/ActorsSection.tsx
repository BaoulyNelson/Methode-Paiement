import React, { useState } from 'react';
import {
  CreditCard,
  Store,
  Shield,
  Globe2,
  Landmark,
  Building2,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { PAYMENT_ACTORS, PaymentActor, ActorId } from '../data/paymentData';

const ACTOR_ICONS: Record<ActorId, React.ComponentType<{ className?: string }>> = {
  cardholder: CreditCard,
  merchant: Store,
  gateway: Shield,
  network: Globe2,
  issuer: Landmark,
  acquirer: Building2,
};

interface ActorsSectionProps {
  selectedActorId: ActorId;
  onSelectActor: (id: ActorId) => void;
}

export const ActorsSection: React.FC<ActorsSectionProps> = ({
  selectedActorId,
  onSelectActor,
}) => {
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const activeIndex = Math.max(
    0,
    PAYMENT_ACTORS.findIndex((a) => a.id === selectedActorId)
  );
  const activeActor: PaymentActor = PAYMENT_ACTORS[activeIndex] ?? PAYMENT_ACTORS[0];
  const ActiveIcon = ACTOR_ICONS[activeActor.id];
  const activeImageFailed = failedImages[activeActor.id];

  const handleStep = (delta: number) => {
    const nextIndex = (activeIndex + delta + PAYMENT_ACTORS.length) % PAYMENT_ACTORS.length;
    onSelectActor(PAYMENT_ACTORS[nextIndex].id);
  };

  return (
    <section id="acteurs" className="py-10 sm:py-14 lg:py-16 border-b border-[#E5E9F0]">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-3 sm:gap-4 mb-6 sm:mb-8">
          <div className="max-w-2xl">
            <p className="text-xs font-medium text-[#475569] mb-1.5">
              Section 1 · Écosystème monétique
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0F172A] [text-wrap:balance]">
              Les 6 acteurs du paiement en ligne
            </h2>
          </div>
          <p className="text-sm text-[#475569] max-w-md">
            Sélectionnez un acteur pour afficher immédiatement son rôle complet sans perdre le fil.
          </p>
        </div>

        {/* POS-style side-by-side split on desktop, compact 2x3 + inspector on mobile */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6 items-stretch">
          {/* Left Zone: Compact 2x3 grid of the 6 actors */}
          <div className="lg:col-span-7 min-w-0 grid grid-cols-2 gap-2.5 sm:gap-3.5 content-start">
            {PAYMENT_ACTORS.map((actor) => {
              const isSelected = actor.id === activeActor.id;
              const Icon = ACTOR_ICONS[actor.id];
              const imageFailed = failedImages[actor.id];

              return (
                <button
                  key={actor.id}
                  type="button"
                  onClick={() => onSelectActor(actor.id)}
                  aria-pressed={isSelected}
                  className={`group text-left bg-white rounded-xl overflow-hidden transition-all duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4ED8] flex items-stretch min-w-0 ${
                    isSelected
                      ? 'border border-[#1D4ED8] shadow-[0_6px_20px_rgba(29,78,216,0.10)] bg-[#EFF6FF]/40'
                      : 'border border-[#E5E9F0] hover:border-[#CBD5E1] hover:shadow-[0_4px_12px_rgba(15,23,42,0.04)]'
                  }`}
                >
                  {/* Thumbnail shown cleanly on sm+ screens, compact icon badge on mobile */}
                  <div className="hidden sm:block sm:w-28 md:w-32 shrink-0 bg-[#F1F5F9] border-r border-[#E5E9F0] overflow-hidden relative">
                    {!imageFailed ? (
                      <img
                        src={actor.imageUrl}
                        alt={`${actor.name} (${actor.englishName})`}
                        referrerPolicy="no-referrer"
                        loading="lazy"
                        onError={() =>
                          setFailedImages((prev) => ({ ...prev, [actor.id]: true }))
                        }
                        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                      />
                    ) : (
                      <div className="w-full h-full flex flex-col items-center justify-center gap-1 bg-gradient-to-br from-[#EEF2FF] to-[#F8FAFC] text-[#1D4ED8] p-2">
                        <Icon className="w-6 h-6" />
                      </div>
                    )}
                  </div>

                  <div className="p-3 sm:p-3.5 flex-1 min-w-0 flex flex-col justify-center">
                    <div className="flex items-center justify-between gap-1.5 text-[11px] text-[#64748B] mb-1">
                      <span className="inline-flex items-center gap-1.5 truncate">
                        <Icon className={`w-3.5 h-3.5 sm:hidden shrink-0 ${isSelected ? 'text-[#1D4ED8]' : 'text-[#64748B]'}`} />
                        <span className="truncate">
                          {actor.order}. {actor.englishName}
                        </span>
                      </span>
                      {isSelected && (
                        <span className="font-semibold text-[#1D4ED8] shrink-0">
                          Actif
                        </span>
                      )}
                    </div>
                    <h3 className="font-display text-[13px] sm:text-[15px] font-bold text-[#0F172A] leading-snug truncate">
                      {actor.name}
                    </h3>
                    <p className="mt-1 text-[11px] sm:text-xs text-[#475569] leading-snug line-clamp-2">
                      {actor.shortRole}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Right Zone: Always-visible inspector panel */}
          <div className="lg:col-span-5 min-w-0 bg-white border border-[#E5E9F0] rounded-2xl overflow-hidden flex flex-col justify-between">
            <div>
              <div className="relative h-36 sm:h-44 w-full bg-[#F1F5F9] border-b border-[#E5E9F0] overflow-hidden">
                {!activeImageFailed ? (
                  <img
                    src={activeActor.imageUrl}
                    alt={`${activeActor.name} (${activeActor.englishName})`}
                    referrerPolicy="no-referrer"
                    onError={() =>
                      setFailedImages((prev) => ({ ...prev, [activeActor.id]: true }))
                    }
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center gap-2 bg-gradient-to-br from-[#EEF2FF] to-[#F8FAFC] text-[#1D4ED8]">
                    <ActiveIcon className="w-10 h-10" />
                    <span className="text-xs font-medium text-[#475569]">
                      {activeActor.englishName}
                    </span>
                  </div>
                )}
              </div>

              <div className="p-4 sm:p-6">
                <div className="flex items-center justify-between gap-2 text-xs text-[#64748B] mb-1">
                  <span className="font-medium text-[#1D4ED8] truncate">
                    Acteur {activeActor.order} sur 6 · {activeActor.englishName}
                  </span>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleStep(-1)}
                      aria-label="Acteur précédent"
                      className="min-w-[36px] min-h-[36px] sm:min-w-[28px] sm:min-h-[28px] flex items-center justify-center text-[#475569] hover:text-[#0F172A] bg-[#F8FAFC] border border-[#E5E9F0] rounded-md cursor-pointer"
                    >
                      <ChevronLeft className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleStep(1)}
                      aria-label="Acteur suivant"
                      className="min-w-[36px] min-h-[36px] sm:min-w-[28px] sm:min-h-[28px] flex items-center justify-center text-[#475569] hover:text-[#0F172A] bg-[#F8FAFC] border border-[#E5E9F0] rounded-md cursor-pointer"
                    >
                      <ChevronRight className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
                    </button>
                  </div>
                </div>

                <h3 className="font-display text-lg sm:text-xl font-bold text-[#0F172A]">
                  {activeActor.name}
                </h3>
                <p className="mt-1.5 sm:mt-2 text-sm text-[#475569] leading-relaxed">
                  {activeActor.description}
                </p>

                <div className="mt-4 sm:mt-5 pt-4 border-t border-[#E5E9F0] space-y-3">
                  <div>
                    <h4 className="text-xs font-semibold text-[#64748B] mb-0.5">
                      Ce qu’il reçoit
                    </h4>
                    <p className="text-sm text-[#0F172A] leading-snug">
                      {activeActor.receives}
                    </p>
                  </div>
                  <div>
                    <h4 className="text-xs font-semibold text-[#64748B] mb-0.5">
                      Ce qu’il vérifie
                    </h4>
                    <p className="text-sm text-[#0F172A] leading-snug">
                      {activeActor.verifies}
                    </p>
                  </div>
                  <div>
                    <h4 className="text-xs font-semibold text-[#64748B] mb-0.5">
                      Ce qu’il transmet
                    </h4>
                    <p className="text-sm text-[#0F172A] leading-snug">
                      {activeActor.sends}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="px-4 sm:px-6 py-3.5 bg-[#F8FAFC] border-t border-[#E5E9F0] text-xs leading-relaxed">
              <span className="font-semibold text-[#0F172A]">Lien POS Enterprise : </span>
              <span className="text-[#475569]">{activeActor.posLink}</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
