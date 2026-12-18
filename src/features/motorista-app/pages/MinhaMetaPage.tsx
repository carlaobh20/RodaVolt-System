import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Gauge, SlidersHorizontal, Target, TrendingUp } from 'lucide-react';
import { Secao, Linha, Pill, SkeletonPortal, ErroPortal } from '../components/ui';
import { SegmentedTabs, ZeVoltDica } from '../components/ZeVoltGuia';
import { DespesasGrupo } from '../components/meta/DespesasGrupo';
import { CalendarioMeta } from '../components/meta/CalendarioMeta';
import { OnboardingMeta } from '../components/meta/OnboardingMeta';
import { SemanaCard } from '../components/meta/SemanaCard';
import { RecargasCard } from '../components/meta/RecargasCard';
import { GanhosGastosHojeCard } from '../components/meta/GanhosGastosHojeCard';
import { FechamentoDiaCard } from '../components/meta/FechamentoDiaCard';
import { ProjecaoGanhosCard } from '../components/meta/ProjecaoGanhosCard';
import { useMinhaMeta } from '../hooks/useMinhaMeta';
import {
  CATEGORIAS_CARRO,
  CATEGORIAS_FAMILIA,
  CATEGORIAS_TRABALHO,
  CATEGORIAS_VIDA,
  diasDeTrabalhoAte,
  formatBRL,
  objetivoPorDia,
  PERIODICIDADE_LABEL,
} from '../lib/metas';

type AbaMeta = 'hoje' | 'contas' | 'historico';

const ABAS_META: readonly { id: AbaMeta; label: string }[] = [
  { id: 'hoje', label: 'Meta & Projeção' },
  { id: 'contas', label: 'Minhas contas' },
  { id: 'historico', label: 'Histórico' },
];

function parseAbaMeta(raw: string | null): AbaMeta {
  if (raw === 'contas') return 'contas';
  if (raw === 'historico' || raw === 'calendario') return 'historico';
  return 'hoje';
}

const hojeIso = () => new Date().toISOString().slice(0, 10);

