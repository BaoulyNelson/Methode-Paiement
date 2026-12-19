import React from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Play,
} from 'lucide-react';
import { FAILURE_ROWS, ScenarioId } from '../data/paymentData';

interface FailureScenariosSectionProps {
  onTestScenario: (scenarioId: ScenarioId) => void;
}

export const FailureScenariosSection: React.FC<FailureScenariosSectionProps> = ({
  onTestScenario,
}) => {
  const getToneDisplay = (tone: 'success' | 'warning' | 'danger') => {
    if (tone === 'success') {
      return {
        icon: CheckCircle2,
        textClass: 'text-[#047857]',
        bgClass: 'bg-[#ECFDF5]',
      };
    }
    if (tone === 'warning') {
      return {
        icon: AlertTriangle,
        textClass: 'text-[#B45309]',
        bgClass: 'bg-[#FFFBEB]',
      };
    }
    return {
      icon: XCircle,
      textClass: 'text-[#B91C1C]',
      bgClass: 'bg-[#FEF2F2]',
    };
  };

  return (
    <section
      id="echecs"
      className="py-10 sm:py-14 lg:py-20 bg-white border-b border-[#E5E9F0]"
    >
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl mb-7 sm:mb-10">
          <p className="text-xs font-medium text-[#475569] mb-2">
            Section 4 · Gestion des erreurs et cas limites
          </p>
          <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0F172A] [text-wrap:balance]">
            Que se passe-t-il si le paiement échoue ?
          </h2>
          <p className="mt-2.5 sm:mt-3 text-sm sm:text-base text-[#475569] leading-relaxed">
            Comparez les réponses possibles et cliquez sur <span className="font-medium text-[#0F172A]">Simuler</span> pour observer le comportement exact dans le simulateur.
          </p>
        </div>

        {/* Mobile Card Stack (no horizontal table scrolling) */}
        <div className="md:hidden space-y-3">
          {FAILURE_ROWS.map((row) => {
            const tone = getToneDisplay(row.tone);
            const Icon = tone.icon;
            return (
              <div
                key={row.scenarioId}
                className="bg-white border border-[#E5E9F0] rounded-xl p-4 space-y-2.5"
              >
                <div className="flex items-start justify-between gap-3">
                  <h3 className="font-display text-sm font-bold text-[#0F172A]">
                    {row.situation}
                  </h3>
                  <span
                    className={`inline-flex items-center gap-1 text-xs font-semibold shrink-0 ${tone.textClass}`}
                  >
                    <Icon className="w-3.5 h-3.5 shrink-0" />
                    {row.response}
                  </span>
                </div>
                <p className="text-xs text-[#475569] leading-relaxed">
                  {row.recommendedAction}
                </p>
                <button
                  type="button"
                  onClick={() => onTestScenario(row.scenarioId)}
                  className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#1D4ED8] bg-[#EFF6FF] hover:bg-[#DBEAFE] rounded-lg transition-colors cursor-pointer"
                >
                  <Play className="w-3 h-3 fill-current" />
                  Simuler ce cas
                </button>
              </div>
            );
          })}
        </div>

        {/* Desktop Table */}
        <div className="hidden md:block bg-white border border-[#E5E9F0] rounded-2xl overflow-hidden">
          <div className="overflow-x-auto table-scroll">
            <table className="w-full text-sm text-left border-collapse">
              <thead>
                <tr className="bg-[#F7F8FA] border-b border-[#E5E9F0] text-xs text-[#64748B]">
                  <th className="py-3.5 px-5 font-semibold">Situation</th>
                  <th className="py-3.5 px-5 font-semibold">Réponse possible</th>
                  <th className="py-3.5 px-5 font-semibold">Action recommandée</th>
                  <th className="py-3.5 px-5 font-semibold text-right">Test interactif</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E9F0]">
                {FAILURE_ROWS.map((row) => {
                  const tone = getToneDisplay(row.tone);
                  const Icon = tone.icon;
                  return (
                    <tr
                      key={row.scenarioId}
                      className="hover:bg-[#F8FAFC] transition-colors"
                    >
                      <td className="py-4 px-5 font-semibold text-[#0F172A]">
                        {row.situation}
                      </td>
                      <td className="py-4 px-5">
                        <span
                          className={`inline-flex items-center gap-1.5 text-xs font-semibold ${tone.textClass}`}
                        >
                          <Icon className="w-4 h-4 shrink-0" />
                          {row.response}
                        </span>
                      </td>
                      <td className="py-4 px-5 text-[#475569] max-w-sm">
                        {row.recommendedAction}
                      </td>
                      <td className="py-4 px-5 text-right">
                        <button
                          type="button"
                          onClick={() => onTestScenario(row.scenarioId)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#1D4ED8] bg-[#EFF6FF] hover:bg-[#DBEAFE] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          <Play className="w-3 h-3 fill-current" />
                          Simuler
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Critical Timeout Warning */}
        <div className="mt-6 bg-[#FFFBEB] border border-[#FDE68A] rounded-2xl p-4 sm:p-6 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-[#B45309] shrink-0 mt-0.5" />
            <div>
              <h3 className="font-display text-sm font-bold text-[#78350F]">
                Attention à la coupure de connexion
              </h3>
              <p className="mt-1 text-xs sm:text-sm text-[#92400E] leading-relaxed max-w-3xl">
                Si la connexion coupe après l’envoi d’une demande, il ne faut jamais considérer immédiatement le paiement comme échoué. Il faut vérifier son statut réel auprès du prestataire (avec la clé d’idempotence) pour éviter un double débit.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onTestScenario('connection_dropped')}
            className="w-full sm:w-auto px-4 py-2.5 sm:py-2 text-xs font-semibold text-[#78350F] bg-white border border-[#FCD34D] hover:bg-[#FEF3C7] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer self-start"
          >
            Tester la coupure réseau
          </button>
        </div>
      </div>
    </section>
  );
};
