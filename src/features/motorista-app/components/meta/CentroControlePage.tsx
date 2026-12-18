import { useEffect, useRef } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowRight, Clock, Radio, RefreshCw, Target, Zap } from 'lucide-react';
import { cn } from '@/shared/lib/utils';
import { Secao, Pill, SkeletonPortal, ErroPortal } from '../ui';
import { SegmentedTabs, ZeVoltDica } from '../ZeVoltGuia';
import { CopilotoCard } from './CopilotoCard';
import { FechamentoDiaCard } from './FechamentoDiaCard';
import { GanhosGastosHojeCard } from './GanhosGastosHojeCard';
import { ProjecaoGanhosCard } from './ProjecaoGanhosCard';
import { TresNumerosCard } from './TresNumerosCard';
import { SemanaCard } from './SemanaCard';
import { CalendarioMeta } from './CalendarioMeta';
import { useMinhaMeta } from '../../hooks/useMinhaMeta';
import { useLocalizacaoApp } from '../../lib/localizacaoContext';
import { formatBRL } from '../../lib/metas';

type AbaCopiloto = 'corrida' | 'turno' | 'resumo';

const ABAS_COPILOTO: readonly { id: AbaCopiloto; label: string }[] = [
  { id: 'corrida', label: 'Corrida agora' },
  { id: 'turno', label: 'Meu turno' },
  { id: 'resumo', label: 'Resumo' },
];

function parseAbaCopiloto(raw: string | null): AbaCopiloto {
  if (raw === 'turno') return 'turno';
  if (raw === 'resumo' || raw === 'desempenho') return 'resumo';
  return 'corrida';
}

