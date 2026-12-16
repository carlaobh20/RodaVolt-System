import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  Briefcase,
  Building2,
  Car,
  CheckCircle2,
  Handshake,
  Presentation,
  RotateCcw,
  ShieldAlert,
  SlidersHorizontal,
  TrendingUp,
  Users,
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
import { Label } from '@/shared/components/ui/label';
import { CurrencyInput, NumberInput } from '@/shared/components/ui/NumericInputs';
import { formatMoeda } from '@/shared/lib/format';
import {
  calcularCapitalTerceiros,
  PREMISSAS_PADRAO_TERCEIROS,
  PRESETS_CAPITAL_TERCEIROS,
  type ModalidadeOperacaoTerceiros,
  type ModeloCobrancaGestao,
  type PrazoTerceirosMeses,
  type PremissasCapitalTerceiros,
} from '../intelligence/capitalTerceiros';

const STORAGE_KEY = 'rodavolt_simulador_capital_terceiros_v1';

function carregarPremissasSalvas(): PremissasCapitalTerceiros {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return PREMISSAS_PADRAO_TERCEIROS;
    const parsed = JSON.parse(raw) as Partial<PremissasCapitalTerceiros>;
    return { ...PREMISSAS_PADRAO_TERCEIROS, ...parsed };
  } catch {
    return PREMISSAS_PADRAO_TERCEIROS;
  }
}

function fmtMoedaSinal(v: number): string {
  if (v > 0) return `+${formatMoeda(v)}`;
  if (v < 0) return `-${formatMoeda(Math.abs(v))}`;
  return formatMoeda(0);
}

function fmtPct(v: number | null, casas = 1): string {
  if (v === null || !Number.isFinite(v)) return '—';
  return `${v.toFixed(casas).replace('.', ',')}%`;
}

function fmtPctSinal(v: number, casas = 1): string {
  if (!Number.isFinite(v)) return '—';
  const sinal = v > 0 ? '+' : '';
  return `${sinal}${v.toFixed(casas).replace('.', ',')}%`;
}

function fmtK(v: number): string {
  if (!Number.isFinite(v)) return 'R$ 0';
  if (Math.abs(v) >= 1000) {
    const k = v / 1000;
    const texto = Number.isInteger(k) ? String(k) : k.toFixed(1).replace('.', ',');
    return `R$ ${texto}k`;
  }
  return formatMoeda(v);
}

type PontoGraficoApresentacao = {
  mes: number;
  rotulo: string;
  patrimonioRodaVolt: number;
  patrimonioCdi: number;
  caixaRecebido: number;
  rentabRodaVoltPct: number;
  rentabCdiPct: number;
  spreadPct: number;
  ganhoExtraReais: number;
};

type TooltipInvestidorProps = {
  active?: boolean;
  payload?: ReadonlyArray<{ payload?: PontoGraficoApresentacao }>;
  taxaCurta: string;
  cdiAaPct: number;
  carrosInvestidor: 1 | 2 | 3;
};

function TooltipPatrimonioInvestidor({
  active,
  payload,
  taxaCurta,
  cdiAaPct,
  carrosInvestidor,
}: TooltipInvestidorProps) {
  if (!active || !payload?.length) return null;
  const ponto = payload[0]?.payload;
  if (!ponto) return null;

  const positivo = ponto.ganhoExtraReais >= 0;

  return (
    <div className="min-w-[230px] rounded-xl border border-sky-400/35 bg-[#07142B] p-3 text-xs text-slate-100 shadow-xl">
      <p className="mb-2 border-b border-sky-400/20 pb-1.5 font-bold text-white">
        Mês {ponto.mes} · {carrosInvestidor} {carrosInvestidor === 1 ? 'carro' : 'carros'}
      </p>
      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-4">
          <span className="flex items-center gap-1.5 text-emerald-300">
            <span className="h-2 w-2 rounded-full bg-emerald-400" />
            RodaVolt ({taxaCurta} ADM)
          </span>
          <strong className="tabular-nums text-white">{formatMoeda(ponto.patrimonioRodaVolt)}</strong>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="flex items-center gap-1.5 text-amber-300">
            <span className="h-2 w-2 rounded-full bg-amber-400" />
            CDI ({fmtPct(cdiAaPct, 2)} a.a.)
          </span>
          <strong className="tabular-nums text-slate-200">{formatMoeda(ponto.patrimonioCdi)}</strong>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="flex items-center gap-1.5 text-sky-300">
            <span className="h-2 w-2 rounded-full bg-sky-400" />
            Caixa já recebido
          </span>
          <strong className="tabular-nums text-sky-200">{formatMoeda(ponto.caixaRecebido)}</strong>
        </div>
      </div>
      <div
        className={`mt-2 flex items-center justify-between rounded-lg px-2 py-1 text-[11px] font-bold ${
          positivo ? 'bg-emerald-500/20 text-emerald-300' : 'bg-amber-500/20 text-amber-300'
        }`}
      >
        <span>Diferença vs. CDI</span>
        <span className="tabular-nums">{fmtMoedaSinal(ponto.ganhoExtraReais)}</span>
      </div>
    </div>
  );
}

function TooltipRentabilidadeInvestidor({
  active,
  payload,
  taxaCurta,
  cdiAaPct,
  carrosInvestidor,
}: TooltipInvestidorProps) {
  if (!active || !payload?.length) return null;
  const ponto = payload[0]?.payload;
  if (!ponto) return null;

  const positivo = ponto.spreadPct >= 0;

  return (
    <div className="min-w-[230px] rounded-xl border border-sky-400/35 bg-[#07142B] p-3 text-xs text-slate-100 shadow-xl">
      <p className="mb-2 border-b border-sky-400/20 pb-1.5 font-bold text-white">
        Mês {ponto.mes} · Retorno sobre o Capital
      </p>
      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-4">
          <span className="flex items-center gap-1.5 text-emerald-300">
            <span className="h-2 w-2 rounded-full bg-emerald-400" />
            RodaVolt ({taxaCurta} ADM)
          </span>
          <strong className="tabular-nums text-emerald-200">{fmtPctSinal(ponto.rentabRodaVoltPct)}</strong>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="flex items-center gap-1.5 text-amber-300">
            <span className="h-2 w-2 rounded-full bg-amber-400" />
            CDI ({fmtPct(cdiAaPct, 2)} a.a.)
          </span>
          <strong className="tabular-nums text-amber-200">{fmtPctSinal(ponto.rentabCdiPct)}</strong>
        </div>
      </div>
      <div
        className={`mt-2 space-y-0.5 rounded-lg px-2 py-1.5 text-[11px] font-bold ${
          positivo ? 'bg-emerald-500/20 text-emerald-300' : 'bg-amber-500/20 text-amber-300'
        }`}
      >
        <div className="flex items-center justify-between gap-4">
          <span>Spread sobre CDI</span>
          <span className="tabular-nums">
            {ponto.spreadPct > 0 ? '+' : ''}
            {ponto.spreadPct.toFixed(1).replace('.', ',')} p.p.
          </span>
        </div>
        <div className="flex items-center justify-between gap-4 text-[10px] opacity-90">
          <span>Ganho extra ({carrosInvestidor} {carrosInvestidor === 1 ? 'carro' : 'carros'})</span>
          <span className="tabular-nums">{fmtMoedaSinal(ponto.ganhoExtraReais)}</span>
        </div>
      </div>
    </div>
  );
}

function CampoMoeda({
  id,
  label,
  valor,
  onChange,
}: {
  id: string;
  label: string;
  valor: number;
  onChange: (v: number) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-2">
      <Label htmlFor={id} className="text-xs font-medium text-[#4A6282]">
        {label}
      </Label>
      <div className="relative w-32 shrink-0">
        <span className="pointer-events-none absolute left-2 top-1/2 -translate-y-1/2 text-[11px] text-[#7A90AD]">R$</span>
        <CurrencyInput
          id={id}
          className="h-8 pl-7 pr-2 text-right text-xs tabular-nums"
          value={valor || 0}
          onChange={onChange}
        />
      </div>
    </div>
  );
}

