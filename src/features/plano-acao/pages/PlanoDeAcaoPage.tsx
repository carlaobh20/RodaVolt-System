import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  Calendar,
  Car,
  CheckCircle2,
  Clock,
  Compass,
  Edit3,
  Loader2,
  Save,
  SlidersHorizontal,
  Target,
  TrendingUp,
  Wallet,
  X,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Badge } from '@/shared/components/ui/badge';
import { Button } from '@/shared/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/components/ui/card';
import { Input } from '@/shared/components/ui/input';
import { Label } from '@/shared/components/ui/label';
import { CurrencyInput, NumberInput } from '@/shared/components/ui/NumericInputs';
import { toast } from '@/shared/components/ui/toast';
import { formatMoeda } from '@/shared/lib/format';
import { useCurrentUsuario } from '@/shared/hooks/useCurrentUsuario';
import { usePagamentosPorEmpresa } from '@/features/financeiro/hooks/usePagamentos';
import { useContasBancarias } from '@/features/financeiro/hooks/useContasBancarias';
import { useVeiculos } from '@/features/frota/hooks/useVeiculos';
import { useCenarios } from '@/features/estrategia/hooks/useSimulacao';
import { usePlanoDeAcao } from '../hooks/usePlanoDeAcao';
import {
  converterSimulacaoParaPlanoDeAcao,
  cruzarPlanoComRealizado,
  gerarProjecaoPlanoDeAcao,
  PRESETS_PLANO_ACAO,
  type AjusteRealManualMes,
  type HorizontePlanoMeses,
  type MesComparativoPlano,
  type ModoInicioFrota,
  type PlanoDeAcaoConfig,
  type RegraCompraFutura,
} from '../intelligence/planoDeAcao';

type FiltroTabelaMeses = 'janela' | 'todos' | 'compras';

type TooltipCaixaProps = {
  active?: boolean;
  payload?: ReadonlyArray<{ payload?: MesComparativoPlano }>;
};

function fmtMoedaSinal(v: number): string {
  if (v > 0) return `+${formatMoeda(v)}`;
  if (v < 0) return `-${formatMoeda(Math.abs(v))}`;
  return formatMoeda(0);
}

function fmtPct(v: number | null, casas = 0): string {
  if (v === null || !Number.isFinite(v)) return '—';
  return `${v.toFixed(casas).replace('.', ',')}%`;
}

function TooltipCaixaPlano({ active, payload }: TooltipCaixaProps) {
  if (!active || !payload?.length) return null;
  const pt = payload[0]?.payload;
  if (!pt) return null;

  return (
    <div className="min-w-[235px] rounded-xl border border-sky-400/35 bg-[#07142B] p-3 text-xs text-slate-100 shadow-xl">
      <p className="mb-2 border-b border-sky-400/20 pb-1.5 font-bold text-white">
        {pt.mes === 0 ? 'Início do Plano (M0)' : `Mês ${pt.mes} · ${pt.rotuloCurto}`}
      </p>
      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-4">
          <span className="flex items-center gap-1.5 text-cyan-300">
            <span className="h-2 w-2 rounded-full bg-cyan-400" />
            Caixa Previsto
          </span>
          <strong className="tabular-nums text-white">{formatMoeda(pt.caixaPrevisto)}</strong>
        </div>
        {pt.caixaReal !== null && (
          <div className="flex items-center justify-between gap-4">
            <span className="flex items-center gap-1.5 text-emerald-300">
              <span className="h-2 w-2 rounded-full bg-emerald-400" />
              Caixa Realizado
            </span>
            <strong className="tabular-nums text-emerald-200">{formatMoeda(pt.caixaReal)}</strong>
          </div>
        )}
        <div className="flex items-center justify-between gap-4 text-[11px] text-sky-200/80">
          <span>Frota prevista</span>
          <strong className="tabular-nums text-white">
            {pt.frotaAtiva} {pt.frotaAtiva === 1 ? 'carro' : 'carros'}
            {pt.comprasNoMes > 0 ? ` (+${pt.comprasNoMes} compra)` : ''}
          </strong>
        </div>
      </div>
      {pt.desvioCaixa !== null && pt.ehPassadoOuAtual && (
        <div
          className={`mt-2 flex items-center justify-between rounded-lg px-2 py-1 text-[11px] font-bold ${
            pt.desvioCaixa >= 0 ? 'bg-emerald-500/20 text-emerald-300' : 'bg-amber-500/20 text-amber-300'
          }`}
        >
          <span>Desvio Real vs. Plano</span>
          <span className="tabular-nums">{fmtMoedaSinal(pt.desvioCaixa)}</span>
        </div>
      )}
    </div>
  );
}

function TooltipResultadoPlano({ active, payload }: TooltipCaixaProps) {
  if (!active || !payload?.length) return null;
  const pt = payload[0]?.payload;
  if (!pt) return null;

  return (
    <div className="min-w-[235px] rounded-xl border border-sky-400/35 bg-[#07142B] p-3 text-xs text-slate-100 shadow-xl">
      <p className="mb-2 border-b border-sky-400/20 pb-1.5 font-bold text-white">
        Mês {pt.mes} · {pt.rotuloCurto}
      </p>
      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-4">
          <span className="text-sky-300">Resultado Previsto</span>
          <strong className="tabular-nums text-white">{fmtMoedaSinal(pt.resultadoPrevisto)}</strong>
        </div>
        {pt.resultadoReal !== null && (
          <div className="flex items-center justify-between gap-4">
            <span className="text-emerald-300">Resultado Realizado</span>
            <strong className="tabular-nums text-emerald-200">{fmtMoedaSinal(pt.resultadoReal)}</strong>
          </div>
        )}
      </div>
      {pt.desvioResultado !== null && pt.ehPassadoOuAtual && (
        <div
          className={`mt-2 flex items-center justify-between rounded-lg px-2 py-1 text-[11px] font-bold ${
            pt.desvioResultado >= 0 ? 'bg-emerald-500/20 text-emerald-300' : 'bg-amber-500/20 text-amber-300'
          }`}
        >
          <span>Desvio no mês</span>
          <span className="tabular-nums">{fmtMoedaSinal(pt.desvioResultado)}</span>
        </div>
      )}
    </div>
  );
}

