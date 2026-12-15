import { useEffect, useRef } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { Secao, Linha, Pill, SkeletonPortal, ErroPortal } from '../ui';
import { SegmentedTabs, ZeVoltDica } from '../ZeVoltGuia';
import { ChecklistHojeCard } from './ChecklistHojeCard';
import { RotinaDoDiaCard } from './RotinaDoDiaCard';
import { CopilotoCard } from './CopilotoCard';
import { CopilotoInteligenteCard } from './CopilotoInteligenteCard';
import { AssistenteContextualCard } from './AssistenteContextualCard';
import { HistoricoCorridasCard, PadraoHorarioDiaCard, QualidadeBaseCopilotoCard } from './CopilotoHistoricoCard';
import { FechamentoCard } from './FechamentoCard';
import { HeroHoje } from './HeroHoje';
import { PlanoDeHoje } from './PlanoDeHoje';
import { MeuDiaCard } from './MeuDiaCard';
import { TresNumerosCard } from './TresNumerosCard';
import { RitmoMesCard } from './RitmoMesCard';
import { SemanaCard } from './SemanaCard';
import { CarroCard } from './CarroCard';
import { RecargasCard } from './RecargasCard';
import { InconsistenciasCard } from './InconsistenciasCard';
import { HistoricoOperacionalCard } from './HistoricoOperacionalCard';
import { LocalizacaoOperacionalCard } from './LocalizacaoOperacionalCard';
import { OperacaoRealCard } from './OperacaoRealCard';
import { SimuladorESe } from './SimuladorESe';
import { CalendarioMeta } from './CalendarioMeta';
import { useMinhaMeta } from '../../hooks/useMinhaMeta';
import {
  checklistDoDia,
  formatBRL,
  saudeRegistroHoje,
  statusDoMes,
  STATUS_MES_LABEL,
} from '../../lib/metas';

type AbaCopiloto = 'corrida' | 'turno' | 'desempenho';

const ABAS_COPILOTO: readonly { id: AbaCopiloto; label: string }[] = [
  { id: 'corrida', label: 'Corrida agora' },
  { id: 'turno', label: 'Meu turno' },
  { id: 'desempenho', label: 'Desempenho' },
];

function parseAbaCopiloto(raw: string | null): AbaCopiloto {
  if (raw === 'turno' || raw === 'desempenho') return raw;
  return 'corrida';
}

