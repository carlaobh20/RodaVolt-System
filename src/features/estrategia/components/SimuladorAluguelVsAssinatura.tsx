import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  CalendarRange,
  Car,
  CheckCircle2,
  ChevronDown,
  Clock,
  HelpCircle,
  Landmark,
  Layers,
  Minus,
  Plus,
  RefreshCw,
  RotateCcw,
  ShieldAlert,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  TrendingUp,
  UserCheck,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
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
import { Select } from '@/shared/components/ui/select';
import { formatMoeda } from '@/shared/lib/format';
import { digitosParaReais, formatarMoedaInput } from '@/shared/lib/moedaInput';
import type { SistemaAmortizacao } from '@/shared/lib/amortizacao';
import {
  calcularAlavancagemAssinatura,
  calcularAluguelVsAssinatura,
  compararPrazosAssinatura,
  mesclarFaixaCdi,
  PREMISSAS_PADRAO_B03X_ASSINATURA_36M,
  PRESETS_ALUGUEL_VS_ASSINATURA,
  type FaixaCdi,
  type PrazoAssinaturaMeses,
  type PremissasAluguelVsAssinatura,
} from '../intelligence/aluguelVsAssinatura';

const STORAGE_KEY = 'rodavolt_simulador_aluguel_assinatura_v4';
const LEGACY_STORAGE_KEY = 'rodavolt_simulador_aluguel_assinatura_v3';

