import { Link } from 'react-router-dom';
import { ArrowRight, Landmark } from 'lucide-react';
import { Tabs } from '@/shared/components/ui/tabs';
import { CapitalAllocationCenter } from '../components/CapitalAllocationCenter';
import { PoliticasForm } from '../components/PoliticasForm';
import { MasterPlanForm } from '../components/MasterPlanForm';
import { GrowthTimeline } from '../components/GrowthTimeline';
import { RoadmapAutomatico } from '../components/RoadmapAutomatico';
import { SimulacaoEmpresarial } from '../components/SimulacaoEmpresarial';
import { SimuladorAluguelVsAssinatura } from '../components/SimuladorAluguelVsAssinatura';

// Épico 3 — "Central de Decisão Empresarial" (reconstrução completa, 2026-08-09): deixou de ser
// um formulário com botão Simular — agora é um dashboard interativo, tudo recalcula em tempo
// real. Continua sendo a primeira aba (porta de entrada do módulo, antes de qualquer gráfico/KPI
// de dado real). As abas com dado real (Planejamento Mestre, Capital Allocation Center,
// Políticas) continuam existindo, só vêm depois — nada foi apagado, só reordenado. Ver relatório
// da sessão pra racional completo.
// max-w-[1680px] mx-auto: sem isso, em monitor ultrawide o conteúdo estica até a borda da tela —
// os grids de 3 colunas (premissas) e 2 colunas (gráficos) criam colunas enormes com pouco
// conteúdo dentro, rótulo bem à esquerda e campo bem à direita, parecendo "distorcido" (foi
// exatamente isso que o Carlos viu, 2026-08-09 — não era bug de overflow, era falta de teto de
// largura). Só essa página tem esse teto por enquanto — se outras telas também ficarem
// espalhadas demais em monitor largo, isso deveria subir pro layout compartilhado (AppShell),
// não ser repetido página por página.
export function CentroDeEstrategiaPage() {
  return (
    <div className="mx-auto max-w-[1680px] space-y-6 p-4 sm:p-6 lg:p-8">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#0F1D33]">Estratégia e Simulações</h1>
          <p className="mt-1 text-sm text-[#5B7290]">
            Simule o crescimento da sua frota própria, compare CDI × Aluguel × Assinatura e acompanhe os dados reais da operação.
          </p>
        </div>

        <Link
          to="/investidor"
          className="inline-flex items-center gap-2 rounded-xl border border-emerald-400/45 bg-emerald-50/80 px-3.5 py-2 text-xs font-bold text-emerald-800 transition hover:bg-emerald-100/80 dark:border-emerald-400/35 dark:bg-emerald-500/10 dark:text-emerald-300 dark:hover:bg-emerald-500/20"
        >
          <Landmark className="h-3.5 w-3.5" />
          Capital de Terceiros? Ir para Painel do Investidor
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      <Tabs
        defaultValue="simulacao"
        items={[
          { value: 'simulacao', label: 'Simulador de Frota e Caixa', content: <SimulacaoEmpresarial /> },
          { value: 'assinatura', label: 'Aluguel vs. Assinatura (CDI)', content: <SimuladorAluguelVsAssinatura /> },
          {
            value: 'operacao-real',
            label: 'Operação Real & Regras',
            content: (
              <div className="space-y-8">
                <section className="space-y-4">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-brand-600 dark:text-cyan-300">
                      1. Desempenho Real da Frota
                    </p>
                    <p className="text-xs text-[#5B7290]">
                      ROI por veículo, próximo marco e projeção baseada nos dados reais cadastrados na RodaVolt.
                    </p>
                  </div>
                  <CapitalAllocationCenter />
                  <RoadmapAutomatico />
                  <GrowthTimeline />
                </section>

                <section className="space-y-4 border-t border-[#E1EEFF] pt-6 dark:border-sky-400/15">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-brand-600 dark:text-cyan-300">
                      2. Diretrizes &amp; Regras da Empresa
                    </p>
                    <p className="text-xs text-[#5B7290]">
                      Missão, visão, frentes futuras e limites financeiros da RodaVolt.
                    </p>
                  </div>
                  <MasterPlanForm />
                  <PoliticasForm />
                </section>
              </div>
            ),
          },
        ]}
      />
    </div>
  );
}