export function CentroControlePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const aba = parseAbaCopiloto(searchParams.get('aba'));
  const {
    carregando,
    erro,
    derivado,
    mGanho,
    mRecargaCriar,
    mRecargaRemover,
    mDespesaAtualizar,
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

  const temRecargaHoje = d.recargas60.some((r) => r.data === hojeIso);
  const checklist = checklistDoDia(d.resumoHoje, temRecargaHoje, d.diaEncerrado);
  const saude = saudeRegistroHoje(checklist);

  const statusMes = statusDoMes(
    d.progresso.diasComLancamento,
    d.meta.diasTrabalho ?? 26,
    d.projecoes?.peloHistorico != null || d.projecoes?.pelaPremissa != null,
  );

  const extrasSemana: Record<string, { km: number | null; rph: number | null }> = {};
  for (const g of d.ganhos60) {
    extrasSemana[g.data] = {
      km: g.km_fim != null && g.km_inicio != null ? Math.max(0, Math.round((g.km_fim - g.km_inicio) * 10) / 10) : null,
      rph: g.horas != null && g.horas > 0 && g.valor > 0 ? Math.round((g.valor / g.horas) * 100) / 100 : null,
    };
  }

  const onEncerrarDia = (dados: {
    valor: number;
    horas: number | null;
    km_inicio: number | null;
    km_fim: number | null;
    corridas: number | null;
    apps: string[] | null;
  }) => {
    mGanho.mutate({
      data: hojeIso,
      valor: dados.valor,
      horas: dados.horas,
      km_inicio: dados.km_inicio,
      km_fim: dados.km_fim,
      corridas: dados.corridas,
      apps: dados.apps,
      observacao: 'dia_encerrado',
    });
  };

  const onSalvarGanho = (dd: { valor: number; horas: number | null }) =>
    mGanho.mutate({ data: hojeIso, valor: dd.valor, horas: dd.horas });
  const onSalvarKm = (dd: { km_inicio: number | null; km_fim: number | null; corridas: number | null }) =>
    mGanho.mutate({
      data: hojeIso,
      valor: d.resumoHoje?.ganho ?? 0,
      km_inicio: dd.km_inicio,
      km_fim: dd.km_fim,
      corridas: dd.corridas,
    });
  const onEncerrarSimples = () =>
    mGanho.mutate({ data: hojeIso, valor: d.resumoHoje?.ganho ?? 0, observacao: 'dia_encerrado' });

  const dicaZeVolt =
    d.statusLiquidoHoje === 'atingida' || d.statusLiquidoHoje === 'superada'
      ? `Meta líquida de hoje garantida! Você já registrou ${d.qtdCorridasHoje} corrida(s) no Copiloto hoje — continue selecionando só as melhores.`
      : d.faltaLiquidaHoje > 0
        ? `Faltam ${formatBRL(d.faltaLiquidaHoje)} líquidos para bater sua meta hoje. Use o semáforo abaixo para validar R$/km e R$/h antes de rodar.`
        : 'Digite valor, km e tempo da corrida no semáforo para ver na hora se compensa para a sua meta.';

  return (
    <div ref={topoRef} className="mx-auto max-w-lg space-y-4 pb-6">
      {/* Cabeçalho limpo + abas organizadas */}
      <header className="space-y-3 px-0.5 pt-1">
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-wide text-[#5B7290]">Copiloto · {mesLabel}</p>
            <h1 className="text-xl font-extrabold text-[#0F1D33] dark:text-white">Seu Copiloto na rua</h1>
          </div>
          <Link
            to="/motorista/meta?aba=hoje"
            className="inline-flex items-center gap-1 rounded-xl border border-[#CFE3FF] bg-white px-2.5 py-1.5 text-xs font-bold text-brand-600 transition hover:bg-[#F2F7FF]"
          >
            Meta <ArrowRight className="h-3.5 w-3.5" aria-hidden />
          </Link>
        </div>

        <div className="flex items-center gap-2">
          <Pill
            tom={
              statusMes === 'projecao_disponivel' || statusMes === 'dados_consistentes'
                ? 'verde'
                : statusMes === 'em_andamento'
                  ? 'azul'
                  : 'neutro'
            }
          >
            {STATUS_MES_LABEL[statusMes]}
          </Pill>
          <span className="text-[11px] text-[#5B7290]">{d.progresso.diasComLancamento} dia(s) lançado(s) no mês</span>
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

      {/* ===== ABA 1: CORRIDA AGORA (foco total na rua) ===== */}
      {aba === 'corrida' && (
        <div className="space-y-4">
          {!d.copilotoIndisponivel ? (
            <>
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
              <CopilotoInteligenteCard
                hojeCockpit={d.hojeCockpit}
                qtdCorridasHoje={d.qtdCorridasHoje}
                somaValorCorridasHoje={d.somaValorCorridasHoje}
              />
              <AssistenteContextualCard insights={d.assistenteInsights} />
            </>
          ) : (
            <Secao titulo="Semáforo de corridas">
              <p className="text-xs text-[#5B7290]">
                O registro individual de corridas ainda não está liberado neste ambiente. Você pode lançar seus ganhos e recargas normalmente abaixo.
              </p>
            </Secao>
          )}

          <RotinaDoDiaCard
            estado={d.estadoHoje}
            hoje={d.hojeCockpit}
            resumo={d.resumoHoje}
            revisao={d.revisaoHoje}
            horasPremissa={d.planoHoje.horasPremissa}
            horasHistorico={d.planoHoje.horasHistorico}
            salvando={mGanho.isPending || mRecargaCriar.isPending}
            onSalvarGanho={onSalvarGanho}
            onSalvarKm={onSalvarKm}
            onSalvarRecarga={(rr) => mRecargaCriar.mutate({ data: hojeIso, ...rr })}
            onEncerrar={onEncerrarSimples}
          />
        </div>
      )}

      {/* ===== ABA 2: MEU TURNO (meta do dia, recargas, checklist e GPS) ===== */}
      {aba === 'turno' && (
        <div className="space-y-4">
          <HeroHoje
            hoje={d.hojeCockpit}
            mesLabel={mesLabel}
            rendaHora={d.meta.rendaHora}
            onEncerrarDia={onEncerrarDia}
            salvando={mGanho.isPending}
          />

          <PlanoDeHoje
            hoje={d.hojeCockpit}
            ritmo={d.ritmo}
            horasPremissa={d.planoHoje.horasPremissa}
            horasHistorico={d.planoHoje.horasHistorico}
            historicoHora={d.realHora14?.valor ?? null}
            premissaHora={d.meta.rendaHora}
            rsHoraHoje={d.planoHoje.rsHoraHoje}
            custoHoraRealMes={d.custoHoraRealMes}
            pararAgora={d.planoHoje.pararAgora}
            simulacoes={d.planoHoje.simulacoes}
            amanha={d.planoHoje.amanha}
            horasRestantesMesDia={d.planoHoje.horasRestantesMesDia}
            porHorarioCorridas={d.porHorarioCorridas}
          />

          {d.resumoHoje && (
            <MeuDiaCard
              resumo={d.resumoHoje}
              janelas={{ 7: d.janelas[7], 14: d.janelas[14], 30: d.janelas[30] }}
              comparacaoOdometro={d.comparacaoOdometro}
            />
          )}

          <RecargasCard
            recargas={d.recargas60.filter((r) => {
              const t = new Date(`${r.data}T12:00:00`).getTime();
              return t >= new Date(`${hojeIso}T12:00:00`).getTime() - 29 * 86_400_000;
            })}
            custoRegistrado30={d.custoOperacionalRegistrado30}
            divergencia={d.divergenciaRecarga}
            onCriar={(r) => mRecargaCriar.mutate(r)}
            onRemover={(id) => mRecargaRemover.mutate(id)}
            onPausarRecorrencia={(despesaId) => mDespesaAtualizar.mutate({ id: despesaId, patch: { ativa: false } })}
            salvando={mRecargaCriar.isPending}
          />

          <ChecklistHojeCard checklist={checklist} saude={saude} />
          <LocalizacaoOperacionalCard contratoId={d.contratoAtivo?.id ?? null} />
        </div>
      )}

      {/* ===== ABA 3: DESEMPENHO (mês, padrões, custos, histórico e simulador) ===== */}
      {aba === 'desempenho' && (
        <div className="space-y-4">
          <TresNumerosCard meta={d.meta.metaMensal} real={d.progresso.realizado} projecoes={d.projecoes} />

          <RitmoMesCard
            ritmo={d.ritmo}
            bancoMeta={d.bancoMeta}
            bancoHoras={d.bancoHoras}
            projecao={d.projecao}
            projecoes={d.projecoes}
            recuperacao={d.recuperacao}
          />

          <SemanaCard semana={d.semana} extras={extrasSemana} />

          {!d.copilotoIndisponivel && (
            <>
              <HistoricoCorridasCard historicoPeriodos={d.historicoPeriodos} />
              <PadraoHorarioDiaCard
                porHorarioCorridas={d.porHorarioCorridas}
                porDiaSemanaCorridas={d.porDiaSemanaCorridas}
              />
              <QualidadeBaseCopilotoCard qualidadeBaseCorridas={d.qualidadeBaseCorridas} />
            </>
          )}

          <OperacaoRealCard
            realHora={d.realHora14}
            realDia={d.realDia14}
            metaDiaria={d.meta.metaDiaria}
            premissaHora={d.meta.rendaHora}
            eficiencia={d.eficiencia}
            custoDia={d.custoDia}
            custoHoraRealMes={d.custoHoraRealMes}
            janelas={d.janelas}
            tendencia7={d.tendencia7}
            confianca={d.confianca}
            qualidade={d.qualidadeOp}
            evolucao={d.evolucao}
            recargasResumo={d.recargasResumo30}
            energia={d.energia30}
            equilibrio={d.equilibrio}
            melhoresDias={d.melhoresDias}
            ganhosJanela={d.ganhos14}
            onUsarComoPremissa={() => {
              /* escolha explícita — não automática */
            }}
            salvandoPremissa={false}
          />

          {(d.resumoHoje || d.custoOperacionalRegistrado30 > 0) && (
            <Secao titulo="Custo da operação">
              <div className="grid grid-cols-3 gap-1.5 text-center">
                <div className="rounded-xl bg-neutral-50 p-2 dark:bg-white/5">
                  <p className="text-[9px] uppercase tracking-wide text-neutral-400">FIXO · IMPORTADO</p>
                  <p className="text-[13px] font-bold text-neutral-900 dark:text-white">
                    {d.contratoAtivo ? `${formatBRL(d.aluguelCarroMensal)}/mês` : 'NÃO INFORMADO'}
                  </p>
                  <p className="text-[8px] text-neutral-400">aluguel do contrato</p>
                </div>
                <div className="rounded-xl bg-neutral-50 p-2 dark:bg-white/5">
                  <p className="text-[9px] uppercase tracking-wide text-neutral-400">OPERACIONAL · REGISTRADO</p>
                  <p className="text-[13px] font-bold text-neutral-900 dark:text-white">
                    {formatBRL(d.custoOperacionalRegistrado30)}
                  </p>
                  <p className="text-[8px] text-neutral-400">recargas 30d</p>
                </div>
                <div className="rounded-xl bg-neutral-50 p-2 dark:bg-white/5">
                  <p className="text-[9px] uppercase tracking-wide text-neutral-400">ENERGÉTICO · ESTIMADO</p>
                  <p className="text-[13px] font-bold text-neutral-900 dark:text-white">
                    {d.custoEnergeticoEstimado30 != null ? `≈ ${formatBRL(d.custoEnergeticoEstimado30)}` : 'NÃO INFORMADO'}
                  </p>
                  <p className="text-[8px] text-neutral-400">ficha × km × R$/kWh</p>
                </div>
              </div>
              {d.resumoHoje && (
                <div className="mt-2">
                  <Linha label="Custo operacional de hoje" value={formatBRL(d.resumoHoje.custoRecargasDia)} />
                  {d.resumoHoje.custoPorKm != null && (
                    <Linha label="Custo/km hoje" value={`${formatBRL(d.resumoHoje.custoPorKm)}/km`} />
                  )}
                  {d.custoDiaCarro != null && <Linha label="Custo estimado/dia" value={formatBRL(d.custoDiaCarro)} />}
                </div>
              )}
              <p className="mt-1 text-[9px] text-neutral-400">
                Categorias separadas: fixo (contrato), operacional (registrado), energético (estimado). Nunca somadas entre si.
              </p>
            </Secao>
          )}

          <CarroCard
            totalCarro={d.totais.carro}
            totalGeral={d.totais.total}
            aluguelContrato={
              d.contratoAtivo
                ? {
                    valorMensal: d.aluguelCarroMensal,
                    origem: typeof d.contratoAtivo.veiculo?.modelo === 'string' ? d.contratoAtivo.veiculo.modelo : 'Contrato ativo',
                  }
                : null
            }
            porCategoria={d.carroPorCategoria}
            custoVida={d.custoVida}
            custoOperacao={d.custoOperacao}
            custoDiaCarro={d.custoDiaCarro}
            custoHoraCarro={d.custoHoraCarro}
            horasCarroHoje={d.planoHoje.horasPremissa != null ? d.horasCarroHoje : null}
            custoOperacionalRegistrado30={d.custoOperacionalRegistrado30}
            custoEnergeticoEstimado30={d.custoEnergeticoEstimado30}
            custoPorKmRegistrado={d.janelas[30].custoPorKmRegistrado}
          />

          <InconsistenciasCard itens={d.inconsistencias} />

          <FechamentoCard fechamento={d.fechamentoSemana} evolucao={d.evolucao[7]} periodo="semana" />
          <FechamentoCard
            fechamento={d.fechamentoMes}
            evolucao={d.evolucao[30]}
            periodo="mes"
            metaMensal={d.meta.metaMensal}
            realizadoMes={d.progresso.realizado}
          />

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

          <HistoricoOperacionalCard dias={d.diarioDias} hojeIso={hojeIso} />

          <SimuladorESe
            base={{ custoTotal: d.totais.total, diasTrabalho: d.meta.diasTrabalho ?? 26, rendaHora: d.meta.rendaHora }}
            cenarios={d.cenarios}
            mediaRegistrada={d.realHora14?.valor ?? null}
            faltaMeta={d.faltaMeta}
            custoVariavelHora={d.custoVariavelHora30}
          />
        </div>
      )}

      <p className="pb-2 text-center text-[10px] text-neutral-400">
        Copiloto operacional RodaVolt · todos os números têm origem declarada (registrado, importado, premissa ou estimativa).
      </p>
    </div>
  );
}
