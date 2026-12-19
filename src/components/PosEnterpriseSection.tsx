import React, { useState } from 'react';
import {
  ArrowDown,
  Check,
  ShieldCheck,
  Globe2,
  Cpu,
  Landmark,
  AlertCircle,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import {
  POS_LAYERS,
  POS_MODULES,
  SECURITY_RULES,
  SPEC_PREVIEW_SECTIONS,
  PosLayer,
} from '../data/paymentData';

export const PosEnterpriseSection: React.FC = () => {
  const [selectedModuleId, setSelectedModuleId] = useState<string>(POS_MODULES[0].id);
  const [checkedRules, setCheckedRules] = useState<Record<string, boolean>>({});
  const [showSpecPreview, setShowSpecPreview] = useState<boolean>(false);

  const selectedModule =
    POS_MODULES.find((m) => m.id === selectedModuleId) ?? POS_MODULES[0];
  const highlightedLayerId: PosLayer['id'] = selectedModule.layer;

  const toggleRule = (id: string) => {
    setCheckedRules((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const checkedCount = SECURITY_RULES.filter((r) => checkedRules[r.id]).length;

  return (
    <>
      {/* Section 5: Architecture POS Enterprise */}
      <section id="pos-enterprise" className="py-10 sm:py-14 lg:py-20 border-b border-[#E5E9F0]">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-7 sm:mb-10">
            <p className="text-xs font-medium text-[#475569] mb-2">
              Section 5 · Application concrète
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0F172A] [text-wrap:balance]">
              Comment cela doit fonctionner dans POS Enterprise
            </h2>
            <p className="mt-2.5 sm:mt-3 text-sm sm:text-base text-[#475569] leading-relaxed">
              Votre logiciel doit disposer d’un module spécialisé appelé <span className="font-semibold text-[#0F172A]">Payment Gateway Integration</span>. Sélectionnez un module ci-dessous pour voir sur quelle couche de l’architecture il opère.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
            {/* Left: 5-Layer Logical Architecture Stack */}
            <div className="lg:col-span-5 min-w-0 bg-white border border-[#E5E9F0] rounded-2xl p-4 sm:p-6">
              <div className="flex items-center justify-between text-xs text-[#64748B] mb-5">
                <span className="font-semibold text-[#0F172A]">Architecture logique</span>
                <span>5 couches</span>
              </div>

              <div className="space-y-2">
                {POS_LAYERS.map((layer, idx) => {
                  const isHighlighted = layer.id === highlightedLayerId;
                  return (
                    <React.Fragment key={layer.id}>
                      <div
                        className={`p-4 rounded-xl border transition-all duration-200 ${
                          isHighlighted
                            ? 'bg-[#EFF6FF] border-[#1D4ED8]'
                            : 'bg-[#F8FAFC] border-[#E5E9F0]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="font-display text-sm font-bold text-[#0F172A]">
                            {layer.title}
                          </h3>
                          {isHighlighted && (
                            <span className="text-[11px] font-semibold text-[#1D4ED8]">
                              Actif
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-[#475569] mt-1">
                          {layer.subtitle}
                        </p>
                        {isHighlighted && (
                          <p className="text-xs text-[#1E3A8A] mt-2 pt-2 border-t border-[#BFDBFE] leading-relaxed">
                            {layer.details}
                          </p>
                        )}
                      </div>

                      {idx < POS_LAYERS.length - 1 && (
                        <div className="flex justify-center py-0.5 text-[#94A3B8]">
                          <ArrowDown className="w-4 h-4" />
                        </div>
                      )}
                    </React.Fragment>
                  );
                })}
              </div>
            </div>

            {/* Right: 8 Recommended Modules Interactive Table */}
            <div className="lg:col-span-7 min-w-0 flex flex-col gap-6">
              <div className="bg-white border border-[#E5E9F0] rounded-2xl overflow-hidden">
                <div className="px-5 py-4 border-b border-[#E5E9F0] flex items-center justify-between">
                  <h3 className="font-display text-base font-bold text-[#0F172A]">
                    Les 8 composants recommandés
                  </h3>
                  <span className="text-xs text-[#64748B]">Cliquez pour inspecter</span>
                </div>

                <div className="divide-y divide-[#E5E9F0]">
                  {POS_MODULES.map((mod) => {
                    const isSelected = mod.id === selectedModule.id;
                    return (
                      <button
                        key={mod.id}
                        type="button"
                        onClick={() => setSelectedModuleId(mod.id)}
                        className={`w-full text-left px-5 py-3.5 transition-colors cursor-pointer flex items-center justify-between gap-4 ${
                          isSelected ? 'bg-[#EFF6FF]' : 'hover:bg-[#F8FAFC]'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
                            <span
                              className={`font-display text-sm font-semibold ${
                                isSelected ? 'text-[#1D4ED8]' : 'text-[#0F172A]'
                              }`}
                            >
                              {mod.name}
                            </span>
                            <span className="text-xs text-[#475569]">
                              {mod.role}
                            </span>
                          </div>
                          {isSelected && (
                            <p className="mt-1.5 text-xs text-[#334155] leading-relaxed">
                              {mod.detail}
                            </p>
                          )}
                        </div>
                        <span className="font-mono text-[11px] text-[#64748B] shrink-0 hidden sm:inline">
                          {mod.keyField}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 5 Indispensable Security Rules Checklist */}
              <div className="bg-white border border-[#E5E9F0] rounded-2xl p-6">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-[#E5E9F0]">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="w-5 h-5 text-[#047857]" />
                    <h3 className="font-display text-base font-bold text-[#0F172A]">
                      Règles de sécurité indispensables
                    </h3>
                  </div>
                  <span className="font-mono text-xs text-[#475569] tabular-nums">
                    {checkedCount} / {SECURITY_RULES.length} validées
                  </span>
                </div>

                <ul className="mt-4 space-y-2.5">
                  {SECURITY_RULES.map((rule) => {
                    const checked = Boolean(checkedRules[rule.id]);
                    return (
                      <li key={rule.id}>
                        <button
                          type="button"
                          onClick={() => toggleRule(rule.id)}
                          className="w-full text-left flex items-start gap-3 p-2.5 rounded-lg hover:bg-[#F8FAFC] transition-colors cursor-pointer"
                        >
                          <span
                            className={`w-5 h-5 mt-0.5 rounded border flex items-center justify-center shrink-0 transition-colors ${
                              checked
                                ? 'bg-[#059669] border-[#059669] text-white'
                                : 'bg-white border-[#CBD5E1]'
                            }`}
                          >
                            {checked && <Check className="w-3.5 h-3.5" />}
                          </span>
                          <div>
                            <p
                              className={`text-sm font-medium ${
                                checked ? 'text-[#047857]' : 'text-[#0F172A]'
                              }`}
                            >
                              {rule.text}
                            </p>
                            <p className="text-xs text-[#64748B] mt-0.5">
                              {rule.why}
                            </p>
                          </div>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Section 6: Visa & Mastercard vs Prestataire vs Banque acquéreuse */}
      <section className="py-10 sm:py-14 lg:py-20 bg-white border-b border-[#E5E9F0]">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-7 sm:mb-10">
            <p className="text-xs font-medium text-[#475569] mb-2">
              Section 6 · Clarification essentielle
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0F172A] [text-wrap:balance]">
              Visa et Mastercard sont-ils eux-mêmes les prestataires ?
            </h2>
            <p className="mt-2.5 sm:mt-3 text-sm sm:text-base text-[#475569] leading-relaxed">
              Pas exactement. Ce sont principalement des réseaux de paiement. Pour accepter leurs cartes sur un site, une entreprise passe généralement par un prestataire de paiement et une banque acquéreuse.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-[#F7F8FA] border border-[#E5E9F0] rounded-2xl p-6">
              <div className="w-10 h-10 rounded-xl bg-white border border-[#E5E9F0] flex items-center justify-center text-[#1D4ED8] mb-4">
                <Globe2 className="w-5 h-5" />
              </div>
              <h3 className="font-display text-lg font-bold text-[#0F172A]">
                Visa / Mastercard
              </h3>
              <p className="text-xs font-medium text-[#64748B] mt-0.5">
                Réseaux de cartes
              </p>
              <p className="mt-3 text-sm text-[#475569] leading-relaxed">
                Définissent les règles du réseau et acheminent les demandes d’autorisation et de compensation entre les institutions financières.
              </p>
            </div>

            <div className="bg-[#F7F8FA] border border-[#E5E9F0] rounded-2xl p-6">
              <div className="w-10 h-10 rounded-xl bg-white border border-[#E5E9F0] flex items-center justify-center text-[#1D4ED8] mb-4">
                <Cpu className="w-5 h-5" />
              </div>
              <h3 className="font-display text-lg font-bold text-[#0F172A]">
                Prestataire de paiement
              </h3>
              <p className="text-xs font-medium text-[#64748B] mt-0.5">
                Technologie & traitement
              </p>
              <p className="mt-3 text-sm text-[#475569] leading-relaxed">
                Fournit les formulaires sécurisés, les API, les webhooks, la tokenisation et la gestion technique des transactions.
              </p>
            </div>

            <div className="bg-[#F7F8FA] border border-[#E5E9F0] rounded-2xl p-6">
              <div className="w-10 h-10 rounded-xl bg-white border border-[#E5E9F0] flex items-center justify-center text-[#1D4ED8] mb-4">
                <Landmark className="w-5 h-5" />
              </div>
              <h3 className="font-display text-lg font-bold text-[#0F172A]">
                Banque acquéreuse
              </h3>
              <p className="text-xs font-medium text-[#64748B] mt-0.5">
                Réception des fonds
              </p>
              <p className="mt-3 text-sm text-[#475569] leading-relaxed">
                Permet contractuellement au commerçant d’accepter les cartes bancaires et reçoit les versements nets issus du règlement.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Section 7: Recommandation & Prochaine étape */}
      <section className="py-10 sm:py-14 lg:py-20">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="bg-white border border-[#E5E9F0] rounded-2xl p-5 sm:p-8 lg:p-10">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
              <div className="lg:col-span-7 min-w-0">
                <p className="text-xs font-medium text-[#475569] mb-2">
                  Section 7 · Recommandation d’architecture
                </p>
                <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0F172A] [text-wrap:balance]">
                  Un module indépendant des fournisseurs
                </h2>
                <p className="mt-3 text-sm sm:text-base text-[#475569] leading-relaxed">
                  Concevez un module de paiement abstrait afin de pouvoir connecter plusieurs prestataires sans reconstruire POS Enterprise. Ce découplage facilite les évolutions tarifaires, la redondance et l’expansion multi-pays.
                </p>

                <div className="mt-5 p-4 rounded-xl bg-[#F7F8FA] border border-[#E5E9F0] flex items-start gap-3">
                  <AlertCircle className="w-5 h-5 text-[#1D4ED8] shrink-0 mt-0.5" />
                  <p className="text-sm text-[#334155] leading-relaxed">
                    <span className="font-semibold text-[#0F172A]">Précaution importante :</span> les prestataires ne proposent pas tous les mêmes services dans tous les pays. Vérifiez leur disponibilité pour une entreprise enregistrée en <span className="font-semibold text-[#0F172A]">Haïti</span> avant de figer le choix final.
                  </p>
                </div>
              </div>

              <div className="lg:col-span-5 min-w-0 bg-[#F7F8FA] border border-[#E5E9F0] rounded-xl p-5 sm:p-6">
                <h3 className="font-display text-base font-bold text-[#0F172A]">
                  Prochaine étape : Cahier des charges technique
                </h3>
                <p className="mt-2 text-sm text-[#475569] leading-relaxed">
                  Consultez le plan du futur dossier technique complet pour le module Visa/Mastercard de POS Enterprise.
                </p>

                <button
                  type="button"
                  onClick={() => setShowSpecPreview((prev) => !prev)}
                  className="mt-4 w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#0F172A] hover:bg-[#1E293B] rounded-lg transition-colors cursor-pointer"
                >
                  {showSpecPreview ? (
                    <>
                      Masquer le sommaire technique
                      <ChevronUp className="w-4 h-4" />
                    </>
                  ) : (
                    <>
                      Afficher le sommaire technique
                      <ChevronDown className="w-4 h-4" />
                    </>
                  )}
                </button>

                {showSpecPreview && (
                  <div className="mt-5 pt-4 border-t border-[#E5E9F0] space-y-3">
                    {SPEC_PREVIEW_SECTIONS.map((sec) => (
                      <div key={sec.title} className="min-w-0">
                        <p className="text-xs font-semibold text-[#0F172A]">
                          {sec.title}
                        </p>
                        <p className="text-xs font-mono text-[#475569] mt-0.5 leading-relaxed break-words">
                          {sec.items}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
};