export function MinhaMetaPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const aba = parseAbaMeta(searchParams.get('aba'));
  const m = useMinhaMeta();
  const [onboardingConcluido, setOnboardingConcluido] = useState(false);
  const [mostrarConfig, setMostrarConfig] = useState(false);
  const [novoObjetivo, setNovoObjetivo] = useState(false);
  const [objForm, setObjForm] = useState({ nome: '', categoria: 'reserva', valor_meta: '', valor_atual: '', prazo: '' });
  const snapshotGravado = useRef(false);

  const d = m.derivado;

  const trocarAba = (nova: AbaMeta) => {
    const next = new URLSearchParams(searchParams);
    next.set('aba', nova);
    setSearchParams(next, { replace: true });
  };

  useEffect(() => {
    if (!d || !m.motoristaId || snapshotGravado.current || d.totais.total <= 0) return;
    snapshotGravado.current = true;
    m.mSnapshot.mutate({
      total: d.totais.total,
      porGrupo: {
        vida: d.totais.vida,
        familia: d.totais.familia,
        carro: d.totais.carro,
        trabalho: d.totais.trabalho,
        meta_mensal: d.meta.metaMensal,
        dias_trabalho: d.meta.diasTrabalho,
        renda_hora: d.meta.rendaHora,
        reserva_meta: d.config?.reserva_meta ?? 0,
        reserva_atual: d.config?.reserva_atual ?? 0,
        ganhos_registrados: d.progresso.realizado,
        dias_trabalhados: d.progresso.diasComLancamento,
        rs_dia: d.realDia14?.valor ?? 0,
        rs_hora: d.realHora14?.valor ?? 0,
      },
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [d, m.motoristaId]);

  if (m.carregando) return <SkeletonPortal />;
  if (m.erro || !d) return <ErroPortal onRetry={() => m.recarregar()} />;

  if (d.indisponivel) {
    return (
      <div className="space-y-4">
        <header>
          <h1 className="flex items-center gap-2 text-xl font-extrabold text-[#0F1D33] dark:text-white">
            <Target className="h-5 w-5 text-brand-600" aria-hidden /> Minha Meta
          </h1>
        </header>
        <Secao>
          <p className="text-sm font-semibold text-neutral-800 dark:text-neutral-100">
            Esta área ainda não foi liberada neste ambiente.
          </p>
          <p className="mt-1 text-[13px] text-neutral-500">
            O aplicativo está atualizado, mas as tabelas de finanças pessoais do motorista ainda não existem no banco de dados. Sua conexão está normal e nenhum dado seu foi perdido.
          </p>
        </Secao>
      </div>
    );
  }

  const contratoInfo = d.contratoAtivo
    ? `Importado do seu contrato RodaVolt (${formatBRL(d.contratoAtivo.valor_periodico)} ${PERIODICIDADE_LABEL[d.contratoAtivo.periodicidade === 'diaria' ? 'diaria' : d.contratoAtivo.periodicidade]})`
    : 'Sem contrato ativo no RodaVolt';

  if (d.precisaOnboarding && !onboardingConcluido) {
    return (
      <div className="space-y-4">
        <header>
          <h1 className="flex items-center gap-2 text-xl font-extrabold text-[#0F1D33] dark:text-white">
            <Target className="h-5 w-5 text-brand-600" aria-hidden /> Minha Meta
          </h1>
          <p className="text-xs text-[#5B7290]">O Zé Volt te ajuda a calcular sua meta diária em 2 minutos.</p>
        </header>
        <OnboardingMeta
          aluguelCarroMensal={d.aluguelCarroMensal}
          totalAtual={d.totais.total}
          onCriarDespesa={(desp) => m.mDespesaCriar.mutate(desp)}
          onSalvarConfig={(c) => m.mConfig.mutate(c)}
          onConcluir={() => setOnboardingConcluido(true)}
          salvando={m.mDespesaCriar.isPending || m.mConfig.isPending}
        />
      </div>
    );
  }

  const meta = d.meta;
  const objetivos = m.dados?.objetivos ?? [];
  const pct = (n: number) => (d.totais.total > 0 ? Math.round((n / d.totais.total) * 100) : 0);
  const mesLabel = new Date().toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });
  const horasHoje = d.ganhoHoje?.horas ?? null;
  const rsHoraHoje =
    d.faturamentoHoje != null && d.faturamentoHoje > 0 && horasHoje != null && horasHoje > 0
      ? d.faturamentoHoje / horasHoje
      : null;
  const rsHoraPadrao = rsHoraHoje ?? d.realHora14?.valor ?? meta.rendaHora ?? 42;
  const pctBarraHoje = Math.max(0, Math.min(100, d.progressoLiquidoHoje));

  const dicaMeta =
    aba === 'hoje'
      ? 'Informe quanto ganhou e quantas horas trabalhou para projetar seus ganhos rodando 6h, 8h, 10h ou 12h por dia.'
      : aba === 'contas'
        ? `Seu custo mensal organizado soma ${formatBRL(d.totais.total)}. Edite qualquer conta para recalcular sua meta automaticamente.`
        : 'Toque em qualquer dia do calendário para lançar ou ajustar seu faturamento e horas trabalhadas.';

  return (
    <div className="space-y-4">
      <header className="space-y-3">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h1 className="flex items-center gap-2 text-xl font-extrabold text-[#0F1D33] dark:text-white">
              <Target className="h-5 w-5 text-brand-600" aria-hidden /> Minha Meta
            </h1>
            <p className="text-xs capitalize text-[#5B7290]">{mesLabel}</p>
          </div>
          <div className="flex items-center gap-1.5">
            <Link
              to="/motorista/centro-controle?aba=corrida"
              className="inline-flex items-center gap-1 rounded-xl border border-[#CFE3FF] bg-[#EAF3FF] px-2.5 py-1.5 text-xs font-bold text-brand-700 hover:bg-[#DCEBFF]"
            >
              <Gauge className="h-3.5 w-3.5" aria-hidden />
              Copiloto
            </Link>
            <button
              type="button"
              className="inline-flex items-center gap-1 rounded-xl border border-[#DFECFF] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#4A6282]"
              onClick={() => setMostrarConfig(!mostrarConfig)}
            >
              <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden />
              Ajustes
            </button>
          </div>
        </div>

        <SegmentedTabs
          opcoes={ABAS_META}
          valor={aba}
          onChange={trocarAba}
          ariaLabel="Abas da Minha Meta"
        />
      </header>

      {mostrarConfig && (
        <Secao titulo="Configuração da sua meta">
          <label className="block text-sm">
            <span className="text-[#5B7290]">
              Dias de trabalho no mês: <strong className="text-[#0F1D33]">{meta.diasTrabalho} dias</strong>
            </span>
            <input
              type="range"
              min={10}
              max={31}
              defaultValue={meta.diasTrabalho}
              onChange={(e) => m.mConfig.mutate({ dias_trabalho: Number(e.target.value) })}
              className="mt-1.5 w-full accent-brand-600"
            />
          </label>
          <div className="mt-3">
            <p className="text-xs font-semibold text-[#5B7290]">Ritmo médio de referência (R$/hora):</p>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {[35, 40, 45, 50, 60].map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => m.mConfig.mutate({ renda_hora: r })}
                  className={`rounded-full border px-3 py-1.5 text-xs font-bold ${
                    meta.rendaHora === r
                      ? 'border-brand-600 bg-[#EAF3FF] text-brand-700 dark:border-cyan-400 dark:bg-sky-500/20 dark:text-cyan-200'
                      : 'border-[#CFE3FF] text-[#5B7290]'
                  }`}
                >
                  R$ {r}/h
                </button>
              ))}
            </div>
          </div>
        </Secao>
      )}

      <ZeVoltDica titulo="Zé Volt · Meta & Projeção" mensagem={dicaMeta} />

      {/* ===== ABA 1: META & PROJEÇÃO (simples, visual e focado em ganho + horas) ===== */}
      {aba === 'hoje' && (
        <div className="space-y-4">
          {/* Card limpo de Meta de Ganho de Hoje (padrão claro/escuro do sistema) */}
          <section className="rounded-3xl border border-[#C5DFFF] bg-gradient-to-br from-white via-[#F4F9FF] to-[#E3F0FF] p-4 text-[#0F1D33] shadow-[0_8px_24px_rgba(27,111,219,0.09)] dark:border-sky-400/35 dark:from-[#061328] dark:via-[#0B2246] dark:to-[#1352A8] dark:text-white dark:shadow-[0_12px_28px_rgba(6,24,58,0.38)]">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-brand-700 dark:text-cyan-200">
                <TrendingUp className="h-3.5 w-3.5 text-brand-600 dark:text-[#00D4FF]" aria-hidden />
                Meta de ganho hoje
              </span>
              <Pill tom={d.statusLiquidoHoje === 'atingida' || d.statusLiquidoHoje === 'superada' ? 'verde' : 'azul'}>
                {pctBarraHoje}% concluído
              </Pill>
            </div>

            <div className="mt-3 grid grid-cols-2 gap-3">
              <div>
                <p className="text-[10px] font-bold uppercase text-[#5B7290] dark:text-sky-200/80">Meta do dia</p>
                <p className="text-2xl font-black tabular-nums text-[#0F1D33] dark:text-white">{formatBRL(d.metaLiquidaHoje)}</p>
              </div>
              <div className="text-right">
                <p className="text-[10px] font-bold uppercase text-[#5B7290] dark:text-sky-200/80">Líquido feito</p>
                <p className="text-2xl font-black tabular-nums text-brand-600 dark:text-[#00E5FF]">
                  {d.liquidoHoje != null ? formatBRL(d.liquidoHoje) : 'R$ 0,00'}
                </p>
              </div>
            </div>

            <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-[#DCEBFF] dark:bg-white/15">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#2389FF] to-[#00D4FF]"
                style={{ width: `${pctBarraHoje}%` }}
              />
            </div>

            <div className="mt-3 grid grid-cols-3 gap-2 rounded-2xl border border-[#CFE3FF] bg-white/85 p-2.5 text-center dark:border-white/12 dark:bg-[#040C1C]/55">
              <div>
                <p className="text-[9px] font-bold uppercase text-[#5B7290] dark:text-sky-200/75">Faturado</p>
                <p className="mt-0.5 text-xs font-extrabold tabular-nums text-[#0F1D33] dark:text-white">
                  {d.faturamentoHoje != null ? formatBRL(d.faturamentoHoje) : 'R$ 0'}
                </p>
              </div>
              <div className="border-x border-[#DFECFF] dark:border-white/10">
                <p className="text-[9px] font-bold uppercase text-[#5B7290] dark:text-sky-200/75">Trabalhou</p>
                <p className="mt-0.5 text-xs font-extrabold tabular-nums text-brand-600 dark:text-[#00E5FF]">
                  {horasHoje != null && horasHoje > 0 ? `${String(horasHoje).replace('.', ',')}h` : '—'}
                </p>
              </div>
              <div>
                <p className="text-[9px] font-bold uppercase text-[#5B7290] dark:text-sky-200/75">Falta hoje</p>
                <p className="mt-0.5 text-xs font-extrabold tabular-nums text-emerald-700 dark:text-emerald-300">
                  {d.faltaLiquidaHoje > 0 ? formatBRL(d.faltaLiquidaHoje) : 'Batida!'}
                </p>
              </div>
            </div>
          </section>

          {/* Lançamento rápido em 2 toques (Ganho + Horas & Recarga) */}
          <GanhosGastosHojeCard
            faturamentoHoje={d.faturamentoHoje}
            ganhoHoje={d.ganhoHoje}
            gastosHoje={d.gastosHoje}
            recargasHoje={d.recargasDeHoje}
            salvandoGanho={m.mGanho.isPending}
            salvandoRecarga={m.mRecargaCriar.isPending}
            onRegistrarGanho={({ valor, horas, apps }) =>
              m.mGanho.mutate({
                data: hojeIso(),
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
              m.mRecargaCriar.mutate({ data: hojeIso(), custo, kwh: null, pct_inicial: null, pct_final: null, local: null })
            }
          />

          {/* Fechamento do dia: quanto ganhou × quanto faltou ou superou a meta */}
          <FechamentoDiaCard
            ganhoHoje={d.ganhoHoje}
            faturamentoHoje={d.faturamentoHoje}
            gastosHoje={d.gastosHoje}
            metaLiquidaHoje={d.metaLiquidaHoje}
            salvando={m.mGanho.isPending}
            onEncerrarDia={(dados) => m.mGanho.mutate({ data: hojeIso(), ...dados })}
          />

          {/* PROJETOR DE GANHOS POR HORAS TRABALHADAS */}
          <ProjecaoGanhosCard
            ganhoReferencia={d.faturamentoHoje}
            horasReferencia={horasHoje}
            rsHoraPadrao={rsHoraPadrao}
            metaDiaria={meta.metaDiaria}
            custoMensalTotal={d.totais.total}
            diasMesConfig={meta.diasTrabalho}
            salvando={m.mGanho.isPending}
            onSalvarHoje={({ valor, horas }) =>
              m.mGanho.mutate({
                data: hojeIso(),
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

          {d.divergenciaAluguel && (
            <Secao titulo="Atenção: aluguel duplicado">
              <Linha label="Contrato RodaVolt" value={`${formatBRL(d.divergenciaAluguel.contrato)}/mês`} />
              <Linha label="Cadastro manual" value={`${formatBRL(d.divergenciaAluguel.manual)}/mês`} />
              <button
                type="button"
                className="mt-2 w-full rounded-xl bg-brand-600 py-2.5 text-xs font-bold text-white hover:bg-brand-700"
                onClick={() => m.mDespesaAtualizar.mutate({ id: d.divergenciaAluguel!.despesaId, patch: { ativa: false } })}
              >
                Usar somente o valor do contrato
              </button>
            </Secao>
          )}
        </div>
      )}

      {/* ===== ABA 2: MINHAS CONTAS (enxuta: total + 4 grupos + objetivos) ===== */}
      {aba === 'contas' && (
        <div className="space-y-4">
          <Secao titulo="Custo mensal organizado">
            <div className="flex items-baseline justify-between">
              <span className="text-2xl font-black tabular-nums text-[#0F1D33]">
                {formatBRL(d.totais.total)}
                <span className="text-xs font-semibold text-[#5B7290]">/mês</span>
              </span>
              <span className="text-xs font-bold tabular-nums text-brand-600">
                Meta: {formatBRL(meta.metaDiaria)}/dia
              </span>
            </div>
            <div className="mt-3 space-y-2">
              {(
                [
                  ['Casa e família', d.totais.vida + d.totais.familia, 'bg-sky-500'],
                  ['Carro (aluguel + cuidados)', d.totais.carro, 'bg-brand-600'],
                  ['Trabalho', d.totais.trabalho, 'bg-amber-500'],
                ] as const
              ).map(([rotulo, valor, cor]) => (
                <div key={rotulo}>
                  <div className="flex justify-between text-xs">
                    <span className="text-[#5B7290]">{rotulo}</span>
                    <span className="font-bold tabular-nums text-[#0F1D33]">
                      {formatBRL(valor)} ({pct(valor)}%)
                    </span>
                  </div>
                  <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-[#EAF3FF] dark:bg-white/10">
                    <div className={`h-full rounded-full ${cor}`} style={{ width: `${pct(valor)}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </Secao>

          <DespesasGrupo
            titulo="1 · Minha vida"
            grupo="vida"
            subtotal={d.totais.vida}
            despesas={m.dados?.despesas ?? []}
            categorias={CATEGORIAS_VIDA}
            onCriar={(x) => m.mDespesaCriar.mutate(x)}
            onAtualizar={(id, patch) => m.mDespesaAtualizar.mutate({ id, patch })}
            onRemover={(id) => m.mDespesaRemover.mutate(id)}
            salvando={m.mDespesaCriar.isPending}
          />
          <DespesasGrupo
            titulo="2 · Minha família"
            grupo="familia"
            subtotal={d.totais.familia}
            despesas={m.dados?.despesas ?? []}
            categorias={CATEGORIAS_FAMILIA}
            comDependente
            onCriar={(x) => m.mDespesaCriar.mutate(x)}
            onAtualizar={(id, patch) => m.mDespesaAtualizar.mutate({ id, patch })}
            onRemover={(id) => m.mDespesaRemover.mutate(id)}
            salvando={m.mDespesaCriar.isPending}
          />
          <DespesasGrupo
            titulo="3 · Meu carro"
            grupo="carro"
            subtotal={d.totais.carro}
            despesas={m.dados?.despesas ?? []}
            categorias={CATEGORIAS_CARRO}
            itemFixo={d.contratoAtivo ? { nome: 'Aluguel do carro', valorMensal: d.aluguelCarroMensal, origem: contratoInfo } : null}
            onCriar={(x) => m.mDespesaCriar.mutate(x)}
            onAtualizar={(id, patch) => m.mDespesaAtualizar.mutate({ id, patch })}
            onRemover={(id) => m.mDespesaRemover.mutate(id)}
            salvando={m.mDespesaCriar.isPending}
          />
          <DespesasGrupo
            titulo="4 · Custo para trabalhar"
            grupo="trabalho"
            subtotal={d.totais.trabalho}
            despesas={m.dados?.despesas ?? []}
            categorias={CATEGORIAS_TRABALHO}
            onCriar={(x) => m.mDespesaCriar.mutate(x)}
            onAtualizar={(id, patch) => m.mDespesaAtualizar.mutate({ id, patch })}
            onRemover={(id) => m.mDespesaRemover.mutate(id)}
            salvando={m.mDespesaCriar.isPending}
          />

          <Secao
            titulo="Meus objetivos pessoais"
            acao={
              <button type="button" className="text-xs font-bold text-brand-600" onClick={() => setNovoObjetivo(!novoObjetivo)}>
                {novoObjetivo ? 'Fechar' : '+ Novo'}
              </button>
            }
          >
            {objetivos.length === 0 && !novoObjetivo && (
              <p className="text-xs text-[#5B7290]">Adicione objetivos como reserva de emergência, quitar dívidas ou viagem.</p>
            )}
            {objetivos.map((o) => {
              const diasDisp = diasDeTrabalhoAte(o.prazo, meta.diasTrabalho, new Date()) ?? meta.diasTrabalho;
              const porDia = objetivoPorDia(o.valor_meta, o.valor_atual, diasDisp);
              const pctObj = o.valor_meta > 0 ? Math.min(100, Math.round((o.valor_atual / o.valor_meta) * 100)) : 0;
              return (
                <div key={o.id} className="mb-2 rounded-xl border border-[#E4EEFF] p-3 last:mb-0 dark:border-white/10">
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-bold text-[#0F1D33]">{o.nome}</p>
                    <button type="button" className="text-[11px] text-[#7A92B0]" onClick={() => m.mObjetivoArquivar.mutate(o.id)}>
                      arquivar
                    </button>
                  </div>
                  <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[#EAF3FF] dark:bg-white/10">
                    <div className="h-full rounded-full bg-emerald-500" style={{ width: `${pctObj}%` }} />
                  </div>
                  <p className="mt-1 text-[11px] text-[#5B7290]">
                    {formatBRL(o.valor_atual)} de {formatBRL(o.valor_meta)} ({pctObj}%)
                    {porDia != null && porDia > 0 ? ` · +${formatBRL(porDia)}/dia` : ''}
                  </p>
                </div>
              );
            })}
            {novoObjetivo && (
              <div className="mt-2 space-y-2 rounded-xl border border-dashed border-[#CFE3FF] p-3">
                <input
                  className="h-10 w-full rounded-xl border border-[#CFE3FF] bg-transparent px-3 text-sm"
                  placeholder="Objetivo (ex.: Reserva de emergência)"
                  value={objForm.nome}
                  onChange={(e) => setObjForm((f) => ({ ...f, nome: e.target.value }))}
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    className="h-10 rounded-xl border border-[#CFE3FF] bg-transparent px-3 text-sm"
                    placeholder="Meta (R$)"
                    inputMode="decimal"
                    value={objForm.valor_meta}
                    onChange={(e) => setObjForm((f) => ({ ...f, valor_meta: e.target.value }))}
                  />
                  <input
                    className="h-10 rounded-xl border border-[#CFE3FF] bg-transparent px-3 text-sm"
                    placeholder="Já tenho (R$)"
                    inputMode="decimal"
                    value={objForm.valor_atual}
                    onChange={(e) => setObjForm((f) => ({ ...f, valor_atual: e.target.value }))}
                  />
                </div>
                <input
                  type="date"
                  className="h-10 w-full rounded-xl border border-[#CFE3FF] bg-transparent px-3 text-sm"
                  value={objForm.prazo}
                  onChange={(e) => setObjForm((f) => ({ ...f, prazo: e.target.value }))}
                />
                <button
                  type="button"
                  disabled={m.mObjetivo.isPending}
                  className="w-full rounded-xl bg-brand-600 py-2.5 text-sm font-bold text-white hover:bg-brand-700 disabled:opacity-50"
                  onClick={() => {
                    const vm = Number(objForm.valor_meta.replace(',', '.'));
                    const va = Number(objForm.valor_atual.replace(',', '.')) || 0;
                    if (!objForm.nome.trim() || !Number.isFinite(vm) || vm <= 0) return;
                    m.mObjetivo.mutate({
                      nome: objForm.nome.trim(),
                      categoria: objForm.categoria,
                      valor_meta: vm,
                      valor_atual: Math.max(0, va),
                      prazo: objForm.prazo || null,
                    });
                    setObjForm({ nome: '', categoria: 'reserva', valor_meta: '', valor_atual: '', prazo: '' });
                    setNovoObjetivo(false);
                  }}
                >
                  Salvar objetivo
                </button>
              </div>
            )}
          </Secao>
        </div>
      )}

      {/* ===== ABA 3: HISTÓRICO (calendário + últimos 7 dias + recargas) ===== */}
      {aba === 'historico' && (
        <div className="space-y-4">
          <CalendarioMeta
            dias={d.calendario}
            salvando={m.mGanho.isPending}
            onLancar={({ dia, valor, horas }) => {
              const anoMes = new Date().toISOString().slice(0, 7);
              m.mGanho.mutate({ data: `${anoMes}-${String(dia).padStart(2, '0')}`, valor, horas });
            }}
          />

          <SemanaCard
            semana={d.semana}
            extras={Object.fromEntries(d.diarioDias.map((dd) => [dd.data, { km: dd.resumo.kmRodados, rph: dd.resumo.rph }]))}
          />

          <RecargasCard
            recargas={d.recargas60}
            custoRegistrado30={d.custoOperacionalRegistrado30}
            divergencia={d.divergenciaRecarga}
            salvando={m.mRecargaCriar.isPending}
            onCriar={(r) => m.mRecargaCriar.mutate(r)}
            onRemover={(id) => m.mRecargaRemover.mutate(id)}
            onPausarRecorrencia={(despesaId) => m.mDespesaAtualizar.mutate({ id: despesaId, patch: { ativa: false } })}
          />
        </div>
      )}
    </div>
  );
}