function CampoNumero({
  id,
  label,
  valor,
  sufixo,
  integer = false,
  min = 0,
  max,
  onChange,
}: {
  id: string;
  label: string;
  valor: number;
  sufixo?: string;
  integer?: boolean;
  min?: number;
  max?: number;
  onChange: (v: number) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-2">
      <Label htmlFor={id} className="text-xs font-medium text-[#4A6282]">
        {label}
      </Label>
      <div className="relative flex w-32 shrink-0 items-center">
        <NumberInput
          id={id}
          integer={integer}
          min={min}
          max={max}
          className={`h-8 text-right text-xs tabular-nums ${sufixo ? 'pr-8' : 'pr-2'}`}
          value={Number.isFinite(valor) ? valor : 0}
          onChange={onChange}
        />
        {sufixo && (
          <span className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-[11px] text-[#7A90AD]">
            {sufixo}
          </span>
        )}
      </div>
    </div>
  );
}

export function SimuladorCapitalTerceiros() {
  const [premissas, setPremissas] = useState<PremissasCapitalTerceiros>(() => carregarPremissasSalvas());
  const [presetAtivo, setPresetAtivo] = useState<string | null>('amigo-assinatura-135k');
  const [modoComparacao, setModoComparacao] = useState<'reaplicando_cdi' | 'sem_reaplicar'>('reaplicando_cdi');
  const [carrosInvestidor, setCarrosInvestidor] = useState<1 | 2 | 3>(1);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(premissas));
    } catch {
      // ignora erro de privacidade
    }
  }, [premissas]);

  const resultado = useMemo(() => calcularCapitalTerceiros(premissas), [premissas]);

  function atualizar(patch: Partial<PremissasCapitalTerceiros>) {
    setPresetAtivo(null);
    setPremissas((prev) => ({ ...prev, ...patch }));
  }

  function aplicarPreset(id: string) {
    const found = PRESETS_CAPITAL_TERCEIROS.find((x) => x.id === id);
    if (!found) return;
    setPresetAtivo(found.id);
    setPremissas(found.premissas);
  }

  function mudarModalidade(mod: ModalidadeOperacaoTerceiros) {
    atualizar({
      modalidade: mod,
      aluguelSemanal: mod === 'assinatura' ? 1700 : 1400,
      efetividadePct: mod === 'assinatura' ? 97 : 86.4,
      rachaDespesasMotoristaPct: mod === 'assinatura' ? 50 : 0,
    });
  }

  function alternarCompra(forma: 'avista' | 'financiado') {
    if (forma === 'avista') {
      atualizar({ formaAquisicao: 'avista', valorEntrada: premissas.precoVeiculo });
    } else {
      const ent =
        premissas.valorEntrada >= premissas.precoVeiculo || premissas.valorEntrada <= 0
          ? Math.round(premissas.precoVeiculo * 0.3)
          : premissas.valorEntrada;
      atualizar({
        formaAquisicao: 'financiado',
        valorEntrada: ent,
        prazoFinanciamentoMeses: premissas.horizonteMeses,
      });
    }
  }

  const usarReaplicado = modoComparacao === 'reaplicando_cdi';
  const inv = resultado.investidor;
  const rv = resultado.rodavolt;

  const invLucro = usarReaplicado ? inv.lucroTotalComCdi : inv.lucroTotalSemCdi;
  const invLucroAno = usarReaplicado ? inv.lucroAnualMedioComCdi : inv.lucroAnualMedioSemCdi;
  const invRentabAa = usarReaplicado ? inv.rentabAnualComCdiPct : inv.rentabAnualSemCdiPct;
  const invRentabAm = usarReaplicado ? inv.rentabMensalComCdiPct : inv.rentabMensalSemCdiPct;
  const invPctCdi = usarReaplicado ? inv.pctDoCdiComCdi : inv.pctDoCdiSemCdi;
  const invVsCdi = usarReaplicado ? inv.diferencaVsCdiComCdi : inv.diferencaVsCdiSemCdi;
  const invFinal = usarReaplicado ? inv.patrimonioComCdi : inv.totalSemCdi;
  const invPremioPp = usarReaplicado ? inv.premioRiscoAnualComCdiPp : inv.premioRiscoAnualSemCdiPp;
  const nivelRiscoAtivo: 'forte' | 'apertado' | 'nao_compensa' =
    inv.sobraLiquidaMensal >= 0 && inv.saldoDevedorNoFim <= 100 && invPremioPp !== null
      ? invPremioPp >= 8
        ? 'forte'
        : invPremioPp >= 2
          ? 'apertado'
          : 'nao_compensa'
      : 'nao_compensa';
  const invLucroPctTotal = inv.capitalInvestido > 0 ? (invLucro / inv.capitalInvestido) * 100 : 0;
  const parteDonoCustosPct = premissas.modalidade === 'assinatura' ? 100 - premissas.rachaDespesasMotoristaPct : 100;

  const taxaDescricao =
    premissas.modeloCobranca === 'pct_receita'
      ? `${premissas.taxaPctReceita}% da receita`
      : premissas.modeloCobranca === 'pct_lucro'
        ? `${premissas.taxaPctLucro}% do lucro op.`
        : `${formatMoeda(premissas.taxaFixaMensalPorCarro)}/mês fixo`;

  const taxaCurta =
    premissas.modeloCobranca === 'pct_receita'
      ? `${premissas.taxaPctReceita}%`
      : premissas.modeloCobranca === 'pct_lucro'
        ? `${premissas.taxaPctLucro}% lucro`
        : `${formatMoeda(premissas.taxaFixaMensalPorCarro)}/m`;

  const serieApresentacao = useMemo<PontoGraficoApresentacao[]>(() => {
    return resultado.serieMensalInvestidor.map((pt) => {
      const patrimonioRodaVolt =
        (usarReaplicado ? pt.patrimonioRodaVoltComCdi : pt.patrimonioRodaVoltSemCdi) * carrosInvestidor;
      const patrimonioCdi = pt.patrimonioCdi * carrosInvestidor;
      const caixaRecebido = (usarReaplicado ? pt.caixaRecebidoComCdi : pt.caixaRecebidoSemCdi) * carrosInvestidor;
      const rentabRodaVoltPct = usarReaplicado ? pt.rentabRodaVoltComCdiPct : pt.rentabRodaVoltSemCdiPct;
      const rentabCdiPct = pt.rentabCdiPct;
      return {
        mes: pt.mes,
        rotulo: pt.rotulo,
        patrimonioRodaVolt: Math.round(patrimonioRodaVolt * 100) / 100,
        patrimonioCdi: Math.round(patrimonioCdi * 100) / 100,
        caixaRecebido: Math.round(caixaRecebido * 100) / 100,
        rentabRodaVoltPct,
        rentabCdiPct,
        spreadPct: Math.round((rentabRodaVoltPct - rentabCdiPct) * 100) / 100,
        ganhoExtraReais: Math.round((patrimonioRodaVolt - patrimonioCdi) * 100) / 100,
      };
    });
  }, [resultado.serieMensalInvestidor, usarReaplicado, carrosInvestidor]);

  const ticksMeses = useMemo(
    () => Array.from({ length: Math.floor(premissas.horizonteMeses / 6) + 1 }, (_, i) => i * 6),
    [premissas.horizonteMeses]
  );

  const pontoFinalApresentacao = serieApresentacao[serieApresentacao.length - 1];

  return (
    <div className="space-y-6">
      {/* 1. Cabeçalho, Escala de Carros de Terceiros e 5 Presets Prontos */}
      <Card>
        <CardContent className="space-y-4 pt-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-cyan-700 dark:text-cyan-300">
                <Handshake className="h-3.5 w-3.5" />
                Administração &amp; Rentabilidade sobre Capital de Terceiros (CAPEX R$ 0)
              </p>
              <h2 className="mt-0.5 text-base font-bold text-[#0F1D33]">
                Simule gerir carros de amigos e investidores — os dois lados na ponta do lápis
              </h2>
              <p className="mt-0.5 text-xs text-[#5B7290]">
                Seu amigo compra o carro (à vista ou financiado), a RodaVolt encontra o motorista (Assinatura ou Aluguel), administra tudo e cobra a taxa de gestão sem imobilizar capital próprio.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex items-center gap-1 rounded-xl border border-[#DCEBFF] bg-[#F6FAFF] p-1 dark:border-sky-400/25 dark:bg-[#071327]">
                <span className="px-2 text-[11px] font-semibold text-[#5B7290]">Frota de terceiros:</span>
                {[1, 5, 10, 20, 30, 50].map((qtd) => (
                  <button
                    key={qtd}
                    type="button"
                    onClick={() => atualizar({ quantidadeCarros: qtd })}
                    className={`rounded-lg px-2.5 py-1 text-xs font-bold transition ${
                      premissas.quantidadeCarros === qtd
                        ? 'bg-brand-600 text-white shadow-sm'
                        : 'text-[#526680] hover:text-[#0F1D33] dark:text-sky-200/80 dark:hover:text-white'
                    }`}
                  >
                    {qtd}
                  </button>
                ))}
              </div>
              <Button type="button" variant="secondary" size="sm" onClick={() => aplicarPreset('amigo-assinatura-135k')}>
                <RotateCcw className="h-3.5 w-3.5" />
                Resetar
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-5">
            {PRESETS_CAPITAL_TERCEIROS.map((preset) => {
              const ativo = presetAtivo === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => aplicarPreset(preset.id)}
                  className={`rounded-xl border px-3 py-2.5 text-left transition ${
                    ativo
                      ? 'border-brand-500 bg-[#EAF3FF] shadow-sm dark:border-[#00D4FF]/70 dark:bg-[#0E2447] dark:shadow-[0_0_16px_rgba(0,212,255,0.16)]'
                      : 'border-[#E1EEFF] bg-[#F8FBFF] hover:border-brand-300 hover:bg-[#F0F7FF] dark:border-sky-400/20 dark:bg-[#081327] dark:hover:border-sky-400/45 dark:hover:bg-[#0D1E3B]'
                  }`}
                >
                  <p className={`text-xs font-bold ${ativo ? 'text-brand-700 dark:text-[#38BDF8]' : 'text-[#0F1D33]'}`}>
                    {preset.nome}
                  </p>
                  <p className="mt-0.5 text-[11px] leading-snug text-[#5B7290]">{preset.subtitulo}</p>
                </button>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* 2. HERO DUPLO — OS 2 LADOS DO NEGÓCIO (INVESTIDOR vs. RODAVOLT GESTORA) */}
      <Card className="border-[#CFE3FF]">
        <CardHeader className="flex flex-col gap-3 border-b border-[#EDF4FF] sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-brand-600">
              Os 2 lados do negócio · {premissas.modalidade === 'assinatura' ? 'Plano Assinatura' : 'Aluguel Tradicional'} ({premissas.horizonteMeses}m) · Taxa {taxaDescricao}
            </p>
            <CardTitle className="mt-0.5 text-lg">
              {rv.quantidadeCarros === 1
                ? '1 carro de investidor (seu amigo) gerido pela RodaVolt'
                : `${rv.quantidadeCarros} carros de terceiros sob gestão (${formatMoeda(rv.capitalTerceirosGeridoAum)} de frota sem CAPEX)`}
            </CardTitle>
          </div>

          <div className="inline-flex shrink-0 rounded-xl border border-[#DCEBFF] bg-[#F6FAFF] p-1 text-xs dark:border-sky-400/25 dark:bg-[#071327]">
            <button
              type="button"
              onClick={() => setModoComparacao('reaplicando_cdi')}
              className={`rounded-lg px-3 py-1.5 font-semibold transition ${
                usarReaplicado ? 'bg-brand-600 text-white shadow-sm' : 'text-[#526680] hover:text-[#0F1D33] dark:text-sky-200/80'
              }`}
            >
              Comparação justa (sobras no CDI)
            </button>
            <button
              type="button"
              onClick={() => setModoComparacao('sem_reaplicar')}
              className={`rounded-lg px-3 py-1.5 font-semibold transition ${
                !usarReaplicado ? 'bg-brand-600 text-white shadow-sm' : 'text-[#526680] hover:text-[#0F1D33] dark:text-sky-200/80'
              }`}
            >
              Dinheiro parado (0%/mês)
            </button>
          </div>
        </CardHeader>

        <CardContent className="space-y-5 pt-5">
          {/* Banner de Veredito Ganha-Ganha */}
          <div
            className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border p-4 ${
              resultado.veredito.status === 'ganha_ganha'
                ? 'border-emerald-400/60 bg-emerald-50/70 dark:border-emerald-400/40 dark:bg-emerald-500/10'
                : 'border-amber-400/60 bg-amber-50/70 dark:border-amber-400/40 dark:bg-amber-500/10'
            }`}
          >
            <div className="flex items-start gap-2.5">
              {resultado.veredito.status === 'ganha_ganha' ? (
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-300" />
              ) : (
                <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600 dark:text-amber-300" />
              )}
              <div>
                <p
                  className={`text-sm font-bold ${
                    resultado.veredito.status === 'ganha_ganha'
                      ? 'text-emerald-900 dark:text-emerald-200'
                      : 'text-amber-900 dark:text-amber-200'
                  }`}
                >
                  {resultado.veredito.titulo}
                </p>
                <p
                  className={`mt-0.5 text-xs leading-relaxed ${
                    resultado.veredito.status === 'ganha_ganha'
                      ? 'text-emerald-800/90 dark:text-emerald-100/85'
                      : 'text-amber-800/90 dark:text-amber-100/85'
                  }`}
                >
                  {resultado.veredito.resumo}
                </p>
              </div>
            </div>
            <Badge variant={resultado.veredito.status === 'ganha_ganha' ? 'success' : 'warning'}>
              {resultado.veredito.status === 'ganha_ganha' ? 'Ganha-Ganha' : 'Ajustar taxa / premissas'}
            </Badge>
          </div>

          {/* Grid Duplo: Lado do Investidor (Amigo) vs. Lado da RodaVolt (Gestora) */}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            {/* LADO 1: INVESTIDOR / AMIGO */}
            <div
              className={`relative flex flex-col justify-between overflow-hidden rounded-2xl border p-5 ${
                inv.fechaParaInvestidor
                  ? 'border-emerald-500/70 bg-white shadow-[0_6px_24px_rgba(16,185,129,0.12)] dark:border-emerald-400/60 dark:bg-[#09212E]'
                  : 'border-amber-400/60 bg-[#FFFDF7] dark:border-amber-400/40 dark:bg-[#1B170C]'
              }`}
            >
              <span
                aria-hidden
                className={`absolute inset-x-0 top-0 h-1 ${
                  inv.fechaParaInvestidor
                    ? 'bg-gradient-to-r from-emerald-500 via-emerald-300 to-emerald-500'
                    : 'bg-gradient-to-r from-amber-500 via-amber-300 to-amber-500'
                }`}
              />
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-2 text-sm font-extrabold text-[#0F1D33]">
                    <Users className="h-4 w-4 text-emerald-500" />
                    1. Lado do Investidor / Amigo (por 1 carro)
                  </span>
                  <Badge variant={inv.fechaParaInvestidor ? 'success' : 'warning'}>
                    {invPctCdi !== null ? `${Math.round(invPctCdi)}% do CDI` : 'Abaixo do CDI'}
                  </Badge>
                </div>
                <p className="mt-1 text-xs text-[#5B7290]">
                  Tela pronta para mostrar ao amigo: ele coloca o capital, não gerencia nada e recebe o repasse líquido todo mês (CDI ref.:{' '}
                  <strong>{fmtPct(inv.cdiTaxaLiquidaAaPct, 2)} a.a. líq.</strong>).
                </p>

                <div className="mt-4 space-y-1.5 border-t border-[#E1EEFF] pt-3 text-xs">
                  <div className="flex justify-between gap-2 pb-1">
                    <span className="font-semibold text-[#526680]">
                      Capital colocado hoje ({premissas.formaAquisicao === 'avista' ? 'à vista' : 'entrada financ.'} + setup)
                    </span>
                    <strong className="tabular-nums text-[#0F1D33]">{formatMoeda(inv.capitalInvestido)}</strong>
                  </div>

                  {/* DRE Mensal Completo — fecha ao centavo */}
                  <p className="pt-1 text-[10px] font-bold uppercase tracking-wider text-[#647B99]">
                    DRE mensal do carro (tudo discriminado)
                  </p>
                  <div className="flex justify-between gap-2">
                    <span className="text-[#526680]">+ Receita efetiva do carro</span>
                    <strong className="tabular-nums text-[#0F1D33]">+{formatMoeda(inv.receitaEfetivaMensal)}/mês</strong>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-[#526680]">
                      − Custos do carro ({parteDonoCustosPct}% dono: seguro, IPVA, manut., rastr.)
                    </span>
                    <strong className="tabular-nums text-rose-700 dark:text-rose-300">
                      -{formatMoeda(inv.custoCarroDonoMensal)}/mês
                    </strong>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-[#526680]">− Taxa ADM paga à RodaVolt ({taxaDescricao})</span>
                    <strong className="tabular-nums text-cyan-700 dark:text-cyan-300">
                      -{formatMoeda(inv.taxaAdmMensal)}/mês
                    </strong>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-[#526680]">
                      − Imposto do investidor ({premissas.aliquotaImpostoInvestidorPct}%)
                    </span>
                    <strong className="tabular-nums text-rose-700 dark:text-rose-300">
                      -{formatMoeda(inv.impostoMensal)}/mês
                    </strong>
                  </div>
                  {inv.parcelaBancoMes1 > 0 && (
                    <div className="flex justify-between gap-2">
                      <span className="text-[#526680]">− Parcela do banco ({premissas.prazoFinanciamentoMeses}×)</span>
                      <strong className="tabular-nums text-amber-700 dark:text-amber-300">
                        -{formatMoeda(inv.parcelaBancoMes1)}/mês
                      </strong>
                    </div>
                  )}
                  <div className="flex justify-between gap-2 border-t border-[#E1EEFF] pt-1.5">
                    <span className="font-bold text-[#0F1D33]">
                      = Repasse líquido livre na conta ({fmtPct(inv.cashOnCashMensalPct, 2)} a.m. fluxo)
                    </span>
                    <strong
                      className={`tabular-nums text-sm font-extrabold ${
                        inv.sobraLiquidaMensal >= 0 ? 'text-emerald-700 dark:text-emerald-300' : 'text-red-600'
                      }`}
                    >
                      {fmtMoedaSinal(inv.sobraLiquidaMensal)}/mês
                    </strong>
                  </div>
                </div>

                {/* Cofre CDI no fim do contrato: quanto saca em dinheiro vivo */}
                <div className="mt-3 space-y-1.5 rounded-xl border border-[#DCEBFF] bg-[#F8FBFF] p-3 text-xs dark:border-sky-400/20 dark:bg-[#07152B]">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-brand-700 dark:text-cyan-300">
                    Cofre no fim de {premissas.horizonteMeses}m — quanto ele saca em dinheiro vivo
                  </p>
                  <div className="flex justify-between gap-2">
                    <span className="text-[#526680]">
                      Soma pura das {premissas.horizonteMeses} parcelas ({premissas.horizonteMeses} ×{' '}
                      {formatMoeda(inv.sobraLiquidaMensal)})
                    </span>
                    <strong className="tabular-nums text-[#0F1D33]">{formatMoeda(inv.totalRepassesPuros)}</strong>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-[#526680]">
                      + Juros reaplicando as sobras no CDI ({fmtPct(inv.cdiTaxaLiquidaAmPct, 2)} a.m.)
                    </span>
                    <strong className="tabular-nums text-cyan-700 dark:text-cyan-300">
                      {usarReaplicado ? fmtMoedaSinal(inv.jurosCdiSobreRepasses) : 'R$ 0,00 (sem reaplicar)'}
                    </strong>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-[#526680]">+ Valor do carro no Mês {premissas.horizonteMeses}</span>
                    <strong
                      className={`tabular-nums ${
                        premissas.modalidade === 'assinatura' && inv.valorFinalAtivo <= 0
                          ? 'text-amber-700 dark:text-amber-300'
                          : 'text-emerald-700 dark:text-emerald-300'
                      }`}
                    >
                      {premissas.modalidade === 'assinatura' && inv.valorFinalAtivo <= 0
                        ? 'R$ 0,00 (passa p/ motorista)'
                        : fmtMoedaSinal(inv.valorFinalAtivo)}
                    </strong>
                  </div>
                  <div className="flex justify-between gap-2 border-t border-[#DCEBFF] pt-1.5 dark:border-sky-400/20">
                    <span className="font-bold text-[#0F1D33]">
                      = SAQUE TOTAL EM DINHEIRO NO MÊS {premissas.horizonteMeses}
                    </span>
                    <strong className="tabular-nums text-sm font-extrabold text-[#0F1D33]">
                      {formatMoeda(invFinal)}
                    </strong>
                  </div>
                  <p className="text-[11px] text-[#5B7290]">
                    No CDI líquido (risco zero), os {formatMoeda(inv.capitalInvestido)} viram{' '}
                    <strong>{formatMoeda(inv.capitalInvestido + inv.cdiLucroMesmoCapital)}</strong> (Payback na RodaVolt:{' '}
                    <strong>{inv.paybackMeses !== null ? `Mês ${inv.paybackMeses}` : `Mês ${premissas.horizonteMeses}`}</strong>).
                  </p>
                </div>
              </div>

              <div className="mt-4 space-y-2.5 rounded-xl border border-[#E1EEFF] bg-[#F5F9FF] p-4 dark:border-sky-400/20 dark:bg-[#050D1E]">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="text-[11px] font-medium text-[#5B7290]">
                      Lucro líquido real ({premissas.horizonteMeses}m) · {fmtMoedaSinal(invLucroAno)}/ano
                    </p>
                    <p
                      className={`mt-0.5 tabular-nums text-2xl font-extrabold ${
                        invLucro >= 0 ? 'text-emerald-700 dark:text-emerald-300' : 'text-red-600'
                      }`}
                    >
                      {fmtMoedaSinal(invLucro)}{' '}
                      <span className="text-xs font-bold text-[#5B7290]">
                        ({invLucroPctTotal > 0 ? '+' : ''}
                        {invLucroPctTotal.toFixed(1).replace('.', ',')}%)
                      </span>
                    </p>
                  </div>
                  <div className="rounded-lg border border-emerald-400/40 bg-emerald-50/75 px-3 py-1.5 text-right dark:border-emerald-400/35 dark:bg-emerald-500/15">
                    <p className="text-[10px] font-semibold uppercase tracking-wide text-emerald-800 dark:text-emerald-300">
                      Rentab. líquida (mês · ano)
                    </p>
                    <p className="tabular-nums text-sm font-extrabold text-emerald-900 dark:text-emerald-200">
                      {fmtPct(invRentabAm, 2)} a.m. · {fmtPct(invRentabAa, 1)} a.a.
                    </p>
                    {inv.tirAnualPct !== null && (
                      <p className="text-[10px] font-semibold text-emerald-800/85 dark:text-emerald-200/80">
                        TIR real: {fmtPct(inv.tirMensalPct, 2)} a.m. · {fmtPct(inv.tirAnualPct, 1)} a.a.
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <div
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                      invVsCdi >= 0
                        ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300'
                        : 'bg-red-50 text-red-600 dark:bg-red-500/15 dark:text-red-300'
                    }`}
                  >
                    {invVsCdi >= 0 ? <ArrowUpRight className="h-3.5 w-3.5" /> : <ArrowDownRight className="h-3.5 w-3.5" />}
                    {fmtMoedaSinal(invVsCdi)} acima do CDI ({formatMoeda(inv.cdiLucroMesmoCapital)})
                  </div>
                  <span className="text-[11px] text-[#647B99]">
                    CDI líq.: {fmtPct(inv.cdiTaxaLiquidaAmPct, 2)} a.m. · {fmtPct(inv.cdiTaxaLiquidaAaPct, 2)} a.a.
                  </span>
                </div>

                {/* Termômetro Honesto de Prêmio de Risco ("Compensa sair do CDI?") */}
                <div
                  className={`rounded-lg border px-3 py-2 text-[11px] leading-snug ${
                    nivelRiscoAtivo === 'forte'
                      ? 'border-emerald-400/40 bg-emerald-500/10 text-emerald-900 dark:text-emerald-200'
                      : nivelRiscoAtivo === 'apertado'
                        ? 'border-amber-400/45 bg-amber-500/10 text-amber-900 dark:text-amber-200'
                        : 'border-rose-400/45 bg-rose-500/10 text-rose-900 dark:text-rose-200'
                  }`}
                >
                  {nivelRiscoAtivo === 'forte' ? (
                    <>
                      <strong>Prêmio de risco forte (+{invPremioPp?.toFixed(1).replace('.', ',')} p.p./ano acima do CDI líq.):</strong>{' '}
                      recompensa com folga sair da renda fixa e facilita fechar com investidores.
                    </>
                  ) : nivelRiscoAtivo === 'apertado' ? (
                    <>
                      <strong>Prêmio de risco apertado (+{invPremioPp?.toFixed(1).replace('.', ',')} p.p./ano acima do CDI líq.):</strong>{' '}
                      bate o CDI, mas para tomar risco operacional muitos investidores pedem ≥ +8 p.p./ano. Teste ADM{' '}
                      <strong>10%–12%</strong> ou <strong>Opção final</strong> para subir acima de 22% a.a.
                    </>
                  ) : (
                    <>
                      <strong>Não compensa sair do CDI ({invPremioPp !== null ? `${invPremioPp > 0 ? '+' : ''}${invPremioPp.toFixed(1).replace('.', ',')} p.p./ano` : 'abaixo'}):</strong>{' '}
                      ajuste taxa ADM, semanal, juros ou use Giro 0%.
                    </>
                  )}
                </div>
              </div>
            </div>

            {/* LADO 2: RODAVOLT GESTORA (CAPEX R$ 0) */}
            <div className="relative flex flex-col justify-between overflow-hidden rounded-2xl border border-cyan-500/70 bg-white p-5 shadow-[0_6px_24px_rgba(6,182,212,0.14)] dark:border-cyan-400/65 dark:bg-[#081A33]">
              <span
                aria-hidden
                className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#2389FF] via-[#00D4FF] to-[#2389FF]"
              />
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-2 text-sm font-extrabold text-[#0F1D33]">
                    <Briefcase className="h-4 w-4 text-cyan-500" />
                    2. Lado da RodaVolt Gestora ({rv.quantidadeCarros} {rv.quantidadeCarros === 1 ? 'carro' : 'carros'})
                  </span>
                  <Badge variant="default">CAPEX R$ 0</Badge>
                </div>
                <p className="mt-1 text-xs text-[#5B7290]">
                  Frota de terceiros sob gestão (AUM):{' '}
                  <strong className="text-brand-700 dark:text-cyan-300">{formatMoeda(rv.capitalTerceirosGeridoAum)}</strong>{' '}
                  sem tirar 1 real do bolso para comprar carros ou assumir depreciação.
                </p>

                <div className="mt-4 space-y-2 border-t border-[#E1EEFF] pt-3 text-xs">
                  <div className="flex justify-between gap-2">
                    <span className="text-[#526680]">Taxa bruta por carro</span>
                    <strong className="tabular-nums text-[#0F1D33]">{formatMoeda(rv.taxaBrutaMensalPorCarro)}/mês</strong>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-[#526680]">
                      Imposto ({premissas.impostoRodaVoltPct}%) + custo op. RodaVolt/carro
                    </span>
                    <strong className="tabular-nums text-amber-700 dark:text-amber-300">
                      -{formatMoeda(rv.impostoMensalPorCarro + rv.custoOpMensalPorCarro)}/mês
                    </strong>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-[#526680]">Lucro líquido por carro gerido</span>
                    <strong className="tabular-nums text-emerald-700 dark:text-emerald-300">
                      +{formatMoeda(rv.lucroLiquidoMensalPorCarro)}/mês
                    </strong>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-[#526680]">
                      Receita bruta total ({rv.quantidadeCarros} {rv.quantidadeCarros === 1 ? 'carro' : 'carros'})
                    </span>
                    <strong className="tabular-nums text-[#0F1D33]">{formatMoeda(rv.receitaBrutaMensalTotal)}/mês</strong>
                  </div>
                  {premissas.custoFixoEquipeRvMes > 0 && (
                    <div className="flex justify-between gap-2">
                      <span className="text-[#526680]">Estrutura fixa / equipe da gestora</span>
                      <strong className="tabular-nums text-amber-700 dark:text-amber-300">
                        -{formatMoeda(premissas.custoFixoEquipeRvMes)}/mês
                      </strong>
                    </div>
                  )}
                  <div className="flex justify-between gap-2">
                    <span className="text-[#526680]">Setup inicial + comissão saída ({rv.quantidadeCarros} car.)</span>
                    <strong className="tabular-nums text-[#0F1D33]">
                      +{formatMoeda(rv.receitaSetupTotal + rv.comissaoSaidaTotal)}
                    </strong>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-[#526680]">Lucro acumulado RodaVolt em {premissas.horizonteMeses}m</span>
                    <strong className="tabular-nums text-sm text-brand-700 dark:text-cyan-300">
                      {fmtMoedaSinal(rv.lucroTotalNoHorizonte)}
                    </strong>
                  </div>
                </div>
              </div>

              <div className="mt-4 rounded-xl border border-cyan-400/40 bg-[#F0F9FF] p-4 dark:border-cyan-400/30 dark:bg-[#050F21]">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-[11px] font-medium text-cyan-800 dark:text-cyan-300">
                      Lucro líquido recorrente da RodaVolt
                    </p>
                    <p
                      className={`mt-0.5 tabular-nums text-2xl font-extrabold ${
                        rv.lucroLiquidoMensalTotal >= 0 ? 'text-brand-700 dark:text-cyan-300' : 'text-red-600'
                      }`}
                    >
                      {fmtMoedaSinal(rv.lucroLiquidoMensalTotal)}
                      <span className="text-xs font-semibold text-[#5B7290]">/mês</span>
                    </p>
                  </div>
                  <div className="rounded-lg border border-cyan-400/40 bg-white px-2.5 py-1 text-right dark:border-cyan-400/35 dark:bg-cyan-500/15">
                    <p className="text-[10px] font-semibold uppercase tracking-wide text-cyan-800 dark:text-cyan-300">
                      Lucro anual
                    </p>
                    <p className="tabular-nums text-sm font-extrabold text-brand-800 dark:text-cyan-200">
                      {fmtMoedaSinal(rv.lucroLiquidoAnualRecorrente)}/ano
                    </p>
                  </div>
                </div>
                <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                  <span className="font-semibold text-[#4A6282] dark:text-sky-200/85">
                    Margem líquida: <strong>{fmtPct(rv.margemLiquidaPct)}</strong>
                  </span>
                  <span className="rounded-full bg-cyan-600/15 px-2.5 py-0.5 font-bold text-cyan-800 dark:bg-cyan-400/15 dark:text-cyan-200">
                    Valuation gestora (4×–6×): {formatMoeda(rv.valuationConservador4x)} a {formatMoeda(rv.valuationAlvo6x)}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Alertas objetivos */}
          {resultado.veredito.alertas.length > 0 && (
            <div className="rounded-2xl border border-amber-200 bg-amber-50/80 p-4 text-amber-950 dark:border-amber-400/35 dark:bg-amber-500/[0.08] dark:text-amber-200">
              <p className="flex items-center gap-2 text-xs font-bold text-amber-900 dark:text-amber-300">
                <AlertTriangle className="h-4 w-4 shrink-0 text-amber-500" />
                Pontos de atenção neste desenho
              </p>
              <ul className="mt-2 space-y-1.5">
                {resultado.veredito.alertas.map((alerta) => (
                  <li key={alerta} className="flex items-start gap-2 text-xs text-amber-900 dark:text-amber-100/90">
                    <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-500" />
                    <span>{alerta}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </CardContent>
      </Card>

      {/* 2B. APRESENTAÇÃO EXECUTIVA PARA O INVESTIDOR (ASSINATURA C/ X% ADM vs. CDI · 1, 2 OU 3 CARROS) */}
      <Card className="border-emerald-400/50 dark:border-emerald-400/35">
        <CardHeader className="space-y-4 border-b border-[#EDF4FF]">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-emerald-700 dark:text-emerald-300">
                <Presentation className="h-3.5 w-3.5" />
                Apresentação para o Investidor · Modo{' '}
                {premissas.modalidade === 'assinatura' ? 'Assinatura' : 'Aluguel Tradicional'} ({premissas.horizonteMeses}m)
              </p>
              <CardTitle className="mt-0.5 text-lg">
                Quanto rende investir na RodaVolt pagando {taxaDescricao} vs. deixar no CDI
              </CardTitle>
              <p className="mt-0.5 text-xs text-[#5B7290]">
                Tela executiva pronta para apresentar ao amigo/investidor: compare a evolução em reais e a rentabilidade acumulada sobre o capital investido escolhendo 1, 2 ou 3 carros.
              </p>
            </div>

            <div className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-[#DCEBFF] bg-[#F6FAFF] p-1 text-xs dark:border-sky-400/25 dark:bg-[#071327]">
              <button
                type="button"
                onClick={() => mudarModalidade('assinatura')}
                className={`rounded-lg px-3 py-1.5 font-semibold transition ${
                  premissas.modalidade === 'assinatura'
                    ? 'bg-emerald-600 text-white shadow-sm dark:bg-emerald-500 dark:text-[#04131A]'
                    : 'text-[#526680] hover:text-[#0F1D33] dark:text-sky-200/80 dark:hover:text-white'
                }`}
              >
                Assinatura (carro vai p/ mot.)
              </button>
              <button
                type="button"
                onClick={() => mudarModalidade('tradicional')}
                className={`rounded-lg px-3 py-1.5 font-semibold transition ${
                  premissas.modalidade === 'tradicional'
                    ? 'bg-brand-600 text-white shadow-sm'
                    : 'text-[#526680] hover:text-[#0F1D33] dark:text-sky-200/80 dark:hover:text-white'
                }`}
              >
                Tradicional (carro fica seu)
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            {/* Seletor 1, 2 ou 3 carros do investidor */}
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold text-[#526680] dark:text-sky-200/80">
                Aporte do investidor:
              </span>
              <div className="inline-flex flex-wrap items-center gap-1.5 rounded-xl border border-emerald-400/35 bg-[#F4FBF8] p-1 dark:border-emerald-400/30 dark:bg-[#071A24]">
                {([1, 2, 3] as const).map((qtd) => {
                  const ativo = carrosInvestidor === qtd;
                  return (
                    <button
                      key={qtd}
                      type="button"
                      onClick={() => setCarrosInvestidor(qtd)}
                      className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                        ativo
                          ? 'bg-emerald-600 text-white shadow-sm dark:bg-emerald-500 dark:text-[#04131A]'
                          : 'text-[#47607E] hover:bg-emerald-500/10 hover:text-[#0F1D33] dark:text-sky-200/85 dark:hover:text-white'
                      }`}
                    >
                      {qtd} {qtd === 1 ? 'carro' : 'carros'} · {fmtK(inv.capitalInvestido * qtd)}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Seletor rápido de Taxa ADM (% receita) */}
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold text-[#526680] dark:text-sky-200/80">Taxa ADM:</span>
              <div className="inline-flex items-center gap-1 rounded-xl border border-[#DCEBFF] bg-[#F6FAFF] p-1 dark:border-sky-400/25 dark:bg-[#071327]">
                {[10, 12, 15, 18].map((pct) => {
                  const ativo = premissas.modeloCobranca === 'pct_receita' && premissas.taxaPctReceita === pct;
                  return (
                    <button
                      key={pct}
                      type="button"
                      onClick={() => atualizar({ modeloCobranca: 'pct_receita', taxaPctReceita: pct })}
                      className={`rounded-lg px-2.5 py-1 text-xs font-bold transition ${
                        ativo
                          ? 'bg-brand-600 text-white shadow-sm'
                          : 'text-[#526680] hover:text-[#0F1D33] dark:text-sky-200/80 dark:hover:text-white'
                      }`}
                    >
                      {pct}%
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Barra de edição rápida inline (sem precisar rolar para baixo) */}
          <div className="grid grid-cols-2 gap-3 rounded-xl border border-[#DCEBFF] bg-[#F6FAFF] p-3 sm:grid-cols-3 lg:grid-cols-5 dark:border-sky-400/20 dark:bg-[#071327]">
            <div className="space-y-1">
              <Label htmlFor="apres-preco-carro" className="text-[11px] font-semibold text-[#4A6282]">
                Valor do carro (R$)
              </Label>
              <div className="relative">
                <span className="pointer-events-none absolute left-2 top-1/2 -translate-y-1/2 text-[11px] text-[#7A90AD]">
                  R$
                </span>
                <CurrencyInput
                  id="apres-preco-carro"
                  className="h-8 pl-7 pr-2 text-right text-xs font-bold tabular-nums"
                  value={premissas.precoVeiculo || 0}
                  onChange={(v) =>
                    atualizar(
                      premissas.formaAquisicao === 'avista'
                        ? { precoVeiculo: v, valorEntrada: v }
                        : { precoVeiculo: v }
                    )
                  }
                />
              </div>
            </div>

            <div className="space-y-1">
              <Label htmlFor="apres-semanal" className="text-[11px] font-semibold text-emerald-800 dark:text-emerald-300">
                {premissas.modalidade === 'assinatura' ? 'Assinatura (R$/sem)' : 'Aluguel (R$/sem)'}
              </Label>
              <div className="relative">
                <span className="pointer-events-none absolute left-2 top-1/2 -translate-y-1/2 text-[11px] text-[#7A90AD]">
                  R$
                </span>
                <CurrencyInput
                  id="apres-semanal"
                  className="h-8 border-emerald-400/50 pl-7 pr-2 text-right text-xs font-bold tabular-nums dark:border-emerald-400/40"
                  value={premissas.aluguelSemanal || 0}
                  onChange={(v) => atualizar({ aluguelSemanal: v })}
                />
              </div>
            </div>

            <div className="space-y-1">
              <Label htmlFor="apres-taxa-adm" className="text-[11px] font-semibold text-[#4A6282]">
                Taxa ADM (% receita)
              </Label>
              <div className="relative">
                <NumberInput
                  id="apres-taxa-adm"
                  min={0}
                  max={50}
                  className="h-8 pr-7 text-right text-xs font-bold tabular-nums"
                  value={premissas.taxaPctReceita}
                  onChange={(v) => atualizar({ modeloCobranca: 'pct_receita', taxaPctReceita: v })}
                />
                <span className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-[11px] text-[#7A90AD]">
                  %
                </span>
              </div>
            </div>

            <div className="space-y-1">
              <span className="block text-[11px] font-semibold text-[#4A6282]">Prazo do contrato</span>
              <div className="grid h-8 grid-cols-3 gap-1">
                {([24, 36, 48] as PrazoTerceirosMeses[]).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() =>
                      atualizar({
                        horizonteMeses: m,
                        ...(premissas.formaAquisicao === 'financiado' ? { prazoFinanciamentoMeses: m } : {}),
                      })
                    }
                    className={`rounded-lg border text-xs font-bold transition ${
                      premissas.horizonteMeses === m
                        ? 'border-brand-500 bg-brand-600 text-white'
                        : 'border-[#D3E4FF] bg-white text-[#4A6282] hover:bg-[#EAF3FF] dark:border-sky-400/25 dark:bg-[#0A162D] dark:text-sky-200'
                    }`}
                  >
                    {m}m
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1">
              {premissas.modalidade === 'assinatura' ? (
                <>
                  <Label htmlFor="apres-valor-final" className="text-[11px] font-semibold text-[#4A6282]">
                    Opção final carro (M{premissas.horizonteMeses})
                  </Label>
                  <div className="relative">
                    <span className="pointer-events-none absolute left-2 top-1/2 -translate-y-1/2 text-[11px] text-[#7A90AD]">
                      R$
                    </span>
                    <CurrencyInput
                      id="apres-valor-final"
                      className="h-8 pl-7 pr-2 text-right text-xs font-bold tabular-nums"
                      value={premissas.valorOpcaoCompraFinal || 0}
                      onChange={(v) => atualizar({ valorOpcaoCompraFinal: v })}
                    />
                  </div>
                </>
              ) : (
                <>
                  <span className="block text-[11px] font-semibold text-[#4A6282]">
                    Valor do carro no fim
                  </span>
                  <button
                    type="button"
                    onClick={() => atualizar({ giroSemDepreciacao: !premissas.giroSemDepreciacao })}
                    className={`h-8 w-full rounded-lg border px-2 text-xs font-bold transition ${
                      premissas.giroSemDepreciacao
                        ? 'border-cyan-500 bg-cyan-600 text-white'
                        : 'border-[#D3E4FF] bg-white text-[#4A6282] dark:border-sky-400/25 dark:bg-[#0A162D] dark:text-sky-200'
                    }`}
                  >
                    {premissas.giroSemDepreciacao
                      ? 'Giro 0% (100% carro)'
                      : `Revenda ${premissas.valorResidualVendaPct}%`}
                  </button>
                </>
              )}
            </div>
          </div>
        </CardHeader>

        <CardContent className="space-y-5 pt-5">
          {/* 4 KPIs Executivos do Investidor escalados por carrosInvestidor */}
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <div className="rounded-xl border border-[#DCEBFF] bg-[#F8FBFF] p-3.5 dark:border-sky-400/20 dark:bg-[#08152C]">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-[#5B7290]">
                Capital investido ({carrosInvestidor} {carrosInvestidor === 1 ? 'carro' : 'carros'})
              </p>
              <p className="mt-1 tabular-nums text-xl font-extrabold text-[#0F1D33]">
                {formatMoeda(inv.capitalInvestido * carrosInvestidor)}
              </p>
              <p className="mt-0.5 text-[11px] text-[#5B7290]">
                {premissas.formaAquisicao === 'avista' ? 'Compra à vista + setup' : 'Entrada financ. + setup'}
              </p>
            </div>

            <div className="rounded-xl border border-[#DCEBFF] bg-[#F8FBFF] p-3.5 dark:border-sky-400/20 dark:bg-[#08152C]">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-[#5B7290]">
                Repasse líquido na conta
              </p>
              <p
                className={`mt-1 tabular-nums text-xl font-extrabold ${
                  inv.sobraLiquidaMensal >= 0 ? 'text-emerald-700 dark:text-emerald-300' : 'text-red-600'
                }`}
              >
                {fmtMoedaSinal(inv.sobraLiquidaMensal * carrosInvestidor)}
                <span className="text-xs font-semibold text-[#5B7290]">/mês</span>
              </p>
              <p className="mt-0.5 text-[11px] text-[#5B7290]">
                {fmtPct(inv.cashOnCashMensalPct, 2)} a.m. de fluxo ·{' '}
                {formatMoeda(inv.sobraLiquidaMensal * 12 * carrosInvestidor)}/ano
              </p>
            </div>

            <div className="rounded-xl border border-emerald-400/45 bg-emerald-50/60 p-3.5 dark:border-emerald-400/35 dark:bg-emerald-500/10">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-emerald-800 dark:text-emerald-300">
                Lucro líquido em {premissas.horizonteMeses}m
              </p>
              <p
                className={`mt-1 tabular-nums text-xl font-extrabold ${
                  invLucro >= 0 ? 'text-emerald-800 dark:text-emerald-200' : 'text-red-600'
                }`}
              >
                {fmtMoedaSinal(invLucro * carrosInvestidor)}
              </p>
              <p
                className={`mt-0.5 text-[11px] font-bold ${
                  invVsCdi >= 0 ? 'text-emerald-700 dark:text-emerald-300' : 'text-amber-700 dark:text-amber-300'
                }`}
              >
                Saca {formatMoeda(invFinal * carrosInvestidor)} no M{premissas.horizonteMeses} (
                {fmtMoedaSinal(invVsCdi * carrosInvestidor)} vs. CDI)
              </p>
            </div>

            <div className="rounded-xl border border-cyan-400/40 bg-[#F0F9FF] p-3.5 dark:border-cyan-400/30 dark:bg-[#071930]">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-cyan-800 dark:text-cyan-300">
                Rentabilidade real (mês e ano)
              </p>
              <p className="mt-1 tabular-nums text-lg font-extrabold text-brand-700 dark:text-cyan-200">
                {fmtPct(invRentabAm, 2)} <span className="text-xs font-semibold">a.m.</span> · {fmtPct(invRentabAa, 1)}{' '}
                <span className="text-xs font-semibold">a.a.</span>
              </p>
              <p className="mt-0.5 text-[11px] text-[#4A6282] dark:text-sky-200/85">
                TIR real: <strong>{fmtPct(inv.tirMensalPct, 2)} a.m.</strong> ({fmtPct(inv.tirAnualPct, 1)} a.a.) ·{' '}
                <strong>{invPctCdi !== null ? `${Math.round(invPctCdi)}% CDI` : '—'}</strong> · Payback M
                {inv.paybackMeses ?? premissas.horizonteMeses}
              </p>
            </div>
          </div>

          {/* Extrato transparente "Na Ponta do Lápis": composição em R$ + tabela Mensal × Anual */}
          <div className="rounded-2xl border border-[#DCEBFF] bg-[#F8FBFF] p-4 dark:border-sky-400/20 dark:bg-[#071327]">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-xs font-bold uppercase tracking-wide text-brand-700 dark:text-cyan-300">
                  Extrato na ponta do lápis · Rentabilidade real sobre{' '}
                  {formatMoeda(inv.capitalInvestido * carrosInvestidor)} ({carrosInvestidor}{' '}
                  {carrosInvestidor === 1 ? 'carro' : 'carros'})
                </p>
                <p className="text-[11px] text-[#5B7290]">
                  Veja exatamente quanto entra em dinheiro, o efeito de reaplicar no CDI, o destino do carro no Mês{' '}
                  {premissas.horizonteMeses} e a taxa real mensal e anual.
                </p>
              </div>
              <Badge variant={premissas.modalidade === 'assinatura' ? 'default' : 'success'}>
                {premissas.modalidade === 'assinatura'
                  ? premissas.valorOpcaoCompraFinal > 0
                    ? `Assinatura · Opção final ${formatMoeda(premissas.valorOpcaoCompraFinal * carrosInvestidor)}`
                    : `Assinatura · Carro transfere p/ motorista no M${premissas.horizonteMeses}`
                  : premissas.giroSemDepreciacao
                    ? 'Tradicional · Carro preservado (Giro 0%)'
                    : `Tradicional · Revenda de ${premissas.valorResidualVendaPct}% no M${premissas.horizonteMeses}`}
              </Badge>
            </div>

            <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
              {/* Coluna 1: Composição do resultado em R$ */}
              <div className="space-y-2 rounded-xl border border-[#E1EEFF] bg-white p-3.5 text-xs xl:col-span-6 dark:border-sky-400/15 dark:bg-[#0A1830]">
                <p className="text-[11px] font-bold uppercase tracking-wide text-[#5B7290]">
                  1. Conta completa em {premissas.horizonteMeses} meses (saque em dinheiro no fim)
                </p>
                <p className="rounded-lg border border-[#E1EEFF] bg-[#F8FBFF] px-2.5 py-1.5 text-[11px] text-[#4A6282] dark:border-sky-400/15 dark:bg-[#071327] dark:text-sky-200/80">
                  <strong>DRE mensal (1 carro):</strong> {formatMoeda(inv.receitaEfetivaMensal)} receita −{' '}
                  {formatMoeda(inv.custoCarroDonoMensal)} custos ({parteDonoCustosPct}%) −{' '}
                  {formatMoeda(inv.taxaAdmMensal)} ADM − {formatMoeda(inv.impostoMensal)} imp.
                  {inv.parcelaBancoMes1 > 0 ? ` − ${formatMoeda(inv.parcelaBancoMes1)} banco` : ''} ={' '}
                  <strong className="text-emerald-700 dark:text-emerald-300">
                    {fmtMoedaSinal(inv.sobraLiquidaMensal)}/mês
                  </strong>
                </p>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[#526680]">Capital investido hoje ({carrosInvestidor}×)</span>
                  <strong className="tabular-nums text-[#0F1D33]">
                    {formatMoeda(inv.capitalInvestido * carrosInvestidor)}
                  </strong>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[#526680]">
                    Soma pura dos {premissas.horizonteMeses} repasses ({premissas.horizonteMeses} ×{' '}
                    {formatMoeda(inv.sobraLiquidaMensal * carrosInvestidor)})
                  </span>
                  <strong className="tabular-nums text-[#0F1D33]">
                    {formatMoeda(inv.totalRepassesPuros * carrosInvestidor)}
                  </strong>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[#526680]">Juros reaplicando as parcelas mensais no CDI</span>
                  <strong className="tabular-nums text-cyan-700 dark:text-cyan-300">
                    {usarReaplicado
                      ? fmtMoedaSinal(inv.jurosCdiSobreRepasses * carrosInvestidor)
                      : 'R$ 0,00 (sem reaplicar)'}
                  </strong>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[#526680]">Valor do carro no Mês {premissas.horizonteMeses}</span>
                  {premissas.modalidade === 'assinatura' && inv.valorFinalAtivo <= 0 ? (
                    <strong className="tabular-nums text-amber-700 dark:text-amber-300">
                      R$ 0,00 (passa p/ motorista)
                    </strong>
                  ) : (
                    <strong className="tabular-nums text-emerald-700 dark:text-emerald-300">
                      {fmtMoedaSinal(inv.valorFinalAtivo * carrosInvestidor)}
                    </strong>
                  )}
                </div>
                <div className="flex items-center justify-between gap-2 border-t border-[#E1EEFF] pt-2 dark:border-sky-400/15">
                  <span className="font-semibold text-[#0F1D33]">
                    Total final ({formatMoeda(invFinal * carrosInvestidor)}) − Capital investido
                  </span>
                  <strong
                    className={`tabular-nums text-sm font-extrabold ${
                      invLucro >= 0 ? 'text-emerald-700 dark:text-emerald-300' : 'text-red-600'
                    }`}
                  >
                    {fmtMoedaSinal(invLucro * carrosInvestidor)} lucro
                  </strong>
                </div>
              </div>

              {/* Coluna 2: Tabela Mensal (% a.m.) x Anual (% a.a.) */}
              <div className="overflow-x-auto rounded-xl border border-[#E1EEFF] bg-white p-3.5 text-xs xl:col-span-6 dark:border-sky-400/15 dark:bg-[#0A1830]">
                <p className="mb-2 text-[11px] font-bold uppercase tracking-wide text-[#5B7290]">
                  2. Rentabilidade mensal (% a.m.) vs. anual (% a.a.)
                </p>
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#E1EEFF] text-[10px] uppercase tracking-wide text-[#5B7290] dark:border-sky-400/15">
                      <th className="pb-1.5 pr-2">Indicador</th>
                      <th className="px-2 pb-1.5 text-right">Ao mês</th>
                      <th className="px-2 pb-1.5 text-right">Ao ano</th>
                      <th className="pb-1.5 pl-2">Leitura rápida</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EDF4FF] dark:divide-sky-400/10">
                    <tr>
                      <td className="py-1.5 pr-2 font-semibold text-[#0F1D33]">Fluxo de caixa bruto</td>
                      <td className="px-2 py-1.5 text-right tabular-nums font-bold text-[#0F1D33]">
                        {fmtPct(inv.cashOnCashMensalPct, 2)}
                      </td>
                      <td className="px-2 py-1.5 text-right tabular-nums text-[#526680]">
                        {fmtPct(inv.cashOnCashMensalPct !== null ? inv.cashOnCashMensalPct * 12 : null, 1)}
                      </td>
                      <td className="py-1.5 pl-2 text-[11px] text-[#5B7290]">
                        Entrada na conta (parte devolve o carro)
                      </td>
                    </tr>
                    <tr className="bg-emerald-50/45 dark:bg-emerald-500/[0.07]">
                      <td className="py-1.5 pr-2 font-bold text-emerald-800 dark:text-emerald-300">
                        TIR Real (saldo alocado)
                      </td>
                      <td className="px-2 py-1.5 text-right tabular-nums font-extrabold text-emerald-700 dark:text-emerald-300">
                        {fmtPct(inv.tirMensalPct, 2)}
                      </td>
                      <td className="px-2 py-1.5 text-right tabular-nums font-extrabold text-emerald-700 dark:text-emerald-300">
                        {fmtPct(inv.tirAnualPct, 1)}
                      </td>
                      <td className="py-1.5 pl-2 text-[11px] text-emerald-800/90 dark:text-emerald-200/85">
                        Retorno real enquanto o capital está aplicado
                      </td>
                    </tr>
                    <tr className="bg-cyan-50/45 dark:bg-cyan-500/[0.07]">
                      <td className="py-1.5 pr-2 font-bold text-brand-800 dark:text-cyan-300">
                        Rentab. Composta ({usarReaplicado ? 'c/ CDI' : 'pura'})
                      </td>
                      <td className="px-2 py-1.5 text-right tabular-nums font-extrabold text-brand-700 dark:text-cyan-200">
                        {fmtPct(invRentabAm, 2)}
                      </td>
                      <td className="px-2 py-1.5 text-right tabular-nums font-extrabold text-brand-700 dark:text-cyan-200">
                        {fmtPct(invRentabAa, 1)}
                      </td>
                      <td className="py-1.5 pl-2 text-[11px] text-[#4A6282] dark:text-sky-200/85">
                        {invPctCdi !== null ? `${Math.round(invPctCdi)}% do CDI` : '—'} no fechamento de{' '}
                        {premissas.horizonteMeses}m
                      </td>
                    </tr>
                    <tr>
                      <td className="py-1.5 pr-2 font-semibold text-amber-800 dark:text-amber-300">
                        CDI Líquido (referência)
                      </td>
                      <td className="px-2 py-1.5 text-right tabular-nums font-bold text-amber-700 dark:text-amber-300">
                        {fmtPct(inv.cdiTaxaLiquidaAmPct, 2)}
                      </td>
                      <td className="px-2 py-1.5 text-right tabular-nums font-bold text-amber-700 dark:text-amber-300">
                        {fmtPct(inv.cdiTaxaLiquidaAaPct, 2)}
                      </td>
                      <td className="py-1.5 pl-2 text-[11px] text-[#5B7290]">
                        Total final: {formatMoeda((inv.capitalInvestido + inv.cdiLucroMesmoCapital) * carrosInvestidor)}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            {premissas.modalidade === 'assinatura' && inv.valorFinalAtivo <= 0 && (
              <p className="mt-3 rounded-lg border border-sky-400/20 bg-white/75 px-3 py-2 text-[11px] leading-relaxed text-[#4A6282] dark:bg-[#050E1E] dark:text-sky-200/85">
                <strong className="text-[#0F1D33] dark:text-white">Por que o carro entra como R$ 0 no fim da Assinatura?</strong>{' '}
                Porque no Plano Assinatura ({formatMoeda(premissas.aluguelSemanal)}/sem + {premissas.rachaDespesasMotoristaPct}% de racha) o carro passa para o motorista no Mês {premissas.horizonteMeses}. Por isso, os primeiros{' '}
                <strong>{inv.paybackMeses ?? premissas.horizonteMeses} meses</strong> devolvem os{' '}
                <strong>{formatMoeda(inv.capitalInvestido * carrosInvestidor)}</strong> investidos, e o excedente (+ juros do CDI) vira lucro líquido real de{' '}
                <strong>{fmtMoedaSinal(invLucro * carrosInvestidor)}</strong>. Se cobrar aporte final do motorista, preencha <strong>Opção final carro</strong> acima; se o carro continuar seu, alterne para <strong>Tradicional</strong>.
              </p>
            )}
          </div>

          {/* 2 Gráficos Recharts lado a lado */}
          <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
            {/* Gráfico 1: Evolução do Patrimônio em R$ (Mês 0 -> Mês horizonte) */}
            <div className="rounded-2xl border border-[#E1EEFF] bg-[#FAFCFF] p-4 dark:border-sky-400/20 dark:bg-[#071327]">
              <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="text-sm font-bold text-[#0F1D33]">
                    Evolução do Patrimônio em {premissas.horizonteMeses} meses (R$)
                  </p>
                  <p className="text-[11px] text-[#5B7290]">
                    {carrosInvestidor} {carrosInvestidor === 1 ? 'carro' : 'carros'} · Assinatura RodaVolt ({taxaCurta}{' '}
                    ADM) vs. CDI ({fmtPct(inv.cdiTaxaLiquidaAaPct, 2)} a.a. líq.)
                  </p>
                </div>
                <Badge variant={invVsCdi >= 0 ? 'success' : 'warning'}>
                  M{premissas.horizonteMeses}: {formatMoeda(invFinal * carrosInvestidor)}
                </Badge>
              </div>

              <div className="h-[300px] w-full min-w-0">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={serieApresentacao} margin={{ top: 10, right: 14, left: 4, bottom: 4 }}>
                    <defs>
                      <linearGradient id="rvInvPatGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#10B981" stopOpacity={0.34} />
                        <stop offset="95%" stopColor="#10B981" stopOpacity={0.02} />
                      </linearGradient>
                      <linearGradient id="rvInvCdiGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#F59E0B" stopOpacity={0.18} />
                        <stop offset="95%" stopColor="#F59E0B" stopOpacity={0.0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.22)" vertical={false} />
                    <XAxis
                      dataKey="mes"
                      ticks={ticksMeses}
                      tickFormatter={(v) => `M${v}`}
                      tick={{ fill: '#64748B', fontSize: 11 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      tickFormatter={(v) => `R$ ${Math.round(Number(v) / 1000)}k`}
                      tick={{ fill: '#64748B', fontSize: 11 }}
                      axisLine={false}
                      tickLine={false}
                      width={68}
                    />
                    <Tooltip
                      content={
                        <TooltipPatrimonioInvestidor
                          taxaCurta={taxaCurta}
                          cdiAaPct={inv.cdiTaxaLiquidaAaPct}
                          carrosInvestidor={carrosInvestidor}
                        />
                      }
                    />
                    <Legend wrapperStyle={{ fontSize: '11px' }} />
                    <ReferenceLine
                      y={inv.capitalInvestido * carrosInvestidor}
                      stroke="#64748B"
                      strokeDasharray="4 4"
                      label={{
                        value: 'Capital investido',
                        position: 'insideTopRight',
                        fill: '#94A3B8',
                        fontSize: 10,
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="patrimonioRodaVolt"
                      name={`RodaVolt (${taxaCurta} ADM)`}
                      stroke="#10B981"
                      strokeWidth={2.5}
                      fill="url(#rvInvPatGrad)"
                      isAnimationActive={false}
                    />
                    <Area
                      type="monotone"
                      dataKey="patrimonioCdi"
                      name={`CDI líquido (${fmtPct(inv.cdiTaxaLiquidaAaPct, 2)} a.a.)`}
                      stroke="#F59E0B"
                      strokeWidth={2}
                      strokeDasharray="5 4"
                      fill="url(#rvInvCdiGrad)"
                      isAnimationActive={false}
                    />
                    <Line
                      type="monotone"
                      dataKey="caixaRecebido"
                      name="Caixa já recebido no bolso"
                      stroke="#38BDF8"
                      strokeWidth={1.75}
                      strokeDasharray="2 3"
                      dot={false}
                      isAnimationActive={false}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Gráfico 2: Rentabilidade Acumulada sobre o Capital Investido (%) */}
            <div className="rounded-2xl border border-[#E1EEFF] bg-[#FAFCFF] p-4 dark:border-sky-400/20 dark:bg-[#071327]">
              <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="text-sm font-bold text-[#0F1D33]">
                    Rentabilidade Acumulada sobre o Capital Investido (%)
                  </p>
                  <p className="text-[11px] text-[#5B7290]">
                    Retorno percentual mês a mês sobre o capital aplicado ·{' '}
                    {usarReaplicado ? 'com sobras no CDI' : 'sem reaplicar sobras'}
                  </p>
                </div>
                {pontoFinalApresentacao && (
                  <Badge variant={pontoFinalApresentacao.spreadPct >= 0 ? 'success' : 'warning'}>
                    {fmtPctSinal(pontoFinalApresentacao.rentabRodaVoltPct)} vs.{' '}
                    {fmtPctSinal(pontoFinalApresentacao.rentabCdiPct)} CDI
                  </Badge>
                )}
              </div>

              <div className="h-[300px] w-full min-w-0">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={serieApresentacao} margin={{ top: 10, right: 14, left: 0, bottom: 4 }}>
                    <defs>
                      <linearGradient id="rvInvPctGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#10B981" stopOpacity={0.34} />
                        <stop offset="95%" stopColor="#10B981" stopOpacity={0.02} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.22)" vertical={false} />
                    <XAxis
                      dataKey="mes"
                      ticks={ticksMeses}
                      tickFormatter={(v) => `M${v}`}
                      tick={{ fill: '#64748B', fontSize: 11 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      tickFormatter={(v) => `${Math.round(Number(v))}%`}
                      tick={{ fill: '#64748B', fontSize: 11 }}
                      axisLine={false}
                      tickLine={false}
                      width={52}
                    />
                    <Tooltip
                      content={
                        <TooltipRentabilidadeInvestidor
                          taxaCurta={taxaCurta}
                          cdiAaPct={inv.cdiTaxaLiquidaAaPct}
                          carrosInvestidor={carrosInvestidor}
                        />
                      }
                    />
                    <Legend wrapperStyle={{ fontSize: '11px' }} />
                    <ReferenceLine y={0} stroke="#64748B" strokeDasharray="3 3" />
                    <Area
                      type="monotone"
                      dataKey="rentabRodaVoltPct"
                      name={`RodaVolt (${taxaCurta} ADM)`}
                      stroke="#10B981"
                      strokeWidth={2.5}
                      fill="url(#rvInvPctGrad)"
                      isAnimationActive={false}
                    />
                    <Line
                      type="monotone"
                      dataKey="rentabCdiPct"
                      name={`CDI líquido (${fmtPct(inv.cdiTaxaLiquidaAaPct, 2)} a.a.)`}
                      stroke="#F59E0B"
                      strokeWidth={2.2}
                      strokeDasharray="5 4"
                      dot={false}
                      isAnimationActive={false}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Faixa comparativa clicável: 1 Carro · 2 Carros · 3 Carros */}
          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            {([1, 2, 3] as const).map((qtd) => {
              const ativo = carrosInvestidor === qtd;
              const capQtd = inv.capitalInvestido * qtd;
              const repasseQtd = inv.sobraLiquidaMensal * qtd;
              const lucroRvQtd = invLucro * qtd;
              const lucroCdiQtd = inv.cdiLucroMesmoCapital * qtd;
              const ganhoExtraQtd = invVsCdi * qtd;
              return (
                <button
                  key={qtd}
                  type="button"
                  onClick={() => setCarrosInvestidor(qtd)}
                  className={`rounded-2xl border p-4 text-left transition ${
                    ativo
                      ? 'border-emerald-500 bg-emerald-50/70 shadow-sm ring-1 ring-emerald-400/50 dark:border-emerald-400/70 dark:bg-[#09232E] dark:ring-emerald-400/35'
                      : 'border-[#DCEBFF] bg-[#F8FBFF] hover:border-emerald-400/60 hover:bg-[#F1FAF6] dark:border-sky-400/20 dark:bg-[#08152C] dark:hover:border-emerald-400/40 dark:hover:bg-[#0A1E2F]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-1.5 text-sm font-extrabold text-[#0F1D33]">
                      <Car className="h-4 w-4 text-emerald-500" />
                      {qtd} {qtd === 1 ? 'Carro' : 'Carros'}
                    </span>
                    {ativo ? (
                      <Badge variant="success">Selecionado</Badge>
                    ) : (
                      <span className="text-[11px] font-semibold text-[#5B7290]">Ver no gráfico</span>
                    )}
                  </div>

                  <div className="mt-3 space-y-1.5 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[#526680]">Capital investido</span>
                      <strong className="tabular-nums text-[#0F1D33]">{formatMoeda(capQtd)}</strong>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[#526680]">Repasse líquido / mês</span>
                      <strong className="tabular-nums text-emerald-700 dark:text-emerald-300">
                        {fmtMoedaSinal(repasseQtd)}/mês
                      </strong>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[#526680]">Lucro {premissas.horizonteMeses}m (RodaVolt)</span>
                      <strong className="tabular-nums text-[#0F1D33]">{fmtMoedaSinal(lucroRvQtd)}</strong>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[#526680]">Lucro {premissas.horizonteMeses}m (CDI)</span>
                      <strong className="tabular-nums text-amber-700 dark:text-amber-300">
                        {fmtMoedaSinal(lucroCdiQtd)}
                      </strong>
                    </div>
                  </div>

                  <div
                    className={`mt-3 flex items-center justify-between rounded-xl px-3 py-2 text-xs font-bold ${
                      ganhoExtraQtd >= 0
                        ? 'bg-emerald-500/15 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300'
                        : 'bg-amber-500/15 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300'
                    }`}
                  >
                    <span>Ganho extra vs. CDI</span>
                    <span className="tabular-nums">{fmtMoedaSinal(ganhoExtraQtd)}</span>
                  </div>
                </button>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* 3. CONTROLES INTERATIVOS EM 3 COLUNAS */}
      <Card>
        <CardHeader className="border-b border-[#EDF4FF]">
          <CardTitle className="flex items-center gap-2 text-sm">
            <SlidersHorizontal className="h-4 w-4 text-brand-600" />
            Configure a Taxa de Administração, o Carro do Investidor e os Custos
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-5">
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            {/* Coluna 1: Remuneração da RodaVolt */}
            <div className="space-y-3 rounded-2xl border border-cyan-400/40 bg-[#F4FAFF] p-4 dark:border-cyan-400/30 dark:bg-[#081A33]">
              <p className="flex items-center gap-1.5 text-xs font-bold text-[#0F1D33]">
                <Briefcase className="h-3.5 w-3.5 text-cyan-600 dark:text-cyan-300" />
                1. Quanto a RodaVolt cobra (Gestão)
              </p>

              <div className="space-y-1.5">
                <span className="text-[11px] font-medium text-[#4A6282]">Modelo de cobrança</span>
                <div className="grid grid-cols-3 gap-1">
                  {(
                    [
                      { id: 'pct_receita', label: '% Receita' },
                      { id: 'pct_lucro', label: '% Lucro op.' },
                      { id: 'fixo_mensal', label: 'Fixo R$/mês' },
                    ] as const
                  ).map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => atualizar({ modeloCobranca: m.id as ModeloCobrancaGestao })}
                      className={`rounded-lg border py-1.5 text-[11px] font-bold transition ${
                        premissas.modeloCobranca === m.id
                          ? 'border-brand-500 bg-brand-600 text-white'
                          : 'border-[#D3E4FF] bg-white text-[#4A6282] hover:bg-[#EAF3FF] dark:border-sky-400/25 dark:bg-[#071327] dark:text-sky-200'
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
              </div>

              {premissas.modeloCobranca === 'pct_receita' && (
                <div className="space-y-2">
                  <CampoNumero
                    id="terc-taxa-rec"
                    label="Taxa sobre receita"
                    valor={premissas.taxaPctReceita}
                    sufixo="%"
                    min={0}
                    max={50}
                    onChange={(v) => atualizar({ taxaPctReceita: v })}
                  />
                  <div className="grid grid-cols-4 gap-1">
                    {[10, 12, 15, 20].map((pct) => (
                      <button
                        key={pct}
                        type="button"
                        onClick={() => atualizar({ taxaPctReceita: pct })}
                        className={`rounded-md border py-1 text-[11px] font-semibold transition ${
                          premissas.taxaPctReceita === pct
                            ? 'border-brand-500 bg-brand-600 text-white'
                            : 'border-[#D3E4FF] bg-white text-[#4A6282] hover:bg-[#EAF3FF] dark:border-sky-400/25 dark:bg-[#071327] dark:text-sky-200'
                        }`}
                      >
                        {pct}%
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {premissas.modeloCobranca === 'pct_lucro' && (
                <div className="space-y-2">
                  <CampoNumero
                    id="terc-taxa-lucro"
                    label="Taxa sobre lucro op."
                    valor={premissas.taxaPctLucro}
                    sufixo="%"
                    min={0}
                    max={70}
                    onChange={(v) => atualizar({ taxaPctLucro: v })}
                  />
                  <div className="grid grid-cols-4 gap-1">
                    {[15, 20, 25, 30].map((pct) => (
                      <button
                        key={pct}
                        type="button"
                        onClick={() => atualizar({ taxaPctLucro: pct })}
                        className={`rounded-md border py-1 text-[11px] font-semibold transition ${
                          premissas.taxaPctLucro === pct
                            ? 'border-brand-500 bg-brand-600 text-white'
                            : 'border-[#D3E4FF] bg-white text-[#4A6282] hover:bg-[#EAF3FF] dark:border-sky-400/25 dark:bg-[#071327] dark:text-sky-200'
                        }`}
                      >
                        {pct}%
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {premissas.modeloCobranca === 'fixo_mensal' && (
                <div className="space-y-2">
                  <CampoMoeda
                    id="terc-taxa-fixa"
                    label="Taxa fixa / carro"
                    valor={premissas.taxaFixaMensalPorCarro}
                    onChange={(v) => atualizar({ taxaFixaMensalPorCarro: v })}
                  />
                  <div className="grid grid-cols-3 gap-1">
                    {[600, 800, 1000].map((v) => (
                      <button
                        key={v}
                        type="button"
                        onClick={() => atualizar({ taxaFixaMensalPorCarro: v })}
                        className={`rounded-md border py-1 text-[11px] font-semibold transition ${
                          premissas.taxaFixaMensalPorCarro === v
                            ? 'border-brand-500 bg-brand-600 text-white'
                            : 'border-[#D3E4FF] bg-white text-[#4A6282] hover:bg-[#EAF3FF] dark:border-sky-400/25 dark:bg-[#071327] dark:text-sky-200'
                        }`}
                      >
                        R$ {v}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <CampoNumero
                id="terc-qtd-carros"
                label="Carros de terceiros"
                valor={premissas.quantidadeCarros}
                sufixo="un."
                integer
                min={1}
                max={200}
                onChange={(v) => atualizar({ quantidadeCarros: v })}
              />
              <CampoMoeda
                id="terc-setup"
                label="Setup inicial / carro"
                valor={premissas.taxaSetupInicialPorCarro}
                onChange={(v) => atualizar({ taxaSetupInicialPorCarro: v })}
              />
              <CampoNumero
                id="terc-imp-rv"
                label="Imposto RodaVolt"
                valor={premissas.impostoRodaVoltPct}
                sufixo="%"
                min={0}
                max={35}
                onChange={(v) => atualizar({ impostoRodaVoltPct: v })}
              />
              <CampoMoeda
                id="terc-custo-rv"
                label="Custo op. / carro"
                valor={premissas.custoOperacionalRvPorCarroMes}
                onChange={(v) => atualizar({ custoOperacionalRvPorCarroMes: v })}
              />
              <CampoMoeda
                id="terc-equipe-rv"
                label="Equipe fixa gestora"
                valor={premissas.custoFixoEquipeRvMes}
                onChange={(v) => atualizar({ custoFixoEquipeRvMes: v })}
              />
            </div>

            {/* Coluna 2: Carro & Modalidade do Investidor */}
            <div className="space-y-3 rounded-2xl border border-[#E1EEFF] bg-[#F8FBFF] p-4 dark:border-sky-400/20 dark:bg-[#0A162D]">
              <div className="flex items-center justify-between gap-2">
                <p className="flex items-center gap-1.5 text-xs font-bold text-[#0F1D33]">
                  <Car className="h-3.5 w-3.5 text-brand-600" />
                  2. Carro &amp; Plano do Investidor
                </p>
                <div className="inline-flex rounded-lg border border-[#D3E4FF] bg-white p-0.5 text-[11px] dark:border-sky-400/25 dark:bg-[#071327]">
                  <button
                    type="button"
                    onClick={() => mudarModalidade('assinatura')}
                    className={`rounded-md px-2 py-0.5 font-semibold ${
                      premissas.modalidade === 'assinatura' ? 'bg-brand-600 text-white' : 'text-[#526680] dark:text-sky-200'
                    }`}
                  >
                    Assinatura
                  </button>
                  <button
                    type="button"
                    onClick={() => mudarModalidade('tradicional')}
                    className={`rounded-md px-2 py-0.5 font-semibold ${
                      premissas.modalidade === 'tradicional' ? 'bg-brand-600 text-white' : 'text-[#526680] dark:text-sky-200'
                    }`}
                  >
                    Tradicional
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-[#4A6282]">Compra do amigo</span>
                <div className="inline-flex rounded-lg border border-[#D3E4FF] bg-white p-0.5 text-[11px] dark:border-sky-400/25 dark:bg-[#071327]">
                  <button
                    type="button"
                    onClick={() => alternarCompra('avista')}
                    className={`rounded-md px-2.5 py-0.5 font-semibold ${
                      premissas.formaAquisicao === 'avista' ? 'bg-brand-600 text-white' : 'text-[#526680] dark:text-sky-200'
                    }`}
                  >
                    À vista
                  </button>
                  <button
                    type="button"
                    onClick={() => alternarCompra('financiado')}
                    className={`rounded-md px-2.5 py-0.5 font-semibold ${
                      premissas.formaAquisicao === 'financiado' ? 'bg-brand-600 text-white' : 'text-[#526680] dark:text-sky-200'
                    }`}
                  >
                    Financiado
                  </button>
                </div>
              </div>

              <CampoMoeda
                id="terc-preco"
                label="Preço do veículo"
                valor={premissas.precoVeiculo}
                onChange={(v) =>
                  atualizar(
                    premissas.formaAquisicao === 'avista' ? { precoVeiculo: v, valorEntrada: v } : { precoVeiculo: v }
                  )
                }
              />

              {premissas.formaAquisicao === 'financiado' && (
                <>
                  <CampoMoeda
                    id="terc-entrada"
                    label="Entrada do amigo"
                    valor={premissas.valorEntrada}
                    onChange={(v) => atualizar({ valorEntrada: v })}
                  />
                  <div className="grid grid-cols-4 gap-1">
                    {[20, 30, 40, 50].map((pct) => {
                      const valPct = Math.round((premissas.precoVeiculo * pct) / 100);
                      return (
                        <button
                          key={pct}
                          type="button"
                          onClick={() => atualizar({ valorEntrada: valPct })}
                          className={`rounded-md border py-1 text-[11px] font-semibold transition ${
                            Math.abs(premissas.valorEntrada - valPct) < 500
                              ? 'border-brand-500 bg-brand-600 text-white'
                              : 'border-[#D3E4FF] bg-white text-[#4A6282] dark:border-sky-400/25 dark:bg-[#071327] dark:text-sky-200'
                          }`}
                        >
                          {pct}%
                        </button>
                      );
                    })}
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <CampoNumero
                      id="terc-juros"
                      label="Juros a.m."
                      valor={premissas.taxaJurosAmPct}
                      sufixo="%"
                      min={0}
                      max={10}
                      onChange={(v) => atualizar({ taxaJurosAmPct: v })}
                    />
                    <CampoNumero
                      id="terc-prazofin"
                      label="Parcelas"
                      valor={premissas.prazoFinanciamentoMeses}
                      sufixo="m"
                      integer
                      min={1}
                      max={72}
                      onChange={(v) => atualizar({ prazoFinanciamentoMeses: v })}
                    />
                  </div>
                </>
              )}

              <CampoMoeda
                id="terc-semanal"
                label={premissas.modalidade === 'assinatura' ? 'Assinatura (R$/sem)' : 'Aluguel (R$/sem)'}
                valor={premissas.aluguelSemanal}
                onChange={(v) => atualizar({ aluguelSemanal: v })}
              />

              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-[#4A6282]">Prazo do contrato</span>
                <div className="inline-flex gap-1">
                  {([24, 36, 48] as PrazoTerceirosMeses[]).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() =>
                        atualizar({
                          horizonteMeses: m,
                          ...(premissas.formaAquisicao === 'financiado' ? { prazoFinanciamentoMeses: m } : {}),
                        })
                      }
                      className={`rounded-lg border px-2.5 py-1 text-xs font-semibold transition ${
                        premissas.horizonteMeses === m
                          ? 'border-brand-500 bg-brand-600 text-white'
                          : 'border-[#D3E4FF] bg-white text-[#4A6282] dark:border-sky-400/25 dark:bg-[#071327] dark:text-sky-200'
                      }`}
                    >
                      {m}m
                    </button>
                  ))}
                </div>
              </div>

              {premissas.modalidade === 'assinatura' ? (
                <>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-[#4A6282]">Racha despesas mot.</span>
                    <div className="inline-flex gap-1">
                      {[0, 50, 100].map((pct) => (
                        <button
                          key={pct}
                          type="button"
                          onClick={() => atualizar({ rachaDespesasMotoristaPct: pct })}
                          className={`rounded-lg border px-2.5 py-1 text-xs font-semibold transition ${
                            premissas.rachaDespesasMotoristaPct === pct
                              ? 'border-brand-500 bg-brand-600 text-white'
                              : 'border-[#D3E4FF] bg-white text-[#4A6282] dark:border-sky-400/25 dark:bg-[#071327] dark:text-sky-200'
                          }`}
                        >
                          {pct}%
                        </button>
                      ))}
                    </div>
                  </div>
                  <CampoMoeda
                    id="terc-opcao-final"
                    label="Aporte final (opção)"
                    valor={premissas.valorOpcaoCompraFinal}
                    onChange={(v) => atualizar({ valorOpcaoCompraFinal: v })}
                  />
                </>
              ) : (
                <>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-[#4A6282]">Giro sem depreciação?</span>
                    <button
                      type="button"
                      onClick={() => atualizar({ giroSemDepreciacao: !premissas.giroSemDepreciacao })}
                      className={`rounded-lg border px-3 py-1 text-xs font-bold transition ${
                        premissas.giroSemDepreciacao
                          ? 'border-cyan-500 bg-cyan-600 text-white'
                          : 'border-[#D3E4FF] bg-white text-[#4A6282] dark:border-sky-400/25 dark:bg-[#071327] dark:text-sky-200'
                      }`}
                    >
                      {premissas.giroSemDepreciacao ? 'ATIVO (0% deprec.)' : 'Desligado (vende no fim)'}
                    </button>
                  </div>
                  {!premissas.giroSemDepreciacao && (
                    <CampoNumero
                      id="terc-residual"
                      label="Revenda no fim"
                      valor={premissas.valorResidualVendaPct}
                      sufixo="%"
                      min={0}
                      max={100}
                      onChange={(v) => atualizar({ valorResidualVendaPct: v })}
                    />
                  )}
                </>
              )}
            </div>

            {/* Coluna 3: Custos do Carro & Referência CDI */}
            <div className="space-y-3 rounded-2xl border border-[#E1EEFF] bg-[#F8FBFF] p-4 dark:border-sky-400/20 dark:bg-[#0A162D]">
              <p className="flex items-center gap-1.5 text-xs font-bold text-[#0F1D33]">
                <Building2 className="h-3.5 w-3.5 text-amber-500" />
                3. Custos do Carro &amp; Referência CDI
              </p>

              <CampoNumero
                id="terc-cdi"
                label="CDI bruto atual"
                valor={premissas.cdiBrutoAaPct}
                sufixo="%"
                min={0}
                max={30}
                onChange={(v) => atualizar({ cdiBrutoAaPct: v })}
              />

              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-[#4A6282]">IR sobre CDI</span>
                <div className="inline-flex rounded-lg border border-[#D3E4FF] bg-white p-0.5 text-[11px] dark:border-sky-400/25 dark:bg-[#071327]">
                  <button
                    type="button"
                    onClick={() => atualizar({ descontarIrCdi: true, aliquotaIrCdiPct: 15 })}
                    className={`rounded-md px-2 py-0.5 font-semibold ${
                      premissas.descontarIrCdi ? 'bg-brand-600 text-white' : 'text-[#526680] dark:text-sky-200'
                    }`}
                  >
                    IR 15%
                  </button>
                  <button
                    type="button"
                    onClick={() => atualizar({ descontarIrCdi: false })}
                    className={`rounded-md px-2 py-0.5 font-semibold ${
                      !premissas.descontarIrCdi ? 'bg-brand-600 text-white' : 'text-[#526680] dark:text-sky-200'
                    }`}
                  >
                    Isento
                  </button>
                </div>
              </div>

              <CampoNumero
                id="terc-imp-inv"
                label="Imposto do investidor"
                valor={premissas.aliquotaImpostoInvestidorPct}
                sufixo="%"
                min={0}
                max={35}
                onChange={(v) => atualizar({ aliquotaImpostoInvestidorPct: v })}
              />
              <CampoMoeda
                id="terc-seguro"
                label="Seguro APP (mês)"
                valor={premissas.seguroMensal}
                onChange={(v) => atualizar({ seguroMensal: v })}
              />
              <CampoMoeda
                id="terc-ipva"
                label="IPVA (anual)"
                valor={premissas.ipvaAnual}
                onChange={(v) => atualizar({ ipvaAnual: v })}
              />
              <CampoMoeda
                id="terc-manut"
                label="Manutenção + pneus"
                valor={premissas.manutencaoMensal}
                onChange={(v) => atualizar({ manutencaoMensal: v })}
              />
              <CampoNumero
                id="terc-com-saida"
                label="Comissão saída RV"
                valor={premissas.taxaComissaoSaidaPct}
                sufixo="%"
                min={0}
                max={15}
                onChange={(v) => atualizar({ taxaComissaoSaidaPct: v })}
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* 4. GRÁFICO DE ESCALA (1 -> 50 CARROS) + TABELA "PONTO DOCE DA TAXA" */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <Card className="xl:col-span-6">
          <CardHeader className="border-b border-[#EDF4FF]">
            <CardTitle className="flex items-center gap-2 text-sm">
              <TrendingUp className="h-4 w-4 text-cyan-500" />
              Escala da RodaVolt Gestora (CAPEX R$ 0 — de 1 a 50 carros de terceiros)
            </CardTitle>
            <p className="text-xs text-[#5B7290]">
              Veja o lucro líquido anual recorrente da RodaVolt crescendo conforme amigos e investidores colocam carros sob sua gestão.
            </p>
          </CardHeader>
          <CardContent className="space-y-3 pt-4">
            <div className="h-[260px] w-full min-w-0">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={resultado.projecaoEscala} margin={{ top: 10, right: 16, left: 4, bottom: 4 }} barGap={6}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.22)" vertical={false} />
                  <XAxis dataKey="rotulo" tick={{ fill: '#64748B', fontSize: 12 }} axisLine={false} tickLine={false} />
                  <YAxis
                    tickFormatter={(v) => `R$ ${Math.round(Number(v) / 1000)}k`}
                    tick={{ fill: '#64748B', fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                    width={66}
                  />
                  <Tooltip
                    formatter={(value, name) => [formatMoeda(Number(value)), String(name)]}
                    contentStyle={{
                      backgroundColor: '#07142B',
                      borderColor: 'rgba(56, 189, 248, 0.35)',
                      borderRadius: '12px',
                      color: '#F8FAFC',
                      fontSize: '12px',
                    }}
                    itemStyle={{ color: '#E2E8F0' }}
                    labelStyle={{ color: '#FFFFFF', fontWeight: 700, marginBottom: 4 }}
                  />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                  <ReferenceLine y={0} stroke="#94A3B8" strokeDasharray="3 3" />
                  <Bar
                    dataKey="lucroAnualRv"
                    name="Lucro líquido anual RodaVolt"
                    fill="#06B6D4"
                    radius={[6, 6, 0, 0]}
                    maxBarSize={42}
                    isAnimationActive={false}
                  />
                  <Bar
                    dataKey="lucroMensalRv"
                    name="Lucro líquido mensal RodaVolt"
                    fill="#10B981"
                    radius={[6, 6, 0, 0]}
                    maxBarSize={42}
                    isAnimationActive={false}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div className="grid grid-cols-3 gap-2 text-center text-xs">
              {[10, 20, 50].map((alvo) => {
                const item = resultado.projecaoEscala.find((x) => x.carros === alvo);
                if (!item) return null;
                return (
                  <button
                    key={alvo}
                    type="button"
                    onClick={() => atualizar({ quantidadeCarros: alvo })}
                    className="rounded-xl border border-[#DCEBFF] bg-[#F8FBFF] p-2.5 text-left transition hover:border-cyan-400 dark:border-sky-400/20 dark:bg-[#0A162D]"
                  >
                    <p className="text-[10px] font-bold uppercase text-[#5B7290]">
                      {alvo} carros ({formatMoeda(item.aumTerceiros)} AUM)
                    </p>
                    <p className="mt-0.5 tabular-nums text-sm font-extrabold text-brand-700 dark:text-cyan-300">
                      {fmtMoedaSinal(item.lucroMensalRv)}/mês
                    </p>
                    <p className="tabular-nums text-[10px] text-emerald-700 dark:text-emerald-300">
                      {fmtMoedaSinal(item.lucroAnualRv)}/ano
                    </p>
                  </button>
                );
              })}
            </div>
          </CardContent>
        </Card>

        <Card className="xl:col-span-6">
          <CardHeader className="border-b border-[#EDF4FF]">
            <CardTitle className="text-sm">
              Ponto doce da taxa (% da receita) — equilíbrio RodaVolt × Investidor
            </CardTitle>
            <p className="text-xs text-[#5B7290]">
              Clique em qualquer linha para aplicar essa taxa na hora e achar o máximo de ganho mantendo seu amigo acima do CDI ({fmtPct(inv.cdiTaxaLiquidaAaPct, 2)} a.a. líq.).
            </p>
          </CardHeader>
          <CardContent className="overflow-x-auto pt-3">
            <table className="w-full min-w-[540px] text-left text-xs">
              <thead>
                <tr className="border-b border-[#E1EEFF] text-[11px] uppercase tracking-wide text-[#5B7290]">
                  <th className="py-2 pr-2">Taxa</th>
                  <th className="px-2 py-2 text-right">RodaVolt/car</th>
                  <th className="px-2 py-2 text-right">Lucro RV ({rv.quantidadeCarros}×)</th>
                  <th className="px-2 py-2 text-right">Repasse Amigo</th>
                  <th className="px-2 py-2 text-right">Amigo % a.a.</th>
                  <th className="py-2 pl-2 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EDF4FF]">
                {resultado.comparativoTaxas.map((row) => {
                  const selecionada =
                    premissas.modeloCobranca === 'pct_receita' && premissas.taxaPctReceita === row.taxaPct;
                  return (
                    <tr
                      key={row.taxaPct}
                      onClick={() => atualizar({ modeloCobranca: 'pct_receita', taxaPctReceita: row.taxaPct })}
                      className={`cursor-pointer transition hover:bg-[#F0F7FF] dark:hover:bg-sky-500/10 ${
                        selecionada ? 'bg-[#EAF3FF]/80 font-semibold dark:bg-sky-500/15' : ''
                      }`}
                    >
                      <td className="py-2.5 pr-2 tabular-nums font-bold text-[#0F1D33]">{row.taxaPct}%</td>
                      <td className="px-2 py-2.5 text-right tabular-nums text-[#4A6282]">
                        {formatMoeda(row.taxaMensalPorCarro)}/m
                      </td>
                      <td className="px-2 py-2.5 text-right tabular-nums font-semibold text-brand-700 dark:text-cyan-300">
                        {fmtMoedaSinal(row.lucroRvMensalTotal)}/m
                      </td>
                      <td className="px-2 py-2.5 text-right tabular-nums text-[#0F1D33]">
                        {formatMoeda(row.sobraInvestidorMensal)}/m
                      </td>
                      <td
                        className={`px-2 py-2.5 text-right tabular-nums font-semibold ${
                          (row.pctDoCdiInvestidor ?? 0) >= 100
                            ? 'text-emerald-700 dark:text-emerald-300'
                            : 'text-amber-700 dark:text-amber-300'
                        }`}
                      >
                        {fmtPct(row.rentabInvestidorComCdiPct)}{' '}
                        <span className="text-[10px] font-normal text-[#5B7290]">
                          ({row.pctDoCdiInvestidor !== null ? `${Math.round(row.pctDoCdiInvestidor)}% CDI` : '—'})
                        </span>
                      </td>
                      <td className="py-2.5 pl-2 text-right">
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                            row.ganhaGanha
                              ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300'
                              : 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300'
                          }`}
                        >
                          {row.ganhaGanha ? 'Ganha-Ganha' : 'Aperto'}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </CardContent>
        </Card>
      </div>

      {/* 5. 4 Regras Jurídicas e Tributárias da Gestão de Frota de Terceiros */}
      <Card className="border-[#DCEBFF] bg-[#F8FBFF]">
        <CardContent className="pt-4">
          <p className="flex items-center gap-2 text-xs font-bold text-[#0F1D33]">
            <CheckCircle2 className="h-4 w-4 text-brand-600" />
            4 Regras Obrigatórias para Gerir Carros de Terceiros com Segurança Jurídica e Tributária
          </p>
          <div className="mt-2.5 grid grid-cols-1 gap-3 text-xs text-[#4A6282] md:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl border border-[#E1EEFF] bg-white p-3 dark:border-sky-400/20 dark:bg-[#0A162D]">
              <p className="font-semibold text-[#0F1D33]">1. Mandato Mercantil / Administração</p>
              <p className="mt-1 leading-relaxed">
                Assine <strong>Contrato de Administração de Veículo</strong> (mandato), e não sublocação informal — assim a RodaVolt atua como gestora/intermediadora, igual uma imobiliária de alto padrão.
              </p>
            </div>
            <div className="rounded-xl border border-[#E1EEFF] bg-white p-3 dark:border-sky-400/20 dark:bg-[#0A162D]">
              <p className="font-semibold text-[#0F1D33]">2. NF-e só sobre a Taxa de Gestão</p>
              <p className="mt-1 leading-relaxed">
                A RodaVolt emite nota fiscal <strong>apenas sobre a comissão de administração</strong> (ex.: 15%), evitando bitributação sobre o valor total que pertence ao investidor.
              </p>
            </div>
            <div className="rounded-xl border border-[#E1EEFF] bg-white p-3 dark:border-sky-400/20 dark:bg-[#0A162D]">
              <p className="font-semibold text-[#0F1D33]">3. Seguro APP e Responsabilidade</p>
              <p className="mt-1 leading-relaxed">
                A apólice comercial APP deve estar no nome do proprietário (amigo) com autorização expressa de locação para motoristas de app geridos pela RodaVolt e rastreador ativo.
              </p>
            </div>
            <div className="rounded-xl border border-[#E1EEFF] bg-white p-3 dark:border-sky-400/20 dark:bg-[#0A162D]">
              <p className="font-semibold text-[#0F1D33]">4. Prestação de Contas Transparente</p>
              <p className="mt-1 leading-relaxed">
                Envie extrato mensal fixo ao investidor (receita recebida, custos comprovados, taxa RodaVolt e repasse líquido) — transparência total é o que faz um amigo trazer outros 5 investidores.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