export function CentroControlePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const aba = parseAbaCopiloto(searchParams.get('aba'));
  const loc = useLocalizacaoApp();
  const {
    carregando,
    erro,
    derivado,
    mGanho,
    mRecargaCriar,
    mCorridaRegistrar,
    mConfigCopiloto,
    recarregar,
  } = useMinhaMeta();
  const topoRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!carregando && topoRef.current) topoRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [carregando]);

  const trocarAba = (nova: AbaCopiloto) => {
    const next = new URLSearchParams(searchParams);
    next.set('aba', nova);
    setSearchParams(next, { replace: true });
  };

  if (carregando) return <SkeletonPortal />;
  if (erro || !derivado) return <ErroPortal onRetry={recarregar} />;

  if (derivado.indisponivel) {
    return (
      <Secao>
        <p className="text-sm font-semibold text-neutral-800 dark:text-neutral-100">
          Esta área ainda não foi liberada neste ambiente.
        </p>
        <p className="mt-1 text-[13px] text-neutral-500">
          As tabelas de operação do motorista ainda não existem no banco de dados. Sua conexão está normal e nenhum dado seu foi perdido.
        </p>
      </Secao>
    );
  }

  const d = derivado;
  const hojeIso = new Date().toISOString().slice(0, 10);
  const mesLabel = new Date().toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });
  const horasHoje = d.ganhoHoje?.horas ?? null;
  const rsHoraHoje =
    d.faturamentoHoje != null && d.faturamentoHoje > 0 && horasHoje != null && horasHoje > 0
      ? d.faturamentoHoje / horasHoje
      : null;
  const rsHoraPadrao = rsHoraHoje ?? d.realHora14?.valor ?? d.meta.rendaHora ?? 42;
  const pctMetaHoje = Math.max(0, Math.min(100, d.progressoLiquidoHoje));
  const gpsAtivo = loc.estadoConsentimento === 'COMPARTILHADA';

  const extrasSemana: Record<string, { km: number | null; rph: number | null }> = {};
  for (const g of d.ganhos60) {
    extrasSemana[g.data] = {
      km: g.km_fim != null && g.km_inicio != null ? Math.max(0, Math.round((g.km_fim - g.km_inicio) * 10) / 10) : null,
      rph: g.horas != null && g.horas > 0 && g.valor > 0 ? Math.round((g.valor / g.horas) * 100) / 100 : null,
    };
  }

  const dicaZeVolt =
    aba === 'corrida'
      ? 'Digite valor, km e minutos da corrida para o semáforo te mostrar na hora se compensa para a sua meta.'
      : aba === 'turno'
        ? rsHoraHoje != null
          ? `Hoje você está rodando a ${formatBRL(rsHoraHoje)}/hora. Use a projeção abaixo para decidir se vale esticar ou encerrar o turno.`
          : 'Lance quanto você já fez e quantas horas trabalhou hoje para ver sua projeção em tempo real.'
        : 'Acompanhe o acumulado do mês, os últimos 7 dias e toque em qualquer data do calendário para ajustar.';

  return (
    <div ref={topoRef} className="space-y-4 pb-4">
      <header className="space-y-3">
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wide text-[#5B7290]">Copiloto · {mesLabel}</p>
            <h1 className="text-xl font-extrabold text-[#0F1D33] dark:text-white">Seu Copiloto na rua</h1>
          </div>
          <Link
            to="/motorista/meta"
            className="inline-flex items-center gap-1 rounded-xl border border-[#CFE3FF] bg-[#EAF3FF] px-3 py-1.5 text-xs font-bold text-brand-700 transition-colors hover:bg-[#DCEBFF]"
          >
            <Target className="h-3.5 w-3.5" aria-hidden />
            Meta
            <ArrowRight className="h-3.5 w-3.5" aria-hidden />
          </Link>
        </div>

        <SegmentedTabs
          opcoes={ABAS_COPILOTO}
          valor={aba}
          onChange={trocarAba}
          ariaLabel="Visões do Copiloto"
        />
      </header>

      <ZeVoltDica
        titulo="Zé Volt · Copiloto"
        mensagem={dicaZeVolt}
        tom={d.statusLiquidoHoje === 'atingida' || d.statusLiquidoHoje === 'superada' ? 'verde' : 'azul'}
      />

      {/* ===== ABA 1: CORRIDA AGORA (foco 100% limpo no semáforo de corridas) ===== */}
      {aba === 'corrida' && (
        <div className="space-y-4">
          {!d.copilotoIndisponivel ? (
            <CopilotoCard
              corridasHoje={d.corridasHoje}
              qtdCorridasHoje={d.qtdCorridasHoje}
              somaValorCorridasHoje={d.somaValorCorridasHoje}
              divergenciaCorridasValor={d.divergenciaCorridasValor}
              divergenciaCorridasQtd={d.divergenciaCorridasQtd}
              configCopiloto={d.configCopiloto}
              copilotoConfigurado={d.copilotoConfigurado}
              copilotoAtivo={d.copilotoAtivo}
              hojeCockpit={d.hojeCockpit}
              mediaHistoricaRph={d.realHora14?.valor ?? null}
              custoPorKmRegistrado={d.janelas[30].custoPorKmRegistrado}
              rsPorKwhRegistrado={d.recargasResumo30.rsPorKwh}
              consumoFichaKwh100km={d.consumoFicha}
              salvando={mCorridaRegistrar.isPending}
              onRegistrar={(c) => mCorridaRegistrar.mutate({ data: hojeIso, ...c })}
              onSalvarConfig={(patch) => mConfigCopiloto.mutate(patch)}
              salvandoConfig={mConfigCopiloto.isPending}
            />
          ) : (
            <Secao titulo="Semáforo de corridas">
              <p className="text-xs text-[#5B7290]">
                O registro individual de corridas ainda não está liberado neste ambiente. Use a aba “Meu turno” para lançar seus ganhos e projetar suas horas.
              </p>
            </Secao>
          )}
        </div>
      )}

      {/* ===== ABA 2: MEU TURNO (enxuto: resumo do dia + lançar + projeção de horas) ===== */}
      {aba === 'turno' && (
        <div className="space-y-4">
          {/* Card único e limpo do Turno de Hoje (padrão claro/escuro do sistema) */}
          <section className="rounded-3xl border border-[#C5DFFF] bg-gradient-to-br from-white via-[#F4F9FF] to-[#E3F0FF] p-4 text-[#0F1D33] shadow-[0_8px_24px_rgba(27,111,219,0.09)] dark:border-sky-400/30 dark:from-[#061328] dark:via-[#0B2246] dark:to-[#134B9A] dark:text-white dark:shadow-[0_12px_28px_rgba(6,24,58,0.35)]">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-brand-700 dark:text-cyan-200">
                <Clock className="h-3.5 w-3.5 text-brand-600 dark:text-[#00D4FF]" aria-hidden />
                Resumo do turno de hoje
              </span>
              <Pill tom={d.statusLiquidoHoje === 'atingida' || d.statusLiquidoHoje === 'superada' ? 'verde' : 'azul'}>
                {pctMetaHoje}% da meta
              </Pill>
            </div>

            <div className="mt-3 grid grid-cols-3 gap-2 text-center">
              <div className="rounded-2xl border border-[#CFE3FF] bg-white/85 p-2.5 dark:border-white/12 dark:bg-[#040C1C]/55">
                <p className="text-[10px] font-semibold uppercase text-[#5B7290] dark:text-sky-200/80">Faturado</p>
                <p className="mt-0.5 text-base font-black tabular-nums text-[#0F1D33] dark:text-white">
                  {d.faturamentoHoje != null ? formatBRL(d.faturamentoHoje) : 'R$ 0'}
                </p>
              </div>
              <div className="rounded-2xl border border-[#CFE3FF] bg-white/85 p-2.5 dark:border-white/12 dark:bg-[#040C1C]/55">
                <p className="text-[10px] font-semibold uppercase text-[#5B7290] dark:text-sky-200/80">Trabalhou</p>
                <p className="mt-0.5 text-base font-black tabular-nums text-brand-600 dark:text-[#00E5FF]">
                  {horasHoje != null && horasHoje > 0 ? `${String(horasHoje).replace('.', ',')}h` : '—'}
                </p>
              </div>
              <div className="rounded-2xl border border-[#CFE3FF] bg-white/85 p-2.5 dark:border-white/12 dark:bg-[#040C1C]/55">
                <p className="text-[10px] font-semibold uppercase text-[#5B7290] dark:text-sky-200/80">Ritmo</p>
                <p className="mt-0.5 text-base font-black tabular-nums text-emerald-700 dark:text-emerald-300">
                  {rsHoraHoje != null ? `${formatBRL(rsHoraHoje)}/h` : '—'}
                </p>
              </div>
            </div>

            <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-[#DCEBFF] dark:bg-white/15">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#2389FF] to-[#00D4FF]"
                style={{ width: `${pctMetaHoje}%` }}
              />
            </div>

            <div className="mt-2 flex items-center justify-between text-[11px] text-[#4A6282] dark:text-sky-100/90">
              <span>
                Líquido: <strong className="tabular-nums text-[#0F1D33] dark:text-white">{d.liquidoHoje != null ? formatBRL(d.liquidoHoje) : 'R$ 0,00'}</strong>
                {d.gastosHoje > 0 ? ` (recargas ${formatBRL(d.gastosHoje)})` : ''}
              </span>
              <span className="tabular-nums font-bold text-brand-700 dark:text-cyan-200">
                Meta: {formatBRL(d.metaLiquidaHoje)}
              </span>
            </div>
          </section>

          {/* Lançamento rápido de ganho + horas e recarga */}
          <GanhosGastosHojeCard
            faturamentoHoje={d.faturamentoHoje}
            ganhoHoje={d.ganhoHoje}
            gastosHoje={d.gastosHoje}
            recargasHoje={d.recargasDeHoje}
            salvandoGanho={mGanho.isPending}
            salvandoRecarga={mRecargaCriar.isPending}
            onRegistrarGanho={({ valor, horas, apps }) =>
              mGanho.mutate({
                data: hojeIso,
                valor,
                apps,
                horas: horas !== undefined ? horas : (d.ganhoHoje?.horas ?? null),
                km_inicio: d.ganhoHoje?.km_inicio ?? null,
                km_fim: d.ganhoHoje?.km_fim ?? null,
                corridas: d.ganhoHoje?.corridas ?? null,
                observacao: d.ganhoHoje?.observacao ?? null,
              })
            }
            onRegistrarRecarga={({ custo }) =>
              mRecargaCriar.mutate({ data: hojeIso, custo, kwh: null, pct_inicial: null, pct_final: null, local: null })
            }
          />

          {/* Fechamento do dia: quanto ganhou × quanto faltou/passou da meta */}
          <FechamentoDiaCard
            ganhoHoje={d.ganhoHoje}
            faturamentoHoje={d.faturamentoHoje}
            gastosHoje={d.gastosHoje}
            metaLiquidaHoje={d.metaLiquidaHoje}
            salvando={mGanho.isPending}
            onEncerrarDia={(dados) => mGanho.mutate({ data: hojeIso, ...dados })}
          />

          {/* Projeção rápida baseada no ritmo real */}
          <ProjecaoGanhosCard
            compacto
            ganhoReferencia={d.faturamentoHoje}
            horasReferencia={horasHoje}
            rsHoraPadrao={rsHoraPadrao}
            metaDiaria={d.meta.metaDiaria}
            custoMensalTotal={d.totais.total}
            diasMesConfig={d.meta.diasTrabalho}
            salvando={mGanho.isPending}
            onSalvarHoje={({ valor, horas }) =>
              mGanho.mutate({
                data: hojeIso,
                valor,
                horas,
                apps: d.ganhoHoje?.apps ?? null,
                km_inicio: d.ganhoHoje?.km_inicio ?? null,
                km_fim: d.ganhoHoje?.km_fim ?? null,
                corridas: d.ganhoHoje?.corridas ?? null,
                observacao: d.ganhoHoje?.observacao ?? null,
              })
            }
          />

          {/* Barra enxuta de GPS 24h (1 linha, sem card gigante) */}
          {loc.contratoId && (
            <div className="rv-card-surface flex items-center justify-between gap-3 rounded-2xl border border-[#DFECFF] bg-white px-3.5 py-3">
              <div className="flex min-w-0 items-center gap-2.5">
                <span
                  className={cn(
                    'inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl',
                    gpsAtivo ? 'bg-emerald-50 text-emerald-600' : 'bg-[#EAF3FF] text-brand-600',
                  )}
                >
                  <Radio className="h-4 w-4" aria-hidden />
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-[#0F1D33]">
                    {gpsAtivo ? 'GPS de apoio ativo' : 'GPS de apoio pausado'}
                  </p>
                  <p className="truncate text-[11px] text-[#5B7290]">
                    {gpsAtivo ? 'Conectado à central RodaVolt' : 'Ative quando sair para rodar'}
                  </p>
                </div>
              </div>
              {gpsAtivo ? (
                <div className="flex shrink-0 items-center gap-1.5">
                  <button
                    type="button"
                    onClick={loc.atualizarAgora}
                    className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#CFE3FF] px-2.5 text-[11px] font-bold text-brand-700"
                  >
                    <RefreshCw className={cn('h-3 w-3', loc.carregando && 'animate-spin')} />
                  </button>
                  <button
                    type="button"
                    onClick={loc.desativar}
                    className="h-8 rounded-lg px-2 text-[11px] font-semibold text-[#5B7290] hover:text-red-500"
                  >
                    Pausar
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={loc.ativar}
                  disabled={!loc.suportado || loc.carregando}
                  className="inline-flex h-8 shrink-0 items-center gap-1 rounded-lg bg-brand-600 px-3 text-[11px] font-bold text-white"
                >
                  <Zap className="h-3 w-3" />
                  Ativar
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {/* ===== ABA 3: RESUMO (mês, últimos 7 dias e calendário — limpo e direto) ===== */}
      {aba === 'resumo' && (
        <div className="space-y-4">
          <TresNumerosCard meta={d.meta.metaMensal} real={d.progresso.realizado} projecoes={d.projecoes} />

          <SemanaCard semana={d.semana} extras={extrasSemana} />

          <CalendarioMeta
            dias={d.calendario}
            onLancar={(dados) =>
              mGanho.mutate({
                data: `${new Date().toISOString().slice(0, 7)}-${String(dados.dia).padStart(2, '0')}`,
                valor: dados.valor,
                horas: dados.horas,
                km_inicio: null,
                km_fim: null,
                corridas: null,
                apps: null,
                observacao: null,
              })
            }
            salvando={mGanho.isPending}
          />
        </div>
      )}
    </div>
  );
}