export function PlanoDeAcaoPage() {
  const { data: usuario } = useCurrentUsuario();
  const isOwner = usuario?.role === 'owner' || usuario?.role === 'super_admin';

  const { plano, jaDefinido, isLoading, isSaving, salvarPlano } = usePlanoDeAcao();
  const { data: pagamentos } = usePagamentosPorEmpresa();
  const { data: contas } = useContasBancarias();
  const { data: veiculos } = useVeiculos();
  const { data: cenarios } = useCenarios(isOwner);

  const [editandoPlano, setEditandoPlano] = useState(false);
  const [rascunho, setRascunho] = useState<PlanoDeAcaoConfig | null>(null);
  const [filtroTabela, setFiltroTabela] = useState<FiltroTabelaMeses>('janela');
  const [mesEditandoYm, setMesEditandoYm] = useState<string | null>(null);
  const [ajusteDraft, setAjusteDraft] = useState<AjusteRealManualMes>({});

  const planoVisivel = editandoPlano && rascunho ? rascunho : plano;

  const dadosReais = useMemo(
    () => ({
      pagamentos: (pagamentos ?? []).map((p) => ({
        status: p.status,
        data_prevista: p.data_prevista,
        data_pagamento: p.data_pagamento,
        valor: Number(p.valor) || 0,
        tipo: p.lancamento?.tipo ?? ('despesa' as const),
      })),
      contas: (contas ?? []).map((c) => ({
        ativa: c.ativa,
        saldo_inicial: Number(c.saldo_inicial) || 0,
      })),
      veiculos: (veiculos ?? []).map((v) => ({
        status: v.status,
        criado_em: v.criado_em,
      })),
    }),
    [pagamentos, contas, veiculos]
  );

  const resultado = useMemo(() => cruzarPlanoComRealizado(planoVisivel, dadosReais), [planoVisivel, dadosReais]);
  const previaRascunho = useMemo(
    () => (editandoPlano && rascunho ? gerarProjecaoPlanoDeAcao(rascunho) : null),
    [editandoPlano, rascunho]
  );

  const dadosGraficoResultado = useMemo(
    () =>
      resultado.meses
        .filter((m) => m.mes >= 1)
        .slice(0, Math.min(resultado.meses.length - 1, Math.max(12, resultado.mesAtualIdx + 11))),
    [resultado.meses, resultado.mesAtualIdx]
  );

  const mesesTabela = useMemo(() => {
    const semM0 = resultado.meses.filter((m) => m.mes >= 1);
    if (filtroTabela === 'todos') return semM0;
    if (filtroTabela === 'compras') return semM0.filter((m) => m.comprasNoMes > 0 || m.ehMesAtual);
    return semM0.filter((m) => m.mes <= resultado.mesAtualIdx + 6);
  }, [resultado.meses, resultado.mesAtualIdx, filtroTabela]);

  function abrirEditor() {
    setRascunho({ ...plano });
    setEditandoPlano(true);
  }

  function atualizarRascunho(patch: Partial<PlanoDeAcaoConfig>) {
    setRascunho((prev) => (prev ? { ...prev, ...patch } : { ...plano, ...patch }));
  }

  async function confirmarSalvarPlano() {
    const alvo = rascunho ?? plano;
    try {
      await salvarPlano(alvo);
      setEditandoPlano(false);
      setRascunho(null);
      toast.success('Plano de Ação salvo e ativado!');
    } catch {
      toast.error('Não foi possível salvar na nuvem (salvo localmente).');
      setEditandoPlano(false);
    }
  }

  function importarDaSimulacao() {
    if (!cenarios || cenarios.length === 0) {
      toast.error('Nenhum cenário salvo encontrado em Estratégia.');
      return;
    }
    const c = cenarios[0];
    const opcoesLocal = (() => {
      try {
        const raw = window.localStorage.getItem('rv_estrategia_opcoes_v1');
        return raw ? JSON.parse(raw) : {};
      } catch {
        return {};
      }
    })();
    const convertido = converterSimulacaoParaPlanoDeAcao(c, opcoesLocal, plano.ajustesManuais);
    setRascunho(convertido);
    setEditandoPlano(true);
    toast.success('Premissas importadas do Simulador de Frota! Revise e salve o plano.');
  }

  function abrirAjusteMes(mes: MesComparativoPlano) {
    const atual = plano.ajustesManuais[mes.mesCalendario] ?? {};
    setAjusteDraft({
      receitaManual: atual.receitaManual ?? null,
      despesaManual: atual.despesaManual ?? null,
      caixaManual: atual.caixaManual ?? null,
      frotaManual: atual.frotaManual ?? null,
      nota: atual.nota ?? '',
    });
    setMesEditandoYm(mes.mesCalendario);
  }

  async function salvarAjusteMes(ym: string) {
    const proximoAjustes = { ...plano.ajustesManuais };
    const temAlgo =
      ajusteDraft.receitaManual !== null && ajusteDraft.receitaManual !== undefined
        ? true
        : ajusteDraft.despesaManual !== null && ajusteDraft.despesaManual !== undefined
          ? true
          : ajusteDraft.caixaManual !== null && ajusteDraft.caixaManual !== undefined
            ? true
            : ajusteDraft.frotaManual !== null && ajusteDraft.frotaManual !== undefined
              ? true
              : Boolean(ajusteDraft.nota?.trim());

    if (temAlgo) {
      proximoAjustes[ym] = {
        receitaManual: ajusteDraft.receitaManual ?? null,
        despesaManual: ajusteDraft.despesaManual ?? null,
        caixaManual: ajusteDraft.caixaManual ?? null,
        frotaManual: ajusteDraft.frotaManual ?? null,
        nota: ajusteDraft.nota?.trim() || '',
      };
    } else {
      delete proximoAjustes[ym];
    }

    await salvarPlano({ ...plano, ajustesManuais: proximoAjustes });
    setMesEditandoYm(null);
    toast.success('Acompanhamento do mês atualizado.');
  }

  async function limparAjusteMes(ym: string) {
    const proximoAjustes = { ...plano.ajustesManuais };
    delete proximoAjustes[ym];
    await salvarPlano({ ...plano, ajustesManuais: proximoAjustes });
    setMesEditandoYm(null);
    toast.success('Ajuste manual removido — voltando 100% ao Financeiro automático.');
  }

  if (isLoading) {
    return (
      <div className="mx-auto max-w-[1680px] space-y-4 p-4 sm:p-6 lg:p-8">
        <div className="h-24 cockpit-shimmer rounded-2xl" />
        <div className="h-64 cockpit-shimmer rounded-2xl" />
      </div>
    );
  }

  const resHoje = resultado.resumoAteHoje;
  const regraResumo =
    planoVisivel.regraCompraFutura === 'tempo_fixo'
      ? `+1 carro ${planoVisivel.formaCompraFutura === 'avista' ? 'à vista' : 'financiado'} a cada ${planoVisivel.intervaloMesesCompra}m`
      : planoVisivel.regraCompraFutura === 'gatilho_caixa'
        ? `+1 carro ${planoVisivel.formaCompraFutura === 'avista' ? 'à vista' : 'financiado'} quando caixa = ${formatMoeda(planoVisivel.gatilhoCaixaNovaCompra)}`
        : `+1 carro ${planoVisivel.formaCompraFutura === 'avista' ? 'à vista' : 'financiado'} automático (sobrando entrada + reserva)`;

  return (
    <div className="mx-auto max-w-[1680px] space-y-6 p-4 sm:p-6 lg:p-8">
      {/* Cabeçalho */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-brand-600 dark:text-cyan-300">
            <Target className="h-3.5 w-3.5" />
            Plano de Ação Oficial · Previsto vs. Realizado Mês a Mês
          </p>
          <h1 className="mt-0.5 text-2xl font-extrabold tracking-tight text-[#0F1D33]">{planoVisivel.nome}</h1>
          <p className="mt-0.5 text-xs text-[#5B7290]">
            Início: <strong>{resultado.meses[1]?.rotuloCurto ?? planoVisivel.mesInicio}</strong> · Horizonte:{' '}
            <strong>{planoVisivel.horizonteMeses}m</strong> · Regra: <strong>{regraResumo}</strong> · Meta:{' '}
            <strong>{planoVisivel.metaVeiculos} carros</strong>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant={editandoPlano ? 'secondary' : 'default'}
            size="sm"
            onClick={() => (editandoPlano ? setEditandoPlano(false) : abrirEditor())}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            {editandoPlano ? 'Fechar Editor' : jaDefinido ? 'Editar Plano de Ação' : 'Montar Plano de Ação'}
          </Button>
          {cenarios && cenarios.length > 0 && (
            <Button type="button" variant="secondary" size="sm" onClick={importarDaSimulacao}>
              <Compass className="h-3.5 w-3.5" />
              Importar de /estrategia
            </Button>
          )}
          <Link
            to="/financeiro"
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#DCEBFF] bg-[#F6FAFF] px-3 py-2 text-xs font-bold text-[#0F1D33] transition hover:bg-[#EAF3FF] dark:border-sky-400/25 dark:bg-[#08152C] dark:text-sky-200 dark:hover:bg-[#0D1E3B]"
          >
            <Wallet className="h-3.5 w-3.5 text-emerald-500" />
            Lançar no Financeiro
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>

      {/* CONFIGURADOR DO PLANO DE AÇÃO (abre ao clicar em Editar / Montar ou na primeira visita) */}
      {(editandoPlano || !jaDefinido) && (
        <Card className="border-brand-400/60 dark:border-cyan-400/40">
          <CardHeader className="border-b border-[#EDF4FF]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-brand-600 dark:text-cyan-300">
                  Definir Plano de Ação Oficial
                </p>
                <CardTitle className="mt-0.5 text-base">
                  Configure com quanto capital você começa, como compra os carros e qual a cadência de expansão
                </CardTitle>
              </div>
              {previaRascunho && (
                <Badge variant={previaRascunho.resumoFinalPrevisto.exigeAporteExtra > 0 ? 'warning' : 'success'}>
                  Prévia: {previaRascunho.resumoFinalPrevisto.frotaFinal} carros · Caixa final{' '}
                  {formatMoeda(previaRascunho.resumoFinalPrevisto.caixaFinal)}
                </Badge>
              )}
            </div>
          </CardHeader>

          <CardContent className="space-y-5 pt-5">
            {/* 4 Presets Prontos */}
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
              {PRESETS_PLANO_ACAO.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => atualizarRascunho(preset.patch)}
                  className="rounded-xl border border-[#DCEBFF] bg-[#F8FBFF] px-3 py-2.5 text-left transition hover:border-brand-400 hover:bg-[#EDF5FF] dark:border-sky-400/20 dark:bg-[#08152C] dark:hover:border-cyan-400/50"
                >
                  <p className="text-xs font-bold text-[#0F1D33]">{preset.nome}</p>
                  <p className="mt-0.5 text-[11px] leading-snug text-[#5B7290]">{preset.subtitulo}</p>
                </button>
              ))}
            </div>

            {/* Bloco 1: Identificação, Início e Capital */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
              <div className="space-y-1 sm:col-span-2">
                <Label htmlFor="pa-nome" className="text-[11px] font-semibold text-[#4A6282]">
                  Nome do Plano de Ação
                </Label>
                <Input
                  id="pa-nome"
                  className="h-9 text-xs font-semibold"
                  value={planoVisivel.nome}
                  onChange={(e) => atualizarRascunho({ nome: e.target.value })}
                />
              </div>

              <div className="space-y-1">
                <Label htmlFor="pa-mes-inicio" className="text-[11px] font-semibold text-[#4A6282]">
                  Mês de início (M1)
                </Label>
                <Input
                  id="pa-mes-inicio"
                  type="month"
                  className="h-9 text-xs font-semibold"
                  value={planoVisivel.mesInicio}
                  onChange={(e) => atualizarRascunho({ mesInicio: e.target.value })}
                />
              </div>

              <div className="space-y-1">
                <Label htmlFor="pa-capital" className="text-[11px] font-semibold text-[#4A6282]">
                  Capital inicial (R$)
                </Label>
                <div className="relative">
                  <span className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-[11px] text-[#7A90AD]">
                    R$
                  </span>
                  <CurrencyInput
                    id="pa-capital"
                    className="h-9 pl-7 pr-2 text-right text-xs font-bold tabular-nums"
                    value={planoVisivel.capitalInicial}
                    onChange={(v) => atualizarRascunho({ capitalInicial: v })}
                  />
                </div>
              </div>

              <div className="space-y-1">
                <span className="block text-[11px] font-semibold text-[#4A6282]">Horizonte do plano</span>
                <div className="grid h-9 grid-cols-4 gap-1">
                  {([12, 24, 36, 48] as HorizontePlanoMeses[]).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => atualizarRascunho({ horizonteMeses: m })}
                      className={`rounded-lg border text-xs font-bold transition ${
                        planoVisivel.horizonteMeses === m
                          ? 'border-brand-500 bg-brand-600 text-white'
                          : 'border-[#D3E4FF] bg-white text-[#4A6282] dark:border-sky-400/25 dark:bg-[#071327] dark:text-sky-200'
                      }`}
                    >
                      {m}m
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Bloco 2: Compra Inicial + Regra de Expansão */}
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              {/* Esquerda: Frota Inicial */}
              <div className="space-y-3 rounded-2xl border border-[#DCEBFF] bg-[#F8FBFF] p-4 dark:border-sky-400/20 dark:bg-[#08152C]">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-bold text-[#0F1D33]">1. Como você começa no Dia 1</p>
                  <div className="inline-flex rounded-lg border border-[#D3E4FF] bg-white p-0.5 text-[11px] dark:border-sky-400/25 dark:bg-[#071327]">
                    {(
                      [
                        { id: 'avista', label: 'À vista' },
                        { id: 'financiado', label: 'Financiado' },
                        { id: 'misto', label: 'Misto' },
                      ] as const
                    ).map((modo) => (
                      <button
                        key={modo.id}
                        type="button"
                        onClick={() => atualizarRascunho({ modoInicio: modo.id as ModoInicioFrota })}
                        className={`rounded-md px-2.5 py-1 font-bold transition ${
                          planoVisivel.modoInicio === modo.id
                            ? 'bg-brand-600 text-white'
                            : 'text-[#526680] dark:text-sky-200'
                        }`}
                      >
                        {modo.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {planoVisivel.modoInicio === 'misto' ? (
                    <>
                      <div className="space-y-1">
                        <Label htmlFor="pa-av0" className="text-[11px] font-medium text-[#4A6282]">
                          Iniciais à vista
                        </Label>
                        <NumberInput
                          id="pa-av0"
                          integer
                          min={0}
                          max={20}
                          className="h-8 text-right text-xs font-bold tabular-nums"
                          value={planoVisivel.veiculosIniciaisAvista}
                          onChange={(v) => atualizarRascunho({ veiculosIniciaisAvista: v })}
                        />
                      </div>
                      <div className="space-y-1">
                        <Label htmlFor="pa-fin0" className="text-[11px] font-medium text-[#4A6282]">
                          Iniciais financ.
                        </Label>
                        <NumberInput
                          id="pa-fin0"
                          integer
                          min={0}
                          max={20}
                          className="h-8 text-right text-xs font-bold tabular-nums"
                          value={planoVisivel.veiculosIniciaisFinanciados}
                          onChange={(v) => atualizarRascunho({ veiculosIniciaisFinanciados: v })}
                        />
                      </div>
                    </>
                  ) : (
                    <div className="space-y-1">
                      <Label htmlFor="pa-qtd0" className="text-[11px] font-medium text-[#4A6282]">
                        Carros no Dia 1
                      </Label>
                      <NumberInput
                        id="pa-qtd0"
                        integer
                        min={0}
                        max={20}
                        className="h-8 text-right text-xs font-bold tabular-nums"
                        value={planoVisivel.veiculosIniciais}
                        onChange={(v) => atualizarRascunho({ veiculosIniciais: v })}
                      />
                    </div>
                  )}

                  <div className="space-y-1">
                    <Label htmlFor="pa-preco" className="text-[11px] font-medium text-[#4A6282]">
                      Preço do veículo
                    </Label>
                    <CurrencyInput
                      id="pa-preco"
                      className="h-8 text-right text-xs font-bold tabular-nums"
                      value={planoVisivel.precoVeiculo}
                      onChange={(v) => atualizarRascunho({ precoVeiculo: v })}
                    />
                  </div>

                  <div className="space-y-1">
                    <Label htmlFor="pa-entrada" className="text-[11px] font-medium text-[#4A6282]">
                      Entrada (financ.)
                    </Label>
                    <CurrencyInput
                      id="pa-entrada"
                      className="h-8 text-right text-xs font-bold tabular-nums"
                      value={planoVisivel.valorEntrada}
                      onChange={(v) => atualizarRascunho({ valorEntrada: v })}
                    />
                  </div>

                  <div className="space-y-1">
                    <Label htmlFor="pa-juros" className="text-[11px] font-medium text-[#4A6282]">
                      Juros a.m. (%)
                    </Label>
                    <NumberInput
                      id="pa-juros"
                      min={0}
                      max={10}
                      className="h-8 text-right text-xs font-bold tabular-nums"
                      value={planoVisivel.taxaJurosAmPct}
                      onChange={(v) => atualizarRascunho({ taxaJurosAmPct: v })}
                    />
                  </div>

                  <div className="space-y-1">
                    <Label htmlFor="pa-prazo-fin" className="text-[11px] font-medium text-[#4A6282]">
                      Parcelas banco (m)
                    </Label>
                    <NumberInput
                      id="pa-prazo-fin"
                      integer
                      min={1}
                      max={72}
                      className="h-8 text-right text-xs font-bold tabular-nums"
                      value={planoVisivel.prazoFinanciamentoMeses}
                      onChange={(v) => atualizarRascunho({ prazoFinanciamentoMeses: v })}
                    />
                  </div>
                </div>
              </div>

              {/* Direita: Cadência das Próximas Compras + Premissas Operacionais */}
              <div className="space-y-3 rounded-2xl border border-emerald-400/35 bg-emerald-50/40 p-4 dark:border-emerald-400/25 dark:bg-[#071D26]">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-bold text-[#0F1D33]">2. Quando comprar os próximos carros</p>
                  <div className="inline-flex rounded-lg border border-[#D3E4FF] bg-white p-0.5 text-[11px] dark:border-sky-400/25 dark:bg-[#071327]">
                    {(
                      [
                        { id: 'tempo_fixo', label: 'A cada X meses' },
                        { id: 'gatilho_caixa', label: 'Gatilho Caixa R$' },
                        { id: 'automatico', label: 'Automático' },
                      ] as const
                    ).map((regra) => (
                      <button
                        key={regra.id}
                        type="button"
                        onClick={() => atualizarRascunho({ regraCompraFutura: regra.id as RegraCompraFutura })}
                        className={`rounded-md px-2.5 py-1 font-bold transition ${
                          planoVisivel.regraCompraFutura === regra.id
                            ? 'bg-emerald-600 text-white'
                            : 'text-[#526680] dark:text-sky-200'
                        }`}
                      >
                        {regra.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {planoVisivel.regraCompraFutura === 'tempo_fixo' && (
                    <div className="space-y-1">
                      <Label htmlFor="pa-intervalo" className="text-[11px] font-semibold text-emerald-800 dark:text-emerald-300">
                        Comprar 1 carro a cada (meses)
                      </Label>
                      <NumberInput
                        id="pa-intervalo"
                        integer
                        min={1}
                        max={24}
                        className="h-8 text-right text-xs font-bold tabular-nums"
                        value={planoVisivel.intervaloMesesCompra}
                        onChange={(v) => atualizarRascunho({ intervaloMesesCompra: v })}
                      />
                    </div>
                  )}

                  {planoVisivel.regraCompraFutura === 'gatilho_caixa' && (
                    <div className="space-y-1">
                      <Label htmlFor="pa-gatilho" className="text-[11px] font-semibold text-emerald-800 dark:text-emerald-300">
                        Gatilho de caixa (R$)
                      </Label>
                      <CurrencyInput
                        id="pa-gatilho"
                        className="h-8 text-right text-xs font-bold tabular-nums"
                        value={planoVisivel.gatilhoCaixaNovaCompra}
                        onChange={(v) => atualizarRascunho({ gatilhoCaixaNovaCompra: v })}
                      />
                    </div>
                  )}

                  <div className="space-y-1">
                    <span className="block text-[11px] font-medium text-[#4A6282]">Próximas compras</span>
                    <div className="grid h-8 grid-cols-2 gap-1">
                      {(['financiado', 'avista'] as const).map((f) => (
                        <button
                          key={f}
                          type="button"
                          onClick={() => atualizarRascunho({ formaCompraFutura: f })}
                          className={`rounded-md border text-[11px] font-bold transition ${
                            planoVisivel.formaCompraFutura === f
                              ? 'border-brand-500 bg-brand-600 text-white'
                              : 'border-[#D3E4FF] bg-white text-[#4A6282] dark:border-sky-400/25 dark:bg-[#071327] dark:text-sky-200'
                          }`}
                        >
                          {f === 'financiado' ? 'Financ.' : 'À vista'}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-1">
                    <Label htmlFor="pa-meta" className="text-[11px] font-medium text-[#4A6282]">
                      Meta de carros
                    </Label>
                    <NumberInput
                      id="pa-meta"
                      integer
                      min={1}
                      max={100}
                      className="h-8 text-right text-xs font-bold tabular-nums"
                      value={planoVisivel.metaVeiculos}
                      onChange={(v) => atualizarRascunho({ metaVeiculos: v })}
                    />
                  </div>

                  <div className="space-y-1">
                    <Label htmlFor="pa-semanal" className="text-[11px] font-medium text-[#4A6282]">
                      Aluguel semanal (R$)
                    </Label>
                    <CurrencyInput
                      id="pa-semanal"
                      className="h-8 text-right text-xs font-bold tabular-nums"
                      value={planoVisivel.aluguelSemanal}
                      onChange={(v) => atualizarRascunho({ aluguelSemanal: v })}
                    />
                  </div>

                  <div className="space-y-1">
                    <Label htmlFor="pa-ocupacao" className="text-[11px] font-medium text-[#4A6282]">
                      Ocupação (%)
                    </Label>
                    <NumberInput
                      id="pa-ocupacao"
                      min={30}
                      max={100}
                      className="h-8 text-right text-xs font-bold tabular-nums"
                      value={planoVisivel.ocupacaoPct}
                      onChange={(v) => atualizarRascunho({ ocupacaoPct: v })}
                    />
                  </div>

                  <div className="space-y-1">
                    <Label htmlFor="pa-reserva" className="text-[11px] font-medium text-[#4A6282]">
                      Reserva mínima (R$)
                    </Label>
                    <CurrencyInput
                      id="pa-reserva"
                      className="h-8 text-right text-xs font-bold tabular-nums"
                      value={planoVisivel.reservaMinima}
                      onChange={(v) => atualizarRascunho({ reservaMinima: v })}
                    />
                  </div>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#EDF4FF] pt-3 dark:border-sky-400/15">
              <p className="text-xs text-[#5B7290]">
                {resultado.resumoFinalPrevisto.exigeAporteExtra > 0 ? (
                  <span className="font-semibold text-amber-700 dark:text-amber-300">
                    Atenção: nessa cadência, o caixa simulado chega a {formatMoeda(resultado.resumoFinalPrevisto.menorCaixaPrevisto)} — exigiria aporte extra de{' '}
                    {formatMoeda(resultado.resumoFinalPrevisto.exigeAporteExtra)} ou espaçar mais as compras.
                  </span>
                ) : (
                  <span>
                    Plano financeiramente sustentável: termina {planoVisivel.horizonteMeses}m com{' '}
                    <strong>{resultado.resumoFinalPrevisto.frotaFinal} carros</strong>, caixa de{' '}
                    <strong>{formatMoeda(resultado.resumoFinalPrevisto.caixaFinal)}</strong> e patrimônio de{' '}
                    <strong>{formatMoeda(resultado.resumoFinalPrevisto.patrimonioFinal)}</strong>.
                  </span>
                )}
              </p>

              <div className="flex items-center gap-2">
                {jaDefinido && (
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() => {
                      setEditandoPlano(false);
                      setRascunho(null);
                    }}
                  >
                    Cancelar
                  </Button>
                )}
                <Button type="button" size="sm" disabled={isSaving} onClick={confirmarSalvarPlano}>
                  {isSaving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
                  Salvar e Ativar Plano de Ação
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* BANNER DE SAÚDE DO PLANO + PRÓXIMO MARCO DE COMPRA */}
      <div
        className={`flex flex-wrap items-center justify-between gap-4 rounded-2xl border p-4 ${
          resultado.saudePlano === 'no_trilho'
            ? 'border-emerald-400/55 bg-emerald-50/75 dark:border-emerald-400/40 dark:bg-emerald-500/10'
            : resultado.saudePlano === 'atencao'
              ? 'border-amber-400/55 bg-amber-50/75 dark:border-amber-400/40 dark:bg-amber-500/10'
              : resultado.saudePlano === 'fora'
                ? 'border-rose-400/55 bg-rose-50/75 dark:border-rose-400/40 dark:bg-rose-500/10'
                : 'border-cyan-400/45 bg-[#F0F9FF] dark:border-cyan-400/35 dark:bg-[#081A33]'
        }`}
      >
        <div className="flex items-start gap-3">
          {resultado.saudePlano === 'no_trilho' ? (
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-300" />
          ) : resultado.saudePlano === 'aguardando_dados' ? (
            <Clock className="mt-0.5 h-5 w-5 shrink-0 text-cyan-600 dark:text-cyan-300" />
          ) : (
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600 dark:text-amber-300" />
          )}
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-sm font-extrabold text-[#0F1D33]">{resultado.tituloSaude}</p>
              <Badge variant="default">
                Mês {resultado.mesAtualIdx} de {planoVisivel.horizonteMeses} ({resultado.mesAtualComparativo.rotuloCurto})
              </Badge>
            </div>
            <p className="mt-0.5 text-xs leading-relaxed text-[#4A6282] dark:text-sky-100/80">
              {resultado.descricaoSaude}
            </p>
          </div>
        </div>

        {resultado.proximoMarcoCompra && (
          <div className="rounded-xl border border-[#DCEBFF] bg-white/90 px-3.5 py-2 text-xs dark:border-sky-400/25 dark:bg-[#050F21]">
            <p className="text-[10px] font-bold uppercase tracking-wide text-[#5B7290]">Próxima compra prevista</p>
            <p className="mt-0.5 font-extrabold text-[#0F1D33]">
              Mês {resultado.proximoMarcoCompra.mes} ({resultado.proximoMarcoCompra.rotuloCurto}) · +
              {resultado.proximoMarcoCompra.quantidadeComprada} carro ({resultado.proximoMarcoCompra.forma})
            </p>
            <p className="text-[11px] text-[#5B7290]">
              Desembolso est.: <strong>{formatMoeda(resultado.proximoMarcoCompra.desembolsoEstimado)}</strong>
            </p>
          </div>
        )}
      </div>

      {/* 4 KPIs COMPARATIVOS: PREVISTO vs. REALIZADO ATÉ HOJE */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card>
          <CardContent className="pt-4">
            <p className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wide text-[#5B7290]">
              <span>Caixa Acumulado (M{resultado.mesAtualIdx})</span>
              <Wallet className="h-3.5 w-3.5 text-cyan-500" />
            </p>
            <p className="mt-1 tabular-nums text-2xl font-extrabold text-[#0F1D33]">
              {formatMoeda(resHoje.caixaRealAtual)}
            </p>
            <div className="mt-1.5 flex items-center justify-between text-xs">
              <span className="text-[#5B7290]">Previsto: {formatMoeda(resHoje.caixaPrevistoAtual)}</span>
              <span
                className={`inline-flex items-center gap-0.5 font-bold tabular-nums ${
                  resHoje.desvioCaixaAtual >= 0
                    ? 'text-emerald-700 dark:text-emerald-300'
                    : 'text-amber-700 dark:text-amber-300'
                }`}
              >
                {resHoje.desvioCaixaAtual >= 0 ? (
                  <ArrowUpRight className="h-3.5 w-3.5" />
                ) : (
                  <ArrowDownRight className="h-3.5 w-3.5" />
                )}
                {fmtMoedaSinal(resHoje.desvioCaixaAtual)}
              </span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-4">
            <p className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wide text-[#5B7290]">
              <span>Receita Acumulada (M1–M{resultado.mesAtualIdx})</span>
              <TrendingUp className="h-3.5 w-3.5 text-emerald-500" />
            </p>
            <p className="mt-1 tabular-nums text-2xl font-extrabold text-[#0F1D33]">
              {formatMoeda(resHoje.receitaRealAcum)}
            </p>
            <div className="mt-1.5 flex items-center justify-between text-xs">
              <span className="text-[#5B7290]">Previsto: {formatMoeda(resHoje.receitaPrevistaAcum)}</span>
              <Badge variant={(resHoje.aderenciaReceitaPct ?? 0) >= 95 ? 'success' : 'warning'}>
                {resHoje.aderenciaReceitaPct !== null ? `${fmtPct(resHoje.aderenciaReceitaPct)} ader.` : 'Sem dados'}
              </Badge>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-4">
            <p className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wide text-[#5B7290]">
              <span>Resultado Acumulado (M1–M{resultado.mesAtualIdx})</span>
              <Target className="h-3.5 w-3.5 text-brand-500" />
            </p>
            <p
              className={`mt-1 tabular-nums text-2xl font-extrabold ${
                resHoje.resultadoRealAcum >= 0 ? 'text-emerald-700 dark:text-emerald-300' : 'text-rose-600 dark:text-rose-300'
              }`}
            >
              {fmtMoedaSinal(resHoje.resultadoRealAcum)}
            </p>
            <div className="mt-1.5 flex items-center justify-between text-xs">
              <span className="text-[#5B7290]">Previsto: {fmtMoedaSinal(resHoje.resultadoPrevistoAcum)}</span>
              <span
                className={`font-bold tabular-nums ${
                  resHoje.desvioResultadoAcum >= 0
                    ? 'text-emerald-700 dark:text-emerald-300'
                    : 'text-amber-700 dark:text-amber-300'
                }`}
              >
                {fmtMoedaSinal(resHoje.desvioResultadoAcum)}
              </span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-4">
            <p className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wide text-[#5B7290]">
              <span>Frota Ativa Real vs. Plano</span>
              <Car className="h-3.5 w-3.5 text-cyan-500" />
            </p>
            <p className="mt-1 tabular-nums text-2xl font-extrabold text-[#0F1D33]">
              {resHoje.frotaRealAtual}{' '}
              <span className="text-sm font-semibold text-[#5B7290]">
                / {resHoje.frotaPrevistaAtual} prev.
              </span>
            </p>
            <div className="mt-1.5 flex items-center justify-between text-xs">
              <span className="text-[#5B7290]">Meta final: {planoVisivel.metaVeiculos} carros</span>
              <span
                className={`font-bold ${
                  resHoje.desvioFrotaAtual >= 0
                    ? 'text-emerald-700 dark:text-emerald-300'
                    : 'text-amber-700 dark:text-amber-300'
                }`}
              >
                {resHoje.desvioFrotaAtual === 0
                  ? 'No prazo'
                  : resHoje.desvioFrotaAtual > 0
                    ? `+${resHoje.desvioFrotaAtual} adiantado`
                    : `${resHoje.desvioFrotaAtual} atrás`}
              </span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* 2 GRÁFICOS RECHARTS LADO A LADO: CAIXA ACUMULADO & RESULTADO MENSAL */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <Card>
          <CardHeader className="border-b border-[#EDF4FF]">
            <CardTitle className="text-sm">
              Caixa Acumulado: Plano Simulado vs. Realizado ({planoVisivel.horizonteMeses} meses)
            </CardTitle>
            <p className="text-xs text-[#5B7290]">
              A linha ciano mostra a curva prevista pelo plano; a linha esmeralda acompanha o caixa real mês a mês.
            </p>
          </CardHeader>
          <CardContent className="pt-4">
            <div className="h-[290px] w-full min-w-0">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={resultado.meses} margin={{ top: 10, right: 16, left: 4, bottom: 4 }}>
                  <defs>
                    <linearGradient id="paCaixaPrevGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#06B6D4" stopOpacity={0.28} />
                      <stop offset="95%" stopColor="#06B6D4" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.22)" vertical={false} />
                  <XAxis dataKey="rotuloCurto" tick={{ fill: '#64748B', fontSize: 11 }} axisLine={false} tickLine={false} />
                  <YAxis
                    tickFormatter={(v) => `R$ ${Math.round(Number(v) / 1000)}k`}
                    tick={{ fill: '#64748B', fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                    width={68}
                  />
                  <Tooltip content={<TooltipCaixaPlano />} />
                  <Legend wrapperStyle={{ fontSize: '11px' }} />
                  <ReferenceLine
                    y={planoVisivel.reservaMinima}
                    stroke="#F59E0B"
                    strokeDasharray="4 4"
                    strokeOpacity={planoVisivel.reservaMinima > 0 ? 0.85 : 0}
                  />
                  <ReferenceLine
                    y={planoVisivel.gatilhoCaixaNovaCompra}
                    stroke="#38BDF8"
                    strokeDasharray="5 4"
                    strokeOpacity={planoVisivel.regraCompraFutura === 'gatilho_caixa' ? 0.85 : 0}
                  />
                  <Area
                    type="monotone"
                    dataKey="caixaPrevisto"
                    name="Caixa Previsto (Plano)"
                    stroke="#06B6D4"
                    strokeWidth={2.2}
                    strokeDasharray="5 3"
                    fill="url(#paCaixaPrevGrad)"
                    isAnimationActive={false}
                  />
                  <Line
                    type="monotone"
                    dataKey="caixaReal"
                    name="Caixa Realizado"
                    stroke="#10B981"
                    strokeWidth={3}
                    dot={{ r: 3, fill: '#10B981' }}
                    connectNulls={false}
                    isAnimationActive={false}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="border-b border-[#EDF4FF]">
            <CardTitle className="text-sm">Resultado Mensal (Sobra Líquida): Previsto vs. Realizado</CardTitle>
            <p className="text-xs text-[#5B7290]">
              Compare mês a mês a sobra líquida simulada com a sobra real que entrou no Financeiro.
            </p>
          </CardHeader>
          <CardContent className="pt-4">
            <div className="h-[290px] w-full min-w-0">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={dadosGraficoResultado} margin={{ top: 10, right: 16, left: 4, bottom: 4 }} barGap={4}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.22)" vertical={false} />
                  <XAxis dataKey="rotuloCurto" tick={{ fill: '#64748B', fontSize: 11 }} axisLine={false} tickLine={false} />
                  <YAxis
                    tickFormatter={(v) => `R$ ${Math.round(Number(v) / 1000)}k`}
                    tick={{ fill: '#64748B', fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                    width={64}
                  />
                  <Tooltip content={<TooltipResultadoPlano />} />
                  <Legend wrapperStyle={{ fontSize: '11px' }} />
                  <ReferenceLine y={0} stroke="#64748B" strokeDasharray="3 3" />
                  <Bar
                    dataKey="resultadoPrevisto"
                    name="Sobra Prevista"
                    fill="#38BDF8"
                    radius={[4, 4, 0, 0]}
                    maxBarSize={24}
                    isAnimationActive={false}
                  />
                  <Bar
                    dataKey="resultadoReal"
                    name="Sobra Realizada"
                    fill="#10B981"
                    radius={[4, 4, 0, 0]}
                    maxBarSize={24}
                    isAnimationActive={false}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* CRONOGRAMA VISUAL DE COMPRAS DO PLANO */}
      <Card>
        <CardHeader className="border-b border-[#EDF4FF]">
          <CardTitle className="flex items-center gap-2 text-sm">
            <Calendar className="h-4 w-4 text-brand-600" />
            Cronograma de Compras de Carros ({resultado.marcosCompra.length} etapas até{' '}
            {resultado.resumoFinalPrevisto.frotaFinal} carros)
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {resultado.marcosCompra.map((marco) => {
              const concluido = resultado.frotaRealHoje >= marco.frotaAposCompra;
              const ehProximo = resultado.proximoMarcoCompra?.mes === marco.mes;
              return (
                <div
                  key={`${marco.mes}-${marco.frotaAposCompra}`}
                  className={`rounded-xl border p-3.5 text-xs ${
                    concluido
                      ? 'border-emerald-400/50 bg-emerald-50/60 dark:border-emerald-400/35 dark:bg-emerald-500/10'
                      : ehProximo
                        ? 'border-cyan-400/60 bg-[#F0F9FF] dark:border-cyan-400/45 dark:bg-[#081C36]'
                        : 'border-[#DCEBFF] bg-[#F8FBFF] dark:border-sky-400/20 dark:bg-[#08152C]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-extrabold text-[#0F1D33]">
                      {marco.mes === 0 ? 'Dia 1 (M0)' : `Mês ${marco.mes} · ${marco.rotuloCurto}`}
                    </span>
                    <Badge variant={concluido ? 'success' : ehProximo ? 'default' : 'warning'}>
                      {concluido ? 'Alcançado' : ehProximo ? 'Próxima' : 'Prevista'}
                    </Badge>
                  </div>
                  <p className="mt-1.5 font-semibold text-[#0F1D33]">
                    +{marco.quantidadeComprada} {marco.quantidadeComprada === 1 ? 'carro' : 'carros'} ({marco.forma}) →{' '}
                    {marco.frotaAposCompra} na frota
                  </p>
                  <p className="mt-0.5 text-[11px] text-[#5B7290]">{marco.motivo}</p>
                  <p className="mt-1 tabular-nums text-[11px] font-bold text-brand-700 dark:text-cyan-300">
                    Desembolso est.: {formatMoeda(marco.desembolsoEstimado)}
                  </p>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* TABELA DE ACOMPANHAMENTO MÊS A MÊS (PREVISTO vs. REALIZADO) */}
      <Card>
        <CardHeader className="flex flex-col gap-3 border-b border-[#EDF4FF] sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle className="text-sm">Acompanhamento Mês a Mês — Previsto vs. Realizado</CardTitle>
            <p className="text-xs text-[#5B7290]">
              Os dados reais entram automaticamente dos pagamentos baixados no Financeiro. Clique em &ldquo;Ajustar&rdquo; se
              quiser lançar uma nota ou ajuste manual em algum mês.
            </p>
          </div>
          <div className="inline-flex shrink-0 rounded-xl border border-[#DCEBFF] bg-[#F6FAFF] p-1 text-xs dark:border-sky-400/25 dark:bg-[#071327]">
            {(
              [
                { id: 'janela', label: 'Até atual + 6m' },
                { id: 'compras', label: 'Só compras' },
                { id: 'todos', label: `Todos (${planoVisivel.horizonteMeses}m)` },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setFiltroTabela(f.id)}
                className={`rounded-lg px-2.5 py-1 font-bold transition ${
                  filtroTabela === f.id
                    ? 'bg-brand-600 text-white'
                    : 'text-[#526680] hover:text-[#0F1D33] dark:text-sky-200/80'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </CardHeader>

        <CardContent className="overflow-x-auto pt-3">
          <table className="w-full min-w-[920px] text-left text-xs">
            <thead>
              <tr className="border-b border-[#E1EEFF] text-[10px] uppercase tracking-wider text-[#5B7290] dark:border-sky-400/15">
                <th className="py-2 pr-2">Mês</th>
                <th className="px-2 py-2 text-center">Frota (P / R)</th>
                <th className="px-2 py-2 text-right">Receita Prev.</th>
                <th className="px-2 py-2 text-right">Receita Real</th>
                <th className="px-2 py-2 text-right">Sobra Prev.</th>
                <th className="px-2 py-2 text-right">Sobra Real</th>
                <th className="px-2 py-2 text-right">Caixa Prev.</th>
                <th className="px-2 py-2 text-right">Caixa Real</th>
                <th className="px-2 py-2 text-center">Status</th>
                <th className="py-2 pl-2 text-right">Ação</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EDF4FF] dark:divide-sky-400/10">
              {mesesTabela.map((m) => {
                const editandoLinha = mesEditandoYm === m.mesCalendario;
                return (
                  <tr
                    key={m.mes}
                    className={
                      m.ehMesAtual
                        ? 'bg-[#EAF4FF]/70 font-semibold dark:bg-cyan-500/10'
                        : m.comprasNoMes > 0
                          ? 'bg-emerald-50/40 dark:bg-emerald-500/[0.05]'
                          : ''
                    }
                  >
                    <td className="py-2.5 pr-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-bold text-[#0F1D33]">
                          M{m.mes} · {m.rotuloCurto}
                        </span>
                        {m.ehMesAtual && <Badge variant="default">Atual</Badge>}
                        {m.comprasNoMes > 0 && <Badge variant="success">+{m.comprasNoMes} carro</Badge>}
                      </div>
                      {m.notaManual && <p className="mt-0.5 text-[10px] text-[#5B7290]">{m.notaManual}</p>}
                    </td>
                    <td className="px-2 py-2.5 text-center tabular-nums">
                      <span className="text-[#526680]">{m.frotaAtiva}</span>
                      {' / '}
                      <strong className="text-[#0F1D33]">{m.frotaReal ?? '—'}</strong>
                    </td>
                    <td className="px-2 py-2.5 text-right tabular-nums text-[#526680]">
                      {formatMoeda(m.receitaPrevista)}
                    </td>
                    <td className="px-2 py-2.5 text-right tabular-nums font-semibold text-[#0F1D33]">
                      {m.receitaReal !== null ? formatMoeda(m.receitaReal) : '—'}
                    </td>
                    <td className="px-2 py-2.5 text-right tabular-nums text-[#526680]">
                      {fmtMoedaSinal(m.resultadoPrevisto)}
                    </td>
                    <td
                      className={`px-2 py-2.5 text-right tabular-nums font-bold ${
                        m.resultadoReal === null
                          ? 'text-[#7A90AD]'
                          : m.desvioResultado !== null && m.desvioResultado >= 0
                            ? 'text-emerald-700 dark:text-emerald-300'
                            : 'text-amber-700 dark:text-amber-300'
                      }`}
                    >
                      {m.resultadoReal !== null ? fmtMoedaSinal(m.resultadoReal) : '—'}
                    </td>
                    <td className="px-2 py-2.5 text-right tabular-nums text-[#526680]">
                      {formatMoeda(m.caixaPrevisto)}
                    </td>
                    <td
                      className={`px-2 py-2.5 text-right tabular-nums font-bold ${
                        m.caixaReal === null
                          ? 'text-[#7A90AD]'
                          : m.desvioCaixa !== null && m.desvioCaixa >= 0
                            ? 'text-emerald-700 dark:text-emerald-300'
                            : 'text-amber-700 dark:text-amber-300'
                      }`}
                    >
                      {m.caixaReal !== null ? formatMoeda(m.caixaReal) : '—'}
                    </td>
                    <td className="px-2 py-2.5 text-center">
                      {m.statusMes === 'acima' && <Badge variant="success">Acima</Badge>}
                      {m.statusMes === 'no_trilho' && <Badge variant="default">No trilho</Badge>}
                      {m.statusMes === 'abaixo' && <Badge variant="warning">Abaixo</Badge>}
                      {m.statusMes === 'sem_lancamentos' && (
                        <span className="text-[11px] text-[#7A90AD]">Aguardando</span>
                      )}
                      {m.statusMes === 'futuro' && <span className="text-[11px] text-[#7A90AD]">Futuro</span>}
                    </td>
                    <td className="py-2.5 pl-2 text-right">
                      {m.ehPassadoOuAtual && (
                        <button
                          type="button"
                          onClick={() => (editandoLinha ? setMesEditandoYm(null) : abrirAjusteMes(m))}
                          className="inline-flex items-center gap-1 rounded-lg border border-[#DCEBFF] bg-white px-2 py-1 text-[11px] font-semibold text-[#0F1D33] hover:bg-[#EAF3FF] dark:border-sky-400/25 dark:bg-[#08152C] dark:text-sky-200"
                        >
                          {editandoLinha ? <X className="h-3 w-3" /> : <Edit3 className="h-3 w-3" />}
                          {editandoLinha ? 'Fechar' : 'Ajustar'}
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          {/* Editor inline do mês selecionado */}
          {mesEditandoYm && (
            <div className="mt-4 rounded-2xl border border-brand-400/45 bg-[#F4FAFF] p-4 dark:border-cyan-400/35 dark:bg-[#081A33]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-bold text-[#0F1D33]">
                  Ajuste manual / observação da competência {mesEditandoYm} (deixe vazio para puxar 100% do Financeiro)
                </p>
                <div className="flex items-center gap-2">
                  <Button type="button" variant="secondary" size="sm" onClick={() => limparAjusteMes(mesEditandoYm)}>
                    Voltar ao automático
                  </Button>
                  <Button type="button" size="sm" onClick={() => salvarAjusteMes(mesEditandoYm)}>
                    <Save className="h-3.5 w-3.5" />
                    Salvar mês
                  </Button>
                </div>
              </div>
              <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
                <div className="space-y-1">
                  <Label className="text-[11px]">Receita real (R$)</Label>
                  <CurrencyInput
                    className="h-8 text-right text-xs tabular-nums"
                    value={ajusteDraft.receitaManual ?? 0}
                    onChange={(v) => setAjusteDraft((d) => ({ ...d, receitaManual: v }))}
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-[11px]">Despesa real (R$)</Label>
                  <CurrencyInput
                    className="h-8 text-right text-xs tabular-nums"
                    value={ajusteDraft.despesaManual ?? 0}
                    onChange={(v) => setAjusteDraft((d) => ({ ...d, despesaManual: v }))}
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-[11px]">Caixa real fim mês (R$)</Label>
                  <CurrencyInput
                    className="h-8 text-right text-xs tabular-nums"
                    value={ajusteDraft.caixaManual ?? 0}
                    onChange={(v) => setAjusteDraft((d) => ({ ...d, caixaManual: v }))}
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-[11px]">Frota real (carros)</Label>
                  <NumberInput
                    integer
                    min={0}
                    max={200}
                    className="h-8 text-right text-xs tabular-nums"
                    value={ajusteDraft.frotaManual ?? resultado.frotaRealHoje}
                    onChange={(v) => setAjusteDraft((d) => ({ ...d, frotaManual: v }))}
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-[11px]">Observação do mês</Label>
                  <Input
                    className="h-8 text-xs"
                    placeholder="Ex.: compra do B03X, aporte..."
                    value={ajusteDraft.nota ?? ''}
                    onChange={(e) => setAjusteDraft((d) => ({ ...d, nota: e.target.value }))}
                  />
                </div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
