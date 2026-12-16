import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  Briefcase,
  Car,
  Check,
  CheckCircle2,
  Copy,
  FileCheck2,
  Landmark,
  Lock,
  Maximize2,
  Minimize2,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  TrendingUp,
  Zap,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  Legend,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import b03xHero from '@/features/landing/assets/b03x-hero.jpg';
import aionHero from '@/features/landing/assets/aion-ut-hero.jpg';
import appNaMao from '@/features/landing/assets/rodavolt-app-na-mao.png';
import eletropostoImg from '@/features/landing/assets/eletroposto-rodavolt.jpg';
import rodavoltLogoOfficial from '@/features/landing/assets/rodavolt-logo-official.png';
import { CurrencyInput, NumberInput } from '@/shared/components/ui/NumericInputs';
import { formatMoeda } from '@/shared/lib/format';
import {
  calcularCapitalTerceiros,
  PREMISSAS_PADRAO_TERCEIROS,
  type PrazoTerceirosMeses,
  type PremissasCapitalTerceiros,
} from '@/features/estrategia/intelligence/capitalTerceiros';

const STORAGE_KEY = 'rodavolt_simulador_capital_terceiros_v1';

const SLIDES_META = [
  { id: 0, curto: '1. Tese', titulo: 'Tese RodaVolt Capital' },
  { id: 1, curto: '2. Como Funciona', titulo: 'Operação 100% Gerida' },
  { id: 2, curto: '3. Assinatura', titulo: 'Plano Assinatura (36m)' },
  { id: 3, curto: '4. Aluguel', titulo: 'Aluguel Tradicional' },
  { id: 4, curto: '5. vs. CDI', titulo: 'Comparativo 3 Vias vs. CDI' },
  { id: 5, curto: '6. Segurança', titulo: 'Blindagem & Transparência' },
  { id: 6, curto: '7. Simule', titulo: 'Feche a Conta na Hora' },
] as const;

type ModalidadeProposta = 'assinatura' | 'tradicional_giro' | 'tradicional_padrao';

type PontoComparativo3Vias = {
  mes: number;
  patrimonioAssinatura: number;
  patrimonioTradicional: number;
  patrimonioCdi: number;
  rentabAssinaturaPct: number;
  rentabTradicionalPct: number;
  rentabCdiPct: number;
};

type TooltipComparativoProps = {
  active?: boolean;
  payload?: ReadonlyArray<{ payload?: PontoComparativo3Vias }>;
  taxaCurta: string;
  tradicionalComGiro: boolean;
  carrosInvestidor: 1 | 2 | 3;
};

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

function fmtK(v: number): string {
  if (!Number.isFinite(v)) return 'R$ 0';
  if (Math.abs(v) >= 1000) {
    const k = v / 1000;
    const txt = Number.isInteger(k) ? String(k) : k.toFixed(1).replace('.', ',');
    return `R$ ${txt}k`;
  }
  return formatMoeda(v);
}

function TooltipComparativo3Vias({
  active,
  payload,
  taxaCurta,
  tradicionalComGiro,
  carrosInvestidor,
}: TooltipComparativoProps) {
  if (!active || !payload?.length) return null;
  const pt = payload[0]?.payload;
  if (!pt) return null;

  const extraAssin = pt.patrimonioAssinatura - pt.patrimonioCdi;
  const extraTrad = pt.patrimonioTradicional - pt.patrimonioCdi;

  return (
    <div className="min-w-[250px] rounded-xl border border-sky-400/35 bg-[#040D1F] p-3 text-xs text-slate-100 shadow-2xl">
      <p className="mb-2 border-b border-sky-400/20 pb-1.5 font-bold text-white">
        Mês {pt.mes} · {carrosInvestidor} {carrosInvestidor === 1 ? 'carro' : 'carros'} (ADM {taxaCurta})
      </p>
      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-4">
          <span className="flex items-center gap-1.5 text-emerald-300">
            <span className="h-2 w-2 rounded-full bg-emerald-400" />
            Assinatura RodaVolt
          </span>
          <strong className="tabular-nums text-white">
            {formatMoeda(pt.patrimonioAssinatura)}{' '}
            <span className="text-[10px] text-emerald-300">({fmtPct(pt.rentabAssinaturaPct)})</span>
          </strong>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="flex items-center gap-1.5 text-cyan-300">
            <span className="h-2 w-2 rounded-full bg-cyan-400" />
            {tradicionalComGiro ? 'Tradicional Giro 0%' : 'Tradicional Revenda'}
          </span>
          <strong className="tabular-nums text-white">
            {formatMoeda(pt.patrimonioTradicional)}{' '}
            <span className="text-[10px] text-cyan-300">({fmtPct(pt.rentabTradicionalPct)})</span>
          </strong>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="flex items-center gap-1.5 text-amber-300">
            <span className="h-2 w-2 rounded-full bg-amber-400" />
            CDI Líquido
          </span>
          <strong className="tabular-nums text-slate-200">
            {formatMoeda(pt.patrimonioCdi)}{' '}
            <span className="text-[10px] text-amber-300">({fmtPct(pt.rentabCdiPct)})</span>
          </strong>
        </div>
      </div>
      <div className="mt-2 space-y-1 border-t border-sky-400/15 pt-2 text-[11px]">
        <div className="flex items-center justify-between gap-3 text-emerald-300">
          <span>Assinatura vs. CDI</span>
          <strong className="tabular-nums">{fmtMoedaSinal(extraAssin)}</strong>
        </div>
        <div className="flex items-center justify-between gap-3 text-cyan-300">
          <span>Tradicional vs. CDI</span>
          <strong className="tabular-nums">{fmtMoedaSinal(extraTrad)}</strong>
        </div>
      </div>
    </div>
  );
}

