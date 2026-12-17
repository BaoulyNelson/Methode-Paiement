/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState } from 'react';
import { Header } from './components/Header';
import { HeroSection } from './components/HeroSection';
import { RealCheckoutDemo } from './components/RealCheckoutDemo';
import { ActorsSection } from './components/ActorsSection';
import { PaymentSimulator } from './components/PaymentSimulator';
import { FinancialStagesSection } from './components/FinancialStagesSection';
import { FailureScenariosSection } from './components/FailureScenariosSection';
import { PosEnterpriseSection } from './components/PosEnterpriseSection';
import { ActorId, NetworkBrand, ScenarioId } from './data/paymentData';

export default function App() {
  const [selectedActorId, setSelectedActorId] = useState<ActorId>('cardholder');
  const [network, setNetwork] = useState<NetworkBrand>('Visa');
  const [amount, setAmount] = useState<number>(500);
  const [scenarioId, setScenarioId] = useState<ScenarioId>('approved');
  const [autoPlaySignal, setAutoPlaySignal] = useState<number>(0);

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleStartSimulator = () => {
    scrollToSection('simulateur');
    setAutoPlaySignal((n) => n + 1);
  };

  const handleTestScenario = (nextScenario: ScenarioId) => {
    setScenarioId(nextScenario);
    scrollToSection('simulateur');
    // Slight delay so scenario resets cleanly before playback begins
    window.setTimeout(() => {
      setAutoPlaySignal((n) => n + 1);
    }, 120);
  };

  return (
    <div className="min-h-screen bg-[#F7F8FA] text-[#0F172A] flex flex-col">
      <Header onStartSimulator={handleStartSimulator} />

      <main className="flex-1">
        <HeroSection
          onStartSimulator={handleStartSimulator}
          onJumpToPos={() => scrollToSection('pos-enterprise')}
        />

        <RealCheckoutDemo
          network={network}
          onNetworkChange={setNetwork}
          amount={amount}
          onAmountChange={setAmount}
          onScenarioTriggered={handleTestScenario}
        />

        <ActorsSection
          selectedActorId={selectedActorId}
          onSelectActor={setSelectedActorId}
        />

        <PaymentSimulator
          network={network}
          onNetworkChange={setNetwork}
          amount={amount}
          onAmountChange={setAmount}
          scenarioId={scenarioId}
          onScenarioChange={setScenarioId}
          autoPlaySignal={autoPlaySignal}
        />

        <FinancialStagesSection
          amount={amount}
          onAmountChange={setAmount}
        />

        <FailureScenariosSection onTestScenario={handleTestScenario} />

        <PosEnterpriseSection />
      </main>

      <footer className="bg-white border-t border-[#E5E9F0] py-8">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#64748B]">
          <p>
            PayFlow Lab · Guide visuel interactif des paiements par carte & POS Enterprise
          </p>
          <div className="flex items-center gap-5">
            <a href="#acteurs" className="hover:text-[#0F172A] transition-colors">
              Acteurs
            </a>
            <a href="#simulateur" className="hover:text-[#0F172A] transition-colors">
              Simulateur
            </a>
            <a href="#etapes" className="hover:text-[#0F172A] transition-colors">
              Étapes financières
            </a>
            <a href="#pos-enterprise" className="hover:text-[#0F172A] transition-colors">
              POS Enterprise
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
