import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, CheckCircle2, ChevronRight, Wallet } from 'lucide-react';
import { formatMoeda, formatDataSimples } from '@/shared/lib/format';
import { cn } from '@/shared/lib/utils';
import { Secao, Pill, SkeletonPortal, ErroPortal, VazioPortal } from '@/features/motorista-app/components/ui';
import { useMinhasCobrancas } from '@/features/motorista-app/hooks/useMotoristaApp';
import {
  statusDaCobranca,
  STATUS_COBRANCA_LABEL,
  proximaCobranca,
  type StatusCobranca,
} from '@/features/motorista-app/lib/statusCobranca';
import type { MeuLancamento } from '@/features/motorista-app/api/pagamentos';

const TOM_STATUS: Record<StatusCobranca, 'verde' | 'azul' | 'vermelho' | 'neutro'> = {
  pago: 'verde',
  em_aberto: 'azul',
  vencido: 'vermelho',
  cancelado: 'neutro',
};

type Filtro = 'todos' | 'em_aberto' | 'pago' | 'vencido';
const FILTROS: { id: Filtro; label: string }[] = [
  { id: 'todos', label: 'Todos' },
  { id: 'em_aberto', label: 'Em aberto' },
  { id: 'pago', label: 'Pagos' },
  { id: 'vencido', label: 'Vencidos' },
];