export function ApresentacaoInvestidorSlides({
  onAbrirSimulador,
  telaCheia = false,
  onToggleTelaCheia,
}: {
  onAbrirSimulador?: () => void;
  telaCheia?: boolean;
  onToggleTelaCheia?: () => void;
}) {
  const [slideAtual, setSlideAtual] = useState(0);
  const [premissas, setPremissas] = useState<PremissasCapitalTerceiros>(() => carregarPremissasSalvas());
  const [carrosInvestidor, setCarrosInvestidor] = useState<1 | 2 | 3>(1);
  const [semanalTradicional, setSemanalTradicional] = useState<number>(1400);
  const [tradicionalComGiro, setTradicionalComGiro] = useState<boolean>(true);
  const [modalidadeProposta, setModalidadeProposta] = useState<ModalidadeProposta>('assinatura');
  const [propostaCopiada, setPropostaCopiada] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(premissas));
    } catch {
      // ignora erro de privacidade
    }
  }, [premissas]);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || target?.isContentEditable) return;

      if (e.key === 'ArrowRight') {
        e.preventDefault();
        setSlideAtual((s) => Math.min(SLIDES_META.length - 1, s + 1));
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setSlideAtual((s) => Math.max(0, s - 1));
      } else if (e.key === 'Escape' && telaCheia && onToggleTelaCheia) {
        e.preventDefault();
        onToggleTelaCheia();
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [telaCheia, onToggleTelaCheia]);

  function atualizar(patch: Partial<PremissasCapitalTerceiros>) {
    setPremissas((prev) => ({ ...prev, ...patch }));
  }

  const semanalAssinatura = premissas.modalidade === 'assinatura' ? premissas.aluguelSemanal : 1700;

  const resAssinatura = useMemo(
    () =>
      calcularCapitalTerceiros({
        ...premissas,
        modalidade: 'assinatura',
        aluguelSemanal: semanalAssinatura,
        efetividadePct: 97,
        rachaDespesasMotoristaPct: 50,
      }),
    [premissas, semanalAssinatura]
  );

  const resTradicionalPadrao = useMemo(
    () =>
      calcularCapitalTerceiros({
        ...premissas,
        modalidade: 'tradicional',
        aluguelSemanal: semanalTradicional,
        efetividadePct: 86.4,
        rachaDespesasMotoristaPct: 0,
        giroSemDepreciacao: false,
      }),
    [premissas, semanalTradicional]
  );

  const resTradicionalGiro = useMemo(
    () =>
      calcularCapitalTerceiros({
        ...premissas,
        modalidade: 'tradicional',
        aluguelSemanal: semanalTradicional,
        efetividadePct: 86.4,
        rachaDespesasMotoristaPct: 0,
        giroSemDepreciacao: true,
      }),
    [premissas, semanalTradicional]
  );

  const resTradicionalAtivo = tradicionalComGiro ? resTradicionalGiro : resTradicionalPadrao;

  const resProposta =
    modalidadeProposta === 'assinatura'
      ? resAssinatura
      : modalidadeProposta === 'tradicional_giro'
        ? resTradicionalGiro
        : resTradicionalPadrao;

  const invAssin = resAssinatura.investidor;
  const invTradPadrao = resTradicionalPadrao.investidor;
  const invTradGiro = resTradicionalGiro.investidor;
  const invTradAtivo = resTradicionalAtivo.investidor;
  const invProp = resProposta.investidor;

  const taxaCurta =
    premissas.modeloCobranca === 'pct_receita'
      ? `${premissas.taxaPctReceita}%`
      : premissas.modeloCobranca === 'pct_lucro'
        ? `${premissas.taxaPctLucro}% lucro`
        : `${formatMoeda(premissas.taxaFixaMensalPorCarro)}/m`;

  const serieComparativa3Vias = useMemo<PontoComparativo3Vias[]>(() => {
    return resAssinatura.serieMensalInvestidor.map((ptA, idx) => {
      const ptT = resTradicionalAtivo.serieMensalInvestidor[idx] ?? ptA;
      return {
        mes: ptA.mes,
        patrimonioAssinatura: Math.round(ptA.patrimonioRodaVoltComCdi * carrosInvestidor * 100) / 100,
        patrimonioTradicional: Math.round(ptT.patrimonioRodaVoltComCdi * carrosInvestidor * 100) / 100,
        patrimonioCdi: Math.round(ptA.patrimonioCdi * carrosInvestidor * 100) / 100,
        rentabAssinaturaPct: ptA.rentabRodaVoltComCdiPct,
        rentabTradicionalPct: ptT.rentabRodaVoltComCdiPct,
        rentabCdiPct: ptA.rentabCdiPct,
      };
    });
  }, [resAssinatura.serieMensalInvestidor, resTradicionalAtivo.serieMensalInvestidor, carrosInvestidor]);

  const ticksMeses = useMemo(
    () => Array.from({ length: Math.floor(premissas.horizonteMeses / 6) + 1 }, (_, i) => i * 6),
    [premissas.horizonteMeses]
  );

  async function copiarPropostaWhatsApp() {
    const nomePlano =
      modalidadeProposta === 'assinatura'
        ? `Plano Assinatura (${formatMoeda(semanalAssinatura)}/sem · racha 50/50 · carro passa ao motorista no M${premissas.horizonteMeses})`
        : modalidadeProposta === 'tradicional_giro'
          ? `Aluguel Tradicional c/ Giro 0% (${formatMoeda(semanalTradicional)}/sem · carro fica no seu nome)`
          : `Aluguel Tradicional (${formatMoeda(semanalTradicional)}/sem · carro fica no seu nome com revenda no M${premissas.horizonteMeses})`;

    const texto = [
      `⚡ *PROPOSTA RODAVOLT CAPITAL — GESTÃO DE FROTA ELÉTRICA*`,
      ``,
      `🚗 *Cenário:* ${carrosInvestidor} ${carrosInvestidor === 1 ? 'veículo elétrico 0 km' : 'veículos elétricos 0 km'} (${premissas.formaAquisicao === 'avista' ? 'À vista' : 'Financiado'})`,
      `📋 *Modelo:* ${nomePlano}`,
      `🤝 *Taxa de Administração RodaVolt:* ${taxaCurta} (gestão 100% completa)`,
      `📅 *Prazo:* ${premissas.horizonteMeses} meses`,
      ``,
      `💰 *NÚMEROS DO INVESTIDOR (${carrosInvestidor} ${carrosInvestidor === 1 ? 'CARRO' : 'CARROS'}):*`,
      `• Capital investido: ${formatMoeda(invProp.capitalInvestido * carrosInvestidor)}`,
      `• Repasse líquido na conta: ${fmtMoedaSinal(invProp.sobraLiquidaMensal * carrosInvestidor)}/mês (${formatMoeda(invProp.sobraLiquidaMensal * 12 * carrosInvestidor)}/ano)`,
      `• Lucro líquido em ${premissas.horizonteMeses}m (reaplicando no CDI): ${fmtMoedaSinal(invProp.lucroTotalComCdi * carrosInvestidor)}`,
      `• Rentabilidade composta: ${fmtPct(invProp.rentabMensalComCdiPct, 2)} a.m. | ${fmtPct(invProp.rentabAnualComCdiPct, 1)} a.a. (${invProp.pctDoCdiComCdi !== null ? `${Math.round(invProp.pctDoCdiComCdi)}% do CDI` : '—'})`,
      `• TIR Real (sobre saldo alocado): ${fmtPct(invProp.tirMensalPct, 2)} a.m. | ${fmtPct(invProp.tirAnualPct, 1)} a.a.`,
      `• Ganho extra acima do CDI (${fmtPct(invProp.cdiTaxaLiquidaAaPct, 2)} a.a. líq.): ${fmtMoedaSinal(invProp.diferencaVsCdiComCdi * carrosInvestidor)}`,
      ``,
      `🛡️ Carro 100% no seu nome, Seguro APP comercial, rastreamento 24h, Contrato de Administração e extrato mensal transparente.`,
    ].join('\n');

    try {
      await navigator.clipboard.writeText(texto);
      setPropostaCopiada(true);
      setTimeout(() => setPropostaCopiada(false), 2500);
    } catch {
      setPropostaCopiada(false);
    }
  }

  const containerClass = telaCheia
    ? 'fixed inset-0 z-50 flex flex-col gap-3 overflow-y-auto bg-[#030A18] p-4 text-slate-100 sm:p-6'
    : 'space-y-4';

  return (
    <div className={containerClass}>
      {/* Barra superior do Deck: 7 tópicos clicáveis + controles ao vivo */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-sky-400/25 bg-[#061226] px-3.5 py-2.5 text-slate-100 shadow-lg">
        <div className="flex flex-wrap items-center gap-1.5">
          {SLIDES_META.map((slide) => {
            const ativo = slideAtual === slide.id;
            return (
              <button
                key={slide.id}
                type="button"
                onClick={() => setSlideAtual(slide.id)}
                className={`rounded-lg px-2.5 py-1.5 text-xs font-bold transition ${
                  ativo
                    ? 'bg-gradient-to-r from-[#2389FF] to-[#00C2FF] text-white shadow-[0_0_16px_rgba(0,194,255,0.35)]'
                    : 'text-sky-200/75 hover:bg-sky-400/10 hover:text-white'
                }`}
              >
                {slide.curto}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Seletor ao vivo 1 / 2 / 3 carros */}
          <div className="inline-flex items-center gap-1 rounded-xl border border-emerald-400/30 bg-[#071A24] p-0.5">
            {([1, 2, 3] as const).map((qtd) => (
              <button
                key={qtd}
                type="button"
                onClick={() => setCarrosInvestidor(qtd)}
                className={`rounded-lg px-2.5 py-1 text-[11px] font-bold transition ${
                  carrosInvestidor === qtd
                    ? 'bg-emerald-600 text-white shadow-sm'
                    : 'text-emerald-200/80 hover:text-white'
                }`}
              >
                {qtd} {qtd === 1 ? 'carro' : 'carros'}
              </button>
            ))}
          </div>

          {/* Seletor ao vivo Taxa ADM */}
          <div className="inline-flex items-center gap-1 rounded-xl border border-sky-400/25 bg-[#081730] p-0.5">
            <span className="px-1.5 text-[10px] font-semibold uppercase tracking-wide text-sky-300/80">ADM</span>
            {[10, 12, 15, 18].map((pct) => (
              <button
                key={pct}
                type="button"
                onClick={() => atualizar({ modeloCobranca: 'pct_receita', taxaPctReceita: pct })}
                className={`rounded-lg px-2 py-1 text-[11px] font-bold transition ${
                  premissas.modeloCobranca === 'pct_receita' && premissas.taxaPctReceita === pct
                    ? 'bg-[#2389FF] text-white'
                    : 'text-sky-200/75 hover:text-white'
                }`}
              >
                {pct}%
              </button>
            ))}
          </div>

          {onToggleTelaCheia && (
            <button
              type="button"
              onClick={onToggleTelaCheia}
              className="inline-flex items-center gap-1.5 rounded-xl border border-sky-400/35 bg-sky-500/15 px-3 py-1.5 text-xs font-bold text-sky-200 transition hover:bg-sky-500/25 hover:text-white"
            >
              {telaCheia ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
              {telaCheia ? 'Sair (Esc)' : 'Tela cheia'}
            </button>
          )}
        </div>
      </div>

      {/* Palco Cinematográfico do Slide Atual */}
      <div className="relative overflow-hidden rounded-3xl border border-sky-400/30 bg-gradient-to-br from-[#061227] via-[#071630] to-[#040C1C] p-6 text-slate-100 shadow-[0_20px_60px_rgba(2,10,28,0.55)] sm:p-8">
        <div
          aria-hidden
          className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-cyan-500/10 blur-3xl"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute -bottom-24 -left-24 h-72 w-72 rounded-full bg-emerald-500/10 blur-3xl"
        />

        {/* SLIDE 1: CAPA & TESE */}
        {slideAtual === 0 && (
          <div className="relative grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
            <div className="space-y-5 lg:col-span-7">
              <div className="flex flex-wrap items-center gap-3">
                <img src={rodavoltLogoOfficial} alt="RodaVolt" className="h-8 w-auto" />
                <span className="rounded-full border border-emerald-400/40 bg-emerald-500/15 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-emerald-300">
                  RodaVolt Capital · Investidores
                </span>
              </div>

              <div>
                <h2 className="text-2xl font-extrabold leading-tight tracking-tight text-white sm:text-4xl">
                  Transforme capital parado no banco em{' '}
                  <span className="bg-gradient-to-r from-emerald-300 via-cyan-300 to-sky-400 bg-clip-text text-transparent">
                    renda mensal real com frota elétrica gerida.
                  </span>
                </h2>
                <p className="mt-3 max-w-2xl text-sm leading-relaxed text-sky-100/80">
                  Você adquire 1, 2 ou 3 veículos elétricos 0 km no seu nome. A RodaVolt seleciona motoristas de
                  aplicativo em Maringá, administra contrato, cobrança semanal, seguro, manutenção e telemetria 24h — e
                  deposita o lucro líquido na sua conta todo mês mediante taxa de administração de{' '}
                  <strong className="text-cyan-300">{taxaCurta}</strong>.
                </p>
              </div>

              {/* 3 Pilares da Tese */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="rounded-2xl border border-sky-400/20 bg-[#0A1C3A]/80 p-3.5">
                  <Zap className="h-4 w-4 text-cyan-300" />
                  <p className="mt-2 text-xs font-bold text-white">Demanda real em Maringá</p>
                  <p className="mt-1 text-[11px] leading-relaxed text-sky-200/75">
                    Motoristas de Uber/99 economizam até R$ 2.000/mês em combustível migrando para elétricos.
                  </p>
                </div>
                <div className="rounded-2xl border border-sky-400/20 bg-[#0A1C3A]/80 p-3.5">
                  <ShieldCheck className="h-4 w-4 text-emerald-300" />
                  <p className="mt-2 text-xs font-bold text-white">Ativo real no seu nome</p>
                  <p className="mt-1 text-[11px] leading-relaxed text-sky-200/75">
                    Nota fiscal, CRLV e apólice APP no nome do investidor, com rastreador e bloqueio 24h.
                  </p>
                </div>
                <div className="rounded-2xl border border-sky-400/20 bg-[#0A1C3A]/80 p-3.5">
                  <Briefcase className="h-4 w-4 text-sky-300" />
                  <p className="mt-2 text-xs font-bold text-white">Zero trabalho operacional</p>
                  <p className="mt-1 text-[11px] leading-relaxed text-sky-200/75">
                    A RodaVolt cuida de tudo de ponta a ponta. Você acompanha pelo extrato mensal e recebe via Pix.
                  </p>
                </div>
              </div>

              {/* Faixa de Números Vivos (Assinatura) */}
              <div className="grid grid-cols-3 gap-3 rounded-2xl border border-emerald-400/35 bg-emerald-500/10 p-4">
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-emerald-200/80">
                    Repasse ({carrosInvestidor} {carrosInvestidor === 1 ? 'carro' : 'carros'})
                  </p>
                  <p className="mt-0.5 tabular-nums text-lg font-extrabold text-emerald-300 sm:text-xl">
                    {fmtMoedaSinal(invAssin.sobraLiquidaMensal * carrosInvestidor)}
                    <span className="text-xs font-semibold text-emerald-200/80">/mês</span>
                  </p>
                </div>
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-emerald-200/80">
                    Rentab. composta
                  </p>
                  <p className="mt-0.5 tabular-nums text-lg font-extrabold text-white sm:text-xl">
                    {fmtPct(invAssin.rentabAnualComCdiPct)} a.a.
                  </p>
                  <p className="text-[11px] text-emerald-300">
                    {fmtPct(invAssin.rentabMensalComCdiPct, 2)} a.m. ·{' '}
                    {invAssin.pctDoCdiComCdi !== null ? `${Math.round(invAssin.pctDoCdiComCdi)}% CDI` : '—'}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-emerald-200/80">
                    TIR Real (Assinatura)
                  </p>
                  <p className="mt-0.5 tabular-nums text-lg font-extrabold text-cyan-300 sm:text-xl">
                    {fmtPct(invAssin.tirAnualPct)} a.a.
                  </p>
                  <p className="text-[11px] text-sky-200/80">{fmtPct(invAssin.tirMensalPct, 2)} a.m. real</p>
                </div>
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="overflow-hidden rounded-3xl border border-sky-400/30 bg-[#040B1A] shadow-2xl">
                <img
                  src={b03xHero}
                  alt="Leapmotor B03X RodaVolt 100% elétrico"
                  className="h-64 w-full object-cover sm:h-80"
                />
                <div className="space-y-2 border-t border-sky-400/20 p-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-extrabold text-white">Leapmotor B03X · 100% Elétrico</span>
                    <span className="rounded-full bg-cyan-500/20 px-2.5 py-0.5 text-[11px] font-bold text-cyan-300">
                      Frota 2026
                    </span>
                  </div>
                  <p className="text-xs text-sky-200/75">
                    Aporte de referência: <strong className="text-white">{formatMoeda(invAssin.capitalInvestido * carrosInvestidor)}</strong> ({carrosInvestidor}{' '}
                    {carrosInvestidor === 1 ? 'unidade' : 'unidades'}) · Taxa de gestão RodaVolt{' '}
                    <strong className="text-cyan-300">{taxaCurta}</strong>.
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* SLIDE 2: COMO FUNCIONA NA PRÁTICA */}
        {slideAtual === 1 && (
          <div className="relative space-y-6">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-cyan-300">Slide 2 · Operação Turn-Key</p>
              <h2 className="mt-1 text-2xl font-extrabold text-white sm:text-3xl">
                Como funciona na prática — você investe, a RodaVolt opera 100%
              </h2>
            </div>

            {/* 4 Etapas do Fluxo */}
            <div className="grid grid-cols-1 gap-3 md:grid-cols-4">
              {[
                {
                  num: '01',
                  titulo: 'Compra no seu nome',
                  desc: `Você adquire ${carrosInvestidor} ${carrosInvestidor === 1 ? 'carro elétrico' : 'carros elétricos'} (${formatMoeda(invAssin.capitalInvestido * carrosInvestidor)} à vista ou financiado). Patrimônio 100% seu.`,
                },
                {
                  num: '02',
                  titulo: 'Mandato de Administração',
                  desc: `Assinamos Contrato de Administração (como uma imobiliária premium) com taxa transparente de ${taxaCurta} sobre a receita.`,
                },
                {
                  num: '03',
                  titulo: 'Motorista + Telemetria 24h',
                  desc: 'A RodaVolt faz triagem rigorosa, assina contrato digital, instala rastreador, faz vistoria e acompanha a rotina pelo App.',
                },
                {
                  num: '04',
                  titulo: 'Pix mensal + Extrato',
                  desc: `Todo mês cai o repasse líquido na sua conta (ex.: ${fmtMoedaSinal(invAssin.sobraLiquidaMensal * carrosInvestidor)}/mês na Assinatura) com prestação de contas completa.`,
                },
              ].map((step) => (
                <div key={step.num} className="rounded-2xl border border-sky-400/20 bg-[#0A1C3A]/85 p-4">
                  <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-cyan-500/20 text-xs font-extrabold text-cyan-300">
                    {step.num}
                  </span>
                  <p className="mt-2.5 text-sm font-bold text-white">{step.titulo}</p>
                  <p className="mt-1 text-xs leading-relaxed text-sky-100/75">{step.desc}</p>
                </div>
              ))}
            </div>

            {/* Divisão de papéis + Ecossistema Visual */}
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
              <div className="rounded-2xl border border-emerald-400/30 bg-emerald-500/[0.08] p-4 lg:col-span-4">
                <p className="text-xs font-extrabold uppercase tracking-wide text-emerald-300">
                  O que o Investidor faz
                </p>
                <ul className="mt-3 space-y-2 text-xs text-slate-100">
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                    Aprova a compra do veículo no próprio nome (CPF/CNPJ)
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                    Recebe extrato mensal com todas as receitas e comprovantes
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                    Recebe o lucro líquido via Pix e pode reaplicar no CDI
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                    <strong>Zero contato com motorista, cobrança ou oficina</strong>
                  </li>
                </ul>
              </div>

              <div className="rounded-2xl border border-cyan-400/30 bg-cyan-500/[0.08] p-4 lg:col-span-4">
                <p className="text-xs font-extrabold uppercase tracking-wide text-cyan-300">
                  O que a RodaVolt faz ({taxaCurta} ADM)
                </p>
                <ul className="mt-3 space-y-2 text-xs text-slate-100">
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-cyan-400" />
                    Captação, análise de perfil e fila de espera de motoristas
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-cyan-400" />
                    Contratos jurídicos blindados, caução e cobrança semanal
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-cyan-400" />
                    Gestão de seguro APP, revisões preventivas e vistorias
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-cyan-400" />
                    App próprio do motorista + Mapa ao vivo + Hub Eletroposto
                  </li>
                </ul>
              </div>

              <div className="grid grid-cols-2 gap-3 lg:col-span-4">
                <div className="overflow-hidden rounded-2xl border border-sky-400/25 bg-[#040B1A]">
                  <img src={appNaMao} alt="App do Motorista RodaVolt" className="h-32 w-full object-cover" />
                  <p className="p-2.5 text-[11px] font-semibold text-sky-200">
                    App do Motorista com metas, vistorias e contrato
                  </p>
                </div>
                <div className="overflow-hidden rounded-2xl border border-sky-400/25 bg-[#040B1A]">
                  <img src={eletropostoImg} alt="Hub Eletroposto RodaVolt Maringá" className="h-32 w-full object-cover" />
                  <p className="p-2.5 text-[11px] font-semibold text-sky-200">
                    Ecossistema Hub Eletroposto em Maringá/PR
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* SLIDE 3: PLANO ASSINATURA */}
        {slideAtual === 2 && (
          <div className="relative space-y-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-emerald-300">
                  Slide 3 · Modelo 1 · Maior Geração de Caixa Mensal
                </p>
                <h2 className="mt-1 text-2xl font-extrabold text-white sm:text-3xl">
                  Plano Assinatura ({formatMoeda(semanalAssinatura)}/sem · {premissas.horizonteMeses} meses)
                </h2>
                <p className="mt-1 text-xs text-sky-200/80">
                  O motorista paga semanal maior e racha 50% dos custos fixos porque o carro passa para o nome dele ao
                  final de {premissas.horizonteMeses} meses — gerando fluxo de caixa máximo e baixíssima inadimplência.
                </p>
              </div>
              <span className="rounded-full border border-emerald-400/40 bg-emerald-500/15 px-3 py-1 text-xs font-extrabold text-emerald-300">
                {invAssin.pctDoCdiComCdi !== null ? `${Math.round(invAssin.pctDoCdiComCdi)}% do CDI` : '—'} · Taxa ADM{' '}
                {taxaCurta}
              </span>
            </div>

            {/* 4 KPIs grandes */}
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              <div className="rounded-2xl border border-sky-400/20 bg-[#0A1C3A]/85 p-4">
                <p className="text-[11px] font-semibold uppercase text-sky-300/80">
                  Capital investido ({carrosInvestidor}×)
                </p>
                <p className="mt-1 tabular-nums text-2xl font-extrabold text-white">
                  {formatMoeda(invAssin.capitalInvestido * carrosInvestidor)}
                </p>
                <p className="mt-0.5 text-[11px] text-sky-200/70">Carro + setup inicial</p>
              </div>

              <div className="rounded-2xl border border-emerald-400/40 bg-emerald-500/10 p-4">
                <p className="text-[11px] font-semibold uppercase text-emerald-300">Repasse líquido na conta</p>
                <p className="mt-1 tabular-nums text-2xl font-extrabold text-emerald-300">
                  {fmtMoedaSinal(invAssin.sobraLiquidaMensal * carrosInvestidor)}
                  <span className="text-xs font-semibold">/mês</span>
                </p>
                <p className="mt-0.5 text-[11px] text-emerald-200/85">
                  {fmtPct(invAssin.cashOnCashMensalPct, 2)} a.m. fluxo ·{' '}
                  {formatMoeda(invAssin.sobraLiquidaMensal * 12 * carrosInvestidor)}/ano
                </p>
              </div>

              <div className="rounded-2xl border border-emerald-400/40 bg-emerald-500/10 p-4">
                <p className="text-[11px] font-semibold uppercase text-emerald-300">
                  Lucro líquido ({premissas.horizonteMeses}m c/ CDI)
                </p>
                <p className="mt-1 tabular-nums text-2xl font-extrabold text-white">
                  {fmtMoedaSinal(invAssin.lucroTotalComCdi * carrosInvestidor)}
                </p>
                <p className="mt-0.5 text-[11px] font-bold text-emerald-300">
                  {fmtMoedaSinal(invAssin.diferencaVsCdiComCdi * carrosInvestidor)} acima do CDI
                </p>
              </div>

              <div className="rounded-2xl border border-cyan-400/40 bg-cyan-500/10 p-4">
                <p className="text-[11px] font-semibold uppercase text-cyan-300">Rentabilidade real</p>
                <p className="mt-1 tabular-nums text-xl font-extrabold text-cyan-200">
                  {fmtPct(invAssin.rentabMensalComCdiPct, 2)} a.m. · {fmtPct(invAssin.rentabAnualComCdiPct, 1)} a.a.
                </p>
                <p className="mt-0.5 text-[11px] text-sky-200/85">
                  TIR real: <strong>{fmtPct(invAssin.tirMensalPct, 2)} a.m.</strong> ({fmtPct(invAssin.tirAnualPct, 1)}{' '}
                  a.a.) · Payback M{invAssin.paybackMeses ?? premissas.horizonteMeses}
                </p>
              </div>
            </div>

            {/* Extrato + Por que o motorista cuida */}
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
              <div className="space-y-2 rounded-2xl border border-sky-400/20 bg-[#0A1C3A]/85 p-4 text-xs lg:col-span-7">
                <p className="text-[11px] font-bold uppercase tracking-wider text-cyan-300">
                  Cofre no fim de {premissas.horizonteMeses} meses — quanto você saca em dinheiro ({carrosInvestidor}{' '}
                  {carrosInvestidor === 1 ? 'carro' : 'carros'})
                </p>
                <p className="rounded-lg border border-sky-400/15 bg-[#050F24] px-2.5 py-1.5 text-[11px] text-sky-200/80">
                  <strong className="text-white">DRE mensal (1 carro):</strong>{' '}
                  {formatMoeda(invAssin.receitaEfetivaMensal)} receita − {formatMoeda(invAssin.custoCarroDonoMensal)}{' '}
                  custos (50%) − {formatMoeda(invAssin.taxaAdmMensal)} ADM − {formatMoeda(invAssin.impostoMensal)} imp.
                  {invAssin.parcelaBancoMes1 > 0 ? ` − ${formatMoeda(invAssin.parcelaBancoMes1)} banco` : ''} ={' '}
                  <strong className="text-emerald-300">{fmtMoedaSinal(invAssin.sobraLiquidaMensal)}/mês</strong>
                </p>
                <div className="flex justify-between gap-2">
                  <span className="text-sky-200/80">Soma pura dos {premissas.horizonteMeses} repasses mensais</span>
                  <strong className="tabular-nums text-white">
                    {formatMoeda(invAssin.totalRepassesPuros * carrosInvestidor)}
                  </strong>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-sky-200/80">Juros compostos reaplicando os repasses no CDI</span>
                  <strong className="tabular-nums text-cyan-300">
                    {fmtMoedaSinal(invAssin.jurosCdiSobreRepasses * carrosInvestidor)}
                  </strong>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-sky-200/80">Valor do carro no Mês {premissas.horizonteMeses}</span>
                  <strong className="tabular-nums text-amber-300">
                    {invAssin.valorFinalAtivo > 0
                      ? fmtMoedaSinal(invAssin.valorFinalAtivo * carrosInvestidor)
                      : 'R$ 0,00 (carro transferido ao motorista)'}
                  </strong>
                </div>
                <div className="flex justify-between gap-2 border-t border-sky-400/20 pt-2">
                  <span className="font-bold text-white">
                    SAQUE EM DINHEIRO ({formatMoeda(invAssin.patrimonioComCdi * carrosInvestidor)}) − Capital (
                    {formatMoeda(invAssin.capitalInvestido * carrosInvestidor)})
                  </span>
                  <strong className="tabular-nums text-sm text-emerald-300">
                    {fmtMoedaSinal(invAssin.lucroTotalComCdi * carrosInvestidor)} lucro
                  </strong>
                </div>
              </div>

              <div className="rounded-2xl border border-emerald-400/25 bg-emerald-500/[0.07] p-4 text-xs lg:col-span-5">
                <p className="font-bold text-emerald-300">Por que a Assinatura protege o investidor?</p>
                <ul className="mt-2.5 space-y-2 text-sky-100/85">
                  <li className="flex items-start gap-2">
                    <BadgeCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                    <span>
                      <strong>Motorista cuida como dono:</strong> ele está construindo o próprio patrimônio de R$ 135k+.
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <BadgeCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                    <span>
                      <strong>Capital volta rápido:</strong> em <strong>{invAssin.paybackMeses ?? 27} meses</strong>{' '}
                      100% do valor investido já voltou em dinheiro para o seu bolso.
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <BadgeCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                    <span>
                      <strong>Sem risco de revenda no fim:</strong> você não precisa vender carro usado após 3 anos.
                    </span>
                  </li>
                </ul>
              </div>
            </div>
          </div>
        )}

        {/* SLIDE 4: PLANO ALUGUEL TRADICIONAL */}
        {slideAtual === 3 && (
          <div className="relative space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-cyan-300">
                  Slide 4 · Modelo 2 · Patrimônio no Seu Nome + Renda Mensal
                </p>
                <h2 className="mt-1 text-2xl font-extrabold text-white sm:text-3xl">
                  Aluguel Tradicional ({formatMoeda(semanalTradicional)}/sem · Carro Continua Seu)
                </h2>
                <p className="mt-1 text-xs text-sky-200/80">
                  Ideal para quem quer preservar o bem no próprio nome: compare o modelo padrão (revenda no fim) com o{' '}
                  <strong className="text-cyan-300">Giro de Frota (troca periódica sem depreciação)</strong>.
                </p>
              </div>
              <div className="flex items-center gap-2 rounded-xl border border-sky-400/25 bg-[#081730] px-3 py-1.5">
                <span className="text-[11px] font-semibold text-sky-200/80">Semanal Tradicional:</span>
                <div className="relative w-24">
                  <span className="pointer-events-none absolute left-2 top-1/2 -translate-y-1/2 text-[11px] text-sky-300/70">
                    R$
                  </span>
                  <CurrencyInput
                    id="slide-semanal-trad"
                    className="h-7 border-sky-400/30 bg-[#040D1F] pl-7 pr-2 text-right text-xs font-bold text-white tabular-nums"
                    value={semanalTradicional}
                    onChange={setSemanalTradicional}
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              {/* Sub-modelo A: Tradicional Padrão */}
              <div className="rounded-2xl border border-sky-400/25 bg-[#0A1C3A]/85 p-5">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-extrabold text-white">A. Tradicional Padrão (revenda ~50%)</p>
                  <span className="rounded-full bg-sky-500/20 px-2.5 py-0.5 text-[11px] font-bold text-sky-200">
                    {invTradPadrao.pctDoCdiComCdi !== null ? `${Math.round(invTradPadrao.pctDoCdiComCdi)}% CDI` : '—'}
                  </span>
                </div>
                <p className="mt-1 text-xs text-sky-200/75">
                  Roda {premissas.horizonteMeses}m alugando por {formatMoeda(semanalTradicional)}/sem e vende o carro no
                  fim por ~{premissas.valorResidualVendaPct}% do valor.
                </p>
                <div className="mt-4 space-y-2 border-t border-sky-400/15 pt-3 text-xs">
                  <div className="flex justify-between">
                    <span className="text-sky-200/80">Repasse líquido mensal ({carrosInvestidor}×)</span>
                    <strong className="tabular-nums text-white">
                      {fmtMoedaSinal(invTradPadrao.sobraLiquidaMensal * carrosInvestidor)}/mês
                    </strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sky-200/80">Revenda líquida do carro no M{premissas.horizonteMeses}</span>
                    <strong className="tabular-nums text-sky-200">
                      +{formatMoeda(invTradPadrao.valorFinalAtivo * carrosInvestidor)}
                    </strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sky-200/80">Lucro total em {premissas.horizonteMeses}m (c/ CDI)</span>
                    <strong className="tabular-nums text-white">
                      {fmtMoedaSinal(invTradPadrao.lucroTotalComCdi * carrosInvestidor)}
                    </strong>
                  </div>
                  <div className="flex justify-between border-t border-sky-400/15 pt-2">
                    <span className="font-semibold text-white">Rentabilidade (mês · ano · TIR)</span>
                    <strong className="tabular-nums text-sky-300">
                      {fmtPct(invTradPadrao.rentabMensalComCdiPct, 2)} a.m. ·{' '}
                      {fmtPct(invTradPadrao.rentabAnualComCdiPct, 1)} a.a. (TIR {fmtPct(invTradPadrao.tirAnualPct)})
                    </strong>
                  </div>
                </div>
              </div>

              {/* Sub-modelo B: Tradicional com Giro 0% */}
              <div className="rounded-2xl border border-cyan-400/50 bg-gradient-to-br from-cyan-500/15 to-[#0A1C3A]/90 p-5 shadow-[0_0_24px_rgba(6,182,212,0.14)]">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-extrabold text-white">B. Tradicional + Giro 0% Depreciação</p>
                  <span className="rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-[11px] font-bold text-emerald-300">
                    {invTradGiro.pctDoCdiComCdi !== null ? `${Math.round(invTradGiro.pctDoCdiComCdi)}% CDI` : '—'}
                  </span>
                </div>
                <p className="mt-1 text-xs text-sky-100/80">
                  Compra com condição diferenciada e gira o veículo periodicamente preservando o capital integral do
                  carro + toda a renda de aluguel.
                </p>
                <div className="mt-4 space-y-2 border-t border-cyan-400/20 pt-3 text-xs">
                  <div className="flex justify-between">
                    <span className="text-sky-100/85">Repasse líquido mensal ({carrosInvestidor}×)</span>
                    <strong className="tabular-nums text-emerald-300">
                      {fmtMoedaSinal(invTradGiro.sobraLiquidaMensal * carrosInvestidor)}/mês
                    </strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sky-100/85">Capital preservado do carro no M{premissas.horizonteMeses}</span>
                    <strong className="tabular-nums text-cyan-300">
                      +{formatMoeda(invTradGiro.valorFinalAtivo * carrosInvestidor)}
                    </strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sky-100/85">Lucro total em {premissas.horizonteMeses}m (c/ CDI)</span>
                    <strong className="tabular-nums text-emerald-300">
                      {fmtMoedaSinal(invTradGiro.lucroTotalComCdi * carrosInvestidor)} (
                      {fmtMoedaSinal(invTradGiro.diferencaVsCdiComCdi * carrosInvestidor)} vs. CDI)
                    </strong>
                  </div>
                  <div className="flex justify-between border-t border-cyan-400/20 pt-2">
                    <span className="font-semibold text-white">Rentabilidade (mês · ano · TIR)</span>
                    <strong className="tabular-nums text-cyan-200">
                      {fmtPct(invTradGiro.rentabMensalComCdiPct, 2)} a.m. ·{' '}
                      {fmtPct(invTradGiro.rentabAnualComCdiPct, 1)} a.a. (TIR {fmtPct(invTradGiro.tirAnualPct)})
                    </strong>
                  </div>
                </div>
              </div>
            </div>

            {/* Frota real */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="flex items-center gap-3 overflow-hidden rounded-2xl border border-sky-400/20 bg-[#040B1A] p-2.5">
                <img src={b03xHero} alt="Leapmotor B03X" className="h-16 w-28 shrink-0 rounded-xl object-cover" />
                <div>
                  <p className="text-xs font-extrabold text-white">Leapmotor B03X</p>
                  <p className="text-[11px] text-sky-200/75">
                    100% elétrico · autonomia urbana ideal para Uber/99 · baixa manutenção.
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3 overflow-hidden rounded-2xl border border-sky-400/20 bg-[#040B1A] p-2.5">
                <img src={aionHero} alt="GAC AION UT" className="h-16 w-28 shrink-0 rounded-xl object-cover" />
                <div>
                  <p className="text-xs font-extrabold text-white">GAC AION UT Elite</p>
                  <p className="text-[11px] text-sky-200/75">
                    Espaço interno premium, conforto silencioso e alta aceitação entre motoristas.
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* SLIDE 5: GRANDE COMPARATIVO 3 VIAS vs. CDI */}
        {slideAtual === 4 && (
          <div className="relative space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-emerald-300">
                  Slide 5 · Comparativo Direto ({premissas.horizonteMeses} meses · {carrosInvestidor}{' '}
                  {carrosInvestidor === 1 ? 'carro' : 'carros'} · ADM {taxaCurta})
                </p>
                <h2 className="mt-1 text-2xl font-extrabold text-white sm:text-3xl">
                  Assinatura vs. Aluguel Tradicional vs. CDI Líquido
                </h2>
              </div>

              <div className="inline-flex rounded-xl border border-sky-400/25 bg-[#081730] p-1 text-xs">
                <button
                  type="button"
                  onClick={() => setTradicionalComGiro(true)}
                  className={`rounded-lg px-2.5 py-1 font-bold transition ${
                    tradicionalComGiro ? 'bg-cyan-500 text-[#04131A]' : 'text-sky-200/75 hover:text-white'
                  }`}
                >
                  Tradicional Giro 0%
                </button>
                <button
                  type="button"
                  onClick={() => setTradicionalComGiro(false)}
                  className={`rounded-lg px-2.5 py-1 font-bold transition ${
                    !tradicionalComGiro ? 'bg-cyan-500 text-[#04131A]' : 'text-sky-200/75 hover:text-white'
                  }`}
                >
                  Tradicional Revenda {premissas.valorResidualVendaPct}%
                </button>
              </div>
            </div>

            {/* Gráfico 3 curvas */}
            <div className="rounded-2xl border border-sky-400/20 bg-[#040D1F] p-4">
              <div className="h-[280px] w-full min-w-0">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={serieComparativa3Vias} margin={{ top: 10, right: 16, left: 6, bottom: 4 }}>
                    <defs>
                      <linearGradient id="slideAssinGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#10B981" stopOpacity={0.32} />
                        <stop offset="95%" stopColor="#10B981" stopOpacity={0.02} />
                      </linearGradient>
                      <linearGradient id="slideTradGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#06B6D4" stopOpacity={0.26} />
                        <stop offset="95%" stopColor="#06B6D4" stopOpacity={0.02} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.18)" vertical={false} />
                    <XAxis
                      dataKey="mes"
                      ticks={ticksMeses}
                      tickFormatter={(v) => `M${v}`}
                      tick={{ fill: '#94A3B8', fontSize: 11 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      tickFormatter={(v) => `R$ ${Math.round(Number(v) / 1000)}k`}
                      tick={{ fill: '#94A3B8', fontSize: 11 }}
                      axisLine={false}
                      tickLine={false}
                      width={68}
                    />
                    <Tooltip
                      content={
                        <TooltipComparativo3Vias
                          taxaCurta={taxaCurta}
                          tradicionalComGiro={tradicionalComGiro}
                          carrosInvestidor={carrosInvestidor}
                        />
                      }
                    />
                    <Legend wrapperStyle={{ fontSize: '11px' }} />
                    <ReferenceLine
                      y={invAssin.capitalInvestido * carrosInvestidor}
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
                      dataKey="patrimonioTradicional"
                      name={
                        tradicionalComGiro
                          ? `Aluguel Tradicional + Giro 0% (${taxaCurta} ADM)`
                          : `Aluguel Tradicional Revenda (${taxaCurta} ADM)`
                      }
                      stroke="#06B6D4"
                      strokeWidth={2.5}
                      fill="url(#slideTradGrad)"
                      isAnimationActive={false}
                    />
                    <Area
                      type="monotone"
                      dataKey="patrimonioAssinatura"
                      name={`Plano Assinatura RodaVolt (${taxaCurta} ADM)`}
                      stroke="#10B981"
                      strokeWidth={2.5}
                      fill="url(#slideAssinGrad)"
                      isAnimationActive={false}
                    />
                    <Line
                      type="monotone"
                      dataKey="patrimonioCdi"
                      name={`CDI Líquido (${fmtPct(invAssin.cdiTaxaLiquidaAaPct, 2)} a.a.)`}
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

            {/* Tabela Comparativa Executiva */}
            <div className="overflow-x-auto rounded-2xl border border-sky-400/20 bg-[#0A1C3A]/85 p-3.5">
              <table className="w-full min-w-[640px] text-left text-xs">
                <thead>
                  <tr className="border-b border-sky-400/20 text-[10px] uppercase tracking-wider text-sky-300/80">
                    <th className="pb-2 pr-2">Destino do Capital ({carrosInvestidor}×)</th>
                    <th className="px-2 pb-2 text-right">Repasse/mês</th>
                    <th className="px-2 pb-2 text-right">Total M{premissas.horizonteMeses}</th>
                    <th className="px-2 pb-2 text-right">Lucro Líquido</th>
                    <th className="px-2 pb-2 text-right">Ao mês · Ao ano</th>
                    <th className="px-2 pb-2 text-right">TIR Real</th>
                    <th className="pb-2 pl-2 text-right">Ganho vs. CDI</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-sky-400/10">
                  <tr>
                    <td className="py-2 pr-2 font-bold text-emerald-300">
                      Plano Assinatura ({formatMoeda(semanalAssinatura)}/sem)
                    </td>
                    <td className="px-2 py-2 text-right tabular-nums text-white">
                      {fmtMoedaSinal(invAssin.sobraLiquidaMensal * carrosInvestidor)}
                    </td>
                    <td className="px-2 py-2 text-right tabular-nums text-white">
                      {formatMoeda(invAssin.patrimonioComCdi * carrosInvestidor)}
                    </td>
                    <td className="px-2 py-2 text-right tabular-nums font-bold text-emerald-300">
                      {fmtMoedaSinal(invAssin.lucroTotalComCdi * carrosInvestidor)}
                    </td>
                    <td className="px-2 py-2 text-right tabular-nums text-white">
                      {fmtPct(invAssin.rentabMensalComCdiPct, 2)} · {fmtPct(invAssin.rentabAnualComCdiPct, 1)}
                    </td>
                    <td className="px-2 py-2 text-right tabular-nums text-emerald-200">
                      {fmtPct(invAssin.tirAnualPct, 1)} a.a.
                    </td>
                    <td className="py-2 pl-2 text-right tabular-nums font-extrabold text-emerald-300">
                      {fmtMoedaSinal(invAssin.diferencaVsCdiComCdi * carrosInvestidor)}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-2 pr-2 font-bold text-cyan-300">
                      {tradicionalComGiro
                        ? `Aluguel Tradicional + Giro 0% (${formatMoeda(semanalTradicional)}/sem)`
                        : `Aluguel Tradicional Revenda (${formatMoeda(semanalTradicional)}/sem)`}
                    </td>
                    <td className="px-2 py-2 text-right tabular-nums text-white">
                      {fmtMoedaSinal(invTradAtivo.sobraLiquidaMensal * carrosInvestidor)}
                    </td>
                    <td className="px-2 py-2 text-right tabular-nums text-white">
                      {formatMoeda(invTradAtivo.patrimonioComCdi * carrosInvestidor)}
                    </td>
                    <td className="px-2 py-2 text-right tabular-nums font-bold text-cyan-300">
                      {fmtMoedaSinal(invTradAtivo.lucroTotalComCdi * carrosInvestidor)}
                    </td>
                    <td className="px-2 py-2 text-right tabular-nums text-white">
                      {fmtPct(invTradAtivo.rentabMensalComCdiPct, 2)} · {fmtPct(invTradAtivo.rentabAnualComCdiPct, 1)}
                    </td>
                    <td className="px-2 py-2 text-right tabular-nums text-cyan-200">
                      {fmtPct(invTradAtivo.tirAnualPct, 1)} a.a.
                    </td>
                    <td
                      className={`py-2 pl-2 text-right tabular-nums font-extrabold ${
                        invTradAtivo.diferencaVsCdiComCdi >= 0 ? 'text-cyan-300' : 'text-amber-300'
                      }`}
                    >
                      {fmtMoedaSinal(invTradAtivo.diferencaVsCdiComCdi * carrosInvestidor)}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-2 pr-2 font-bold text-amber-300">
                      CDI Líquido ({fmtPct(invAssin.cdiTaxaLiquidaAaPct, 2)} a.a.)
                    </td>
                    <td className="px-2 py-2 text-right text-sky-200/60">Acumula</td>
                    <td className="px-2 py-2 text-right tabular-nums text-slate-200">
                      {formatMoeda((invAssin.capitalInvestido + invAssin.cdiLucroMesmoCapital) * carrosInvestidor)}
                    </td>
                    <td className="px-2 py-2 text-right tabular-nums font-bold text-amber-300">
                      {fmtMoedaSinal(invAssin.cdiLucroMesmoCapital * carrosInvestidor)}
                    </td>
                    <td className="px-2 py-2 text-right tabular-nums text-slate-200">
                      {fmtPct(invAssin.cdiTaxaLiquidaAmPct, 2)} · {fmtPct(invAssin.cdiTaxaLiquidaAaPct, 2)}
                    </td>
                    <td className="px-2 py-2 text-right tabular-nums text-slate-300">
                      {fmtPct(invAssin.cdiTaxaLiquidaAaPct, 2)} a.a.
                    </td>
                    <td className="py-2 pl-2 text-right text-sky-200/60">Referência</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* SLIDE 6: SEGURANÇA JURÍDICA & BLINDAGEM */}
        {slideAtual === 5 && (
          <div className="relative space-y-6">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-emerald-300">
                Slide 6 · Proteção do Capital &amp; Governança
              </p>
              <h2 className="mt-1 text-2xl font-extrabold text-white sm:text-3xl">
                5 camadas de segurança para o investidor dormir tranquilo
              </h2>
              <p className="mt-1 text-xs text-sky-200/80">
                Modelo estruturado como administração patrimonial profissional — sem confusão societária, sem
                bitributação e com controle em tempo real.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              {[
                {
                  icon: Landmark,
                  titulo: '1. Veículo 100% no nome do investidor',
                  desc: 'Nota fiscal e CRLV emitidos no CPF ou CNPJ do investidor. A RodaVolt nunca é proprietária do seu ativo — atua exclusivamente como gestora.',
                },
                {
                  icon: FileCheck2,
                  titulo: '2. Contrato de Administração (Mandato)',
                  desc: 'Contrato jurídico de administração de frota (mesmo modelo de imobiliárias): a RodaVolt emite NF-e apenas sobre a taxa ADM, evitando bitributação.',
                },
                {
                  icon: Lock,
                  titulo: '3. Seguro APP + Rastreamento 24h',
                  desc: 'Seguro comercial com cobertura APP no nome do proprietário + rastreador GPS ativo no Mapa ao Vivo da RodaVolt com comando de bloqueio remoto.',
                },
                {
                  icon: ShieldCheck,
                  titulo: '4. Triagem + Vistoria Digital no App',
                  desc: 'Análise de CNH EAR, antecedentes, histórico em apps e caução/adesão. Vistorias periódicas com fotos datadas direto no App do Motorista.',
                },
                {
                  icon: TrendingUp,
                  titulo: '5. Extrato Mensal + Pix Programado',
                  desc: 'Todo mês você recebe o demonstrativo fechado: receitas semanais, custos comprovados, taxa ADM RodaVolt e o repasse líquido via Pix.',
                },
                {
                  icon: Sparkles,
                  titulo: '6. Escala sem dor de cabeça',
                  desc: 'Comece com 1 carro para validar na prática no primeiro trimestre e escale para 2 ou 3 veículos reinvestindo os repasses mensais.',
                },
              ].map((item) => {
                const Icone = item.icon;
                return (
                  <div key={item.titulo} className="rounded-2xl border border-sky-400/20 bg-[#0A1C3A]/85 p-4">
                    <div className="inline-flex rounded-xl bg-cyan-500/15 p-2 text-cyan-300">
                      <Icone className="h-4 w-4" />
                    </div>
                    <p className="mt-3 text-sm font-bold text-white">{item.titulo}</p>
                    <p className="mt-1.5 text-xs leading-relaxed text-sky-100/75">{item.desc}</p>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* SLIDE 7: FECHE A CONTA NA HORA + COPIAR PROPOSTA WHATSAPP */}
        {slideAtual === 6 && (
          <div className="relative space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-emerald-300">
                  Slide 7 · Simulador Ao Vivo para Fechamento
                </p>
                <h2 className="mt-1 text-2xl font-extrabold text-white sm:text-3xl">
                  Monte a proposta exata na frente do investidor
                </h2>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={copiarPropostaWhatsApp}
                  className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-extrabold text-[#04131A] shadow-lg transition hover:bg-emerald-400"
                >
                  {propostaCopiada ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                  {propostaCopiada ? 'Proposta copiada!' : 'Copiar Proposta p/ WhatsApp'}
                </button>
                {onAbrirSimulador && (
                  <button
                    type="button"
                    onClick={onAbrirSimulador}
                    className="inline-flex items-center gap-2 rounded-xl border border-sky-400/35 bg-sky-500/15 px-4 py-2 text-xs font-bold text-sky-100 transition hover:bg-sky-500/25"
                  >
                    <SlidersHorizontal className="h-4 w-4" />
                    Abrir Simulador Completo
                  </button>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
              {/* Coluna Esquerda: Controles da Proposta */}
              <div className="space-y-4 rounded-2xl border border-sky-400/25 bg-[#0A1C3A]/85 p-5 lg:col-span-5">
                <div className="space-y-1.5">
                  <span className="text-[11px] font-bold uppercase text-sky-300/80">1. Modelo escolhido</span>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(
                      [
                        { id: 'assinatura', label: 'Assinatura' },
                        { id: 'tradicional_giro', label: 'Trad. Giro 0%' },
                        { id: 'tradicional_padrao', label: 'Trad. Revenda' },
                      ] as const
                    ).map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => setModalidadeProposta(m.id)}
                        className={`rounded-lg border py-1.5 text-[11px] font-bold transition ${
                          modalidadeProposta === m.id
                            ? 'border-emerald-400 bg-emerald-600 text-white shadow-sm'
                            : 'border-sky-400/25 bg-[#050F24] text-sky-200 hover:border-sky-400/50'
                        }`}
                      >
                        {m.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <span className="text-[11px] font-bold uppercase text-sky-300/80">2. Quantidade</span>
                    <div className="grid grid-cols-3 gap-1">
                      {([1, 2, 3] as const).map((qtd) => (
                        <button
                          key={qtd}
                          type="button"
                          onClick={() => setCarrosInvestidor(qtd)}
                          className={`rounded-lg border py-1.5 text-xs font-bold transition ${
                            carrosInvestidor === qtd
                              ? 'border-emerald-400 bg-emerald-600 text-white shadow-sm'
                              : 'border-sky-400/25 bg-[#050F24] text-sky-200'
                          }`}
                        >
                          {qtd}×
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <span className="text-[11px] font-bold uppercase text-sky-300/80">3. Compra</span>
                    <div className="grid grid-cols-2 gap-1">
                      <button
                        type="button"
                        onClick={() => atualizar({ formaAquisicao: 'avista', valorEntrada: premissas.precoVeiculo })}
                        className={`rounded-lg border py-1.5 text-xs font-bold transition ${
                          premissas.formaAquisicao === 'avista'
                            ? 'border-cyan-400 bg-cyan-500 text-[#04131A]'
                            : 'border-sky-400/25 bg-[#050F24] text-sky-200'
                        }`}
                      >
                        À vista
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          atualizar({
                            formaAquisicao: 'financiado',
                            valorEntrada: Math.round(premissas.precoVeiculo * 0.3),
                            prazoFinanciamentoMeses: premissas.horizonteMeses,
                          })
                        }
                        className={`rounded-lg border py-1.5 text-xs font-bold transition ${
                          premissas.formaAquisicao === 'financiado'
                            ? 'border-cyan-400 bg-cyan-500 text-[#04131A]'
                            : 'border-sky-400/25 bg-[#050F24] text-sky-200'
                        }`}
                      >
                        30% Entr.
                      </button>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label htmlFor="s7-preco" className="text-[11px] font-semibold text-sky-200/80">
                      Valor do carro (R$)
                    </label>
                    <div className="relative">
                      <span className="pointer-events-none absolute left-2 top-1/2 -translate-y-1/2 text-[11px] text-sky-300/70">
                        R$
                      </span>
                      <CurrencyInput
                        id="s7-preco"
                        className="h-8 border-sky-400/30 bg-[#050F24] pl-7 pr-2 text-right text-xs font-bold text-white tabular-nums"
                        value={premissas.precoVeiculo}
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
                    <label htmlFor="s7-semanal" className="text-[11px] font-semibold text-emerald-300">
                      {modalidadeProposta === 'assinatura' ? 'Assinatura (R$/sem)' : 'Aluguel (R$/sem)'}
                    </label>
                    <div className="relative">
                      <span className="pointer-events-none absolute left-2 top-1/2 -translate-y-1/2 text-[11px] text-sky-300/70">
                        R$
                      </span>
                      <CurrencyInput
                        id="s7-semanal"
                        className="h-8 border-emerald-400/40 bg-[#050F24] pl-7 pr-2 text-right text-xs font-bold text-white tabular-nums"
                        value={modalidadeProposta === 'assinatura' ? semanalAssinatura : semanalTradicional}
                        onChange={(v) =>
                          modalidadeProposta === 'assinatura'
                            ? atualizar({ modalidade: 'assinatura', aluguelSemanal: v })
                            : setSemanalTradicional(v)
                        }
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label htmlFor="s7-adm" className="text-[11px] font-semibold text-sky-200/80">
                      Taxa ADM (% receita)
                    </label>
                    <div className="relative">
                      <NumberInput
                        id="s7-adm"
                        min={0}
                        max={50}
                        className="h-8 border-sky-400/30 bg-[#050F24] pr-7 text-right text-xs font-bold text-white tabular-nums"
                        value={premissas.taxaPctReceita}
                        onChange={(v) => atualizar({ modeloCobranca: 'pct_receita', taxaPctReceita: v })}
                      />
                      <span className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-[11px] text-sky-300/70">
                        %
                      </span>
                    </div>
                  </div>

                  <div className="space-y-1">
                    <span className="block text-[11px] font-semibold text-sky-200/80">Prazo</span>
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
                              ? 'border-cyan-400 bg-cyan-500 text-[#04131A]'
                              : 'border-sky-400/25 bg-[#050F24] text-sky-200'
                          }`}
                        >
                          {m}m
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* Coluna Direita: Cartão Resumo Executivo da Proposta */}
              <div className="flex flex-col justify-between rounded-2xl border border-emerald-400/45 bg-gradient-to-br from-[#07212E] via-[#091C36] to-[#061227] p-5 lg:col-span-7">
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-300">
                      <Car className="h-4 w-4" />
                      Proposta Personalizada · {carrosInvestidor} {carrosInvestidor === 1 ? 'Carro' : 'Carros'} ·{' '}
                      {premissas.horizonteMeses}m
                    </span>
                    <span className="rounded-full bg-emerald-500/20 px-3 py-0.5 text-xs font-extrabold text-emerald-300">
                      {invProp.pctDoCdiComCdi !== null ? `${Math.round(invProp.pctDoCdiComCdi)}% do CDI` : '—'}
                    </span>
                  </div>

                  <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
                    <div className="rounded-xl border border-sky-400/20 bg-[#040D1F]/80 p-3">
                      <p className="text-[10px] font-semibold uppercase text-sky-300/80">Capital investido</p>
                      <p className="mt-1 tabular-nums text-lg font-extrabold text-white">
                        {formatMoeda(invProp.capitalInvestido * carrosInvestidor)}
                      </p>
                    </div>
                    <div className="rounded-xl border border-emerald-400/35 bg-emerald-500/10 p-3">
                      <p className="text-[10px] font-semibold uppercase text-emerald-300">Renda líquida/mês</p>
                      <p className="mt-1 tabular-nums text-lg font-extrabold text-emerald-300">
                        {fmtMoedaSinal(invProp.sobraLiquidaMensal * carrosInvestidor)}
                      </p>
                    </div>
                    <div className="rounded-xl border border-cyan-400/35 bg-cyan-500/10 p-3 col-span-2 sm:col-span-1">
                      <p className="text-[10px] font-semibold uppercase text-cyan-300">Rentab. mensal / anual</p>
                      <p className="mt-1 tabular-nums text-base font-extrabold text-cyan-200">
                        {fmtPct(invProp.rentabMensalComCdiPct, 2)} a.m. · {fmtPct(invProp.rentabAnualComCdiPct, 1)} a.a.
                      </p>
                    </div>
                  </div>

                  <div className="mt-4 space-y-2 border-t border-sky-400/20 pt-3 text-xs">
                    <p className="rounded-lg border border-sky-400/15 bg-[#040D1F]/80 px-2.5 py-1.5 text-[11px] text-sky-200/80">
                      <strong className="text-white">DRE mensal (1 carro):</strong>{' '}
                      {formatMoeda(invProp.receitaEfetivaMensal)} − {formatMoeda(invProp.custoCarroDonoMensal)} custos −{' '}
                      {formatMoeda(invProp.taxaAdmMensal)} ADM − {formatMoeda(invProp.impostoMensal)} imp.
                      {invProp.parcelaBancoMes1 > 0 ? ` − ${formatMoeda(invProp.parcelaBancoMes1)} banco` : ''} ={' '}
                      <strong className="text-emerald-300">{fmtMoedaSinal(invProp.sobraLiquidaMensal)}/mês</strong>
                    </p>
                    <div className="flex justify-between">
                      <span className="text-sky-200/80">
                        Saque total em dinheiro no Mês {premissas.horizonteMeses} (reaplicando no CDI)
                      </span>
                      <strong className="tabular-nums text-sm text-white">
                        {formatMoeda(invProp.patrimonioComCdi * carrosInvestidor)}
                      </strong>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sky-200/80">Lucro líquido real em {premissas.horizonteMeses}m (c/ CDI)</span>
                      <strong className="tabular-nums text-sm text-emerald-300">
                        {fmtMoedaSinal(invProp.lucroTotalComCdi * carrosInvestidor)}
                      </strong>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sky-200/80">Saque se deixasse no CDI ({fmtPct(invProp.cdiTaxaLiquidaAaPct, 2)} a.a. líq.)</span>
                      <strong className="tabular-nums text-amber-300">
                        {formatMoeda((invProp.capitalInvestido + invProp.cdiLucroMesmoCapital) * carrosInvestidor)} (
                        {fmtMoedaSinal(invProp.cdiLucroMesmoCapital * carrosInvestidor)} lucro)
                      </strong>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sky-200/80">TIR Real · Prêmio sobre CDI</span>
                      <strong className="tabular-nums text-white">
                        {fmtPct(invProp.tirMensalPct, 2)} a.m. ({fmtPct(invProp.tirAnualPct, 1)} a.a.) ·{' '}
                        {invProp.premioRiscoAnualComCdiPp !== null
                          ? `${invProp.premioRiscoAnualComCdiPp > 0 ? '+' : ''}${invProp.premioRiscoAnualComCdiPp.toFixed(1).replace('.', ',')} p.p./ano`
                          : '—'}
                      </strong>
                    </div>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-400/40 bg-emerald-500/15 px-4 py-3">
                  <span className="text-xs font-bold text-emerald-200">Ganho extra acima do CDI</span>
                  <strong className="tabular-nums text-lg font-extrabold text-emerald-300">
                    {fmtMoedaSinal(invProp.diferencaVsCdiComCdi * carrosInvestidor)}
                  </strong>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Rodapé de Navegação Anterior / Próximo + Indicadores */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-sky-400/20 bg-[#061226] px-4 py-2.5 text-slate-100">
        <button
          type="button"
          disabled={slideAtual === 0}
          onClick={() => setSlideAtual((s) => Math.max(0, s - 1))}
          className="inline-flex items-center gap-1.5 rounded-xl border border-sky-400/30 bg-[#0A1C3A] px-3.5 py-1.5 text-xs font-bold text-white transition hover:bg-sky-500/20 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Anterior
        </button>

        <div className="flex items-center gap-3 text-xs text-sky-200/85">
          <span className="font-bold text-white">
            Slide {slideAtual + 1} de {SLIDES_META.length}
          </span>
          <span className="hidden text-sky-300/70 sm:inline">· {SLIDES_META[slideAtual].titulo}</span>
          <span className="hidden text-[11px] text-sky-300/60 md:inline">
            (use as setas ← → do teclado · {fmtK(invAssin.capitalInvestido * carrosInvestidor)} em{' '}
            {carrosInvestidor} {carrosInvestidor === 1 ? 'carro' : 'carros'})
          </span>
        </div>

        <button
          type="button"
          disabled={slideAtual === SLIDES_META.length - 1}
          onClick={() => setSlideAtual((s) => Math.min(SLIDES_META.length - 1, s + 1))}
          className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#2389FF] to-[#00C2FF] px-4 py-1.5 text-xs font-extrabold text-white shadow-md transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40"
        >
          Próximo
          <ArrowRight className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
