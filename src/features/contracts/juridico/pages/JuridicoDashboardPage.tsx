import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  ChevronDown,
  FilePlus2,
  FileSignature,
  FileStack,
  FileText,
  Gavel,
  Plus,
  Scale,
  ShieldCheck,
  Timer,
} from 'lucide-react';
import { KpiCard } from '@/shared/components/ui/kpi-card';
import { Button, buttonVariants } from '@/shared/components/ui/button';
import { EmptyState } from '@/shared/components/ui/empty-state';
import { formatDataSimples } from '@/shared/lib/format';
import { cn } from '@/shared/lib/utils';
import { ContratosNavBar } from '../../components/ContratosNavBar';
import { usePanoramaJuridico, type PendenciaJuridica } from '../hooks';
import { GovernancaDashboardSections } from '../components/GovernancaDashboardSections';

// Dashboard Jurídico (regras 2 e 3): TODOS os números derivam do banco (usePanoramaJuridico —
// contratos + versões + assinaturas + aditivos em lote); nada inventado. A fila "Precisa de
// atenção" ordena por prioridade e cada item leva direto pro contrato.

const COR_FILA: Record<PendenciaJuridica['cor'], string> = {
  vermelho: 'bg-red-500',
  laranja: 'bg-orange-500',
  amarelo: 'bg-amber-400',
  azul: 'bg-blue-500',
};