function ItemCobranca({ lancamento }: { lancamento: MeuLancamento }) {
  const status = statusDaCobranca(lancamento);
  return (
    <Link
      to={`/motorista/pagamentos/${lancamento.id}`}
      className="flex items-center gap-3 py-3 transition-opacity first:pt-0 last:pb-0 hover:opacity-85"
    >
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-bold text-[#0F1D33]">{lancamento.descricao}</p>
        <p className="mt-0.5 text-xs text-[#5B7290]">Vence em {formatDataSimples(lancamento.data_prevista)}</p>
      </div>
      <div className="flex flex-col items-end gap-1">
        <span className="text-sm font-extrabold tabular-nums text-[#0F1D33]">{formatMoeda(lancamento.valor)}</span>
        <Pill tom={TOM_STATUS[status]}>{STATUS_COBRANCA_LABEL[status]}</Pill>
      </div>
      <ChevronRight className="h-4 w-4 shrink-0 text-[#7A92B0]" aria-hidden />
    </Link>
  );
}

export function MeusPagamentosPage() {
  const { data, isLoading, isError, refetch } = useMinhasCobrancas();
  const [filtro, setFiltro] = useState<Filtro>('todos');

  const cobrancas = useMemo(() => data ?? [], [data]);
  const proxima = useMemo(() => proximaCobranca(cobrancas), [cobrancas]);

  const resumo = useMemo(() => {
    let totalPago = 0;
    let qtdPagas = 0;
    let totalAberto = 0;
    let vencidas = 0;
    for (const c of cobrancas) {
      const st = statusDaCobranca(c);
      if (st === 'pago') {
        totalPago += c.valor;
        qtdPagas++;
      } else if (st === 'em_aberto' || st === 'vencido') {
        totalAberto += c.valor;
        if (st === 'vencido') vencidas++;
      }
    }
    return { totalPago, qtdPagas, totalAberto, vencidas };
  }, [cobrancas]);

  const lista = useMemo(() => {
    if (filtro === 'todos') return cobrancas;
    return cobrancas.filter((l) => statusDaCobranca(l) === filtro);
  }, [cobrancas, filtro]);

  if (isLoading) return <SkeletonPortal />;
  if (isError) return <ErroPortal onRetry={() => refetch()} />;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <h1 className="text-xl font-extrabold text-[#0F1D33] dark:text-white">Pagamentos</h1>
        <Link
          to="/motorista/contrato"
          className="text-xs font-bold text-brand-600 hover:underline dark:text-cyan-300"
        >
          Ver contrato →
        </Link>
      </div>

      {/* Hero limpo da Próxima Semanal (padrão claro/escuro do sistema) */}
      <section className="rounded-3xl border border-[#C5DFFF] bg-gradient-to-br from-white via-[#F4F9FF] to-[#E3F0FF] p-4 text-[#0F1D33] shadow-[0_8px_24px_rgba(27,111,219,0.09)] dark:border-sky-400/35 dark:from-[#061328] dark:via-[#0B2246] dark:to-[#1352A8] dark:text-white dark:shadow-[0_12px_28px_rgba(6,24,58,0.35)]">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-brand-700 dark:text-cyan-200">
            <Wallet className="h-3.5 w-3.5 text-brand-600 dark:text-[#00D4FF]" aria-hidden />
            Próxima cobrança
          </span>
          {proxima ? (
            <Pill tom={TOM_STATUS[statusDaCobranca(proxima)]}>
              {STATUS_COBRANCA_LABEL[statusDaCobranca(proxima)]}
            </Pill>
          ) : (
            <Pill tom="verde">Em dia</Pill>
          )}
        </div>

        {proxima ? (
          <Link to={`/motorista/pagamentos/${proxima.id}`} className="mt-3 flex items-end justify-between gap-3">
            <div>
              <p className="text-3xl font-black tabular-nums tracking-tight text-[#0F1D33] dark:text-white">{formatMoeda(proxima.valor)}</p>
              <p className="mt-1 inline-flex items-center gap-1.5 text-xs text-[#4A6282] dark:text-sky-100/90">
                <Calendar className="h-3.5 w-3.5 text-brand-600 dark:text-[#00D4FF]" aria-hidden />
                Vence em {formatDataSimples(proxima.data_prevista)}
              </p>
            </div>
            <span className="inline-flex h-9 items-center gap-1 rounded-xl bg-brand-600 px-3 text-xs font-extrabold text-white dark:bg-[#00D4FF] dark:text-[#041226]">
              Abrir <ChevronRight className="h-3.5 w-3.5" aria-hidden />
            </span>
          </Link>
        ) : (
          <div className="mt-3 flex items-center gap-2 text-sm font-semibold text-emerald-700 dark:text-emerald-200">
            <CheckCircle2 className="h-4.5 w-4.5 shrink-0" aria-hidden />
            Nenhuma cobrança em aberto no momento.
          </div>
        )}

        {/* Resumo compacto em 2 números */}
        <div className="mt-4 grid grid-cols-2 gap-2 rounded-2xl border border-[#CFE3FF] bg-white/85 p-2.5 dark:border-white/12 dark:bg-[#040C1C]/55">
          <div>
            <p className="text-[10px] font-bold uppercase text-[#5B7290] dark:text-sky-200/80">Total pago ({resumo.qtdPagas})</p>
            <p className="mt-0.5 text-sm font-extrabold tabular-nums text-emerald-700 dark:text-emerald-300">{formatMoeda(resumo.totalPago)}</p>
          </div>
          <div className="text-right">
            <p className="text-[10px] font-bold uppercase text-[#5B7290] dark:text-sky-200/80">Em aberto</p>
            <p className={cn('mt-0.5 text-sm font-extrabold tabular-nums', resumo.vencidas > 0 ? 'text-amber-700 dark:text-amber-300' : 'text-[#0F1D33] dark:text-white')}>
              {formatMoeda(resumo.totalAberto)}
            </p>
          </div>
        </div>
      </section>

      {/* Filtros limpos */}
      <div className="flex flex-wrap gap-1.5">
        {FILTROS.map((f) => (
          <button
            key={f.id}
            type="button"
            onClick={() => setFiltro(f.id)}
            className={cn(
              'rounded-full border px-3 py-1.5 text-xs font-bold transition-colors',
              filtro === f.id
                ? 'border-brand-600 bg-brand-600 text-white dark:border-[#00D4FF] dark:bg-[#00D4FF] dark:text-[#041226]'
                : 'border-[#CFE3FF] bg-white text-[#5B7290] hover:border-brand-300 dark:border-sky-400/20 dark:bg-[#0A1933] dark:text-sky-200',
            )}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Lista de cobranças */}
      {cobrancas.length === 0 ? (
        <VazioPortal>Nenhuma cobrança encontrada.</VazioPortal>
      ) : lista.length === 0 ? (
        <VazioPortal>Nenhuma cobrança neste filtro.</VazioPortal>
      ) : (
        <Secao titulo="Histórico de cobranças" acao={<Pill tom="neutro">{lista.length}</Pill>}>
          <div className="divide-y divide-[#EDF4FF]">
            {lista.map((l) => (
              <ItemCobranca key={l.id} lancamento={l} />
            ))}
          </div>
        </Secao>
      )}
    </div>
  );
}
