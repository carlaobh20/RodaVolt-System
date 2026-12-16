import { useState } from 'react';
import { Landmark, Maximize2, Presentation, SlidersHorizontal } from 'lucide-react';
import { Button } from '@/shared/components/ui/button';
import { SimuladorCapitalTerceiros } from '@/features/estrategia/components/SimuladorCapitalTerceiros';
import { ApresentacaoInvestidorSlides } from '../components/ApresentacaoInvestidorSlides';

type AbaInvestidor = 'apresentacao' | 'simulador';

export function PainelInvestidorPage() {
  const [aba, setAba] = useState<AbaInvestidor>('apresentacao');
  const [telaCheia, setTelaCheia] = useState(false);

  return (
    <div className="space-y-6">
      {/* Cabeçalho do Painel Investidor */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-emerald-700 dark:text-emerald-300">
            <Landmark className="h-3.5 w-3.5" />
            RodaVolt Capital · Captação &amp; Gestão de Frota de Terceiros
          </p>
          <h1 className="mt-0.5 text-2xl font-extrabold tracking-tight text-[#0F1D33]">
            Painel do Investidor
          </h1>
          <p className="mt-0.5 text-sm text-[#5B7290]">
            Apresente a tese em slides prontos na frente do investidor ou abra o simulador completo (Assinatura,
            Aluguel Tradicional, Taxa ADM e escala da gestora).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl border border-[#DCEBFF] bg-[#F6FAFF] p-1 dark:border-sky-400/25 dark:bg-[#071327]">
            <button
              type="button"
              onClick={() => setAba('apresentacao')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-bold transition ${
                aba === 'apresentacao'
                  ? 'bg-brand-600 text-white shadow-sm'
                  : 'text-[#526680] hover:text-[#0F1D33] dark:text-sky-200/80 dark:hover:text-white'
              }`}
            >
              <Presentation className="h-3.5 w-3.5" />
              Apresentação (7 Slides)
            </button>
            <button
              type="button"
              onClick={() => {
                setTelaCheia(false);
                setAba('simulador');
              }}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-bold transition ${
                aba === 'simulador'
                  ? 'bg-brand-600 text-white shadow-sm'
                  : 'text-[#526680] hover:text-[#0F1D33] dark:text-sky-200/80 dark:hover:text-white'
              }`}
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              Simulador Completo
            </button>
          </div>

          {aba === 'apresentacao' && (
            <Button type="button" size="sm" onClick={() => setTelaCheia(true)}>
              <Maximize2 className="h-3.5 w-3.5" />
              Apresentar em Tela Cheia
            </Button>
          )}
        </div>
      </div>

      {/* Conteúdo da Aba Selecionada (re-monta ao alternar para sincronizar premissas do localStorage) */}
      {aba === 'apresentacao' ? (
        <ApresentacaoInvestidorSlides
          key="slides-investidor"
          telaCheia={telaCheia}
          onToggleTelaCheia={() => setTelaCheia((v) => !v)}
          onAbrirSimulador={() => {
            setTelaCheia(false);
            setAba('simulador');
          }}
        />
      ) : (
        <SimuladorCapitalTerceiros key="simulador-investidor" />
      )}
    </div>
  );
}