export function JuridicoDashboardPage() {
  const { panorama, isLoading, isError } = usePanoramaJuridico();
  const [verTodosIndicadores, setVerTodosIndicadores] = useState(false);

  if (isLoading) return <div className="mx-auto max-w-7xl p-8 text-sm text-[#5B7290]">Carregando o panorama jurídico…</div>;
  if (isError) return <div className="mx-auto max-w-7xl p-8 text-sm text-red-600">Não foi possível carregar o panorama. Recarregue a página.</div>;

  const { cards, fila, vencimentos } = panorama;

  return (
    <div className="mx-auto max-w-7xl space-y-6 p-4 sm:p-6 lg:p-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold tracking-tight text-[#0F1D33]">
            <Scale className="h-6 w-6 text-brand-600" /> Painel Jurídico
          </h1>
          <p className="mt-1 text-sm text-[#5B7290]">
            Ciclo documental dos contratos: minutas, versões, assinaturas, aditivos e revisões.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link to="/juridico/politicas" className={buttonVariants({ variant: 'outline', size: 'sm' })}>
            Políticas
          </Link>
          <Link to="/juridico/parametros" className={buttonVariants({ variant: 'outline', size: 'sm' })}>
            Parâmetros
          </Link>
          <Link to="/juridico/contratos/novo" className={buttonVariants({})}>
            <Plus className="h-4 w-4" /> Novo contrato jurídico
          </Link>
        </div>
      </div>

      <ContratosNavBar />

      <div className="space-y-3">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <KpiCard icon={CheckCircle2} label="Contratos ativos" value={String(cards.ativos)} hint={`${cards.assinados} assinado(s)`} />
          <KpiCard icon={FileSignature} label="Aguardando assinatura" value={String(cards.aguardandoAssinatura)} hint={`${cards.rascunhos} rascunho(s)`} />
          <KpiCard icon={CalendarClock} label="Vencendo (30d)" value={String(cards.vencendo)} hint={`${cards.vencidos} vencido(s)`} />
          <KpiCard icon={AlertTriangle} label="Pendências jurídicas" value={String(cards.pendencias + cards.revisoesJuridicasPendentes)} hint={`${cards.aditivosPendentes} aditivo(s) pendente(s)`} />
        </div>

        <div className="flex justify-end">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setVerTodosIndicadores((prev) => !prev)}
          >
            {verTodosIndicadores ? 'Ocultar detalhamento' : 'Ver todos os indicadores jurídicos'}
            <ChevronDown className={cn('h-3.5 w-3.5 transition-transform', verTodosIndicadores && 'rotate-180')} />
          </Button>
        </div>

        {verTodosIndicadores && (
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
            <KpiCard icon={FilePlus2} label="Rascunhos" value={String(cards.rascunhos)} hint="versão em elaboração" />
            <KpiCard icon={FileText} label="Em revisão" value={String(cards.emRevisao)} />
            <KpiCard icon={CheckCircle2} label="Assinados/Vigentes" value={String(cards.assinados)} />
            <KpiCard icon={Timer} label="Vencidos" value={String(cards.vencidos)} />
            <KpiCard icon={FileStack} label="Aditivos pendentes" value={String(cards.aditivosPendentes)} />
            <KpiCard icon={Scale} label="Rescisões" value={String(cards.rescisoes)} hint="aditivos de rescisão" />
            <KpiCard icon={ShieldCheck} label="Seguros vencendo" value={String(cards.segurosVencendo)} />
            <KpiCard icon={FileSignature} label="Assinaturas expirando" value={String(cards.assinaturasExpirando)} />
            <KpiCard icon={Gavel} label="Revisões pendentes" value={String(cards.revisoesJuridicasPendentes)} />
          </div>
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <section className="lg:col-span-2">
          <h2 className="mb-3 text-xs font-semibold text-[#526680]">Precisa de atenção</h2>
          {fila.length === 0 ? (
            <EmptyState icon={CheckCircle2} title="Tudo em dia" description="Nenhuma pendência jurídica no momento." />
          ) : (
            <div className="space-y-2">
              {fila.map((item, i) => (
                <Link
                  key={`${item.contratoId}-${item.rotulo}-${i}`}
                  to={`/juridico/contratos/${item.contratoId}`}
                  className="flex items-center gap-3 rounded-xl border border-[#DFECFF] bg-white px-4 py-3 transition-colors hover:border-brand-300 hover:bg-[#F7FAFF]"
                >
                  <span className={cn('h-2.5 w-2.5 shrink-0 rounded-full', COR_FILA[item.cor])} />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-[#0F1D33]">{item.rotulo}</p>
                    <p className="truncate text-xs text-[#5B7290]">{item.detalhe}</p>
                  </div>
                  <span className="shrink-0 text-xs font-semibold text-brand-600">Abrir →</span>
                </Link>
              ))}
            </div>
          )}
        </section>

        <section>
          <h2 className="mb-3 text-xs font-semibold text-[#526680]">Contratos a vencer</h2>
          {vencimentos.length === 0 ? (
            <EmptyState icon={CalendarClock} title="Nada vencendo" description="Nenhum contrato ativo vence nos próximos 30 dias." />
          ) : (
            <div className="space-y-2">
              {vencimentos.map(({ contrato, diasRestantes }) => (
                <Link
                  key={contrato.id}
                  to={`/juridico/contratos/${contrato.id}`}
                  className="flex items-center justify-between gap-2 rounded-lg border border-neutral-200 px-4 py-3 transition-colors hover:bg-neutral-50 dark:border-neutral-800 dark:hover:bg-neutral-900"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-neutral-800 dark:text-neutral-200">
                      {contrato.motorista?.nome_completo ?? '—'}
                    </p>
                    <p className="text-xs text-neutral-500">
                      {contrato.veiculo?.placa} · fim {contrato.data_fim_prevista ? formatDataSimples(contrato.data_fim_prevista) : '—'}
                    </p>
                  </div>
                  <span
                    className={cn(
                      'shrink-0 rounded-full px-2 py-0.5 text-xs font-semibold',
                      diasRestantes < 0
                        ? 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300'
                        : diasRestantes <= 7
                          ? 'bg-orange-100 text-orange-700 dark:bg-orange-900/40 dark:text-orange-300'
                          : diasRestantes <= 30
                            ? 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300'
                            : 'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300',
                    )}
                  >
                    {diasRestantes < 0
                      ? `vencido há ${Math.abs(diasRestantes)}d`
                      : `${diasRestantes}d · janela ${[1, 7, 15, 30, 60, 90].find((j) => diasRestantes <= j) ?? 90}`}
                  </span>
                </Link>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Fase 8 — governança: agenda, divergências, master, órfãos, relatório */}
      <GovernancaDashboardSections />
    </div>
  );
}
