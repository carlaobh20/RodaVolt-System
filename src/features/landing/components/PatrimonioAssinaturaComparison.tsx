import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ReferenceArea,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowRight, Award, CheckCircle2, KeyRound, Scale, Sparkles, TrendingUp, XCircle, Zap } from 'lucide-react';
import {
  PLANO_ASSINATURA,
  SEMANAS_60_MESES,
  calcularComparativo5Anos,
  formatarMoeda,
  planos,
  type PontoAcumulado5Anos,
  type PontoAnual5Anos,
} from '../lib/carData';
import ScrollReveal from './ScrollReveal';

const PLANOS_ALUGUEL = planos.filter((p) => p.tipo === 'aluguel');

const PRESETS_PATRIMONIO = [
  { label: 'Uso intenso', curto: 'R$ 90 mil', valor: 90000 },
  { label: 'Média 3 anos', curto: 'R$ 110 mil', valor: 110000 },
  { label: 'Ref. R$ 130 mil', curto: 'R$ 130 mil', valor: 130000 },
] as const;

function formatarEixoK(valor: number): string {
  if (valor === 0) return 'R$ 0';
  const k = Math.round(valor / 1000);
  return `R$ ${k}k`;
}

function TooltipGastoAnual({
  active,
  payload,
}: {
  active?: boolean;
  payload?: ReadonlyArray<{ payload?: PontoAnual5Anos }>;
}) {
  const ponto = payload?.[0]?.payload;
  if (!active || !ponto) return null;
  const semAluguel = ponto.ano >= 4;
  return (
    <div className="rounded-xl border border-[#38BDF8]/40 bg-[#060E1F]/95 p-3 text-xs shadow-2xl backdrop-blur-md rv-tabular">
      <div className="flex items-center justify-between gap-4 border-b border-white/10 pb-1.5 mb-2">
        <span className="font-bold text-white">{ponto.label}</span>
        <span
          className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
            semAluguel ? 'bg-emerald-400/20 text-emerald-300' : 'bg-cyan-400/20 text-cyan-200'
          }`}
        >
          {ponto.fase}
        </span>
      </div>
      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-4">
          <span className="text-[#FDA4AF]">Só Aluguel</span>
          <span className="font-bold text-white">{formatarMoeda(ponto.aluguelAno)}/ano</span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className={semAluguel ? 'text-[#34D399]' : 'text-[#38BDF8]'}>Assinatura 36m</span>
          <span className="font-bold text-white">{formatarMoeda(ponto.assinaturaAno)}/ano</span>
        </div>
        {semAluguel && (
          <div className="mt-1.5 pt-1.5 border-t border-white/10 flex items-center justify-between gap-4 text-emerald-300 font-bold">
            <span>Sobra a mais no ano</span>
            <span>+{formatarMoeda(ponto.economiaAno)}</span>
          </div>
        )}
      </div>
    </div>
  );
}

function TooltipAcumulado({
  active,
  payload,
}: {
  active?: boolean;
  payload?: ReadonlyArray<{ payload?: PontoAcumulado5Anos }>;
}) {
  const ponto = payload?.[0]?.payload;
  if (!active || !ponto) return null;
  return (
    <div className="rounded-xl border border-[#38BDF8]/40 bg-[#060E1F]/95 p-3 text-xs shadow-2xl backdrop-blur-md rv-tabular">
      <p className="font-bold text-white border-b border-white/10 pb-1.5 mb-2">
        {ponto.ano === 0 ? 'Início do contrato' : `Acumulado até o ${ponto.label}`}
      </p>
      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-4">
          <span className="text-[#FDA4AF]">Só Aluguel (pago)</span>
          <span className="font-bold text-white">{formatarMoeda(ponto.aluguelAcumulado)}</span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="text-[#38BDF8]">Assinatura (desembolso)</span>
          <span className="font-bold text-white">{formatarMoeda(ponto.assinaturaDesembolso)}</span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="text-[#34D399]">Assinatura (líquido c/ carro)</span>
          <span className="font-bold text-[#34D399]">{formatarMoeda(ponto.assinaturaLiquido)}</span>
        </div>
        {ponto.patrimonioEstimado > 0 && (
          <div className="mt-1.5 pt-1.5 border-t border-white/10 flex items-center justify-between gap-4 text-emerald-300 font-bold">
            <span>Patrimônio no seu nome</span>
            <span>+{formatarMoeda(ponto.patrimonioEstimado)}</span>
          </div>
        )}
      </div>
    </div>
  );
}

const PatrimonioAssinaturaComparison = () => {
  // Padrão: comparar 5 anos contra Aluguel 6 Meses (R$ 1.400/sem) e patrimônio médio de R$ 110 mil no Ano 3
  const [aluguelId, setAluguelId] = useState<number>(3);
  const [valorPatrimonioAno3, setValorPatrimonioAno3] = useState<number>(110000);

  const planoAluguelSelecionado =
    PLANOS_ALUGUEL.find((p) => p.id === aluguelId) ?? PLANOS_ALUGUEL[1] ?? PLANOS_ALUGUEL[0];

  const comp = useMemo(
    () => calcularComparativo5Anos(planoAluguelSelecionado, valorPatrimonioAno3),
    [planoAluguelSelecionado, valorPatrimonioAno3]
  );

  const economizaAteEmCaixa = comp.economiaCaixa5Anos >= 0;

  return (
    <ScrollReveal delayMs={100}>
      <div
        id="patrimonio-assinatura"
        className="mt-8 scroll-mt-24 rounded-[26px] border border-[#38BDF8]/35 p-5 sm:p-8 shadow-[0_24px_60px_-24px_rgba(0,212,255,0.35)]"
        style={{
          background:
            'radial-gradient(720px 340px at 82% 14%, rgba(16, 185, 129, 0.16), transparent 62%), linear-gradient(145deg, rgba(11, 31, 66, 0.96), rgba(5, 12, 26, 0.98))',
        }}
      >
        {/* Cabeçalho */}
        <div className="max-w-3xl">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/40 bg-emerald-400/15 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-emerald-300">
            <Award className="w-3.5 h-3.5" aria-hidden="true" />
            Horizonte de 5 anos · Carro 0 km seu no Ano 3
          </span>
          <h3 className="mt-3 text-2xl sm:text-[32px] font-bold text-white leading-tight">
            5 anos só pagando aluguel ou{' '}
            <span className="text-[#34D399]">3 anos de assinatura + 2 anos sem aluguel?</span>
          </h3>
          <p className="mt-2.5 text-[14px] sm:text-[15.5px] text-[#B8C9E0] leading-relaxed">
            Na <strong className="text-white">Assinatura 36 meses (R$ 1.700/sem)</strong> você tira um{' '}
            <strong className="text-white">carro elétrico 0 km</strong> com custos divididos 50/50. No fim do{' '}
            <strong className="text-emerald-300">3º ano o carro passa a ser seu</strong> — e nos{' '}
            <strong className="text-white">Anos 4 e 5 você não paga mais aluguel semanal</strong>, enquanto quem ficou
            só alugando continua pagando sem construir patrimônio.
          </p>
        </div>

        {/* Controles interativos */}
        <div className="mt-6 grid grid-cols-1 lg:grid-cols-2 gap-4 rounded-2xl border border-[#94B8FF]/18 bg-[#060E1F]/80 p-4">
          <div>
            <p className="text-xs font-semibold text-[#94A3B8] mb-2">Comparar 5 anos contra qual aluguel?</p>
            <div className="grid grid-cols-3 gap-1.5" role="group" aria-label="Plano de aluguel para comparação em 5 anos">
              {PLANOS_ALUGUEL.map((p) => {
                const active = p.id === planoAluguelSelecionado.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setAluguelId(p.id)}
                    aria-pressed={active}
                    className={`rounded-xl border px-2 py-2 text-center transition cursor-pointer ${
                      active
                        ? 'border-[#38BDF8]/70 bg-[#2389FF] text-white shadow-[0_6px_18px_-6px_rgba(35,137,255,0.65)]'
                        : 'border-[#94B8FF]/15 bg-[#0A162D] text-[#CBD5E1] hover:border-[#38BDF8]/40 hover:text-white'
                    }`}
                  >
                    <span className="block text-xs font-bold leading-tight">{p.meses} meses</span>
                    <span
                      className={`mt-0.5 block text-[11px] rv-tabular ${
                        active ? 'text-[#E0F2FE]' : 'text-[#94A3B8]'
                      }`}
                    >
                      R$ {p.preco.toLocaleString('pt-BR')}/sem
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between gap-2 mb-2">
              <label htmlFor="patrimonio-ano3-slider" className="text-xs font-semibold text-[#94A3B8]">
                Valor estimado do carro ao fim do 3º ano
              </label>
              <span className="rv-tabular text-sm font-extrabold text-[#34D399]">
                {formatarMoeda(valorPatrimonioAno3)}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-1.5 mb-2.5" role="group" aria-label="Presets de valor do carro no Ano 3">
              {PRESETS_PATRIMONIO.map((preset) => {
                const active = valorPatrimonioAno3 === preset.valor;
                return (
                  <button
                    key={preset.valor}
                    type="button"
                    onClick={() => setValorPatrimonioAno3(preset.valor)}
                    aria-pressed={active}
                    className={`rounded-xl border px-1.5 py-1.5 text-center transition cursor-pointer ${
                      active
                        ? 'border-emerald-400/70 bg-emerald-500/20 text-emerald-200'
                        : 'border-[#94B8FF]/15 bg-[#0A162D] text-[#94A3B8] hover:border-emerald-400/35 hover:text-white'
                    }`}
                  >
                    <span className="block text-[10.5px] font-semibold leading-tight truncate">{preset.label}</span>
                    <span className="block text-[11px] font-bold rv-tabular">{preset.curto}</span>
                  </button>
                );
              })}
            </div>

            <input
              id="patrimonio-ano3-slider"
              type="range"
              min={80000}
              max={130000}
              step={5000}
              value={valorPatrimonioAno3}
              onChange={(e) => setValorPatrimonioAno3(Number(e.target.value))}
              className="w-full accent-[#34D399] cursor-pointer"
            />
            <div className="mt-0.5 flex justify-between text-[10.5px] text-[#64748B] rv-tabular">
              <span>R$ 80 mil</span>
              <span>Est. Ano 5: {formatarMoeda(comp.assinatura.patrimonioAno5)}</span>
              <span>R$ 130 mil</span>
            </div>
          </div>
        </div>

        {/* 3 KPIs de Alto Impacto em 5 Anos */}
        <div className="mt-5 grid grid-cols-1 sm:grid-cols-3 gap-3.5 rv-tabular">
          <div className="rounded-2xl border border-emerald-400/40 bg-emerald-500/12 p-4">
            <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-300 flex items-center gap-1.5">
              <TrendingUp className="w-3.5 h-3.5" aria-hidden="true" />
              Vantagem total em 5 anos
            </p>
            <p className="mt-1.5 text-2xl sm:text-[28px] font-extrabold text-[#34D399] leading-none">
              +{formatarMoeda(comp.vantagemTotal5Anos)}
            </p>
            <p className="mt-1.5 text-xs text-[#CBD5E1]">
              Economia em caixa + carro quitado no seu nome vs. só alugar.
            </p>
          </div>

          <div className="rounded-2xl border border-[#38BDF8]/35 bg-[#0A1E3D]/85 p-4">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#7DD3FC] flex items-center gap-1.5">
              <Zap className="w-3.5 h-3.5 text-[#00D4FF]" aria-hidden="true" />
              Economia nos Anos 4 e 5
            </p>
            <p className="mt-1.5 text-2xl sm:text-[28px] font-extrabold text-[#38BDF8] leading-none">
              +{formatarMoeda(comp.economiaCaixaAnos4e5)}
            </p>
            <p className="mt-1.5 text-xs text-[#CBD5E1]">
              Sem aluguel semanal: sobra <strong className="text-white">+{formatarMoeda(comp.economiaMensalAnos4e5)}/mês</strong> a mais no bolso.
            </p>
          </div>

          <div className="rounded-2xl border border-[#94B8FF]/22 bg-[#071329]/90 p-4">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#CBD5E1] flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-[#34D399]" aria-hidden="true" />
              Seu patrimônio (Ano 3 → Ano 5)
            </p>
            <p className="mt-1.5 text-2xl sm:text-[28px] font-extrabold text-white leading-none">
              {formatarMoeda(comp.assinatura.patrimonioAno3)}
              <span className="text-sm font-semibold text-[#34D399] ml-1.5">→ {formatarMoeda(comp.assinatura.patrimonioAno5)}</span>
            </p>
            <p className="mt-1.5 text-xs text-[#94A3B8]">
              Contra <strong className="text-[#F87171]">R$ 0</strong> de patrimônio para quem ficou só no aluguel.
            </p>
          </div>
        </div>

        {/* ===== 2 GRÁFICOS INTERATIVOS LADO A LADO (ALUGUEL VS. ASSINATURA EM 5 ANOS) ===== */}
        <div className="mt-6 grid grid-cols-1 xl:grid-cols-2 gap-4">
          {/* Gráfico 1: Quanto sai do bolso por ano (destacando a queda brusca nos Anos 4 e 5) */}
          <div className="min-w-0 rounded-2xl border border-[#94B8FF]/18 bg-[#060E1F]/90 p-4 sm:p-5">
            <div className="flex flex-wrap items-start justify-between gap-2 mb-3">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#7DD3FC]">Gráfico 1 · Desembolso por ano</p>
                <h4 className="text-base sm:text-lg font-bold text-white mt-0.5">
                  Quanto sai do seu bolso em cada ano
                </h4>
              </div>
              <span className="rounded-full border border-emerald-400/35 bg-emerald-400/15 px-2.5 py-0.5 text-[11px] font-bold text-emerald-300">
                Anos 4–5: −{comp.reducaoAnualAnos4e5Pct}%/ano
              </span>
            </div>

            <div className="mb-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-[#CBD5E1]">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-[#FB7185]" /> Só Aluguel ({planoAluguelSelecionado.nome})
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-[#38BDF8]" /> Assinatura (Anos 1–3)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-[#34D399]" /> Carro seu sem aluguel (Anos 4–5)
              </span>
            </div>

            <div className="h-[245px] sm:h-[265px] w-full min-w-0">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={comp.serieAnual} margin={{ top: 12, right: 8, left: 0, bottom: 4 }} barGap={6}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,184,255,0.12)" vertical={false} />
                  <XAxis dataKey="label" tick={{ fill: '#CBD5E1', fontSize: 12 }} axisLine={false} tickLine={false} />
                  <YAxis
                    tickFormatter={formatarEixoK}
                    tick={{ fill: '#94A3B8', fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                    width={54}
                  />
                  <Tooltip content={<TooltipGastoAnual />} cursor={{ fill: 'rgba(56,189,248,0.08)' }} />
                  <ReferenceArea
                    x1="Ano 4"
                    x2="Ano 5"
                    fill="#10B981"
                    fillOpacity={0.09}
                    label={{ value: 'Sem aluguel!', position: 'insideTop', fill: '#34D399', fontSize: 11, fontWeight: 700 }}
                  />
                  <Bar
                    dataKey="aluguelAno"
                    name="Só Aluguel"
                    fill="#FB7185"
                    radius={[6, 6, 0, 0]}
                    maxBarSize={32}
                    isAnimationActive={false}
                  />
                  <Bar
                    dataKey="assinaturaAno"
                    name="Assinatura 36m"
                    radius={[6, 6, 0, 0]}
                    maxBarSize={32}
                    isAnimationActive={false}
                  >
                    {comp.serieAnual.map((entry) => (
                      <Cell key={entry.ano} fill={entry.ano >= 4 ? '#34D399' : '#38BDF8'} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
            <p className="mt-2 text-[11.5px] text-[#94A3B8]">
              Nos Anos 4 e 5, o aluguel continua cobrando{' '}
              <strong className="text-[#FDA4AF]">{formatarMoeda(comp.aluguel.gastoAnual)}/ano</strong>, enquanto quem
              fez a Assinatura paga apenas <strong className="text-[#34D399]">{formatarMoeda(comp.assinatura.gastoAnualAnos4e5)}/ano</strong> de
              custos do carro próprio.
            </p>
          </div>

          {/* Gráfico 2: Curva acumulada em 5 anos mostrando o cruzamento e o salto de patrimônio no Ano 3 */}
          <div className="min-w-0 rounded-2xl border border-[#94B8FF]/18 bg-[#060E1F]/90 p-4 sm:p-5">
            <div className="flex flex-wrap items-start justify-between gap-2 mb-3">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-300">Gráfico 2 · Acumulado em 5 anos</p>
                <h4 className="text-base sm:text-lg font-bold text-white mt-0.5">
                  Onde a Assinatura vira o jogo e gera patrimônio
                </h4>
              </div>
              <span className="rounded-full border border-cyan-300/35 bg-cyan-400/15 px-2.5 py-0.5 text-[11px] font-bold text-cyan-200">
                Virada no Ano 3
              </span>
            </div>

            <div className="mb-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-[#CBD5E1]">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[#FB7185]" /> Só Aluguel (gasto total)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[#38BDF8]" /> Assinatura (desembolso)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[#34D399]" /> Assinatura (líquido c/ carro seu)
              </span>
            </div>

            <div className="h-[245px] sm:h-[265px] w-full min-w-0">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={comp.serieAcumulada} margin={{ top: 18, right: 12, left: 0, bottom: 4 }}>
                  <defs>
                    <linearGradient id="rvAluguelArea" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#FB7185" stopOpacity={0.24} />
                      <stop offset="95%" stopColor="#FB7185" stopOpacity={0.01} />
                    </linearGradient>
                    <linearGradient id="rvAssinaturaLiqArea" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#34D399" stopOpacity={0.28} />
                      <stop offset="95%" stopColor="#34D399" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,184,255,0.12)" vertical={false} />
                  <XAxis dataKey="label" tick={{ fill: '#CBD5E1', fontSize: 12 }} axisLine={false} tickLine={false} />
                  <YAxis
                    tickFormatter={formatarEixoK}
                    tick={{ fill: '#94A3B8', fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                    width={54}
                  />
                  <Tooltip content={<TooltipAcumulado />} />
                  <ReferenceArea x1="Ano 3" x2="Ano 5" fill="#10B981" fillOpacity={0.08} />
                  <ReferenceLine
                    x="Ano 3"
                    stroke="#34D399"
                    strokeDasharray="4 4"
                    label={{ value: 'Mês 36: Carro seu!', position: 'top', fill: '#34D399', fontSize: 11, fontWeight: 700 }}
                  />
                  <Area
                    type="monotone"
                    dataKey="aluguelAcumulado"
                    name="Só Aluguel"
                    stroke="#FB7185"
                    strokeWidth={2.5}
                    strokeDasharray="6 4"
                    fill="url(#rvAluguelArea)"
                    isAnimationActive={false}
                  />
                  <Area
                    type="monotone"
                    dataKey="assinaturaDesembolso"
                    name="Assinatura (desembolso)"
                    stroke="#38BDF8"
                    strokeWidth={2.5}
                    fill="none"
                    isAnimationActive={false}
                  />
                  <Area
                    type="monotone"
                    dataKey="assinaturaLiquido"
                    name="Assinatura (líquido c/ carro)"
                    stroke="#34D399"
                    strokeWidth={3}
                    fill="url(#rvAssinaturaLiqArea)"
                    isAnimationActive={false}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
            <p className="mt-2 text-[11.5px] text-[#94A3B8]">
              A curva da Assinatura achata após o Ano 3 e <strong className="text-[#38BDF8]">cruza abaixo do aluguel até em dinheiro vivo</strong> no Ano 5 — e ainda deixa{' '}
              <strong className="text-[#34D399]">+{formatarMoeda(comp.assinatura.patrimonioAno5)}</strong> de carro quitado no seu nome.
            </p>
          </div>
        </div>

        {/* Cards Comparativos Detalhados em 5 Anos */}
        <div className="mt-5 grid grid-cols-1 lg:grid-cols-2 gap-4 rv-tabular">
          {/* Card 1: Só Aluguel por 5 Anos */}
          <div className="rounded-2xl border border-[#94B8FF]/16 bg-[#071124]/90 p-5 flex flex-col">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#94B8FF]/12">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#94A3B8]">Caminho 1 · 5 anos sem posse</p>
                <h4 className="text-lg font-bold text-white mt-0.5">
                  Só Aluguel ({planoAluguelSelecionado.nome}) · 5 anos
                </h4>
              </div>
              <span className="rounded-full border border-white/15 bg-white/5 px-2.5 py-1 text-xs font-bold text-[#CBD5E1]">
                R$ {planoAluguelSelecionado.preco.toLocaleString('pt-BR')}/sem
              </span>
            </div>

            <div className="mt-4 space-y-2.5 text-sm">
              <div className="flex items-center justify-between gap-3">
                <span className="text-[#94A3B8]">Anos 1 a 3 (156 semanas de aluguel)</span>
                <span className="font-semibold text-[#E2E8F0]">{formatarMoeda(comp.aluguel.total3Anos)}</span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-[#94A3B8]">Anos 4 e 5 (mais 104 semanas de aluguel)</span>
                <span className="font-semibold text-[#FDA4AF]">{formatarMoeda(comp.aluguel.totalAnos4e5)}</span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-[#94A3B8]">Total pago em 5 anos ({SEMANAS_60_MESES} sem)</span>
                <span className="font-bold text-white">{formatarMoeda(comp.aluguel.total5Anos)}</span>
              </div>
              <div className="flex items-center justify-between gap-3 pt-2.5 border-t border-[#94B8FF]/12">
                <span className="text-[#CBD5E1] font-medium">Patrimônio no seu nome após 5 anos</span>
                <span className="inline-flex items-center gap-1 font-extrabold text-[#F87171]">
                  <XCircle className="w-4 h-4" aria-hidden="true" />
                  R$ 0
                </span>
              </div>
            </div>

            <div className="mt-4 rounded-xl border border-white/10 bg-[#050C1A] p-3.5">
              <p className="text-[11px] uppercase tracking-wider text-[#94A3B8]">Custo líquido real em 5 anos</p>
              <p className="mt-1 text-2xl font-extrabold text-white">{formatarMoeda(comp.aluguel.custoLiquido5Anos)}</p>
              <p className="mt-1 text-xs text-[#94A3B8]">
                Você rodou 5 anos inteiros, devolve o carro e no <strong className="text-[#CBD5E1]">Ano 6 continua pagando R$ {comp.aluguel.custoSemanalAno6.toLocaleString('pt-BR')}/sem</strong>.
              </p>
            </div>
          </div>

          {/* Card 2: Assinatura 36m + 2 Anos Sem Aluguel */}
          <div className="rounded-2xl border border-emerald-400/45 bg-gradient-to-b from-[#0A2242]/95 to-[#07162E]/95 p-5 shadow-[0_14px_34px_-16px_rgba(16,185,129,0.4)] flex flex-col">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-emerald-400/20">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-300">
                  Caminho 2 · Carro 0 km seu no Ano 3
                </p>
                <h4 className="text-lg font-bold text-white mt-0.5">Assinatura 36m + 2 anos sem aluguel</h4>
              </div>
              <span className="rounded-full border border-emerald-400/45 bg-emerald-400/15 px-2.5 py-1 text-xs font-bold text-emerald-200">
                R$ {PLANO_ASSINATURA.preco.toLocaleString('pt-BR')}/sem (3 anos)
              </span>
            </div>

            <div className="mt-4 space-y-2.5 text-sm">
              <div className="flex items-center justify-between gap-3">
                <span className="text-[#B8C9E0]">Anos 1 a 3 (assinatura + 50% custos → carro seu!)</span>
                <span className="font-semibold text-white">{formatarMoeda(comp.assinatura.total3Anos)}</span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-[#B8C9E0]">Anos 4 e 5 (R$ 0 aluguel + custos próprios 100%)</span>
                <span className="font-semibold text-[#34D399]">{formatarMoeda(comp.assinatura.totalAnos4e5)}</span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-[#94A3B8] text-xs">Total desembolsado em 5 anos</span>
                <span className="font-semibold text-[#E0F2FE]">
                  {formatarMoeda(comp.assinatura.total5Anos)}
                  {economizaAteEmCaixa && (
                    <span className="ml-1.5 text-[11px] text-[#34D399]">
                      ({formatarMoeda(comp.economiaCaixa5Anos)} menos em caixa!)
                    </span>
                  )}
                </span>
              </div>
              <div className="flex items-center justify-between gap-3 pt-2.5 border-t border-emerald-400/20">
                <span className="text-emerald-200 font-semibold">Patrimônio no seu nome (est. Ano 5)</span>
                <span className="inline-flex items-center gap-1 text-base font-extrabold text-[#34D399]">
                  <CheckCircle2 className="w-4 h-4" aria-hidden="true" />+{formatarMoeda(comp.assinatura.patrimonioAno5)}
                </span>
              </div>
            </div>

            <div className="mt-4 rounded-xl border border-emerald-400/35 bg-[#051225] p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-[11px] uppercase tracking-wider text-emerald-300">Custo líquido real em 5 anos</p>
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-400/15 px-2.5 py-0.5 text-[11px] font-bold text-emerald-300">
                  <TrendingUp className="w-3 h-3" aria-hidden="true" />
                  +{formatarMoeda(comp.vantagemTotal5Anos)} de vantagem!
                </span>
              </div>
              <p className="mt-1 text-2xl font-extrabold text-[#34D399]">
                {formatarMoeda(comp.assinatura.custoLiquido5Anos)}
              </p>
              <p className="mt-1 text-xs text-[#B8C9E0]">
                Você gasta <strong className="text-white">menos dinheiro nos 5 anos</strong>, fica{' '}
                <strong className="text-emerald-300">2 anos livres de aluguel</strong> e ainda termina dono do elétrico quitado!
              </p>
            </div>
          </div>
        </div>

        {/* 3 pilares compactos + CTAs */}
        <div className="mt-5 grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="rounded-xl border border-[#38BDF8]/18 bg-[#060E1F]/70 p-3.5 flex items-start gap-2.5">
            <Zap className="w-4 h-4 text-[#00D4FF] shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <p className="text-xs font-bold text-white">Anos 1 a 3 · R$ 1.700/sem</p>
              <p className="text-[11.5px] text-[#94A3B8] mt-0.5">Tire um carro elétrico 0 km sem entrada nem financiamento bancário.</p>
            </div>
          </div>
          <div className="rounded-xl border border-[#38BDF8]/18 bg-[#060E1F]/70 p-3.5 flex items-start gap-2.5">
            <Scale className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <p className="text-xs font-bold text-white">Custos 50/50 até o mês 36</p>
              <p className="text-[11.5px] text-[#94A3B8] mt-0.5">Seguro, IPVA, revisões, pneus e manutenção rachados ao meio no contrato.</p>
            </div>
          </div>
          <div className="rounded-xl border border-emerald-400/22 bg-[#060E1F]/70 p-3.5 flex items-start gap-2.5">
            <KeyRound className="w-4 h-4 text-[#34D399] shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <p className="text-xs font-bold text-white">Anos 4 e 5 · R$ 0 de aluguel</p>
              <p className="text-[11.5px] text-[#94A3B8] mt-0.5">Carro 100% seu para rodar com margem máxima ou vender quando quiser.</p>
            </div>
          </div>
        </div>

        <div className="mt-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-4 border-t border-[#94B8FF]/14">
          <div className="flex flex-col sm:flex-row gap-3">
            <Link to="/quero-alugar?plano=assinatura-36m&fila=b03x" className="rv-btn-electric">
              Quero meu 0 km na Assinatura 36m
              <ArrowRight className="w-4 h-4" />
            </Link>
            <a href="#veiculo" className="rv-btn-glass">
              Ver fila do B03X e AION UT
            </a>
          </div>
          <p className="text-[11px] text-[#64748B] max-w-md">
            Simulação ilustrativa (ref. 6.000 km/mês no Leapmotor B03X). Nos Anos 4 e 5 da Assinatura já estão
            incluídos 100% dos custos próprios estimados (seguro, IPVA, revisões, pneus e manutenção ≈{' '}
            {formatarMoeda(comp.assinatura.custos100Mensal)}/mês) e depreciação adicional estimada (~20% entre o Ano 3 e
            o Ano 5). Energia elétrica igual nos dois caminhos.
          </p>
        </div>
      </div>
    </ScrollReveal>
  );
};

export default PatrimonioAssinaturaComparison;
