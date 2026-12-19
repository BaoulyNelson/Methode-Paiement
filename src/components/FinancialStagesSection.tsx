import React, { useState } from 'react';
import { FINANCIAL_STAGES } from '../data/paymentData';

interface FinancialStagesSectionProps {
  amount: number;
  onAmountChange: (amount: number) => void;
}

const formatUsd = (value: number) =>
  `${value.toLocaleString('fr-FR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })} USD`;

export const FinancialStagesSection: React.FC<FinancialStagesSectionProps> = ({
  amount,
  onAmountChange,
}) => {
  const [selectedStageId, setSelectedStageId] = useState<string>(FINANCIAL_STAGES[0].id);
  const [feeRate, setFeeRate] = useState<number>(3.0);

  const selectedStage =
    FINANCIAL_STAGES.find((s) => s.id === selectedStageId) ?? FINANCIAL_STAGES[0];

  const feeAmount = Math.round(amount * (feeRate / 100) * 100) / 100;
  const netAmount = Math.max(0, Math.round((amount - feeAmount) * 100) / 100);
  const netShare = amount > 0 ? (netAmount / amount) * 100 : 100;
  const feeShare = amount > 0 ? (feeAmount / amount) * 100 : 0;

  return (
    <section id="etapes" className="py-10 sm:py-14 lg:py-20 border-b border-[#E5E9F0]">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl mb-7 sm:mb-10">
          <p className="text-xs font-medium text-[#475569] mb-2">
            Section 3 · Cycle financier
          </p>
          <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0F172A] [text-wrap:balance]">
            Les quatre étapes financières à ne pas confondre
          </h2>
          <p className="mt-2.5 sm:mt-3 text-sm sm:text-base text-[#475569] leading-relaxed">
            C’est la partie la plus importante à maîtriser lors du développement d’un logiciel de paiement : une autorisation réussie n’est pas encore un versement reçu.
          </p>
        </div>

        {/* 4 Stage Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {FINANCIAL_STAGES.map((stage) => {
            const isSelected = stage.id === selectedStage.id;
            return (
              <button
                key={stage.id}
                type="button"
                onClick={() => setSelectedStageId(stage.id)}
                className={`text-left p-5 rounded-xl border transition-all cursor-pointer flex flex-col justify-between focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4ED8] ${
                  isSelected
                    ? 'bg-white border-[#1D4ED8] shadow-[0_8px_22px_rgba(29,78,216,0.09)]'
                    : 'bg-white border-[#E5E9F0] hover:border-[#CBD5E1]'
                }`}
                aria-pressed={isSelected}
              >
                <div>
                  <div className="text-xs text-[#64748B] flex items-center justify-between gap-2 mb-2">
                    <span className="font-semibold text-[#1D4ED8]">{stage.number}</span>
                    <span>{stage.englishTitle}</span>
                  </div>
                  <h3 className="font-display text-base font-bold text-[#0F172A]">
                    {stage.title}
                  </h3>
                  <p className="mt-2 text-sm text-[#475569] leading-relaxed">
                    {stage.summary}
                  </p>
                </div>
                <div className="mt-4 pt-3 border-t border-[#E5E9F0] text-xs text-[#64748B]">
                  {stage.timing}
                </div>
              </button>
            );
          })}
        </div>

        {/* Active Stage Detail + Interactive Fee Calculator */}
        <div className="mt-6 sm:mt-8 grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6 items-stretch">
          <div className="lg:col-span-6 min-w-0 bg-white border border-[#E5E9F0] rounded-2xl p-5 sm:p-7 flex flex-col justify-between">
            <div>
              <p className="text-xs font-medium text-[#1D4ED8] mb-1">
                {selectedStage.number} · {selectedStage.englishTitle}
              </p>
              <h3 className="font-display text-lg sm:text-xl font-bold text-[#0F172A]">
                Point clé : {selectedStage.title}
              </h3>
              <p className="mt-2.5 sm:mt-3 text-sm sm:text-[15px] text-[#334155] leading-relaxed">
                {selectedStage.keyDistinction}
              </p>
            </div>

            <div className="mt-6 pt-5 border-t border-[#E5E9F0] grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <div>
                <p className="text-xs font-medium text-[#64748B] mb-1">Acteurs impliqués</p>
                <p className="text-[#0F172A] font-medium">{selectedStage.involvedActors}</p>
              </div>
              <div>
                <p className="text-xs font-medium text-[#64748B] mb-1">État typique POS Enterprise</p>
                <p className="font-mono text-xs bg-[#F1F5F9] text-[#0F172A] px-2.5 py-1.5 rounded-md inline-block">
                  {selectedStage.posState}
                </p>
              </div>
            </div>
          </div>

          {/* Interactive Exemple chiffré */}
          <div className="lg:col-span-6 min-w-0 bg-white border border-[#E5E9F0] rounded-2xl p-5 sm:p-7 flex flex-col justify-between">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                <h3 className="font-display text-lg font-bold text-[#0F172A]">
                  Exemple chiffré interactif
                </h3>
                <span className="text-xs text-[#64748B]">
                  Hypothèse illustrative
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-5">
                <label className="block">
                  <div className="flex items-center justify-between text-xs text-[#475569] mb-1.5">
                    <span>Montant de la commande</span>
                    <span className="font-mono font-semibold text-[#0F172A] tabular-nums">
                      {formatUsd(amount)}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={100}
                    max={2500}
                    step={50}
                    value={Math.min(2500, Math.max(100, amount))}
                    onChange={(e) => onAmountChange(Number(e.target.value))}
                    className="w-full accent-[#1D4ED8] cursor-pointer"
                  />
                </label>

                <label className="block">
                  <div className="flex items-center justify-between text-xs text-[#475569] mb-1.5">
                    <span>Taux de frais estimé</span>
                    <span className="font-mono font-semibold text-[#0F172A] tabular-nums">
                      {feeRate.toFixed(1).replace('.', ',')} %
                    </span>
                  </div>
                  <input
                    type="range"
                    min={1.0}
                    max={6.0}
                    step={0.5}
                    value={feeRate}
                    onChange={(e) => setFeeRate(Number(e.target.value))}
                    className="w-full accent-[#D97706] cursor-pointer"
                  />
                </label>
              </div>

              {/* Proportional Split Bar */}
              <div className="h-3.5 w-full rounded-full overflow-hidden flex bg-[#F1F5F9] mb-4">
                <div
                  className="bg-[#059669] transition-all duration-200"
                  style={{ width: `${netShare}%` }}
                  title={`Versement net : ${formatUsd(netAmount)}`}
                />
                <div
                  className="bg-[#D97706] transition-all duration-200"
                  style={{ width: `${feeShare}%` }}
                  title={`Frais hypothétiques : ${formatUsd(feeAmount)}`}
                />
              </div>

              {/* Exact Ledger Table */}
              <div className="overflow-x-auto table-scroll">
                <table className="w-full text-sm border-collapse">
                  <thead>
                    <tr className="border-b border-[#E5E9F0] text-left text-xs text-[#64748B]">
                      <th className="py-2 font-medium">Élément</th>
                      <th className="py-2 font-medium text-right">Montant</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F1F5F9]">
                    <tr>
                      <td className="py-2.5 text-[#334155]">Commande</td>
                      <td className="py-2.5 text-right font-mono font-medium text-[#0F172A] tabular-nums">
                        {formatUsd(amount)}
                      </td>
                    </tr>
                    <tr>
                      <td className="py-2.5 text-[#334155]">
                        Frais hypothétiques ({feeRate.toFixed(1).replace('.', ',')} %)
                      </td>
                      <td className="py-2.5 text-right font-mono font-medium text-[#B45309] tabular-nums">
                        {formatUsd(feeAmount)}
                      </td>
                    </tr>
                    <tr className="font-semibold">
                      <td className="py-2.5 text-[#0F172A]">Versement net au commerçant</td>
                      <td className="py-2.5 text-right font-mono text-[#047857] tabular-nums">
                        {formatUsd(netAmount)}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            <p className="mt-4 pt-3 border-t border-[#E5E9F0] text-xs text-[#64748B]">
              Exemple purement illustratif : les frais réels dépendent du contrat avec le prestataire et des banques.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
};