function carregarPremissasSalvas(): PremissasAluguelVsAssinatura {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PremissasAluguelVsAssinatura>;
      const historicoValido =
        Array.isArray(parsed.historicoCdi) && parsed.historicoCdi.length > 0
          ? parsed.historicoCdi
          : PREMISSAS_PADRAO_B03X_ASSINATURA_36M.historicoCdi;
      return { ...PREMISSAS_PADRAO_B03X_ASSINATURA_36M, ...parsed, historicoCdi: historicoValido };
    }
    const legacy = localStorage.getItem(LEGACY_STORAGE_KEY);
    if (legacy) {
      const parsed = JSON.parse(legacy) as Partial<PremissasAluguelVsAssinatura>;
      return {
        ...PREMISSAS_PADRAO_B03X_ASSINATURA_36M,
        ...parsed,
        cdiBrutoAaPct: 13.75,
        descontarIrCdi: true,
        aliquotaIrCdiPct: 15,
        cdiLiquidoAaPct: 11.69,
        mesesDecorridosCdi: 0,
        historicoCdi: PREMISSAS_PADRAO_B03X_ASSINATURA_36M.historicoCdi,
      };
    }
    return PREMISSAS_PADRAO_B03X_ASSINATURA_36M;
  } catch {
    return PREMISSAS_PADRAO_B03X_ASSINATURA_36M;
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

function CampoMoeda({
  id,
  label,
  valor,
  onChange,
}: {
  id: string;
  label: string;
  valor: number;
  onChange: (n: number) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-2">
      <Label htmlFor={id} className="text-xs font-medium text-[#4A6282]">
        {label}
      </Label>
      <div className="relative w-32 shrink-0">
        <span className="pointer-events-none absolute left-2 top-1/2 -translate-y-1/2 text-[11px] text-[#7A90AD]">R$</span>
        <Input
          id={id}
          type="text"
          inputMode="numeric"
          className="h-8 pl-7 pr-2 text-right text-xs tabular-nums"
          value={formatarMoedaInput(valor || 0)}
          onChange={(e) => onChange(digitosParaReais(e.target.value))}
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
  step = '0.1',
  min = 0,
  max,
  onChange,
}: {
  id: string;
  label: string;
  valor: number;
  sufixo?: string;
  step?: string;
  min?: number;
  max?: number;
  onChange: (n: number) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-2">
      <Label htmlFor={id} className="text-xs font-medium text-[#4A6282]">
        {label}
      </Label>
      <div className="relative flex w-32 shrink-0 items-center">
        <Input
          id={id}
          type="number"
          step={step}
          min={min}
          max={max}
          className={`h-8 text-right text-xs tabular-nums ${sufixo ? 'pr-7' : 'pr-2'}`}
          value={Number.isFinite(valor) ? valor : 0}
          onChange={(e) => {
            const parsed = Number(e.target.value);
            onChange(Number.isFinite(parsed) ? parsed : 0);
          }}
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

export function SimuladorAluguelVsAssinatura() {
  const [premissas, setPremissas] = useState<PremissasAluguelVsAssinatura>(() => carregarPremissasSalvas());
  const [presetAtivo, setPresetAtivo] = useState<string | null>('b03x-36m-site');
  // Padrão: comparação justa com o CDI (reaplicando sobras mensais no próprio CDI)
  const [modoComparacao, setModoComparacao] = useState<'sem_reaplicar' | 'reaplicando_cdi'>('reaplicando_cdi');
  const [detalhesAbertos, setDetalhesAbertos] = useState(false);

  // Estado local do mini-form de registro de mudança do CDI
  const [novoCdiMes, setNovoCdiMes] = useState<number>(7);
  const [novoCdiTaxa, setNovoCdiTaxa] = useState<number>(12.75);
  const [novoCdiLabel, setNovoCdiLabel] = useState<string>('');

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(premissas));
    } catch {
      // ignora erro de privacidade
    }
  }, [premissas]);

  const resultado = useMemo(() => calcularAluguelVsAssinatura(premissas), [premissas]);
  const alavancagem = useMemo(() => calcularAlavancagemAssinatura(premissas), [premissas]);
  const comparacaoPrazos = useMemo(() => compararPrazosAssinatura(premissas), [premissas]);

  function atualizar(patch: Partial<PremissasAluguelVsAssinatura>) {
    setPresetAtivo(null);
    setPremissas((prev) => ({ ...prev, ...patch }));
  }

  function atualizarCdiAtualBruto(novaTaxaBruta: number) {
    const taxaLimpa = Math.max(0, Math.round(novaTaxaBruta * 100) / 100);
    setPresetAtivo(null);
    setPremissas((prev) => {
      const ordenadas = [...prev.historicoCdi].sort((a, b) => a.mesInicio - b.mesInicio);
      const mesAlvo = Math.min(prev.horizonteMeses, Math.max(1, prev.mesesDecorridosCdi + 1));
      const jaTemNoMesAlvo = ordenadas.some((f) => f.mesInicio === mesAlvo);

      let novoHistorico: FaixaCdi[];
      if (prev.mesesDecorridosCdi === 0 && ordenadas.length === 1) {
        novoHistorico = [{ ...ordenadas[0], mesInicio: 1, taxaBrutaAaPct: taxaLimpa }];
      } else if (jaTemNoMesAlvo) {
        novoHistorico = ordenadas.map((f) => (f.mesInicio === mesAlvo ? { ...f, taxaBrutaAaPct: taxaLimpa } : f));
      } else {
        // Preserva o histórico já realizado nos meses anteriores e aplica a nova taxa a partir do próximo mês em provisão
        novoHistorico = mesclarFaixaCdi(ordenadas, {
          id: `cdi-m${mesAlvo}`,
          mesInicio: mesAlvo,
          dataLabel: `Mudança (Mês ${mesAlvo})`,
          taxaBrutaAaPct: taxaLimpa,
          observacao: 'Nova provisão CDI',
        });
      }
      const ir = prev.descontarIrCdi ? prev.aliquotaIrCdiPct / 100 : 0;
      return {
        ...prev,
        cdiBrutoAaPct: taxaLimpa,
        cdiLiquidoAaPct: Math.round(taxaLimpa * (1 - ir) * 100) / 100,
        historicoCdi: novoHistorico,
      };
    });
  }

  function adicionarMudancaCdi() {
    const mes = Math.min(premissas.horizonteMeses, Math.max(1, Math.round(novoCdiMes || 1)));
    const taxa = Math.max(0, Math.round((novoCdiTaxa || 0) * 100) / 100);
    const label = novoCdiLabel.trim() || (mes === 1 ? 'Início (Mês 1)' : `A partir do Mês ${mes}`);
    const novaFaixa: FaixaCdi = {
      id: `cdi-m${mes}-${Date.now()}`,
      mesInicio: mes,
      dataLabel: label,
      taxaBrutaAaPct: taxa,
      observacao: mes <= premissas.mesesDecorridosCdi ? 'Realizado' : 'Provisão futura',
    };
    const atualizado = mesclarFaixaCdi(premissas.historicoCdi, novaFaixa);
    const ultimaTaxa = atualizado[atualizado.length - 1]?.taxaBrutaAaPct ?? taxa;
    const ir = premissas.descontarIrCdi ? premissas.aliquotaIrCdiPct / 100 : 0;
    atualizar({
      cdiBrutoAaPct: ultimaTaxa,
      cdiLiquidoAaPct: Math.round(ultimaTaxa * (1 - ir) * 100) / 100,
      historicoCdi: atualizado,
    });
    setNovoCdiLabel('');
    setNovoCdiMes(Math.min(premissas.horizonteMeses, mes + 6));
  }

  function removerFaixaCdi(id: string) {
    const restante = premissas.historicoCdi.filter((f) => f.id !== id);
    if (restante.length === 0) return;
    const garantido = restante.some((f) => f.mesInicio === 1)
      ? restante
      : [{ ...restante[0], mesInicio: 1 }, ...restante.slice(1)];
    const ordenadas = [...garantido].sort((a, b) => a.mesInicio - b.mesInicio);
    const ultimaTaxa = ordenadas[ordenadas.length - 1]?.taxaBrutaAaPct ?? premissas.cdiBrutoAaPct;
    const ir = premissas.descontarIrCdi ? premissas.aliquotaIrCdiPct / 100 : 0;
    atualizar({
      cdiBrutoAaPct: ultimaTaxa,
      cdiLiquidoAaPct: Math.round(ultimaTaxa * (1 - ir) * 100) / 100,
      historicoCdi: ordenadas,
    });
  }

  function alternarFormaAquisicao(forma: 'avista' | 'financiado') {
    setPresetAtivo(null);
    setPremissas((prev) => {
      if (forma === 'avista') {
        return { ...prev, formaAquisicao: 'avista', valorEntrada: prev.precoVeiculo };
      }
      const entradaSugerida =
        prev.valorEntrada >= prev.precoVeiculo || prev.valorEntrada <= 0
          ? Math.round(prev.precoVeiculo * 0.3)
          : prev.valorEntrada;
      return {
        ...prev,
        formaAquisicao: 'financiado',
        valorEntrada: entradaSugerida,
        prazoFinanciamentoMeses: prev.horizonteMeses,
      };
    });
  }

  function atualizarHorizonte(m: PrazoAssinaturaMeses) {
    atualizar({
      horizonteMeses: m,
      valorResidualVendaPct: m >= 48 ? 40 : m <= 24 ? 62 : 50,
      ...(premissas.formaAquisicao === 'financiado' && premissas.prazoFinanciamentoMeses === premissas.horizonteMeses
        ? { prazoFinanciamentoMeses: m }
        : {}),
    });
  }

  function aplicarPreset(id: string) {
    const found = PRESETS_ALUGUEL_VS_ASSINATURA.find((x) => x.id === id);
    if (!found) return;
    setPresetAtivo(found.id);
    // Preserva a curva/histórico de CDI configurado pelo usuário ao trocar de cenário de carro
    setPremissas((prev) => ({
      ...found.premissas,
      cdiBrutoAaPct: prev.cdiBrutoAaPct,
      descontarIrCdi: prev.descontarIrCdi,
      aliquotaIrCdiPct: prev.aliquotaIrCdiPct,
      cdiLiquidoAaPct: prev.cdiLiquidoAaPct,
      mesesDecorridosCdi: Math.min(prev.mesesDecorridosCdi, found.premissas.horizonteMeses),
      historicoCdi: prev.historicoCdi,
    }));
  }

  const usarReaplicado = modoComparacao === 'reaplicando_cdi';
  const capitalColocado = resultado.cdi.capitalReferenciaTradicional;
  const cdiFinal = resultado.cdi.patrimonioFinalTradicional;
  const cdiLucro = resultado.cdi.lucroTradicional;
  const cdiLucroAnual = resultado.cdi.lucroAnualMedio;

  const tradFinal = usarReaplicado ? resultado.tradicional.patrimonioFinalComCdi : resultado.tradicional.totalNaMaoSemCdi;
  const tradLucro = usarReaplicado ? resultado.tradicional.lucroLiquidoComCdi : resultado.tradicional.lucroLiquidoTotal;
  const tradLucroAnual = usarReaplicado ? resultado.tradicional.lucroAnualMedioComCdi : resultado.tradicional.lucroAnualMedioSemCdi;
  const tradVsCdi = usarReaplicado ? resultado.tradicional.diferencaVsCdiComCdi : resultado.tradicional.diferencaVsCdiSemCdi;

  const assFinal = usarReaplicado ? resultado.assinatura.patrimonioFinalComCdi : resultado.assinatura.totalNaMaoSemCdi;
  const assLucro = usarReaplicado ? resultado.assinatura.lucroLiquidoComCdi : resultado.assinatura.lucroLiquidoTotal;
  const assLucroAnual = usarReaplicado ? resultado.assinatura.lucroAnualMedioComCdi : resultado.assinatura.lucroAnualMedioSemCdi;
  const assVsCdi = usarReaplicado ? resultado.assinatura.diferencaVsCdiComCdi : resultado.assinatura.diferencaVsCdiSemCdi;

  const cdiRentabAaPct = resultado.cdi.taxaEfetivaLiquidaAaPct;
  const tradRentabAaPct = usarReaplicado ? resultado.tradicional.rentabAnualComCdiPct : resultado.tradicional.rentabAnualSemCdiPct;
  const assRentabAaPct = usarReaplicado ? resultado.assinatura.rentabAnualComCdiPct : resultado.assinatura.rentabAnualSemCdiPct;
  const tradPctCdi = usarReaplicado ? resultado.tradicional.pctDoCdiComCdi : resultado.tradicional.pctDoCdiSemCdi;
  const assPctCdi = usarReaplicado ? resultado.assinatura.pctDoCdiComCdi : resultado.assinatura.pctDoCdiSemCdi;
  const tradTirAaPct = resultado.tradicional.tirAnualPct;
  const assTirAaPct = resultado.assinatura.tirAnualPct;
  const yieldSimplesAluguelAaPct =
    capitalColocado > 0 ? ((resultado.tradicional.caixaMensalMedio * 12) / capitalColocado) * 100 : null;

  const faixasCdiOrdenadas = useMemo(
    () => [...premissas.historicoCdi].sort((a, b) => a.mesInicio - b.mesInicio),
    [premissas.historicoCdi]
  );
  const pctMesesRealizados = Math.round((resultado.cdi.mesesRealizados / premissas.horizonteMeses) * 100);

  const maiorLucroPositivo = Math.max(1, cdiLucro, tradLucro, assLucro);
  const pctBarra = (lucro: number) => `${Math.max(4, Math.min(100, Math.round((Math.max(0, lucro) / maiorLucroPositivo) * 100)))}%`;

  const melhorCaminho: 'cdi' | 'tradicional' | 'assinatura' =
    assLucro >= tradLucro && assLucro > cdiLucro
      ? 'assinatura'
      : tradLucro > assLucro && tradLucro > cdiLucro
        ? 'tradicional'
        : 'cdi';

  const dadosGraficoPrazos = useMemo(
    () =>
      comparacaoPrazos.map((item) => ({
        prazo: `${item.prazoMeses} meses`,
        CDI: Math.round(item.lucroCdi),
        Aluguel: Math.round(usarReaplicado ? item.lucroTradicionalComCdi : item.lucroTradicionalSemCdi),
        Assinatura: Math.round(usarReaplicado ? item.lucroAssinaturaComCdi : item.lucroAssinaturaSemCdi),
      })),
    [comparacaoPrazos, usarReaplicado]
  );

  const melhorPrazoEstudo = useMemo(() => {
    const elegiveis = comparacaoPrazos.filter((c) => c.saldoDevedorNoFim <= 100);
    const lista = elegiveis.length > 0 ? elegiveis : comparacaoPrazos;
    return lista.reduce((best, cur) => {
      const lucroCur = usarReaplicado ? cur.lucroAssinaturaComCdi : cur.lucroAssinaturaSemCdi;
      const lucroBest = usarReaplicado ? best.lucroAssinaturaComCdi : best.lucroAssinaturaSemCdi;
      return lucroCur > lucroBest ? cur : best;
    }, lista[0]);
  }, [comparacaoPrazos, usarReaplicado]);

  return (
    <div className="space-y-6">
      {/* 1. Presets rápidos + Escolha direta de Prazo (24m vs 36m vs 48m) */}
      <Card>
        <CardContent className="space-y-4 pt-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-[#0F1D33]">
                Estudo do Plano Assinatura: CDI vs. Aluguel vs. Assinatura (24m · 36m · 48m)
              </h2>
              <p className="mt-0.5 text-xs text-[#5B7290]">
                Teste o modelo do site (R$ 1.700/sem · 50/50 · 36m) ou compare 24m com aporte final e 48m para achar a melhor rentabilidade.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex rounded-xl border border-[#DCEBFF] bg-[#F6FAFF] p-1 dark:border-sky-400/25 dark:bg-[#071327]">
                {([24, 36, 48] as PrazoAssinaturaMeses[]).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => atualizarHorizonte(m)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                      premissas.horizonteMeses === m
                        ? 'bg-brand-600 text-white shadow-sm'
                        : 'text-[#526680] hover:text-[#0F1D33] dark:text-sky-200/80 dark:hover:text-white'
                    }`}
                  >
                    {m} meses
                  </button>
                ))}
              </div>
              <Button type="button" variant="secondary" size="sm" onClick={() => aplicarPreset('b03x-36m-site')}>
                <RotateCcw className="h-3.5 w-3.5" />
                Resetar
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {PRESETS_ALUGUEL_VS_ASSINATURA.map((preset) => {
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
                  <p className={`text-xs font-bold ${ativo ? 'text-brand-700 dark:text-[#38BDF8]' : 'text-[#0F1D33]'}`}>{preset.nome}</p>
                  <p className="mt-0.5 text-[11px] leading-snug text-[#5B7290]">{preset.subtitulo}</p>
                </button>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* 1B. GESTOR DO CDI ATUAL & HISTÓRICO DE MUDANÇAS (REALIZADO VS. PROVISÃO) */}
      <Card className="border-amber-300/60 dark:border-amber-400/35">
        <CardHeader className="flex flex-col gap-2 border-b border-[#EDF4FF] sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-amber-700 dark:text-amber-300">
              <Landmark className="h-3.5 w-3.5" />
              CDI Atual & Histórico de Taxas (Realizado vs. Provisão)
            </p>
            <CardTitle className="mt-0.5 text-sm">
              Informe o CDI de hoje e registre mudanças futuras — o sistema congela o que já passou e projeta o restante
            </CardTitle>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="warning">
              CDI bruto atual: {fmtPct(resultado.cdi.taxaAtualBrutaAaPct, 2)} a.a.
            </Badge>
            <Badge variant="default">
              Líquido efetivo ({premissas.horizonteMeses}m): {fmtPct(cdiRentabAaPct, 2)} a.a.
            </Badge>
          </div>
        </CardHeader>

        <CardContent className="space-y-4 pt-4">
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            {/* Bloco A: Taxa atual + IR */}
            <div className="space-y-3 rounded-2xl border border-[#E1EEFF] bg-[#F8FBFF] p-4 lg:col-span-4 dark:border-sky-400/20 dark:bg-[#0A162D]">
              <div className="flex items-center justify-between gap-2">
                <Label htmlFor="cdi-bruto-atual" className="text-xs font-bold text-[#0F1D33]">
                  CDI bruto hoje (% a.a.)
                </Label>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    aria-label="Diminuir 0,25% no CDI"
                    onClick={() => atualizarCdiAtualBruto(resultado.cdi.taxaAtualBrutaAaPct - 0.25)}
                    className="flex h-8 w-7 items-center justify-center rounded-lg border border-[#D3E4FF] bg-white text-[#1E3354] hover:bg-[#EAF3FF] dark:border-sky-400/25 dark:bg-[#071327] dark:text-sky-200"
                  >
                    <Minus className="h-3 w-3" />
                  </button>
                  <div className="relative w-24">
                    <Input
                      id="cdi-bruto-atual"
                      type="number"
                      step="0.25"
                      min={0}
                      max={30}
                      className="h-8 pr-6 text-right text-xs font-bold tabular-nums"
                      value={Number.isFinite(premissas.cdiBrutoAaPct) ? premissas.cdiBrutoAaPct : 13.75}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        if (Number.isFinite(val)) atualizarCdiAtualBruto(val);
                      }}
                    />
                    <span className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-[11px] text-[#7A90AD]">%</span>
                  </div>
                  <button
                    type="button"
                    aria-label="Aumentar 0,25% no CDI"
                    onClick={() => atualizarCdiAtualBruto(resultado.cdi.taxaAtualBrutaAaPct + 0.25)}
                    className="flex h-8 w-7 items-center justify-center rounded-lg border border-[#D3E4FF] bg-white text-[#1E3354] hover:bg-[#EAF3FF] dark:border-sky-400/25 dark:bg-[#071327] dark:text-sky-200"
                  >
                    <Plus className="h-3 w-3" />
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-[#4A6282]">Imposto de Renda (RF)</span>
                <div className="inline-flex rounded-lg border border-[#D3E4FF] bg-white p-0.5 text-[11px] dark:border-sky-400/25 dark:bg-[#071327]">
                  <button
                    type="button"
                    onClick={() => atualizar({ descontarIrCdi: true, aliquotaIrCdiPct: 15 })}
                    className={`rounded-md px-2 py-1 font-semibold transition ${
                      premissas.descontarIrCdi
                        ? 'bg-brand-600 text-white'
                        : 'text-[#526680] hover:text-[#0F1D33] dark:text-sky-200/80'
                    }`}
                  >
                    IR 15% (CDB)
                  </button>
                  <button
                    type="button"
                    onClick={() => atualizar({ descontarIrCdi: false })}
                    className={`rounded-md px-2 py-1 font-semibold transition ${
                      !premissas.descontarIrCdi
                        ? 'bg-brand-600 text-white'
                        : 'text-[#526680] hover:text-[#0F1D33] dark:text-sky-200/80'
                    }`}
                  >
                    Isento (LCI/LCA)
                  </button>
                </div>
              </div>

              <div className="rounded-xl border border-amber-300/45 bg-amber-50/70 px-3 py-2 text-[11px] text-amber-950 dark:border-amber-400/30 dark:bg-amber-500/10 dark:text-amber-200">
                {premissas.descontarIrCdi ? (
                  <>
                    <strong>{fmtPct(resultado.cdi.taxaAtualBrutaAaPct, 2)} bruto</strong> menos {premissas.aliquotaIrCdiPct}% IR ={' '}
                    <strong>{fmtPct(resultado.cdi.taxaAtualLiquidaAaPct, 2)} a.a. líquido</strong> (~
                    {fmtPct((Math.pow(1 + resultado.cdi.taxaAtualLiquidaAaPct / 100, 1 / 12) - 1) * 100, 2)} a.m.)
                  </>
                ) : (
                  <>
                    <strong>{fmtPct(resultado.cdi.taxaAtualBrutaAaPct, 2)} a.a. isento de IR</strong> (~
                    {fmtPct((Math.pow(1 + resultado.cdi.taxaAtualBrutaAaPct / 100, 1 / 12) - 1) * 100, 2)} a.m.)
                  </>
                )}
              </div>
            </div>

            {/* Bloco B: Meses Realizados vs. Provisão */}
            <div className="space-y-3 rounded-2xl border border-[#E1EEFF] bg-[#F8FBFF] p-4 lg:col-span-4 dark:border-sky-400/20 dark:bg-[#0A162D]">
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5 text-xs font-bold text-[#0F1D33]">
                  <Clock className="h-3.5 w-3.5 text-brand-600" />
                  Meses já realizados
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    aria-label="Diminuir mês realizado"
                    onClick={() => atualizar({ mesesDecorridosCdi: Math.max(0, premissas.mesesDecorridosCdi - 1) })}
                    className="flex h-7 w-7 items-center justify-center rounded-lg border border-[#D3E4FF] bg-white text-[#1E3354] hover:bg-[#EAF3FF] dark:border-sky-400/25 dark:bg-[#071327] dark:text-sky-200"
                  >
                    <Minus className="h-3 w-3" />
                  </button>
                  <span className="w-16 text-center text-xs font-extrabold tabular-nums text-[#0F1D33]">
                    {resultado.cdi.mesesRealizados} / {premissas.horizonteMeses}m
                  </span>
                  <button
                    type="button"
                    aria-label="Aumentar mês realizado"
                    onClick={() =>
                      atualizar({
                        mesesDecorridosCdi: Math.min(premissas.horizonteMeses, premissas.mesesDecorridosCdi + 1),
                      })
                    }
                    className="flex h-7 w-7 items-center justify-center rounded-lg border border-[#D3E4FF] bg-white text-[#1E3354] hover:bg-[#EAF3FF] dark:border-sky-400/25 dark:bg-[#071327] dark:text-sky-200"
                  >
                    <Plus className="h-3 w-3" />
                  </button>
                </div>
              </div>

              <div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-[#DCEBFF] dark:bg-[#050D1E]">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-cyan-400 transition-all"
                    style={{ width: `${pctMesesRealizados}%` }}
                  />
                </div>
                <div className="mt-1 flex justify-between text-[10px] text-[#5B7290]">
                  <span>Realizado: {resultado.cdi.mesesRealizados}m</span>
                  <span>Provisão restante: {resultado.cdi.mesesProvisao}m</span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="rounded-xl border border-emerald-300/40 bg-emerald-50/70 p-2 dark:border-emerald-400/30 dark:bg-emerald-500/10">
                  <p className="text-[10px] font-semibold text-emerald-800 dark:text-emerald-300">CDI Realizado</p>
                  <p className="mt-0.5 tabular-nums font-extrabold text-emerald-900 dark:text-emerald-200">
                    +{formatMoeda(resultado.cdi.lucroRealizado)}
                  </p>
                </div>
                <div className="rounded-xl border border-[#CFE3FF] bg-[#EAF3FF] p-2 dark:border-sky-400/30 dark:bg-sky-500/10">
                  <p className="text-[10px] font-semibold text-brand-700 dark:text-sky-300">CDI Provisão</p>
                  <p className="mt-0.5 tabular-nums font-extrabold text-brand-800 dark:text-sky-200">
                    +{formatMoeda(resultado.cdi.lucroProvisao)}
                  </p>
                </div>
              </div>
            </div>

            {/* Bloco C: Histórico / Viradas do CDI */}
            <div className="space-y-2.5 rounded-2xl border border-[#E1EEFF] bg-[#F8FBFF] p-4 lg:col-span-4 dark:border-sky-400/20 dark:bg-[#0A162D]">
              <p className="text-xs font-bold text-[#0F1D33]">Histórico e mudanças futuras do CDI</p>

              <div className="max-h-24 space-y-1.5 overflow-y-auto pr-1">
                {faixasCdiOrdenadas.map((faixa) => {
                  const ehRealizado = faixa.mesInicio <= resultado.cdi.mesesRealizados;
                  return (
                    <div
                      key={faixa.id}
                      className="flex items-center justify-between gap-2 rounded-lg border border-[#DCEBFF] bg-white px-2.5 py-1.5 text-[11px] dark:border-sky-400/20 dark:bg-[#071327]"
                    >
                      <div className="min-w-0">
                        <span className="font-bold text-[#0F1D33]">Mês {faixa.mesInicio}+</span>
                        <span className="mx-1 text-[#7A90AD]">·</span>
                        <span className="font-semibold text-amber-700 dark:text-amber-300">
                          {fmtPct(faixa.taxaBrutaAaPct, 2)} bruto
                        </span>
                        <span className="ml-1.5 text-[10px] text-[#5B7290]">({faixa.dataLabel})</span>
                      </div>
                      <div className="flex shrink-0 items-center gap-1.5">
                        <span
                          className={`rounded-full px-1.5 py-0.5 text-[9px] font-bold uppercase ${
                            ehRealizado
                              ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300'
                              : 'bg-sky-100 text-sky-800 dark:bg-sky-500/20 dark:text-sky-300'
                          }`}
                        >
                          {ehRealizado ? 'Realizado' : 'Provisão'}
                        </span>
                        {faixa.mesInicio > 1 && (
                          <button
                            type="button"
                            aria-label={`Remover faixa do mês ${faixa.mesInicio}`}
                            onClick={() => removerFaixaCdi(faixa.id)}
                            className="text-neutral-400 hover:text-red-500"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Mini-form para registrar nova mudança de CDI */}
              <div className="grid grid-cols-[64px_76px_1fr_auto] items-center gap-1.5 pt-1">
                <Input
                  type="number"
                  min={1}
                  max={premissas.horizonteMeses}
                  aria-label="Mês da mudança do CDI"
                  placeholder="Mês"
                  className="h-8 px-2 text-xs tabular-nums"
                  value={novoCdiMes}
                  onChange={(e) => setNovoCdiMes(Number(e.target.value))}
                />
                <Input
                  type="number"
                  step="0.25"
                  min={0}
                  max={30}
                  aria-label="Nova taxa CDI bruta % a.a."
                  placeholder="%"
                  className="h-8 px-2 text-xs tabular-nums"
                  value={novoCdiTaxa}
                  onChange={(e) => setNovoCdiTaxa(Number(e.target.value))}
                />
                <Input
                  type="text"
                  aria-label="Data ou observação da mudança"
                  placeholder="Ex.: Jun/27"
                  className="h-8 px-2 text-xs"
                  value={novoCdiLabel}
                  onChange={(e) => setNovoCdiLabel(e.target.value)}
                />
                <Button type="button" size="sm" className="h-8 px-2.5 text-xs" onClick={adicionarMudancaCdi}>
                  <Plus className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* 2. BLOCO HERO — LEITURA EM 3 SEGUNDOS: QUANTO VOCÊ COLOCA HOJE → QUANTO GANHA NO FIM */}
      <Card className="border-[#CFE3FF]">
        <CardHeader className="flex flex-col gap-3 border-b border-[#EDF4FF] sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-brand-600">
              Comparação direta no fim de {premissas.horizonteMeses} meses ({(premissas.horizonteMeses / 12).toFixed(0)} anos)
            </p>
            <CardTitle className="mt-0.5 text-lg">
              {premissas.formaAquisicao === 'financiado' ? (
                <>
                  Colocando <span className="tabular-nums text-brand-700">{formatMoeda(capitalColocado)}</span> de entrada (
                  {Math.round(alavancagem.entradaPct)}% · alavancagem{' '}
                  {alavancagem.multiplicadorCapital.toFixed(1).replace('.', ',')}×) — retorno sobre o SEU dinheiro
                </>
              ) : (
                <>
                  Colocando <span className="tabular-nums text-brand-700">{formatMoeda(capitalColocado)}</span> hoje — quanto volta limpo para você?
                </>
              )}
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
              Comparação justa (caixa no CDI)
            </button>
            <button
              type="button"
              onClick={() => setModoComparacao('sem_reaplicar')}
              className={`rounded-lg px-3 py-1.5 font-semibold transition ${
                !usarReaplicado ? 'bg-brand-600 text-white shadow-sm' : 'text-[#526680] hover:text-[#0F1D33] dark:text-sky-200/80'
              }`}
            >
              Dinheiro parado (0% ao mês)
            </button>
          </div>
        </CardHeader>

        <CardContent className="space-y-5 pt-5">
          {/* 3 Cartões Diretos — alto contraste tanto no Claro quanto no Azul Escuro Elétrico */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            {/* Cartão 1: CDI */}
            <div
              className={`relative flex flex-col justify-between overflow-hidden rounded-2xl border p-5 transition-all ${
                melhorCaminho === 'cdi'
                  ? 'border-amber-400 bg-white shadow-[0_6px_24px_rgba(245,158,11,0.12)] dark:border-amber-400/65 dark:bg-[#0B1933] dark:shadow-[0_0_28px_rgba(251,191,36,0.14)]'
                  : 'border-[#DCEBFF] bg-[#F8FBFF] dark:border-sky-400/20 dark:bg-[#0A162D]'
              }`}
            >
              {melhorCaminho === 'cdi' && (
                <span aria-hidden className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-amber-500 via-amber-300 to-amber-500" />
              )}
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-2 text-sm font-bold text-[#0F1D33]">
                    <Landmark className="h-4 w-4 text-amber-500" />
                    1. Deixar no CDI
                  </span>
                  <Badge variant={melhorCaminho === 'cdi' ? 'warning' : 'secondary'}>
                    {melhorCaminho === 'cdi' ? 'Ganha hoje' : '100% do CDI'}
                  </Badge>
                </div>
                <p className="mt-1.5 text-xs text-[#5B7290]">
                  CDI bruto {fmtPct(resultado.cdi.taxaEfetivaBrutaAaPct, 2)} a.a. →{' '}
                  <strong>{fmtPct(cdiRentabAaPct, 2)} a.a. líquido</strong>{' '}
                  {premissas.descontarIrCdi ? `(já descontando ${premissas.aliquotaIrCdiPct}% IR)` : '(isento de IR)'}.
                </p>

                <div className="mt-4 space-y-2 border-t border-[#E1EEFF] pt-3 text-xs">
                  <div className="flex justify-between gap-2">
                    <span className="text-[#526680]">Você coloca hoje</span>
                    <strong className="tabular-nums text-[#0F1D33]">{formatMoeda(capitalColocado)}</strong>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-[#526680]">Média de lucro por ano</span>
                    <strong className="tabular-nums text-[#0F1D33]">+{formatMoeda(cdiLucroAnual)}/ano</strong>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-[#526680]">Total no fim de {premissas.horizonteMeses}m</span>
                    <strong className="tabular-nums text-sm text-[#0F1D33]">{formatMoeda(cdiFinal)}</strong>
                  </div>
                </div>
              </div>

              <div className="mt-4 rounded-xl border border-[#E1EEFF] bg-[#F5F9FF] p-3.5 dark:border-sky-400/20 dark:bg-[#050D1E]">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-[11px] font-medium text-[#5B7290]">Lucro total em {premissas.horizonteMeses} meses</p>
                    <p className="mt-0.5 tabular-nums text-2xl font-extrabold text-[#0F1D33]">
                      {fmtMoedaSinal(cdiLucro)}
                    </p>
                  </div>
                  <div className="rounded-lg border border-amber-400/35 bg-amber-50/70 px-2.5 py-1 text-right dark:border-amber-400/30 dark:bg-amber-500/10">
                    <p className="text-[10px] font-semibold uppercase tracking-wide text-amber-800 dark:text-amber-300">
                      Rentab. anual
                    </p>
                    <p className="tabular-nums text-sm font-extrabold text-amber-900 dark:text-amber-200">
                      {fmtPct(cdiRentabAaPct, 2)} a.a.
                    </p>
                  </div>
                </div>
                <p className="mt-1.5 text-[11px] text-[#647B99]">
                  Base de comparação — seu dinheiro fica rendendo composto sem risco e sem sacar nada por {premissas.horizonteMeses} meses.
                </p>
              </div>
            </div>

            {/* Cartão 2: Aluguel Tradicional */}
            <div
              className={`relative flex flex-col justify-between overflow-hidden rounded-2xl border p-5 transition-all ${
                melhorCaminho === 'tradicional'
                  ? 'border-brand-500 bg-white shadow-[0_6px_24px_rgba(35,137,255,0.14)] dark:border-sky-400/70 dark:bg-[#0B1D3B] dark:shadow-[0_0_28px_rgba(0,212,255,0.18)]'
                  : 'border-[#DCEBFF] bg-[#F8FBFF] dark:border-sky-400/20 dark:bg-[#0A162D]'
              }`}
            >
              {melhorCaminho === 'tradicional' && (
                <span aria-hidden className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#2389FF] via-[#00D4FF] to-[#2389FF]" />
              )}
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-2 text-sm font-bold text-[#0F1D33]">
                    <Car className="h-4 w-4 text-brand-600" />
                    2. Aluguel Tradicional
                  </span>
                  <Badge variant={melhorCaminho === 'tradicional' ? 'default' : 'secondary'}>
                    {tradPctCdi !== null ? `${Math.round(tradPctCdi)}% do CDI` : 'Carro fica seu'}
                  </Badge>
                </div>
                <p className="mt-1.5 text-xs text-[#5B7290]">
                  {premissas.giroFrotaTradicionalAtivo
                    ? `R$ ${premissas.aluguelSemanalTradicional.toLocaleString('pt-BR')}/sem · troca a cada ${premissas.giroFrotaIntervaloMeses}m (${fmtPct(premissas.giroFrotaPerdaPorTrocaPct, 1)} deprec.) · capital preservado no giro.`
                    : `R$ ${premissas.aluguelSemanalTradicional.toLocaleString('pt-BR')}/sem · você paga os custos e vende o carro no mês ${premissas.horizonteMeses}.`}
                </p>

                <button
                  type="button"
                  onClick={() => atualizar({ giroFrotaTradicionalAtivo: !premissas.giroFrotaTradicionalAtivo })}
                  className={`mt-2.5 flex w-full items-center justify-between gap-2 rounded-xl border px-3 py-1.5 text-[11px] font-bold transition ${
                    premissas.giroFrotaTradicionalAtivo
                      ? 'border-cyan-400/70 bg-cyan-50 text-cyan-900 hover:bg-cyan-100 dark:border-cyan-400/60 dark:bg-cyan-500/15 dark:text-cyan-200 dark:hover:bg-cyan-500/25'
                      : 'border-[#CFE3FF] bg-white text-brand-700 hover:bg-[#EAF3FF] dark:border-sky-400/30 dark:bg-[#071327] dark:text-sky-200 dark:hover:bg-sky-500/15'
                  }`}
                >
                  <span className="flex items-center gap-1.5 text-left">
                    <RefreshCw
                      className={`h-3.5 w-3.5 shrink-0 ${
                        premissas.giroFrotaTradicionalAtivo
                          ? 'text-cyan-600 dark:text-cyan-300'
                          : 'text-brand-600 dark:text-sky-300'
                      }`}
                    />
                    {premissas.giroFrotaTradicionalAtivo
                      ? `Giro de Frota ATIVO (troca a cada ${premissas.giroFrotaIntervaloMeses}m)`
                      : 'Ativar Giro de Frota (troca 6m sem deprec.)'}
                  </span>
                  <span
                    className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-extrabold uppercase ${
                      premissas.giroFrotaTradicionalAtivo
                        ? 'bg-cyan-600 text-white dark:bg-cyan-400 dark:text-[#04101F]'
                        : 'bg-[#EAF3FF] text-brand-700 dark:bg-sky-500/20 dark:text-sky-200'
                    }`}
                  >
                    {premissas.giroFrotaTradicionalAtivo ? 'ON' : 'OFF'}
                  </span>
                </button>

                <div className="mt-4 space-y-2 border-t border-[#E1EEFF] pt-3 text-xs">
                  {premissas.formaAquisicao === 'financiado' && resultado.tradicional.parcelaMes1 > 0 && (
                    <div className="flex justify-between gap-2">
                      <span className="text-[#526680]">Parcela banco ({premissas.prazoFinanciamentoMeses}×)</span>
                      <strong className="tabular-nums text-amber-700 dark:text-amber-300">
                        -{formatMoeda(resultado.tradicional.parcelaMes1)}/mês
                      </strong>
                    </div>
                  )}
                  <div className="flex justify-between gap-2">
                    <span className="text-[#526680]">
                      {premissas.formaAquisicao === 'financiado' ? 'Sobra livre após banco' : 'Sobra livre por mês'}
                    </span>
                    <strong className={`tabular-nums ${resultado.tradicional.caixaMensalMedio >= 0 ? 'text-emerald-700' : 'text-red-600'}`}>
                      {formatMoeda(resultado.tradicional.caixaMensalMedio)}/mês
                    </strong>
                  </div>
                  {premissas.formaAquisicao === 'financiado' && resultado.tradicional.aportesExtrasMensais > 100 && (
                    <div className="flex justify-between gap-2">
                      <span className="text-[#526680]">Completar parcela do bolso</span>
                      <strong className="tabular-nums text-red-600 dark:text-red-400">
                        -{formatMoeda(resultado.tradicional.aportesExtrasMensais)}
                      </strong>
                    </div>
                  )}
                  <div className="flex justify-between gap-2">
                    <span className="text-[#526680]">Média de lucro por ano</span>
                    <strong className="tabular-nums text-[#0F1D33]">{fmtMoedaSinal(tradLucroAnual)}/ano</strong>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-[#526680]">
                      {premissas.giroFrotaTradicionalAtivo
                        ? `Capital preservado no giro (mês ${premissas.horizonteMeses})`
                        : `Venda líquida do carro (mês ${premissas.horizonteMeses})`}
                    </span>
                    <strong className="tabular-nums text-[#0F1D33]">{formatMoeda(resultado.tradicional.valorFinalLiquidoAtivo)}</strong>
                  </div>
                  {premissas.giroFrotaTradicionalAtivo && resultado.tradicional.custoTotalGiros > 0 && (
                    <div className="flex justify-between gap-2">
                      <span className="text-[#526680]">Atrito total ({resultado.tradicional.numeroGiros} ciclos)</span>
                      <strong className="tabular-nums text-amber-700 dark:text-amber-300">
                        -{formatMoeda(resultado.tradicional.custoTotalGiros)}
                      </strong>
                    </div>
                  )}
                  <div className="flex justify-between gap-2">
                    <span className="text-[#526680]">Total no fim de {premissas.horizonteMeses}m</span>
                    <strong className="tabular-nums text-sm text-[#0F1D33]">{formatMoeda(tradFinal)}</strong>
                  </div>
                </div>
              </div>

              <div className="mt-4 rounded-xl border border-[#E1EEFF] bg-[#F5F9FF] p-3.5 dark:border-sky-400/20 dark:bg-[#050D1E]">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-[11px] font-medium text-[#5B7290]">Lucro total em {premissas.horizonteMeses} meses</p>
                    <p className={`mt-0.5 tabular-nums text-2xl font-extrabold ${tradLucro >= 0 ? 'text-brand-700' : 'text-red-600'}`}>
                      {fmtMoedaSinal(tradLucro)}
                    </p>
                  </div>
                  <div className="rounded-lg border border-[#CFE3FF] bg-[#EAF3FF] px-2.5 py-1 text-right dark:border-sky-400/30 dark:bg-sky-500/15">
                    <p className="text-[10px] font-semibold uppercase tracking-wide text-brand-700 dark:text-sky-300">
                      Rentab. anual
                    </p>
                    <p className="tabular-nums text-sm font-extrabold text-brand-800 dark:text-sky-200">
                      {fmtPct(tradRentabAaPct)} a.a.
                    </p>
                  </div>
                </div>
                <div className="mt-1.5 flex flex-wrap items-center gap-2">
                  <div
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                      tradVsCdi >= 0 ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300' : 'bg-red-50 text-red-600 dark:bg-red-500/15 dark:text-red-300'
                    }`}
                  >
                    {tradVsCdi >= 0 ? <ArrowUpRight className="h-3.5 w-3.5" /> : <ArrowDownRight className="h-3.5 w-3.5" />}
                    {fmtMoedaSinal(tradVsCdi)} vs. CDI
                  </div>
                  {tradTirAaPct !== null && (
                    <span className="text-[11px] text-[#647B99]">TIR: {fmtPct(tradTirAaPct)} a.a.</span>
                  )}
                </div>
              </div>
            </div>

            {/* Cartão 3: Plano Assinatura (Fica com o Carro) */}
            <div
              className={`relative flex flex-col justify-between overflow-hidden rounded-2xl border p-5 transition-all ${
                melhorCaminho === 'assinatura'
                  ? 'border-emerald-500 bg-white shadow-[0_6px_24px_rgba(16,185,129,0.14)] dark:border-emerald-400/70 dark:bg-[#09212E] dark:shadow-[0_0_28px_rgba(16,185,129,0.16)]'
                  : 'border-[#DCEBFF] bg-[#F8FBFF] dark:border-sky-400/20 dark:bg-[#0A162D]'
              }`}
            >
              {melhorCaminho === 'assinatura' && (
                <span aria-hidden className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-emerald-500 via-emerald-300 to-emerald-500" />
              )}
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-2 text-sm font-bold text-[#0F1D33]">
                    <UserCheck className="h-4 w-4 text-emerald-500" />
                    3. Plano Assinatura
                  </span>
                  <Badge variant={melhorCaminho === 'assinatura' ? 'success' : 'secondary'}>
                    {assPctCdi !== null ? `${Math.round(assPctCdi)}% do CDI` : 'Fica com o carro'}
                  </Badge>
                </div>
                <p className="mt-1.5 text-xs text-[#5B7290]">
                  R$ {premissas.aluguelSemanalAssinatura.toLocaleString('pt-BR')}/sem · racha {premissas.rachaDespesasMotoristaPct}% despesas · transfere no mês {premissas.horizonteMeses}.
                </p>

                <div className="mt-4 space-y-2 border-t border-[#E1EEFF] pt-3 text-xs">
                  {premissas.formaAquisicao === 'financiado' && resultado.assinatura.parcelaMes1 > 0 && (
                    <div className="flex justify-between gap-2">
                      <span className="text-[#526680]">Parcela banco ({premissas.prazoFinanciamentoMeses}×)</span>
                      <strong className="tabular-nums text-amber-700 dark:text-amber-300">
                        -{formatMoeda(resultado.assinatura.parcelaMes1)}/mês
                      </strong>
                    </div>
                  )}
                  <div className="flex justify-between gap-2">
                    <span className="text-[#526680]">
                      {premissas.formaAquisicao === 'financiado' ? 'Sobra livre após banco' : 'Sobra livre por mês'}
                    </span>
                    <strong className={`tabular-nums ${resultado.assinatura.caixaMensalMedio >= 0 ? 'text-emerald-700' : 'text-red-600'}`}>
                      {formatMoeda(resultado.assinatura.caixaMensalMedio)}/mês
                    </strong>
                  </div>
                  {premissas.formaAquisicao === 'financiado' && resultado.assinatura.aportesExtrasMensais > 100 && (
                    <div className="flex justify-between gap-2">
                      <span className="text-[#526680]">Completar parcela do bolso</span>
                      <strong className="tabular-nums text-red-600 dark:text-red-400">
                        -{formatMoeda(resultado.assinatura.aportesExtrasMensais)}
                      </strong>
                    </div>
                  )}
                  <div className="flex justify-between gap-2">
                    <span className="text-[#526680]">Média de lucro por ano</span>
                    <strong className="tabular-nums text-emerald-700 dark:text-emerald-300">{fmtMoedaSinal(assLucroAnual)}/ano</strong>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-[#526680]">Payback (capital volta)</span>
                    <strong className="tabular-nums text-[#0F1D33]">
                      {resultado.assinatura.paybackMeses !== null ? `Mês ${resultado.assinatura.paybackMeses}` : `No mês ${premissas.horizonteMeses}`}
                    </strong>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-[#526680]">Total no fim de {premissas.horizonteMeses}m</span>
                    <strong className="tabular-nums text-sm text-[#0F1D33]">{formatMoeda(assFinal)}</strong>
                  </div>
                </div>
              </div>

              <div className="mt-4 rounded-xl border border-[#E1EEFF] bg-[#F5F9FF] p-3.5 dark:border-sky-400/20 dark:bg-[#050D1E]">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-[11px] font-medium text-[#5B7290]">Lucro total em {premissas.horizonteMeses} meses</p>
                    <p className={`mt-0.5 tabular-nums text-2xl font-extrabold ${assLucro >= 0 ? 'text-emerald-700' : 'text-red-600'}`}>
                      {fmtMoedaSinal(assLucro)}
                    </p>
                  </div>
                  <div
                    className={`rounded-lg border px-2.5 py-1 text-right ${
                      (assRentabAaPct ?? -999) >= cdiRentabAaPct
                        ? 'border-emerald-300 bg-emerald-50/75 dark:border-emerald-400/35 dark:bg-emerald-500/15'
                        : 'border-amber-300 bg-amber-50/75 dark:border-amber-400/30 dark:bg-amber-500/10'
                    }`}
                  >
                    <p
                      className={`text-[10px] font-semibold uppercase tracking-wide ${
                        (assRentabAaPct ?? -999) >= cdiRentabAaPct
                          ? 'text-emerald-800 dark:text-emerald-300'
                          : 'text-amber-800 dark:text-amber-300'
                      }`}
                    >
                      Rentab. anual
                    </p>
                    <p
                      className={`tabular-nums text-sm font-extrabold ${
                        (assRentabAaPct ?? -999) >= cdiRentabAaPct
                          ? 'text-emerald-900 dark:text-emerald-200'
                          : 'text-amber-900 dark:text-amber-200'
                      }`}
                    >
                      {fmtPct(assRentabAaPct)} a.a.
                    </p>
                  </div>
                </div>
                <div className="mt-1.5 flex flex-wrap items-center gap-2">
                  <div
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                      assVsCdi >= 0 ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300' : 'bg-red-50 text-red-600 dark:bg-red-500/15 dark:text-red-300'
                    }`}
                  >
                    {assVsCdi >= 0 ? <ArrowUpRight className="h-3.5 w-3.5" /> : <ArrowDownRight className="h-3.5 w-3.5" />}
                    {fmtMoedaSinal(assVsCdi)} vs. CDI
                  </div>
                  {assTirAaPct !== null && (
                    <span className="text-[11px] text-[#647B99]">TIR real: {fmtPct(assTirAaPct)} a.a.</span>
                  )}
                </div>
                <p className="mt-1.5 text-[11px] text-[#5B7290]">
                  Motorista paga {formatMoeda(resultado.assinatura.custoTotalMotoristaSemanalSemEnergia)}/sem (c/ racha) · sobra{' '}
                  <strong className={resultado.assinatura.sobraMensalMotorista >= 2500 ? 'text-emerald-700' : 'text-amber-700'}>
                    {formatMoeda(resultado.assinatura.sobraMensalMotorista)}/mês
                  </strong>
                </p>
              </div>
            </div>
          </div>

          {/* Painel Interativo de Configuração do Giro de Frota (quando ativo no Aluguel Tradicional) */}
          {premissas.giroFrotaTradicionalAtivo && (
            <div className="space-y-4 rounded-2xl border border-cyan-400/55 bg-[#F0F9FF] p-4 dark:border-cyan-400/40 dark:bg-[#071A33]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-cyan-800 dark:text-cyan-300">
                    <RefreshCw className="h-3.5 w-3.5" />
                    Configurar Giro de Frota — Aluguel Tradicional ({resultado.tradicional.numeroGiros} ciclos em {premissas.horizonteMeses}m)
                  </p>
                  <p className="mt-0.5 text-[11px] text-[#4A6282] dark:text-sky-200/80">
                    Simule trocar o veículo periodicamente sem perder na desvalorização — ajuste intervalo, perda na revenda, custo de transferência e dias parados.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <Badge variant="default">
                    Yield só do aluguel: {fmtPct(yieldSimplesAluguelAaPct)} a.a.
                  </Badge>
                  <button
                    type="button"
                    onClick={() =>
                      atualizar({
                        giroFrotaIntervaloMeses: 6,
                        giroFrotaPerdaPorTrocaPct: 0,
                        giroFrotaCustoTrocaReais: 0,
                        giroFrotaDiasParadosPorTroca: 0,
                      })
                    }
                    className="rounded-lg border border-cyan-400/45 bg-white px-2.5 py-1 text-[11px] font-semibold text-cyan-900 transition hover:bg-cyan-50 dark:border-cyan-400/35 dark:bg-[#0A2240] dark:text-cyan-200 dark:hover:bg-cyan-500/20"
                  >
                    Ideal (0% · R$ 0 · 0d)
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      atualizar({
                        giroFrotaIntervaloMeses: 6,
                        giroFrotaPerdaPorTrocaPct: 0,
                        giroFrotaCustoTrocaReais: 1500,
                        giroFrotaDiasParadosPorTroca: 7,
                      })
                    }
                    className="rounded-lg border border-cyan-400/45 bg-white px-2.5 py-1 text-[11px] font-semibold text-cyan-900 transition hover:bg-cyan-50 dark:border-cyan-400/35 dark:bg-[#0A2240] dark:text-cyan-200 dark:hover:bg-cyan-500/20"
                  >
                    Realista 6m (R$ 1,5k · 7d)
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      atualizar({
                        giroFrotaIntervaloMeses: 12,
                        giroFrotaPerdaPorTrocaPct: 0,
                        giroFrotaCustoTrocaReais: 1500,
                        giroFrotaDiasParadosPorTroca: 7,
                      })
                    }
                    className="rounded-lg border border-emerald-400/50 bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-800 transition hover:bg-emerald-100 dark:border-emerald-400/35 dark:bg-emerald-500/15 dark:text-emerald-200 dark:hover:bg-emerald-500/25"
                  >
                    Realista 12m (sem ICMS 64/06)
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <div className="flex items-center justify-between gap-2 rounded-xl border border-[#DCEBFF] bg-white px-3 py-2 dark:border-sky-400/20 dark:bg-[#0A1830]">
                  <span className="text-xs font-medium text-[#4A6282]">Trocar a cada</span>
                  <div className="inline-flex gap-1">
                    {[6, 12, 18].map((meses) => (
                      <button
                        key={meses}
                        type="button"
                        onClick={() => atualizar({ giroFrotaIntervaloMeses: meses })}
                        className={`rounded-md border px-2 py-1 text-xs font-bold transition ${
                          premissas.giroFrotaIntervaloMeses === meses
                            ? 'border-brand-500 bg-brand-600 text-white'
                            : 'border-[#D3E4FF] bg-[#F8FBFF] text-[#4A6282] hover:bg-[#EAF3FF] dark:border-sky-400/25 dark:bg-[#071327] dark:text-sky-200'
                        }`}
                      >
                        {meses}m
                      </button>
                    ))}
                  </div>
                </div>

                <div className="rounded-xl border border-[#DCEBFF] bg-white px-3 py-2 dark:border-sky-400/20 dark:bg-[#0A1830]">
                  <CampoNumero
                    id="giro-perda-pct"
                    label="Perda na troca"
                    valor={premissas.giroFrotaPerdaPorTrocaPct}
                    sufixo="%"
                    step="0.5"
                    min={-5}
                    max={20}
                    onChange={(v) => atualizar({ giroFrotaPerdaPorTrocaPct: v })}
                  />
                </div>

                <div className="rounded-xl border border-[#DCEBFF] bg-white px-3 py-2 dark:border-sky-400/20 dark:bg-[#0A1830]">
                  <CampoMoeda
                    id="giro-custo-troca"
                    label="Doc/preparo"
                    valor={premissas.giroFrotaCustoTrocaReais}
                    onChange={(v) => atualizar({ giroFrotaCustoTrocaReais: v })}
                  />
                </div>

                <div className="rounded-xl border border-[#DCEBFF] bg-white px-3 py-2 dark:border-sky-400/20 dark:bg-[#0A1830]">
                  <CampoNumero
                    id="giro-dias-parados"
                    label="Dias parados"
                    valor={premissas.giroFrotaDiasParadosPorTroca}
                    sufixo="d"
                    step="1"
                    min={0}
                    max={30}
                    onChange={(v) => atualizar({ giroFrotaDiasParadosPorTroca: Math.max(0, Math.round(v)) })}
                  />
                </div>
              </div>

              <div className="rounded-xl border border-cyan-300/45 bg-white/85 px-3.5 py-2.5 text-xs text-[#1E3354] dark:border-cyan-400/25 dark:bg-[#050F21] dark:text-sky-100">
                <strong>Placar com Giro de Frota ({premissas.giroFrotaIntervaloMeses}m):</strong> o Aluguel Tradicional sobe para{' '}
                <strong className="text-brand-700 dark:text-cyan-300">{fmtPct(tradRentabAaPct)} a.a.</strong> (
                <strong>{tradPctCdi !== null ? `${Math.round(tradPctCdi)}% do CDI` : '—'}</strong> · TIR{' '}
                <strong>{fmtPct(tradTirAaPct)} a.a.</strong> · lucro{' '}
                <strong>{fmtMoedaSinal(tradLucro)}</strong> em {premissas.horizonteMeses}m), frente à Assinatura em{' '}
                <strong className="text-emerald-700 dark:text-emerald-300">{fmtPct(assRentabAaPct)} a.a.</strong> (
                {assPctCdi !== null ? `${Math.round(assPctCdi)}% do CDI` : '—'} · lucro {fmtMoedaSinal(assLucro)}).{' '}
                {tradLucro >= assLucro
                  ? 'Neste cenário o Giro de Frota vira o jogo e supera a Assinatura mantendo o carro 100% seu!'
                  : 'Mesmo com o Giro de Frota, a Assinatura ainda lidera neste preço semanal — compare o esforço operacional de trocar carros vs. fidelizar 1 motorista.'}
              </div>
            </div>
          )}

          {/* Barras Visuais de Ganho Limpo (Bater o olho e entender) */}
          <div className="space-y-3 rounded-2xl border border-[#E1EEFF] bg-[#F8FBFF] p-4 dark:border-sky-400/20 dark:bg-[#0A162D]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-bold text-[#0F1D33]">
                Resumo visual do lucro total em {premissas.horizonteMeses} meses ({usarReaplicado ? 'comparação justa: sobras no CDI' : 'dinheiro parado: 0% ao mês'})
              </p>
              <span className="text-[11px] text-[#5B7290]">
                {usarReaplicado
                  ? `Cada sobra mensal entra no CDI líquido (${fmtPct(cdiRentabAaPct, 2)} a.a.) até o mês ${premissas.horizonteMeses}.`
                  : 'Clique em "Comparação justa (caixa no CDI)" acima para ver o rendimento real reinvestindo a sobra mensal.'}
              </span>
            </div>

            <div className="space-y-2.5">
              {[
                {
                  nome: `CDI (${fmtPct(cdiRentabAaPct, 2)} a.a. líq.)`,
                  valor: cdiLucro,
                  rentabAa: cdiRentabAaPct,
                  cor: 'bg-gradient-to-r from-slate-400 to-slate-300',
                  extra: '100% do CDI',
                },
                {
                  nome: premissas.giroFrotaTradicionalAtivo
                    ? `Aluguel Trad. (Giro ${premissas.giroFrotaIntervaloMeses}m)`
                    : 'Aluguel Tradicional',
                  valor: tradLucro,
                  rentabAa: tradRentabAaPct,
                  cor: 'bg-gradient-to-r from-[#2389FF] to-[#00D4FF]',
                  extra: tradPctCdi !== null ? `${Math.round(tradPctCdi)}% do CDI` : `${fmtMoedaSinal(tradVsCdi)} vs. CDI`,
                },
                {
                  nome: `Plano Assinatura (${premissas.horizonteMeses}m)`,
                  valor: assLucro,
                  rentabAa: assRentabAaPct,
                  cor: assLucro >= cdiLucro ? 'bg-gradient-to-r from-emerald-500 to-emerald-300' : 'bg-gradient-to-r from-amber-500 to-amber-300',
                  extra: assPctCdi !== null ? `${Math.round(assPctCdi)}% do CDI` : `${fmtMoedaSinal(assVsCdi)} vs. CDI`,
                },
              ].map((item) => (
                <div key={item.nome} className="grid grid-cols-1 items-center gap-2 sm:grid-cols-[195px_1fr_300px]">
                  <span className="text-xs font-semibold text-[#1E3354]">{item.nome}</span>
                  <div className="h-3 w-full overflow-hidden rounded-full border border-transparent bg-[#DCEBFF] dark:border-sky-400/20 dark:bg-[#050D1E]">
                    <div className={`h-full rounded-full transition-all duration-300 ${item.cor}`} style={{ width: pctBarra(item.valor) }} />
                  </div>
                  <div className="flex items-center justify-between gap-2 whitespace-nowrap text-xs sm:justify-end">
                    <strong className={`tabular-nums ${item.valor >= 0 ? 'text-[#0F1D33]' : 'text-red-600'}`}>
                      {fmtMoedaSinal(item.valor)}
                    </strong>
                    <span className="rounded-md border border-[#CFE3FF] bg-[#EAF3FF] px-1.5 py-0.5 text-[10px] font-bold tabular-nums text-brand-700 dark:border-sky-400/25 dark:bg-sky-500/15 dark:text-sky-200">
                      {fmtPct(item.rentabAa)} a.a.
                    </span>
                    <span className="text-[11px] font-semibold text-[#5B7290]">({item.extra})</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Quadro Didático: Entenda sua rentabilidade real na ponta do lápis */}
          <div className="rounded-2xl border border-[#CFE3FF] bg-[#F2F7FF] p-4 dark:border-sky-400/30 dark:bg-[#07152B]">
            <p className="flex items-center gap-2 text-xs font-bold text-[#0F1D33]">
              <HelpCircle className="h-4 w-4 text-brand-600" />
              Entenda sua rentabilidade real na Assinatura ({premissas.horizonteMeses} meses) — por que aparecem 3 taxas?
            </p>
            <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-3 text-xs">
              <div className="rounded-xl border border-[#DCEBFF] bg-white p-3 dark:border-sky-400/20 dark:bg-[#0A1830]">
                <p className="text-[10px] font-bold uppercase tracking-wide text-[#5B7290]">
                  1. Se deixar as sobras paradas (0%/mês)
                </p>
                <p className="mt-1 tabular-nums text-base font-extrabold text-[#0F1D33]">
                  {fmtPct(resultado.assinatura.rentabAnualSemCdiPct)} a.a.{' '}
                  <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                    ({resultado.assinatura.pctDoCdiSemCdi !== null ? `${Math.round(resultado.assinatura.pctDoCdiSemCdi)}% do CDI` : '—'})
                  </span>
                </p>
                <p className="mt-1 leading-relaxed text-[#526680]">
                  Lucro de <strong className="text-[#0F1D33]">{fmtMoedaSinal(resultado.assinatura.lucroLiquidoTotal)}</strong> em {premissas.horizonteMeses}m (
                  <strong>{fmtMoedaSinal(resultado.assinatura.lucroAnualMedioSemCdi)}/ano</strong>), assumindo que os{' '}
                  {formatMoeda(resultado.assinatura.caixaMensalMedio)}/mês ficam parados sem render nada.
                </p>
              </div>

              <div className="rounded-xl border border-emerald-300/60 bg-emerald-50/50 p-3 dark:border-emerald-400/35 dark:bg-emerald-500/10">
                <p className="text-[10px] font-bold uppercase tracking-wide text-emerald-800 dark:text-emerald-300">
                  2. Comparação justa (sobras no CDI)
                </p>
                <p className="mt-1 tabular-nums text-base font-extrabold text-emerald-800 dark:text-emerald-200">
                  {fmtPct(resultado.assinatura.rentabAnualComCdiPct)} a.a.{' '}
                  <span className="text-xs font-semibold">
                    ({resultado.assinatura.pctDoCdiComCdi !== null ? `${Math.round(resultado.assinatura.pctDoCdiComCdi)}% do CDI` : '—'})
                  </span>
                </p>
                <p className="mt-1 leading-relaxed text-[#2F4B43] dark:text-emerald-100/90">
                  Lucro de <strong>{fmtMoedaSinal(resultado.assinatura.lucroLiquidoComCdi)}</strong> em {premissas.horizonteMeses}m (
                  <strong>{fmtMoedaSinal(resultado.assinatura.lucroAnualMedioComCdi)}/ano</strong>) —{' '}
                  <strong>{fmtMoedaSinal(resultado.assinatura.diferencaVsCdiComCdi)} a mais que o CDI</strong>!
                </p>
              </div>

              <div className="rounded-xl border border-[#CFE3FF] bg-white p-3 dark:border-sky-400/20 dark:bg-[#0A1830]">
                <p className="text-[10px] font-bold uppercase tracking-wide text-brand-700 dark:text-sky-300">
                  3. TIR real do capital empatado
                </p>
                <p className="mt-1 tabular-nums text-base font-extrabold text-brand-700 dark:text-sky-200">
                  {fmtPct(assTirAaPct)} a.a.{' '}
                  <span className="text-xs font-semibold text-[#5B7290]">
                    (Payback: {resultado.assinatura.paybackMeses !== null ? `Mês ${resultado.assinatura.paybackMeses}` : `Mês ${premissas.horizonteMeses}`})
                  </span>
                </p>
                <p className="mt-1 leading-relaxed text-[#526680]">
                  É bem maior porque seu dinheiro <strong>não fica travado {premissas.horizonteMeses} meses</strong>: já volta{' '}
                  {formatMoeda(resultado.assinatura.caixaMensalMedio)} todo mês desde o Mês 1 para reinvestir ou comprar o próximo carro.
                </p>
              </div>
            </div>
          </div>

          {/* Alertas objetivos somente se houver ponto de atenção real */}
          {resultado.veredito.alertas.length > 0 && (
            <div className="rounded-2xl border border-amber-200 bg-amber-50/80 p-4 text-amber-950 dark:border-amber-400/35 dark:bg-amber-500/[0.08] dark:text-amber-200">
              <p className="flex items-center gap-2 text-xs font-bold text-amber-900 dark:text-amber-300">
                <AlertTriangle className="h-4 w-4 shrink-0 text-amber-500" />
                Pontos de atenção neste cenário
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

      {/* 2A-ALAV. LABORATÓRIO DE ALAVANCAGEM: À VISTA (100%) vs. FINANCIADO (ENTRADA % + JUROS) */}
      <Card className="border-cyan-400/50 dark:border-cyan-400/35">
        <CardHeader className="flex flex-col gap-3 border-b border-[#EDF4FF] sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-cyan-700 dark:text-cyan-300">
              <Layers className="h-3.5 w-3.5" />
              Alavancagem financeira na Assinatura ({premissas.horizonteMeses} meses)
            </p>
            <CardTitle className="mt-0.5 text-base">
              Retorno sobre o SEU dinheiro colocado: À Vista ({formatMoeda(alavancagem.avista.capitalTotalInicial)}) vs. Financiado ({Math.round(alavancagem.entradaPct)}% = {formatMoeda(alavancagem.capitalEntrada)})
            </CardTitle>
            <p className="mt-0.5 text-xs text-[#5B7290]">
              Veja quanto rende dar ~30% de entrada e financiar o resto com juros — o cálculo mede o retorno exatamente sobre os{' '}
              <strong>{formatMoeda(alavancagem.capitalEntrada)}</strong> que saem do seu bolso e mostra quantos carros cabem no mesmo capital.
            </p>
          </div>
          <div className="flex shrink-0 flex-wrap items-center gap-2">
            {premissas.formaAquisicao === 'financiado' ? (
              <>
                <Badge variant="success">
                  Modo Financiado ({Math.round(alavancagem.entradaPct)}%) ativo
                </Badge>
                <Button type="button" variant="secondary" size="sm" onClick={() => alternarFormaAquisicao('avista')}>
                  Voltar p/ À vista
                </Button>
              </>
            ) : (
              <Button
                type="button"
                size="sm"
                onClick={() =>
                  atualizar({
                    formaAquisicao: 'financiado',
                    valorEntrada: alavancagem.entradaAlav,
                    prazoFinanciamentoMeses: alavancagem.prazoFinanciamentoMeses,
                  })
                }
              >
                Ativar financiado ({Math.round(alavancagem.entradaPct)}%) no simulador
              </Button>
            )}
          </div>
        </CardHeader>

        <CardContent className="space-y-4 pt-4">
          {/* Controles rápidos de alavancagem */}
          <div className="grid grid-cols-1 gap-3 rounded-2xl border border-[#E1EEFF] bg-[#F8FBFF] p-3.5 md:grid-cols-3 dark:border-sky-400/20 dark:bg-[#0A162D]">
            {/* Entrada % e R$ */}
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-[#0F1D33]">Sua entrada (% do carro)</span>
                <div className="inline-flex gap-1">
                  {[20, 30, 40, 50].map((pct) => {
                    const ativoPct = Math.abs(alavancagem.entradaPct - pct) < 1.5;
                    return (
                      <button
                        key={pct}
                        type="button"
                        onClick={() =>
                          atualizar({
                            formaAquisicao: 'financiado',
                            valorEntrada: Math.round((premissas.precoVeiculo * pct) / 100),
                            prazoFinanciamentoMeses: alavancagem.prazoFinanciamentoMeses,
                          })
                        }
                        className={`rounded-md border px-2 py-0.5 text-[11px] font-bold transition ${
                          ativoPct
                            ? 'border-brand-500 bg-brand-600 text-white'
                            : 'border-[#D3E4FF] bg-white text-[#4A6282] hover:bg-[#EAF3FF] dark:border-sky-400/25 dark:bg-[#071327] dark:text-sky-200'
                        }`}
                      >
                        {pct}%
                      </button>
                    );
                  })}
                </div>
              </div>
              <CampoMoeda
                id="alav-entrada-reais"
                label="Entrada em R$"
                valor={alavancagem.entradaAlav}
                onChange={(v) =>
                  atualizar({
                    formaAquisicao: 'financiado',
                    valorEntrada: v,
                    prazoFinanciamentoMeses: alavancagem.prazoFinanciamentoMeses,
                  })
                }
              />
            </div>

            {/* Juros a.m. */}
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-[#0F1D33]">Juros do banco (% a.m.)</span>
                <div className="inline-flex gap-1">
                  {[1.39, 1.65, 1.85].map((taxa) => (
                    <button
                      key={taxa}
                      type="button"
                      onClick={() =>
                        atualizar({
                          formaAquisicao: 'financiado',
                          valorEntrada: alavancagem.entradaAlav,
                          taxaJurosAmPct: taxa,
                          prazoFinanciamentoMeses: alavancagem.prazoFinanciamentoMeses,
                        })
                      }
                      className={`rounded-md border px-2 py-0.5 text-[11px] font-bold transition ${
                        Math.abs(premissas.taxaJurosAmPct - taxa) < 0.02
                          ? 'border-brand-500 bg-brand-600 text-white'
                          : 'border-[#D3E4FF] bg-white text-[#4A6282] hover:bg-[#EAF3FF] dark:border-sky-400/25 dark:bg-[#071327] dark:text-sky-200'
                      }`}
                    >
                      {taxa.toFixed(2).replace('.', ',')}%
                    </button>
                  ))}
                </div>
              </div>
              <CampoNumero
                id="alav-juros-am"
                label="Taxa mensal"
                valor={premissas.taxaJurosAmPct}
                sufixo="% a.m."
                step="0.05"
                min={0}
                max={5}
                onChange={(v) =>
                  atualizar({
                    formaAquisicao: 'financiado',
                    valorEntrada: alavancagem.entradaAlav,
                    taxaJurosAmPct: v,
                    prazoFinanciamentoMeses: alavancagem.prazoFinanciamentoMeses,
                  })
                }
              />
            </div>

            {/* Prazo do financiamento */}
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-[#0F1D33]">Parcelas do banco</span>
                <div className="inline-flex gap-1">
                  {([24, 36, 48] as PrazoAssinaturaMeses[]).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() =>
                        atualizar({
                          formaAquisicao: 'financiado',
                          valorEntrada: alavancagem.entradaAlav,
                          prazoFinanciamentoMeses: m,
                          horizonteMeses: m,
                          valorResidualVendaPct: m >= 48 ? 40 : m <= 24 ? 62 : 50,
                        })
                      }
                      className={`rounded-md border px-2.5 py-0.5 text-[11px] font-bold transition ${
                        alavancagem.prazoFinanciamentoMeses === m
                          ? 'border-brand-500 bg-brand-600 text-white'
                          : 'border-[#D3E4FF] bg-white text-[#4A6282] hover:bg-[#EAF3FF] dark:border-sky-400/25 dark:bg-[#071327] dark:text-sky-200'
                      }`}
                    >
                      {m}×
                    </button>
                  ))}
                </div>
              </div>
              <div className="rounded-lg border border-[#DCEBFF] bg-white px-2.5 py-1.5 text-[11px] text-[#4A6282] dark:border-sky-400/20 dark:bg-[#071327] dark:text-sky-200">
                Financia <strong>{formatMoeda(alavancagem.valorFinanciado)}</strong> · parcela{' '}
                <strong className="text-[#0F1D33]">{formatMoeda(alavancagem.parcelaBancoMes1)}/mês</strong> · juros totais{' '}
                <strong>{formatMoeda(alavancagem.totalJurosBanco)}</strong>
              </div>
            </div>
          </div>

          {/* 3 Colunas Comparativas: À Vista vs. Financiado (1 carro) vs. Escala (mesmo capital) */}
          {(() => {
            const lucroAvista = usarReaplicado ? alavancagem.avista.lucroLiquidoComCdi : alavancagem.avista.lucroLiquidoTotal;
            const rentabAvista = usarReaplicado ? alavancagem.avista.rentabAnualComCdiPct : alavancagem.avista.rentabAnualSemCdiPct;
            const pctCdiAvista = usarReaplicado ? alavancagem.avista.pctDoCdiComCdi : alavancagem.avista.pctDoCdiSemCdi;
            const roiAvista = usarReaplicado ? alavancagem.avista.roiComCdiPct : alavancagem.avista.roiTotalPct;

            const lucroFin = usarReaplicado ? alavancagem.financiado.lucroLiquidoComCdi : alavancagem.financiado.lucroLiquidoTotal;
            const lucroAnoFin = usarReaplicado ? alavancagem.financiado.lucroAnualMedioComCdi : alavancagem.financiado.lucroAnualMedioSemCdi;
            const rentabFin = usarReaplicado ? alavancagem.financiado.rentabAnualComCdiPct : alavancagem.financiado.rentabAnualSemCdiPct;
            const pctCdiFin = usarReaplicado ? alavancagem.financiado.pctDoCdiComCdi : alavancagem.financiado.pctDoCdiSemCdi;
            const roiFin = usarReaplicado ? alavancagem.financiado.roiComCdiPct : alavancagem.financiado.roiTotalPct;
            const ganhoPp = usarReaplicado ? alavancagem.ganhoRentabilidadeComCdiPp : alavancagem.ganhoRentabilidadeSemCdiPp;

            const lucroMulti = usarReaplicado ? alavancagem.lucroMultiplosCarrosComCdi : alavancagem.lucroMultiplosCarrosSemCdi;
            const rentabMulti = usarReaplicado ? alavancagem.rentabMultiplosCarrosComCdiPct : alavancagem.rentabMultiplosCarrosSemCdiPct;
            const diffMultiVsAvista = lucroMulti - lucroAvista;

            return (
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
                {/* Coluna 1: Comprando À Vista */}
                <div className="flex flex-col justify-between rounded-2xl border border-[#DCEBFF] bg-[#F8FBFF] p-4 dark:border-sky-400/20 dark:bg-[#0A162D]">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-extrabold uppercase tracking-wide text-[#526680]">
                        1. Assinatura À Vista (Sem Alavancagem)
                      </span>
                      <Badge variant="secondary">100% seu bolso</Badge>
                    </div>

                    <div className="mt-3 space-y-1.5 text-xs">
                      <div className="flex justify-between gap-2">
                        <span className="text-[#526680]">Seu dinheiro colocado</span>
                        <strong className="tabular-nums text-[#0F1D33]">{formatMoeda(alavancagem.avista.capitalTotalInicial)}</strong>
                      </div>
                      <div className="flex justify-between gap-2">
                        <span className="text-[#526680]">Parcela do banco</span>
                        <strong className="tabular-nums text-emerald-700 dark:text-emerald-300">R$ 0,00/mês</strong>
                      </div>
                      <div className="flex justify-between gap-2">
                        <span className="text-[#526680]">Sobra livre por mês</span>
                        <strong className="tabular-nums text-[#0F1D33]">{formatMoeda(alavancagem.avista.caixaMensalMedio)}/mês</strong>
                      </div>
                      <div className="flex justify-between gap-2">
                        <span className="text-[#526680]">Payback · TIR real</span>
                        <strong className="tabular-nums text-[#0F1D33]">
                          {alavancagem.avista.paybackMeses !== null ? `Mês ${alavancagem.avista.paybackMeses}` : `Mês ${premissas.horizonteMeses}`} · {fmtPct(alavancagem.avista.tirAnualPct)} a.a.
                        </strong>
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 rounded-xl border border-[#E1EEFF] bg-white p-3 dark:border-sky-400/20 dark:bg-[#050D1E]">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-[10px] font-semibold uppercase tracking-wide text-[#5B7290]">
                          Lucro sobre {formatMoeda(alavancagem.avista.capitalTotalInicial)}
                        </p>
                        <p className="mt-0.5 tabular-nums text-xl font-extrabold text-[#0F1D33]">
                          {fmtMoedaSinal(lucroAvista)}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-[10px] font-semibold uppercase tracking-wide text-[#5B7290]">Rentab. anual</p>
                        <p className="mt-0.5 tabular-nums text-sm font-extrabold text-brand-700 dark:text-sky-300">
                          {fmtPct(rentabAvista)} a.a.
                        </p>
                      </div>
                    </div>
                    <p className="mt-1.5 text-[11px] text-[#5B7290]">
                      ROI total: <strong>{fmtPct(roiAvista, 0)}</strong> · {pctCdiAvista !== null ? `${Math.round(pctCdiAvista)}% do CDI` : '—'}
                    </p>
                  </div>
                </div>

                {/* Coluna 2: Financiado com X% entrada (Alavancagem 1 carro) */}
                <div
                  className={`flex flex-col justify-between rounded-2xl border p-4 ${
                    alavancagem.alavancagemPositiva
                      ? 'border-emerald-500/75 bg-white shadow-[0_6px_24px_rgba(16,185,129,0.12)] dark:border-emerald-400/65 dark:bg-[#081F2D]'
                      : 'border-amber-400/60 bg-amber-50/40 dark:border-amber-400/40 dark:bg-amber-500/10'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-extrabold uppercase tracking-wide text-emerald-700 dark:text-emerald-300">
                        2. Financiado ({Math.round(alavancagem.entradaPct)}% Entrada)
                      </span>
                      <Badge variant={alavancagem.alavancagemPositiva ? 'success' : 'warning'}>
                        Alavancagem {alavancagem.multiplicadorCapital.toFixed(1).replace('.', ',')}×
                      </Badge>
                    </div>

                    <div className="mt-3 space-y-1.5 text-xs">
                      <div className="flex justify-between gap-2">
                        <span className="text-[#526680]">SEU dinheiro colocado</span>
                        <strong className="tabular-nums text-brand-700 dark:text-cyan-300">
                          {formatMoeda(alavancagem.capitalEntrada)}
                        </strong>
                      </div>
                      <div className="flex justify-between gap-2">
                        <span className="text-[#526680]">Parcela banco ({alavancagem.prazoFinanciamentoMeses}×)</span>
                        <strong className="tabular-nums text-amber-700 dark:text-amber-300">
                          -{formatMoeda(alavancagem.parcelaBancoMes1)}/mês
                        </strong>
                      </div>
                      <div className="flex justify-between gap-2">
                        <span className="text-[#526680]">Sobra livre após banco</span>
                        <strong
                          className={`tabular-nums ${
                            alavancagem.sobraMensalAposBanco >= 0
                              ? 'text-emerald-700 dark:text-emerald-300'
                              : 'text-red-600 dark:text-red-400'
                          }`}
                        >
                          {fmtMoedaSinal(alavancagem.sobraMensalAposBanco)}/mês
                        </strong>
                      </div>
                      <div className="flex justify-between gap-2">
                        <span className="text-[#526680]">Payback · TIR sobre entrada</span>
                        <strong className="tabular-nums text-[#0F1D33]">
                          {alavancagem.financiado.paybackMeses !== null
                            ? `Mês ${alavancagem.financiado.paybackMeses}`
                            : `Mês ${premissas.horizonteMeses}`}{' '}
                          · {fmtPct(alavancagem.financiado.tirAnualPct)} a.a.
                        </strong>
                      </div>
                    </div>

                    <div className="mt-2.5">
                      {alavancagem.sobraMensalAposBanco >= 0 ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100/90 px-2.5 py-0.5 text-[11px] font-bold text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300">
                          <CheckCircle2 className="h-3 w-3" />
                          Carro paga o banco sozinho · Cobertura{' '}
                          {alavancagem.coberturaParcelaDscr !== null
                            ? `${alavancagem.coberturaParcelaDscr.toFixed(2).replace('.', ',')}×`
                            : '—'}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-red-100 px-2.5 py-0.5 text-[11px] font-bold text-red-700 dark:bg-red-500/20 dark:text-red-300">
                          <AlertTriangle className="h-3 w-3" />
                          Falta {formatMoeda(Math.abs(alavancagem.sobraMensalAposBanco))}/mês p/ parcela
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="mt-4 rounded-xl border border-emerald-300/60 bg-emerald-50/60 p-3 dark:border-emerald-400/35 dark:bg-[#05121F]">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-[10px] font-semibold uppercase tracking-wide text-emerald-800 dark:text-emerald-300">
                          Lucro sobre os {formatMoeda(alavancagem.capitalEntrada)}
                        </p>
                        <p
                          className={`mt-0.5 tabular-nums text-xl font-extrabold ${
                            lucroFin >= 0 ? 'text-emerald-700 dark:text-emerald-300' : 'text-red-600'
                          }`}
                        >
                          {fmtMoedaSinal(lucroFin)}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-[10px] font-semibold uppercase tracking-wide text-emerald-800 dark:text-emerald-300">
                          Rentab. s/ entrada
                        </p>
                        <p className="mt-0.5 tabular-nums text-base font-extrabold text-emerald-800 dark:text-emerald-200">
                          {fmtPct(rentabFin)} a.a.
                        </p>
                      </div>
                    </div>
                    <div className="mt-1.5 flex flex-wrap items-center justify-between gap-1 text-[11px]">
                      <span className="font-semibold text-[#2F4B43] dark:text-emerald-100/90">
                        ROI: <strong>{fmtPct(roiFin, 0)}</strong> · {fmtMoedaSinal(lucroAnoFin)}/ano ({pctCdiFin !== null ? `${Math.round(pctCdiFin)}% do CDI` : '—'})
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          ganhoPp >= 0
                            ? 'bg-emerald-600 text-white dark:bg-emerald-400 dark:text-[#04101F]'
                            : 'bg-red-100 text-red-700 dark:bg-red-500/25 dark:text-red-200'
                        }`}
                      >
                        {ganhoPp >= 0 ? '+' : ''}
                        {ganhoPp.toFixed(1).replace('.', ',')} p.p./ano vs. à vista
                      </span>
                    </div>
                  </div>
                </div>

                {/* Coluna 3: Efeito Escala — Quantos carros cabem com o mesmo capital de 1 carro à vista */}
                <div className="flex flex-col justify-between rounded-2xl border border-cyan-400/50 bg-[#F2F9FF] p-4 dark:border-cyan-400/35 dark:bg-[#081A33]">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-extrabold uppercase tracking-wide text-cyan-800 dark:text-cyan-300">
                        3. Efeito Escala (Mesmo Capital)
                      </span>
                      <Badge variant="default">
                        {alavancagem.carrosComMesmoCapital}{' '}
                        {alavancagem.carrosComMesmoCapital === 1 ? 'carro' : 'carros'}
                      </Badge>
                    </div>
                    <p className="mt-1 text-[11px] leading-snug text-[#4A6282] dark:text-sky-200/80">
                      Com os mesmos <strong>{formatMoeda(alavancagem.avista.capitalTotalInicial)}</strong> de 1 carro à vista, você banca{' '}
                      <strong>
                        {alavancagem.carrosComMesmoCapital} {alavancagem.carrosComMesmoCapital === 1 ? 'entrada' : 'entradas'}
                      </strong>{' '}
                      ({formatMoeda(alavancagem.capitalUsadoMultiplosCarros)}) e ainda guarda{' '}
                      <strong>{formatMoeda(alavancagem.reservaSobraCapital)}</strong> de reserva no CDI.
                    </p>

                    <div className="mt-3 space-y-1.5 text-xs">
                      <div className="flex justify-between gap-2">
                        <span className="text-[#526680]">Sobra mensal ({alavancagem.carrosComMesmoCapital} carros)</span>
                        <strong
                          className={`tabular-nums ${
                            alavancagem.sobraMensalMultiplosCarros >= 0
                              ? 'text-emerald-700 dark:text-emerald-300'
                              : 'text-red-600'
                          }`}
                        >
                          {fmtMoedaSinal(alavancagem.sobraMensalMultiplosCarros)}/mês
                        </strong>
                      </div>
                      <div className="flex justify-between gap-2">
                        <span className="text-[#526680]">Parcelas somadas/mês</span>
                        <strong className="tabular-nums text-amber-700 dark:text-amber-300">
                          {formatMoeda(alavancagem.parcelaTotalMultiplosCarros)}/mês
                        </strong>
                      </div>
                      <div className="flex justify-between gap-2">
                        <span className="text-[#526680]">1 carro à vista ({premissas.horizonteMeses}m)</span>
                        <strong className="tabular-nums text-[#0F1D33]">{fmtMoedaSinal(lucroAvista)}</strong>
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 rounded-xl border border-cyan-300/60 bg-white p-3 dark:border-cyan-400/30 dark:bg-[#050F21]">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-[10px] font-semibold uppercase tracking-wide text-cyan-800 dark:text-cyan-300">
                          Lucro combinado ({alavancagem.carrosComMesmoCapital}× + reserva)
                        </p>
                        <p className="mt-0.5 tabular-nums text-xl font-extrabold text-brand-700 dark:text-cyan-300">
                          {fmtMoedaSinal(lucroMulti)}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-[10px] font-semibold uppercase tracking-wide text-[#5B7290]">Rentab. total</p>
                        <p className="mt-0.5 tabular-nums text-sm font-extrabold text-[#0F1D33]">
                          {fmtPct(rentabMulti)} a.a.
                        </p>
                      </div>
                    </div>
                    <p
                      className={`mt-1.5 text-[11px] font-bold ${
                        diffMultiVsAvista >= 0
                          ? 'text-emerald-700 dark:text-emerald-300'
                          : 'text-red-600 dark:text-red-400'
                      }`}
                    >
                      {fmtMoedaSinal(diffMultiVsAvista)} vs. comprar 1 carro à vista
                    </p>
                    <p className="mt-1 text-[10px] leading-snug text-[#5B7290]">
                      Lembrete de risco: alavancar multiplica o lucro, mas exige reserva de caixa para cobrir até{' '}
                      {formatMoeda(alavancagem.parcelaTotalMultiplosCarros)}/mês em caso de troca de motorista ou atraso.
                    </p>
                  </div>
                </div>
              </div>
            );
          })()}
        </CardContent>
      </Card>

      {/* 2B. NOVO ESTUDO SIMULTÂNEO: 24 MESES vs. 36 MESES vs. 48 MESES + APORTE FINAL IDEAL */}
      <Card className="border-[#CFE3FF]">
        <CardHeader className="flex flex-col gap-2 border-b border-[#EDF4FF] sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-brand-600">
              <CalendarRange className="h-3.5 w-3.5" />
              Laboratório de prazo e aporte final
            </p>
            <CardTitle className="mt-0.5 text-base">
              Estudo comparativo: 24 meses vs. 36 meses vs. 48 meses (com a semanal de R${' '}
              {premissas.aluguelSemanalAssinatura.toLocaleString('pt-BR')}/sem)
            </CardTitle>
            <p className="mt-0.5 text-xs text-[#5B7290]">
              Veja lado a lado qual prazo fecha melhor para a RodaVolt e quanto o motorista precisa dar de aporte final (especialmente em 24m) para bater o CDI ou atingir 25% a.a. de TIR.
            </p>
          </div>
          <Badge variant="success" className="self-start sm:self-center">
            Maior lucro atual: {melhorPrazoEstudo.prazoMeses} meses
          </Badge>
        </CardHeader>

        <CardContent className="space-y-5 pt-5">
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            {comparacaoPrazos.map((item) => {
              const ativo = premissas.horizonteMeses === item.prazoMeses;
              const lucroExibido = usarReaplicado ? item.lucroAssinaturaComCdi : item.lucroAssinaturaSemCdi;
              const rentabExibida = usarReaplicado ? item.rentabAnualComCdiPct : item.rentabAnualSemCdiPct;
              const diffCdi = lucroExibido - item.lucroCdi;
              const ehMelhor = melhorPrazoEstudo.prazoMeses === item.prazoMeses;

              const badgeLabel =
                item.statusViabilidade === 'alerta_banco'
                  ? 'Saldo banco aberto'
                  : item.statusViabilidade === 'excelente'
                    ? ehMelhor
                      ? 'Melhor equilíbrio'
                      : 'Excelente · Bate CDI'
                    : item.statusViabilidade === 'bom'
                      ? 'Bate CDI reaplicado'
                      : 'Precisa aporte final';

              const badgeVariant =
                item.statusViabilidade === 'alerta_banco'
                  ? 'destructive'
                  : item.statusViabilidade === 'excelente'
                    ? 'success'
                    : item.statusViabilidade === 'bom'
                      ? 'default'
                      : 'warning';

              return (
                <div
                  key={item.prazoMeses}
                  className={`flex flex-col justify-between rounded-2xl border p-4 transition ${
                    ativo
                      ? 'border-brand-500 bg-white shadow-[0_6px_22px_rgba(35,137,255,0.12)] dark:border-[#00D4FF]/70 dark:bg-[#0B1D3B]'
                      : 'border-[#DCEBFF] bg-[#F8FBFF] dark:border-sky-400/20 dark:bg-[#0A162D]'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-extrabold text-[#0F1D33]">
                        {item.prazoMeses} meses ({item.prazoMeses / 12} anos)
                      </span>
                      <Badge variant={badgeVariant}>{badgeLabel}</Badge>
                    </div>

                    <p className="mt-1.5 text-[11px] leading-snug text-[#5B7290]">{item.resumoCurto}</p>

                    <div className="mt-3 rounded-xl border border-[#E1EEFF] bg-[#F5F9FF] p-3 dark:border-sky-400/20 dark:bg-[#050D1E]">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-[10px] font-semibold uppercase tracking-wide text-[#5B7290]">
                            Lucro limpo ({usarReaplicado ? 'c/ CDI' : 'puro'})
                          </p>
                          <p
                            className={`mt-0.5 tabular-nums text-xl font-extrabold ${
                              lucroExibido >= item.lucroCdi
                                ? 'text-emerald-700 dark:text-emerald-300'
                                : lucroExibido < 0
                                  ? 'text-red-600 dark:text-red-400'
                                  : 'text-amber-700 dark:text-amber-300'
                            }`}
                          >
                            {fmtMoedaSinal(lucroExibido)}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="text-[10px] font-semibold uppercase tracking-wide text-[#5B7290]">Rentab. / TIR</p>
                          <p className="mt-0.5 tabular-nums text-xs font-bold text-[#0F1D33]">
                            {fmtPct(rentabExibida)} a.a.
                          </p>
                          <p className="tabular-nums text-[10px] text-[#5B7290]">
                            TIR: {fmtPct(item.tirAssinaturaAaPct)} a.a.
                          </p>
                        </div>
                      </div>
                      <p
                        className={`mt-1.5 text-[11px] font-semibold ${
                          diffCdi >= 0 ? 'text-emerald-700 dark:text-emerald-300' : 'text-red-600 dark:text-red-400'
                        }`}
                      >
                        {fmtMoedaSinal(diffCdi)} vs. CDI ({formatMoeda(item.lucroCdi)})
                      </p>
                    </div>

                    <div className="mt-3 space-y-1.5 text-xs">
                      <div className="flex justify-between gap-2">
                        <span className="text-[#526680]">Caixa livre mensal</span>
                        <strong className="tabular-nums text-[#0F1D33]">{formatMoeda(item.caixaMensalMedio)}/mês</strong>
                      </div>
                      <div className="flex justify-between gap-2">
                        <span className="text-[#526680]">Aporte final atual</span>
                        <strong className="tabular-nums text-[#0F1D33]">{formatMoeda(premissas.valorOpcaoCompraFinal)}</strong>
                      </div>
                      <div className="flex justify-between gap-2">
                        <span className="text-[#526680]">Aporte mín. p/ bater CDI</span>
                        <strong
                          className={`tabular-nums ${
                            item.aporteFinalMinimoBaterCdi === 0
                              ? 'text-emerald-700 dark:text-emerald-300'
                              : 'text-amber-700 dark:text-amber-300'
                          }`}
                        >
                          {item.aporteFinalMinimoBaterCdi === 0
                            ? 'R$ 0 (já bate!)'
                            : formatMoeda(item.aporteFinalMinimoBaterCdi)}
                        </strong>
                      </div>
                      <div className="flex justify-between gap-2">
                        <span className="text-[#526680]">Aporte p/ 25% a.a. TIR</span>
                        <strong className="tabular-nums text-brand-700 dark:text-sky-300">
                          {item.aporteFinalParaTirAlvo25Aa === 0
                            ? 'R$ 0 (já atinge!)'
                            : formatMoeda(item.aporteFinalParaTirAlvo25Aa)}
                        </strong>
                      </div>
                      <div className="flex justify-between gap-2 border-t border-[#E1EEFF] pt-1.5">
                        <span className="text-[#526680]">Total pago pelo motorista</span>
                        <strong className="tabular-nums text-[#0F1D33]">{formatMoeda(item.totalPagoMotorista)}</strong>
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 flex flex-col gap-1.5">
                    <Button
                      type="button"
                      size="sm"
                      variant={ativo ? 'default' : 'secondary'}
                      className="w-full text-xs"
                      onClick={() =>
                        atualizar({
                          horizonteMeses: item.prazoMeses,
                          valorResidualVendaPct: item.residualTradicionalPct,
                        })
                      }
                    >
                      {ativo ? `Prazo ativo (${item.prazoMeses}m)` : `Simular ${item.prazoMeses} meses`}
                    </Button>
                    {item.aporteFinalParaTirAlvo25Aa > 0 && item.aporteFinalParaTirAlvo25Aa !== premissas.valorOpcaoCompraFinal && (
                      <button
                        type="button"
                        onClick={() =>
                          atualizar({
                            horizonteMeses: item.prazoMeses,
                            valorResidualVendaPct: item.residualTradicionalPct,
                            valorOpcaoCompraFinal: item.aporteFinalParaTirAlvo25Aa,
                          })
                        }
                        className="w-full rounded-lg border border-brand-300 bg-[#EAF3FF] px-2.5 py-1.5 text-[11px] font-bold text-brand-700 transition hover:bg-[#DCEBFF] dark:border-sky-400/35 dark:bg-sky-500/15 dark:text-sky-200 dark:hover:bg-sky-500/25"
                      >
                        Testar {item.prazoMeses}m + aporte {formatMoeda(item.aporteFinalParaTirAlvo25Aa)} (25% a.a.)
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Gráfico de Barras Comparativo: Lucro Limpo em 24m vs 36m vs 48m */}
          <div className="rounded-2xl border border-[#E1EEFF] bg-[#F8FBFF] p-4 dark:border-sky-400/20 dark:bg-[#0A162D]">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-bold text-[#0F1D33]">
                Gráfico comparativo de lucro limpo por prazo: CDI vs. Aluguel vs. Assinatura ({usarReaplicado ? 'reaplicando CDI' : 'dinheiro puro'})
              </p>
              <span className="text-[11px] text-[#5B7290]">
                Semanal Assinatura: R$ {premissas.aluguelSemanalAssinatura.toLocaleString('pt-BR')}/sem · Aporte final: {formatMoeda(premissas.valorOpcaoCompraFinal)}
              </span>
            </div>
            <div className="h-[250px] w-full min-w-0">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={dadosGraficoPrazos} margin={{ top: 10, right: 16, left: 4, bottom: 4 }} barGap={6}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.22)" vertical={false} />
                  <XAxis dataKey="prazo" tick={{ fill: '#64748B', fontSize: 12 }} axisLine={false} tickLine={false} />
                  <YAxis
                    tickFormatter={(v) => `R$ ${Math.round(Number(v) / 1000)}k`}
                    tick={{ fill: '#64748B', fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                    width={62}
                  />
                  <Tooltip
                    formatter={(value) => formatMoeda(Number(value))}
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
                  <Bar dataKey="CDI" name={`CDI (${fmtPct(cdiRentabAaPct, 2)} a.a. líq.)`} fill="#94A3B8" radius={[6, 6, 0, 0]} maxBarSize={36} isAnimationActive={false} />
                  <Bar
                    dataKey="Aluguel"
                    name={
                      premissas.giroFrotaTradicionalAtivo
                        ? `Aluguel c/ Giro ${premissas.giroFrotaIntervaloMeses}m (R$ ${premissas.aluguelSemanalTradicional}/sem)`
                        : `Aluguel Tradicional (R$ ${premissas.aluguelSemanalTradicional}/sem)`
                    }
                    fill="#2389FF"
                    radius={[6, 6, 0, 0]}
                    maxBarSize={36}
                    isAnimationActive={false}
                  />
                  <Bar dataKey="Assinatura" name={`Plano Assinatura (R$ ${premissas.aluguelSemanalAssinatura}/sem)`} fill="#10B981" radius={[6, 6, 0, 0]} maxBarSize={36} isAnimationActive={false} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* 3. PAINEL SIMPLIFICADO — OS 6 AJUSTES QUE MAIS MUDAM A CONTA */}
      <Card>
        <CardHeader className="border-b border-[#EDF4FF]">
          <CardTitle className="flex items-center gap-2 text-sm">
            <SlidersHorizontal className="h-4 w-4 text-brand-600" />
            Simule na hora (os 6 números principais)
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-5 pt-5">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {/* Controle 1: Valor do Carro e Forma de Compra */}
            <div className="space-y-3 rounded-2xl border border-[#E1EEFF] bg-[#F8FBFF] p-4">
              <div className="flex items-center justify-between">
                <p className="text-xs font-bold text-[#0F1D33]">1. Quanto você coloca no carro</p>
                <div className="inline-flex rounded-lg border border-[#D3E4FF] bg-white p-0.5 text-[11px]">
                  <button
                    type="button"
                    onClick={() => alternarFormaAquisicao('avista')}
                    className={`rounded-md px-2 py-0.5 font-semibold ${
                      premissas.formaAquisicao === 'avista' ? 'bg-brand-600 text-white' : 'text-[#526680]'
                    }`}
                  >
                    À vista
                  </button>
                  <button
                    type="button"
                    onClick={() => alternarFormaAquisicao('financiado')}
                    className={`rounded-md px-2 py-0.5 font-semibold ${
                      premissas.formaAquisicao === 'financiado' ? 'bg-brand-600 text-white' : 'text-[#526680]'
                    }`}
                  >
                    Financiado
                  </button>
                </div>
              </div>
              <CampoMoeda
                id="sim-preco"
                label="Valor do veículo"
                valor={premissas.precoVeiculo}
                onChange={(v) =>
                  atualizar(
                    premissas.formaAquisicao === 'avista'
                      ? { precoVeiculo: v, valorEntrada: v }
                      : { precoVeiculo: v }
                  )
                }
              />
              {premissas.formaAquisicao === 'financiado' && (
                <>
                  <CampoMoeda
                    id="sim-entrada"
                    label="Sua entrada"
                    valor={premissas.valorEntrada}
                    onChange={(v) => atualizar({ valorEntrada: v })}
                  />
                  <div className="grid grid-cols-4 gap-1">
                    {[20, 30, 40, 50].map((pct) => {
                      const valPct = Math.round((premissas.precoVeiculo * pct) / 100);
                      const ativo = Math.abs(premissas.valorEntrada - valPct) < 500;
                      return (
                        <button
                          key={pct}
                          type="button"
                          onClick={() => atualizar({ valorEntrada: valPct })}
                          className={`rounded-md border py-1 text-[11px] font-semibold transition ${
                            ativo
                              ? 'border-brand-500 bg-brand-600 text-white'
                              : 'border-[#D3E4FF] bg-white text-[#4A6282] hover:bg-[#EAF3FF] dark:border-sky-400/25 dark:bg-[#071327] dark:text-sky-200'
                          }`}
                        >
                          {pct}%
                        </button>
                      );
                    })}
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <CampoNumero
                      id="sim-juros"
                      label="Juros a.m."
                      valor={premissas.taxaJurosAmPct}
                      sufixo="%"
                      step="0.05"
                      onChange={(v) => atualizar({ taxaJurosAmPct: v })}
                    />
                    <CampoNumero
                      id="sim-prazofin"
                      label="Parcelas"
                      valor={premissas.prazoFinanciamentoMeses}
                      sufixo="m"
                      step="1"
                      min={1}
                      max={72}
                      onChange={(v) => atualizar({ prazoFinanciamentoMeses: Math.max(1, Math.round(v)) })}
                    />
                  </div>
                  {premissas.prazoFinanciamentoMeses !== premissas.horizonteMeses && (
                    <button
                      type="button"
                      onClick={() => atualizar({ prazoFinanciamentoMeses: premissas.horizonteMeses })}
                      className="w-full rounded-lg border border-amber-400/50 bg-amber-50/75 px-2.5 py-1 text-[11px] font-semibold text-amber-900 transition hover:bg-amber-100 dark:border-amber-400/35 dark:bg-amber-500/15 dark:text-amber-200"
                    >
                      Alinhar parcelas do banco ao prazo ({premissas.horizonteMeses}m)
                    </button>
                  )}
                </>
              )}
            </div>

            {/* Controle 2: Semanal da Assinatura + Prazo */}
            <div className="space-y-3 rounded-2xl border border-[#E1EEFF] bg-[#F8FBFF] p-4">
              <p className="text-xs font-bold text-[#0F1D33]">2. Semanal e prazo da Assinatura</p>
              <div className="flex items-center justify-between gap-2">
                <Label htmlFor="sim-sem-ass" className="text-xs font-medium text-[#4A6282]">
                  Semanal cobrada
                </Label>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    aria-label="Diminuir 50 reais"
                    onClick={() => atualizar({ aluguelSemanalAssinatura: Math.max(500, premissas.aluguelSemanalAssinatura - 50) })}
                    className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#D3E4FF] bg-white text-[#1E3354] hover:bg-[#EAF3FF]"
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <div className="relative w-24">
                    <span className="pointer-events-none absolute left-2 top-1/2 -translate-y-1/2 text-[11px] text-[#7A90AD]">R$</span>
                    <Input
                      id="sim-sem-ass"
                      type="text"
                      inputMode="numeric"
                      className="h-8 pl-6 pr-2 text-right text-xs font-bold tabular-nums"
                      value={formatarMoedaInput(premissas.aluguelSemanalAssinatura || 0)}
                      onChange={(e) => atualizar({ aluguelSemanalAssinatura: digitosParaReais(e.target.value) })}
                    />
                  </div>
                  <button
                    type="button"
                    aria-label="Aumentar 50 reais"
                    onClick={() => atualizar({ aluguelSemanalAssinatura: premissas.aluguelSemanalAssinatura + 50 })}
                    className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#D3E4FF] bg-white text-[#1E3354] hover:bg-[#EAF3FF]"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-[#4A6282]">Prazo p/ transferir</span>
                <div className="inline-flex gap-1">
                  {([24, 36, 42, 48] as PrazoAssinaturaMeses[]).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => atualizarHorizonte(m)}
                      className={`rounded-lg border px-2.5 py-1 text-xs font-semibold transition ${
                        premissas.horizonteMeses === m
                          ? 'border-brand-500 bg-brand-600 text-white'
                          : 'border-[#D3E4FF] bg-white text-[#4A6282] hover:bg-[#EAF3FF]'
                      }`}
                    >
                      {m}m
                    </button>
                  ))}
                </div>
              </div>

              <CampoMoeda
                id="sim-sem-trad-top"
                label="Semanal Aluguel Trad."
                valor={premissas.aluguelSemanalTradicional}
                onChange={(v) => atualizar({ aluguelSemanalTradicional: v })}
              />

              <CampoNumero
                id="sim-cdi"
                label="CDI bruto atual"
                valor={premissas.cdiBrutoAaPct}
                sufixo="% a.a."
                step="0.25"
                onChange={(v) => atualizarCdiAtualBruto(v)}
              />
            </div>

            {/* Controle 3: Racha de Despesas + Entrada/Aporte Final */}
            <div className="space-y-3 rounded-2xl border border-[#E1EEFF] bg-[#F8FBFF] p-4">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-bold text-[#0F1D33]">3. Racha, entrada e aporte final</p>
                <button
                  type="button"
                  onClick={() =>
                    atualizar(
                      premissas.taxaAdesaoEntradaMotorista > 0 || premissas.valorOpcaoCompraFinal > 0
                        ? { taxaAdesaoEntradaMotorista: 0, valorOpcaoCompraFinal: 0 }
                        : { taxaAdesaoEntradaMotorista: 10000, valorOpcaoCompraFinal: 15000 }
                    )
                  }
                  className="inline-flex items-center gap-1 rounded-lg bg-[#EAF3FF] px-2 py-0.5 text-[11px] font-semibold text-brand-700 hover:bg-[#DCEBFF] dark:bg-sky-500/15 dark:text-sky-200 dark:hover:bg-sky-500/25"
                >
                  <Sparkles className="h-3 w-3" />
                  {premissas.taxaAdesaoEntradaMotorista > 0 || premissas.valorOpcaoCompraFinal > 0 ? 'Zerar extras' : 'Testar 10k + 15k'}
                </button>
              </div>

              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-[#4A6282]">Motorista racha custos</span>
                <div className="inline-flex gap-1">
                  {[0, 50, 100].map((pct) => (
                    <button
                      key={pct}
                      type="button"
                      onClick={() => atualizar({ rachaDespesasMotoristaPct: pct })}
                      className={`rounded-lg border px-2.5 py-1 text-xs font-semibold transition ${
                        premissas.rachaDespesasMotoristaPct === pct
                          ? 'border-brand-500 bg-brand-600 text-white'
                          : 'border-[#D3E4FF] bg-white text-[#4A6282] hover:bg-[#EAF3FF] dark:border-sky-400/25 dark:bg-[#071327] dark:text-sky-200'
                      }`}
                    >
                      {pct}%
                    </button>
                  ))}
                </div>
              </div>

              <CampoMoeda
                id="sim-adesao"
                label="Entrada / adesão mot."
                valor={premissas.taxaAdesaoEntradaMotorista}
                onChange={(v) => atualizar({ taxaAdesaoEntradaMotorista: v })}
              />
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <Label htmlFor="sim-opcao" className="text-xs font-medium text-[#4A6282]">
                    Aporte final (mês {premissas.horizonteMeses})
                  </Label>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      aria-label="Diminuir 5 mil no aporte final"
                      onClick={() => atualizar({ valorOpcaoCompraFinal: Math.max(0, premissas.valorOpcaoCompraFinal - 5000) })}
                      className="flex h-8 w-7 items-center justify-center rounded-lg border border-[#D3E4FF] bg-white text-[#1E3354] hover:bg-[#EAF3FF] dark:border-sky-400/25 dark:bg-[#071327] dark:text-sky-200"
                    >
                      <Minus className="h-3 w-3" />
                    </button>
                    <div className="relative w-24">
                      <span className="pointer-events-none absolute left-2 top-1/2 -translate-y-1/2 text-[11px] text-[#7A90AD]">R$</span>
                      <Input
                        id="sim-opcao"
                        type="text"
                        inputMode="numeric"
                        className="h-8 pl-6 pr-2 text-right text-xs font-bold tabular-nums"
                        value={formatarMoedaInput(premissas.valorOpcaoCompraFinal || 0)}
                        onChange={(e) => atualizar({ valorOpcaoCompraFinal: digitosParaReais(e.target.value) })}
                      />
                    </div>
                    <button
                      type="button"
                      aria-label="Aumentar 5 mil no aporte final"
                      onClick={() => atualizar({ valorOpcaoCompraFinal: premissas.valorOpcaoCompraFinal + 5000 })}
                      className="flex h-8 w-7 items-center justify-center rounded-lg border border-[#D3E4FF] bg-white text-[#1E3354] hover:bg-[#EAF3FF] dark:border-sky-400/25 dark:bg-[#071327] dark:text-sky-200"
                    >
                      <Plus className="h-3 w-3" />
                    </button>
                  </div>
                </div>
                <div className="grid grid-cols-4 gap-1">
                  {[0, 15000, 30000, 45000].map((v) => (
                    <button
                      key={v}
                      type="button"
                      onClick={() => atualizar({ valorOpcaoCompraFinal: v })}
                      className={`rounded-md border py-1 text-[11px] font-semibold transition ${
                        premissas.valorOpcaoCompraFinal === v
                          ? 'border-brand-500 bg-brand-600 text-white'
                          : 'border-[#D3E4FF] bg-white text-[#4A6282] hover:bg-[#EAF3FF] dark:border-sky-400/25 dark:bg-[#071327] dark:text-sky-200'
                      }`}
                    >
                      {v === 0 ? 'R$ 0' : `R$ ${v / 1000}k`}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Acordeão Recolhível de Custos Detalhados */}
          <div className="rounded-2xl border border-[#E1EEFF] bg-[#F8FBFF]">
            <button
              type="button"
              onClick={() => setDetalhesAbertos((prev) => !prev)}
              aria-expanded={detalhesAbertos}
              className="flex w-full items-center justify-between px-4 py-3 text-left text-xs font-semibold text-[#1E3354] hover:bg-[#EDF5FF]/60"
            >
              <span>
                Ajustar custos detalhados do carro (total atual: <strong>{formatMoeda(resultado.custoDiretoTotalCarroMensal)}/mês</strong> · sua metade:{' '}
                <strong>{formatMoeda(resultado.assinatura.custoCarroDonoMensal)}/mês</strong> + contador {formatMoeda(premissas.contadorMensalRateado)} + imposto {premissas.aliquotaImpostoPct}%)
              </span>
              <ChevronDown className={`h-4 w-4 shrink-0 transition-transform ${detalhesAbertos ? 'rotate-180' : ''}`} />
            </button>

            {detalhesAbertos && (
              <div className="grid grid-cols-1 gap-4 border-t border-[#E1EEFF] p-4 md:grid-cols-3">
                <div className="space-y-2.5">
                  <p className="text-xs font-bold text-brand-800">Custos do carro (PR 2026)</p>
                  <CampoMoeda id="det-seguro" label="Seguro APP (mês)" valor={premissas.seguroMensal} onChange={(v) => atualizar({ seguroMensal: v })} />
                  <CampoMoeda id="det-ipva" label="IPVA PJ (anual)" valor={premissas.ipvaAnual} onChange={(v) => atualizar({ ipvaAnual: v })} />
                  <CampoMoeda id="det-lic" label="Licenciamento (ano)" valor={premissas.licenciamentoAnual} onChange={(v) => atualizar({ licenciamentoAnual: v })} />
                  <CampoMoeda id="det-rast" label="Rastreador (mês)" valor={premissas.rastreadorMensal} onChange={(v) => atualizar({ rastreadorMensal: v })} />
                  <CampoMoeda id="det-manut" label="Manutenção + Pneus" valor={premissas.manutencaoMensal} onChange={(v) => atualizar({ manutencaoMensal: v })} />
                  <CampoMoeda id="det-lav" label="Lavagem / cuidados" valor={premissas.lavagemMensal} onChange={(v) => atualizar({ lavagemMensal: v })} />
                </div>

                <div className="space-y-2.5">
                  <p className="text-xs font-bold text-brand-800">Empresa & Aluguel Tradicional</p>
                  <CampoMoeda id="det-ativ" label="Ativação extra (dia 0)" valor={premissas.custoAtivacao} onChange={(v) => atualizar({ custoAtivacao: v })} />
                  <CampoMoeda id="det-cont" label="Contador (rateado)" valor={premissas.contadorMensalRateado} onChange={(v) => atualizar({ contadorMensalRateado: v })} />
                  <CampoNumero id="det-imp" label="Imposto s/ receita" valor={premissas.aliquotaImpostoPct} sufixo="%" step="0.5" max={30} onChange={(v) => atualizar({ aliquotaImpostoPct: v })} />
                  <CampoMoeda id="det-sem-trad" label="Semanal Tradicional" valor={premissas.aluguelSemanalTradicional} onChange={(v) => atualizar({ aluguelSemanalTradicional: v })} />
                  <CampoNumero id="det-ocup" label="Ocupação Tradicional" valor={premissas.ocupacaoTradicionalPct} sufixo="%" step="1" max={100} onChange={(v) => atualizar({ ocupacaoTradicionalPct: v })} />
                  <CampoNumero
                    id="det-resid"
                    label={premissas.giroFrotaTradicionalAtivo ? 'Revenda (ignorado no Giro)' : 'Revenda no fim'}
                    valor={premissas.valorResidualVendaPct}
                    sufixo="%"
                    step="1"
                    max={100}
                    onChange={(v) => atualizar({ valorResidualVendaPct: v })}
                  />
                </div>

                <div className="space-y-2.5">
                  <p className="text-xs font-bold text-brand-800">Assinatura & Motorista</p>
                  <CampoNumero id="det-racha" label="Racha motorista (%)" valor={premissas.rachaDespesasMotoristaPct} sufixo="%" step="5" max={100} onChange={(v) => atualizar({ rachaDespesasMotoristaPct: v })} />
                  <CampoNumero id="det-efet" label="Efetividade pgto." valor={premissas.efetividadeAssinaturaPct} sufixo="%" step="1" max={100} onChange={(v) => atualizar({ efetividadeAssinaturaPct: v })} />
                  <CampoMoeda id="det-fat-mot" label="Fat. bruto motorista" valor={premissas.faturamentoBrutoMotoristaMes} onChange={(v) => atualizar({ faturamentoBrutoMotoristaMes: v })} />
                  <CampoMoeda id="det-ener-mot" label="Energia EV motorista" valor={premissas.custoEnergiaMotoristaMes} onChange={(v) => atualizar({ custoEnergiaMotoristaMes: v })} />
                  {premissas.formaAquisicao === 'financiado' && (
                    <div className="flex items-center justify-between gap-2">
                      <Label htmlFor="det-sist" className="text-xs font-medium text-[#4A6282]">
                        Amortização banco
                      </Label>
                      <Select
                        id="det-sist"
                        className="h-8 w-32 text-xs"
                        value={premissas.sistemaAmortizacao}
                        onChange={(e) => atualizar({ sistemaAmortizacao: e.target.value as SistemaAmortizacao })}
                      >
                        <option value="price">Price (fixa)</option>
                        <option value="sac">SAC (decresc.)</option>
                      </Select>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* 4. Quanto cobrar na Assinatura para bater o CDI */}
      <Card>
        <CardHeader className="border-b border-[#EDF4FF]">
          <CardTitle className="flex items-center gap-2 text-sm">
            <TrendingUp className="h-4 w-4 text-brand-600" />
            Qual semanal cobrar na Assinatura ({premissas.horizonteMeses} meses) para valer a pena?
          </CardTitle>
          <p className="text-xs text-[#5B7290]">
            Clique em qualquer cartão abaixo para aplicar esse valor na simulação na hora.
          </p>
        </CardHeader>
        <CardContent className="pt-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {resultado.metasPrecoAssinatura.map((meta) => (
              <button
                key={meta.rotulo}
                type="button"
                onClick={() => atualizar({ aluguelSemanalAssinatura: Math.ceil(meta.semanalMinima / 10) * 10 })}
                className="rounded-2xl border border-[#DCEBFF] bg-[#F8FBFF] p-4 text-left transition hover:border-brand-400 hover:bg-[#EDF5FF]"
              >
                <p className="text-[11px] font-semibold uppercase tracking-wide text-[#5B7290]">{meta.rotulo}</p>
                <p className="mt-1 tabular-nums text-xl font-bold text-[#0F1D33]">
                  {formatMoeda(meta.semanalMinima)}
                  <span className="text-xs font-medium text-[#647B99]">/sem</span>
                </p>
                <p className="mt-1 text-[11px] text-[#4A6282]">
                  Com racha: <strong className="tabular-nums">{formatMoeda(meta.semanalTotalMotoristaComRacha)}/sem</strong> p/ mot.
                </p>
                <p className={`mt-0.5 text-[11px] font-medium ${meta.sobraMotorista >= 2500 ? 'text-emerald-700' : 'text-amber-700'}`}>
                  Sobra pro motorista: {formatMoeda(meta.sobraMotorista)}/mês
                </p>
              </button>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* 5. Gráfico + Tabela Simples de Faixas Semanais */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <Card className="xl:col-span-6">
          <CardHeader className="border-b border-[#EDF4FF]">
            <CardTitle className="text-sm">Evolução do seu dinheiro mês a mês (reaplicando sobra no CDI)</CardTitle>
            <p className="text-xs text-[#5B7290]">
              De {formatMoeda(capitalColocado)} hoje até o mês {premissas.horizonteMeses}: veja quando a Assinatura ou o Aluguel ultrapassa o CDI.
            </p>
          </CardHeader>
          <CardContent className="pt-4">
            <ResponsiveContainer width="100%" height={280}>
              <LineChart data={resultado.serieMensal} margin={{ top: 8, right: 16, left: 8, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="mes" tickFormatter={(v) => `M${v}`} fontSize={11} />
                <YAxis tickFormatter={(v) => `R$ ${Math.round(Number(v) / 1000)}k`} fontSize={11} width={64} />
                <Tooltip
                  formatter={(value) => formatMoeda(Number(value))}
                  labelFormatter={(label) => `Mês ${label}`}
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
                <Line
                  type="monotone"
                  dataKey="patrimonioTradicional"
                  name={
                    premissas.giroFrotaTradicionalAtivo
                      ? `Aluguel Trad. (Giro ${premissas.giroFrotaIntervaloMeses}m)`
                      : 'Aluguel Tradicional'
                  }
                  stroke="#2389FF"
                  strokeWidth={2.5}
                  dot={false}
                  isAnimationActive={false}
                />
                <Line
                  type="monotone"
                  dataKey="patrimonioAssinatura"
                  name="Plano Assinatura"
                  stroke="#10B981"
                  strokeWidth={2.5}
                  dot={false}
                  isAnimationActive={false}
                />
                <Line
                  type="monotone"
                  dataKey="patrimonioCdi"
                  name={`CDI (${fmtPct(cdiRentabAaPct, 2)} a.a. líq.)`}
                  stroke="#94A3B8"
                  strokeWidth={2}
                  strokeDasharray="5 5"
                  dot={false}
                  isAnimationActive={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card className="xl:col-span-6">
          <CardHeader className="border-b border-[#EDF4FF]">
            <CardTitle className="text-sm">Quanto você ganha limpo por faixa semanal ({premissas.horizonteMeses}m)</CardTitle>
            <p className="text-xs text-[#5B7290]">
              CDI no mesmo período rende <strong>{fmtMoedaSinal(cdiLucro)}</strong>. Clique na linha para testar essa semanal na Assinatura (mantendo o Aluguel Tradicional em R$ {premissas.aluguelSemanalTradicional.toLocaleString('pt-BR')}/sem).
            </p>
          </CardHeader>
          <CardContent className="overflow-x-auto pt-3">
            <table className="w-full min-w-[520px] text-left text-xs">
              <thead>
                <tr className="border-b border-[#E1EEFF] text-[11px] uppercase tracking-wide text-[#5B7290]">
                  <th className="py-2 pr-2">Semanal</th>
                  <th className="px-2 py-2 text-right">Aluguel (lucro)</th>
                  <th className="px-2 py-2 text-right">Aluguel % a.a.</th>
                  <th className="px-2 py-2 text-right">Assin. (lucro)</th>
                  <th className="px-2 py-2 text-right">Assin. % a.a.</th>
                  <th className="py-2 pl-2 text-right">Sobra Mot.</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EDF4FF]">
                {resultado.sensibilidade.map((row) => {
                  const selecionada = row.semanal === premissas.aluguelSemanalAssinatura;
                  return (
                    <tr
                      key={row.semanal}
                      onClick={() =>
                        atualizar({
                          aluguelSemanalAssinatura: row.semanal,
                        })
                      }
                      className={`cursor-pointer transition hover:bg-[#F0F7FF] dark:hover:bg-sky-500/10 ${selecionada ? 'bg-[#EAF3FF]/80 font-semibold dark:bg-sky-500/15' : ''}`}
                    >
                      <td className="py-2.5 pr-2 tabular-nums font-semibold text-[#0F1D33]">
                        R$ {row.semanal.toLocaleString('pt-BR')}
                      </td>
                      <td className={`px-2 py-2.5 text-right tabular-nums ${row.tradLucroTotal >= cdiLucro ? 'text-brand-700 font-semibold' : 'text-[#0F1D33]'}`}>
                        {fmtMoedaSinal(row.tradLucroTotal)}
                      </td>
                      <td className="px-2 py-2.5 text-right tabular-nums text-[#5B7290]">
                        {fmtPct(row.tradTirAaPct)}
                      </td>
                      <td className={`px-2 py-2.5 text-right tabular-nums font-semibold ${row.assLucroTotal >= cdiLucro ? 'text-emerald-700' : row.assLucroTotal < 0 ? 'text-red-600' : 'text-amber-700'}`}>
                        {fmtMoedaSinal(row.assLucroTotal)}
                      </td>
                      <td className="px-2 py-2.5 text-right tabular-nums text-[#5B7290]">
                        {fmtPct(row.assTirAaPct)}
                      </td>
                      <td className={`py-2.5 pl-2 text-right tabular-nums ${row.assSobraMotorista >= 2500 ? 'text-[#0F1D33]' : 'text-amber-700'}`}>
                        {formatMoeda(row.assSobraMotorista)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </CardContent>
        </Card>
      </div>

      {/* 6. Lembrete Prático Jurídico */}
      <Card className="border-[#DCEBFF] bg-[#F8FBFF]">
        <CardContent className="pt-4">
          <p className="flex items-center gap-2 text-xs font-bold text-[#0F1D33]">
            <CheckCircle2 className="h-4 w-4 text-brand-600" />
            4 Regras Obrigatórias se decidir lançar o Plano Assinatura ("Fica com o Carro")
          </p>
          <div className="mt-2.5 grid grid-cols-1 gap-3 text-xs text-[#4A6282] md:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl border border-[#E1EEFF] bg-white p-3">
              <p className="font-semibold text-[#0F1D33]">1. Locação + Opção de Compra</p>
              <p className="mt-1 leading-relaxed">
                Nunca chame de financiamento ou leasing. Estruture como contrato de locação com <strong>opção de compra por fidelidade</strong> e valor residual definido no fim.
              </p>
            </div>
            <div className="rounded-xl border border-[#E1EEFF] bg-white p-3">
              <p className="font-semibold text-[#0F1D33]">2. Racha sob gestão RodaVolt</p>
              <p className="mt-1 leading-relaxed">
                A RodaVolt contrata seguro APP, paga IPVA e faz manutenção homologada — o motorista reembolsa a cota fixa (ex.: 50%) para evitar gambiarra em oficina.
              </p>
            </div>
            <div className="rounded-xl border border-[#E1EEFF] bg-white p-3">
              <p className="font-semibold text-[#0F1D33]">3. Energia 100% do motorista</p>
              <p className="mt-1 leading-relaxed">
                Deixe explícito em contrato que recarga elétrica não entra no racha de despesas, exatamente como o combustível no carro a gasolina.
              </p>
            </div>
            <div className="rounded-xl border border-[#E1EEFF] bg-white p-3">
              <p className="font-semibold text-[#0F1D33]">4. Alinhar banco e contador</p>
              <p className="mt-1 leading-relaxed">
                Se o carro for financiado, alinhe o prazo da assinatura ao do banco (ex.: 48m) e valide a nota fiscal da venda residual com seu contador PJ.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
