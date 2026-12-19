import React, { useEffect, useMemo, useState } from 'react';
import {
  Play,
  Pause,
  RotateCcw,
  ChevronLeft,
  ChevronRight,
  CreditCard,
  Store,
  Shield,
  Globe2,
  Landmark,
  Building2,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  ArrowRight,
  Info,
} from 'lucide-react';
import {
  ActorId,
  NetworkBrand,
  PAYMENT_ACTORS,
  SCENARIOS,
  ScenarioId,
} from '../data/paymentData';
import { VisaLogo, MastercardLogo } from './PaymentLogos';

const NODE_ICONS: Record<ActorId, React.ComponentType<{ className?: string }>> = {
  cardholder: CreditCard,
  merchant: Store,
  gateway: Shield,
  network: Globe2,
  issuer: Landmark,
  acquirer: Building2,
};

interface PaymentSimulatorProps {
  network: NetworkBrand;
  onNetworkChange: (network: NetworkBrand) => void;
  amount: number;
  onAmountChange: (amount: number) => void;
  scenarioId: ScenarioId;
  onScenarioChange: (id: ScenarioId) => void;
  autoPlaySignal: number;
}

export const PaymentSimulator: React.FC<PaymentSimulatorProps> = ({
  network,
  onNetworkChange,
  amount,
  onAmountChange,
  scenarioId,
  onScenarioChange,
  autoPlaySignal,
}) => {
  const scenario = useMemo(
    () => SCENARIOS.find((s) => s.id === scenarioId) ?? SCENARIOS[0],
    [scenarioId]
  );

  const steps = useMemo(
    () => scenario.steps(network, amount),
    [scenario, network, amount]
  );

  const [stepIndex, setStepIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);

  // Reset to step 0 when scenario changes
  useEffect(() => {
    setStepIndex(0);
    setIsPlaying(false);
  }, [scenarioId]);

  // Trigger playback when user clicks external "Tester le flux" / failure row
  useEffect(() => {
    if (autoPlaySignal > 0) {
      setStepIndex(0);
      setIsPlaying(true);
    }
  }, [autoPlaySignal]);

  // Auto-advance playback timer
  useEffect(() => {
    if (!isPlaying) return;
    if (stepIndex >= steps.length - 1) {
      setIsPlaying(false);
      return;
    }
    const timer = window.setTimeout(() => {
      setStepIndex((prev) => Math.min(prev + 1, steps.length - 1));
    }, 2400);
    return () => window.clearTimeout(timer);
  }, [isPlaying, stepIndex, steps.length]);

  const currentStep = steps[Math.min(stepIndex, steps.length - 1)];

  const fromActor = PAYMENT_ACTORS.find((a) => a.id === currentStep.from)!;
  const toActor = PAYMENT_ACTORS.find((a) => a.id === currentStep.to)!;

  const isCompleted = stepIndex === steps.length - 1;

  const handleTogglePlay = () => {
    if (isCompleted && !isPlaying) {
      setStepIndex(0);
      setIsPlaying(true);
    } else {
      setIsPlaying((prev) => !prev);
    }
  };

  const handleReset = () => {
    setIsPlaying(false);
    setStepIndex(0);
  };

  const toneStyles = {
    neutral: {
      bg: 'bg-[#F1F5F9]',
      text: 'text-[#334155]',
      border: 'border-[#CBD5E1]',
      icon: Info,
    },
    info: {
      bg: 'bg-[#EFF6FF]',
      text: 'text-[#1D4ED8]',
      border: 'border-[#BFDBFE]',
      icon: Info,
    },
    success: {
      bg: 'bg-[#ECFDF5]',
      text: 'text-[#047857]',
      border: 'border-[#A7F3D0]',
      icon: CheckCircle2,
    },
    warning: {
      bg: 'bg-[#FFFBEB]',
      text: 'text-[#B45309]',
      border: 'border-[#FDE68A]',
      icon: AlertTriangle,
    },
    danger: {
      bg: 'bg-[#FEF2F2]',
      text: 'text-[#B91C1C]',
      border: 'border-[#FECACA]',
      icon: XCircle,
    },
  };

  const activeTone = toneStyles[currentStep.statusTone];
  const StatusIcon = activeTone.icon;

  return (
    <section
      id="simulateur"
      className="py-10 sm:py-14 lg:py-20 bg-white border-b border-[#E5E9F0]"
    >
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5 sm:gap-6 mb-7 sm:mb-10">
          <div className="max-w-2xl">
            <p className="text-xs font-medium text-[#475569] mb-2">
              Section 2 · Simulateur interactif
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0F172A] [text-wrap:balance]">
              Comment se déroule une commande en ligne ?
            </h2>
            <p className="mt-2.5 sm:mt-3 text-sm sm:text-base text-[#475569] leading-relaxed">
              Testez le parcours d’achat d’un ordinateur avec <span className="font-medium text-[#0F172A]">Visa</span> ou <span className="font-medium text-[#0F172A]">Mastercard</span>, changez le scénario et observez les échanges entre chaque acteur.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div
              role="group"
              aria-label="Choix du réseau de carte"
              className="inline-flex items-center p-1 bg-[#F1F5F9] rounded-lg"
            >
              {(['Visa', 'Mastercard'] as NetworkBrand[]).map((brand) => (
                <button
                  key={brand}
                  type="button"
                  onClick={() => onNetworkChange(brand)}
                  className={`inline-flex items-center gap-2 px-3.5 py-1.5 text-xs sm:text-sm font-semibold rounded-md transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                    network === brand
                      ? 'bg-white text-[#0F172A] shadow-sm'
                      : 'text-[#475569] hover:text-[#0F172A]'
                  }`}
                >
                  {brand === 'Visa' ? (
                    <VisaLogo className="h-3.5 w-auto" />
                  ) : (
                    <MastercardLogo className="h-4 w-auto" />
                  )}
                  {brand}
                </button>
              ))}
            </div>

            <label className="inline-flex items-center gap-2 text-xs sm:text-sm text-[#475569] bg-[#F7F8FA] border border-[#E5E9F0] rounded-lg px-3 py-1.5">
              <span>Montant :</span>
              <input
                type="number"
                min={50}
                max={5000}
                step={50}
                value={amount}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  if (!Number.isNaN(val) && val >= 10 && val <= 50000) {
                    onAmountChange(val);
                  }
                }}
                className="w-20 font-mono font-semibold text-[#0F172A] bg-transparent focus:outline-none tabular-nums text-right"
              />
              <span className="font-mono text-xs text-[#64748B]">USD</span>
            </label>
          </div>
        </div>

        {/* Scenario Selector */}
        <div
          role="group"
          aria-label="Scénarios de paiement"
          className="flex flex-wrap gap-2 mb-6"
        >
          {SCENARIOS.map((item) => {
            const active = item.id === scenarioId;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onScenarioChange(item.id)}
                className={`px-3.5 py-2 text-xs sm:text-sm font-medium rounded-lg border transition-all whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4ED8] ${
                  active
                    ? 'bg-[#0F172A] text-white border-[#0F172A]'
                    : 'bg-white text-[#334155] border-[#E5E9F0] hover:border-[#CBD5E1] hover:bg-[#F8FAFC]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        {/* Two-Zone Sandbox */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6 items-stretch">
          {/* Left Zone: Interactive Visual Flow Stage */}
          <div className="lg:col-span-7 min-w-0 bg-[#F7F8FA] border border-[#E5E9F0] rounded-2xl p-4 sm:p-6 flex flex-col justify-between">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#E5E9F0]">
                <div className="text-xs text-[#475569]">
                  <span className="font-semibold text-[#0F172A]">
                    Étape {currentStep.step} sur {steps.length}
                  </span>
                  <span aria-hidden="true" className="mx-2">·</span>
                  <span className="font-mono tabular-nums">{currentStep.timing}</span>
                  {currentStep.financialStage && (
                    <>
                      <span aria-hidden="true" className="mx-2">·</span>
                      <span>{currentStep.financialStage}</span>
                    </>
                  )}
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={handleTogglePlay}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 sm:py-1.5 text-xs font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {isPlaying ? (
                      <>
                        <Pause className="w-3.5 h-3.5" />
                        Pause
                      </>
                    ) : (
                      <>
                        <Play className="w-3.5 h-3.5 fill-current" />
                        {isCompleted ? 'Rejouer' : 'Démarrer'}
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsPlaying(false);
                      setStepIndex((p) => Math.max(0, p - 1));
                    }}
                    disabled={stepIndex === 0}
                    aria-label="Étape précédente"
                    className="p-2 sm:p-1.5 text-[#334155] bg-white border border-[#E5E9F0] rounded-lg hover:bg-[#F1F5F9] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsPlaying(false);
                      setStepIndex((p) => Math.min(steps.length - 1, p + 1));
                    }}
                    disabled={isCompleted}
                    aria-label="Étape suivante"
                    className="p-2 sm:p-1.5 text-[#334155] bg-white border border-[#E5E9F0] rounded-lg hover:bg-[#F1F5F9] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={handleReset}
                    aria-label="Réinitialiser la simulation"
                    className="p-2 sm:p-1.5 text-[#334155] bg-white border border-[#E5E9F0] rounded-lg hover:bg-[#F1F5F9] cursor-pointer"
                  >
                    <RotateCcw className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* 6-Actor Interactive Diagram */}
              <div className="mt-5 sm:mt-6 grid grid-cols-2 sm:grid-cols-3 gap-2.5 sm:gap-3.5">
                {PAYMENT_ACTORS.map((actor) => {
                  const Icon = NODE_ICONS[actor.id];
                  const isSource = currentStep.from === actor.id;
                  const isTarget = currentStep.to === actor.id;
                  const isActiveNode = isSource || isTarget;
                  const wasVisited = steps
                    .slice(0, stepIndex)
                    .some((s) => s.from === actor.id || s.to === actor.id);

                  return (
                    <div
                      key={actor.id}
                      className={`rounded-xl p-3 sm:p-3.5 border transition-all duration-200 min-w-0 ${
                        isTarget
                          ? 'bg-white border-[#1D4ED8] shadow-[0_6px_18px_rgba(29,78,216,0.12)]'
                          : isSource
                          ? 'bg-white border-[#0F172A]'
                          : wasVisited
                          ? 'bg-white/80 border-[#CBD5E1]'
                          : 'bg-[#F1F5F9]/70 border-[#E5E9F0] opacity-75'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <div
                          className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                            isActiveNode
                              ? isTarget
                                ? 'bg-[#1D4ED8] text-white'
                                : 'bg-[#0F172A] text-white'
                              : 'bg-white text-[#475569] border border-[#E5E9F0]'
                          }`}
                        >
                          <Icon className="w-4 h-4" />
                        </div>
                        <span className="font-mono text-[11px] text-[#64748B]">
                          {isSource ? 'Envoi' : isTarget ? 'Réception' : `0${actor.order}`}
                        </span>
                      </div>
                      <p className="font-display text-sm font-semibold text-[#0F172A] truncate">
                        {actor.id === 'network' ? `Réseau ${network}` : actor.name}
                      </p>
                      <p className="text-[11px] text-[#64748B] truncate mt-0.5">
                        {actor.englishName}
                      </p>
                    </div>
                  );
                })}
              </div>

              {/* Active Directional Flow Bar */}
              <div className="mt-5 bg-white border border-[#E5E9F0] rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 text-sm font-medium text-[#0F172A]">
                  <span>{fromActor.id === 'network' ? `Réseau ${network}` : fromActor.name}</span>
                  <ArrowRight className="w-4 h-4 text-[#1D4ED8] flow-arrow-anim shrink-0" />
                  <span className="text-[#1D4ED8] font-semibold">
                    {toActor.id === 'network' ? `Réseau ${network}` : toActor.name}
                  </span>
                </div>
                <span
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold border ${activeTone.bg} ${activeTone.text} ${activeTone.border}`}
                >
                  <StatusIcon className="w-3.5 h-3.5 shrink-0" />
                  {currentStep.statusLabel}
                </span>
              </div>
            </div>

            {/* Step Progress Rail */}
            <div className="mt-6 pt-4 border-t border-[#E5E9F0]">
              <div className="flex items-center gap-1.5">
                {steps.map((s, idx) => {
                  const isCurrent = idx === stepIndex;
                  const isDone = idx < stepIndex;
                  return (
                    <button
                      key={s.step}
                      type="button"
                      onClick={() => {
                        setIsPlaying(false);
                        setStepIndex(idx);
                      }}
                      title={`Étape ${s.step} : ${s.title}`}
                      className={`h-2 flex-1 rounded-full transition-all cursor-pointer ${
                        isCurrent
                          ? 'bg-[#1D4ED8]'
                          : isDone
                          ? 'bg-[#0F172A]'
                          : 'bg-[#CBD5E1] hover:bg-[#94A3B8]'
                      }`}
                      aria-label={`Aller à l'étape ${s.step} : ${s.title}`}
                    />
                  );
                })}
              </div>
              <div className="mt-2.5 flex items-center justify-between text-xs text-[#64748B]">
                <span>Début du panier</span>
                <span className="font-mono tabular-nums">
                  {amount.toFixed(2).replace('.', ',')} USD · {network}
                </span>
              </div>
            </div>
          </div>

          {/* Right Zone: Step Explanation & Technical Exchange */}
          <div className="lg:col-span-5 min-w-0 bg-white border border-[#E5E9F0] rounded-2xl p-4 sm:p-6 flex flex-col justify-between">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#64748B] mb-2">
                <span>Scénario : {scenario.label}</span>
                <span className="font-mono">{scenario.httpHint}</span>
              </div>

              <h3 className="font-display text-lg sm:text-xl font-bold text-[#0F172A]">
                {currentStep.step}. {currentStep.title}
              </h3>

              <p className="mt-2.5 sm:mt-3 text-sm sm:text-[15px] leading-relaxed text-[#334155]">
                {currentStep.description}
              </p>

              {/* Technical Payload Box */}
              <div className="mt-5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] overflow-hidden">
                <div className="px-4 py-2.5 bg-[#F1F5F9] border-b border-[#E2E8F0] flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#334155] truncate">
                    {currentStep.payloadTitle}
                  </span>
                  <span className="font-mono text-[11px] text-[#64748B] shrink-0">JSON</span>
                </div>
                <pre className="p-3.5 sm:p-4 text-[11px] sm:text-xs font-mono text-[#0F172A] overflow-x-auto whitespace-pre-wrap break-words sm:whitespace-pre leading-relaxed tabular-nums">
                  {JSON.stringify(currentStep.payload, null, 2)}
                </pre>
              </div>
            </div>

            <div className="mt-6 pt-4 border-t border-[#E5E9F0]">
              <p className="text-xs font-semibold text-[#64748B] mb-1">
                Action attendue côté POS Enterprise
              </p>
              <p className="text-sm text-[#0F172A] leading-relaxed">
                {scenario.merchantAction}
              </p>
            </div>
          </div>
        </div>

        <p className="mt-4 text-xs text-[#64748B]">
          Ce parcours est volontairement simplifié à des fins pédagogiques : les intermédiaires et l’ordre précis des échanges peuvent varier selon le prestataire retenu.
        </p>
      </div>
    </section>
  );
};
