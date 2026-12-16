import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Award, CheckCircle2, KeyRound, Scale, TrendingUp, XCircle, Zap } from 'lucide-react';
import {
  PLANO_ASSINATURA,
  SEMANAS_36_MESES,
  calcularComparativoPatrimonio36m,
  formatarMoeda,
  planos,
} from '../lib/carData';
import ScrollReveal from './ScrollReveal';

const PLANOS_ALUGUEL = planos.filter((p) => p.tipo === 'aluguel');

const PRESETS_PATRIMONIO = [
  { label: 'Uso intenso', curto: 'R$ 90 mil', valor: 90000 },
  { label: 'Média 3 anos', curto: 'R$ 110 mil', valor: 110000 },
  { label: 'Ref. R$ 130 mil', curto: 'R$ 130 mil', valor: 130000 },
] as const;

const PatrimonioAssinaturaComparison = () => {
  // Padrão: comparar contra o Aluguel 6 Meses (recomendado, R$ 1.400/sem) e patrimônio médio de 3 anos (R$ 110 mil)
  const [aluguelId, setAluguelId] = useState<number>(3);
  const [valorPatrimonio, setValorPatrimonio] = useState<number>(110000);

  const planoAluguelSelecionado =
    PLANOS_ALUGUEL.find((p) => p.id === aluguelId) ?? PLANOS_ALUGUEL[1] ?? PLANOS_ALUGUEL[0];

  const comp = useMemo(
    () => calcularComparativoPatrimonio36m(planoAluguelSelecionado, valorPatrimonio),
    [planoAluguelSelecionado, valorPatrimonio]
  );

  const assinaturaMaisBarataNoLiquido = comp.economiaLiquidaVsAluguel >= 0;
  const pctBarraPatrimonio = Math.min(100, Math.round((valorPatrimonio / 130000) * 100));

  return (
    <ScrollReveal delayMs={100}>
      <div
        id="patrimonio-assinatura"
        className="mt-8 scroll-mt-24 rounded-[26px] border border-[#38BDF8]/35 p-5 sm:p-8 shadow-[0_24px_60px_-24px_rgba(0,212,255,0.35)]"
        style={{
          background:
            'radial-gradient(640px 300px at 85% 15%, rgba(16, 185, 129, 0.16), transparent 62%), linear-gradient(145deg, rgba(11, 31, 66, 0.96), rgba(5, 12, 26, 0.98))',
        }}
      >
        {/* Cabeçalho */}
        <div className="max-w-3xl">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/40 bg-emerald-400/15 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-emerald-300">
            <Award className="w-3.5 h-3.5" aria-hidden="true" />
            Carro 0 km seu · Construção de patrimônio em 36 meses
          </span>
          <h3 className="mt-3 text-2xl sm:text-[32px] font-bold text-white leading-tight">
            Tire um carro 0 km — e na Assinatura 36 meses,{' '}
            <span className="text-[#34D399]">esse carro pode ser seu.</span>
          </h3>
          <p className="mt-2.5 text-[14px] sm:text-[15.5px] text-[#B8C9E0] leading-relaxed">
            Em vez de ficar só no aluguel e devolver o carro com <strong className="text-white">R$ 0</strong> depois de
            3 anos, na <strong className="text-white">Assinatura 36 meses (R$ 1.700/sem)</strong> você tira um{' '}
            <strong className="text-white">carro elétrico 0 km</strong>, divide todos os custos ao meio (50/50) enquanto
            fatura nos apps e termina dono do seu{' '}
            <strong className="text-emerald-300">primeiro patrimônio quitado</strong>.
          </p>
        </div>

        {/* Controles interativos */}
        <div className="mt-6 grid grid-cols-1 lg:grid-cols-2 gap-4 rounded-2xl border border-[#94B8FF]/18 bg-[#060E1F]/80 p-4">
          {/* Seletor do aluguel comparado */}
          <div>
            <p className="text-xs font-semibold text-[#94A3B8] mb-2">Comparar 36 meses contra qual aluguel?</p>
            <div className="grid grid-cols-3 gap-1.5" role="group" aria-label="Plano de aluguel para comparação">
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

          {/* Seletor / slider do valor estimado do patrimônio no mês 36 */}
          <div>
            <div className="flex items-center justify-between gap-2 mb-2">
              <label htmlFor="patrimonio-mes36-slider" className="text-xs font-semibold text-[#94A3B8]">
                Valor estimado do carro no seu nome (mês 36)
              </label>
              <span className="rv-tabular text-sm font-extrabold text-[#34D399]">
                {formatarMoeda(valorPatrimonio)}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-1.5 mb-2.5" role="group" aria-label="Presets de valor do veículo">
              {PRESETS_PATRIMONIO.map((preset) => {
                const active = valorPatrimonio === preset.valor;
                return (
                  <button
                    key={preset.valor}
                    type="button"
                    onClick={() => setValorPatrimonio(preset.valor)}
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
              id="patrimonio-mes36-slider"
              type="range"
              min={80000}
              max={130000}
              step={5000}
              value={valorPatrimonio}
              onChange={(e) => setValorPatrimonio(Number(e.target.value))}
              className="w-full accent-[#34D399] cursor-pointer"
            />
            <div className="mt-0.5 flex justify-between text-[10.5px] text-[#64748B] rv-tabular">
              <span>R$ 80 mil</span>
              <span>Carro 0 km ref.: R$ 139,9k–150k</span>
              <span>R$ 130 mil</span>
            </div>
          </div>
        </div>

        {/* Comparativo lado a lado (36 meses = 156 semanas) */}
        <div className="mt-5 grid grid-cols-1 lg:grid-cols-2 gap-4 rv-tabular">
          {/* Card 1: Só Aluguel Tradicional */}
          <div className="rounded-2xl border border-[#94B8FF]/16 bg-[#071124]/90 p-5 flex flex-col">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#94B8FF]/12">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#94A3B8]">Caminho 1 · Sem posse</p>
                <h4 className="text-lg font-bold text-white mt-0.5">
                  Só Aluguel ({planoAluguelSelecionado.nome})
                </h4>
              </div>
              <span className="rounded-full border border-white/15 bg-white/5 px-2.5 py-1 text-xs font-bold text-[#CBD5E1]">
                R$ {planoAluguelSelecionado.preco.toLocaleString('pt-BR')}/sem
              </span>
            </div>

            <div className="mt-4 space-y-2.5 text-sm">
              <div className="flex items-center justify-between gap-3">
                <span className="text-[#94A3B8]">Aluguel em 36 meses ({SEMANAS_36_MESES} sem)</span>
                <span className="font-semibold text-[#E2E8F0]">{formatarMoeda(comp.aluguel.totalAluguel36m)}</span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-[#94A3B8]">Seguro, IPVA e revisão preventiva</span>
                <span className="font-semibold text-[#34D399]">R$ 0 (inclusos)</span>
              </div>
              <div className="flex items-center justify-between gap-3 pt-2.5 border-t border-[#94B8FF]/12">
                <span className="text-[#CBD5E1] font-medium">Patrimônio no seu nome (mês 36)</span>
                <span className="inline-flex items-center gap-1 font-extrabold text-[#F87171]">
                  <XCircle className="w-4 h-4" aria-hidden="true" />
                  R$ 0
                </span>
              </div>
            </div>

            <div className="mt-4 rounded-xl border border-white/10 bg-[#050C1A] p-3.5">
              <p className="text-[11px] uppercase tracking-wider text-[#94A3B8]">Custo líquido real nos 36 meses</p>
              <p className="mt-1 text-2xl font-extrabold text-white">{formatarMoeda(comp.aluguel.custoLiquido36m)}</p>
              <p className="mt-1 text-xs text-[#94A3B8]">
                Ao terminar os 3 anos, você devolve o carro. Do mês 37 em diante, continua pagando{' '}
                <strong className="text-[#CBD5E1]">
                  R$ {comp.aluguel.custoSemanalMes37.toLocaleString('pt-BR')}/sem
                </strong>
                .
              </p>
            </div>
          </div>

          {/* Card 2: Plano Assinatura 36 Meses */}
          <div className="rounded-2xl border border-emerald-400/45 bg-gradient-to-b from-[#0A2242]/95 to-[#07162E]/95 p-5 shadow-[0_14px_34px_-16px_rgba(16,185,129,0.4)] flex flex-col">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-emerald-400/20">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-300">
                  Caminho 2 · Construção de patrimônio
                </p>
                <h4 className="text-lg font-bold text-white mt-0.5">Plano Assinatura 36 Meses</h4>
              </div>
              <span className="rounded-full border border-emerald-400/45 bg-emerald-400/15 px-2.5 py-1 text-xs font-bold text-emerald-200">
                R$ {PLANO_ASSINATURA.preco.toLocaleString('pt-BR')}/sem
              </span>
            </div>

            <div className="mt-4 space-y-2.5 text-sm">
              <div className="flex items-center justify-between gap-3">
                <span className="text-[#B8C9E0]">Assinatura em 36 meses ({SEMANAS_36_MESES} sem)</span>
                <span className="font-semibold text-white">{formatarMoeda(comp.assinatura.totalParcelas36m)}</span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-[#B8C9E0]">
                  Sua metade (50%) est. custos (~{formatarMoeda(comp.assinatura.custosCompartilhadosMensal)}/mês)
                </span>
                <span className="font-semibold text-[#E0F2FE]">
                  {formatarMoeda(comp.assinatura.custosCompartilhados36m)}
                </span>
              </div>
              <div className="flex items-center justify-between gap-3 text-xs text-[#94A3B8]">
                <span>Total desembolsado em 36 meses (parcelas + 50% custos)</span>
                <span className="font-semibold text-[#CBD5E1]">{formatarMoeda(comp.assinatura.totalDesembolso36m)}</span>
              </div>
              <div className="flex items-center justify-between gap-3 pt-2.5 border-t border-emerald-400/20">
                <span className="text-emerald-200 font-semibold">Patrimônio no seu nome (mês 36)</span>
                <span className="inline-flex items-center gap-1 text-base font-extrabold text-[#34D399]">
                  <CheckCircle2 className="w-4 h-4" aria-hidden="true" />+{formatarMoeda(comp.assinatura.patrimonioMes36)}
                </span>
              </div>
            </div>

            <div className="mt-4 rounded-xl border border-emerald-400/35 bg-[#051225] p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-[11px] uppercase tracking-wider text-emerald-300">
                  Custo líquido real nos 36 meses
                </p>
                {assinaturaMaisBarataNoLiquido ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-400/15 px-2.5 py-0.5 text-[11px] font-bold text-emerald-300">
                    <TrendingUp className="w-3 h-3" aria-hidden="true" />
                    {formatarMoeda(comp.economiaLiquidaVsAluguel)} menor no líquido!
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-full bg-cyan-400/15 px-2.5 py-0.5 text-[11px] font-bold text-cyan-200">
                    +{formatarMoeda(Math.abs(comp.economiaLiquidaVsAluguel))} líquidos pelo bem quitado
                  </span>
                )}
              </div>
              <p className="mt-1 text-2xl font-extrabold text-[#34D399]">
                {formatarMoeda(comp.assinatura.custoLiquido36m)}
              </p>
              <p className="mt-1 text-xs text-[#B8C9E0]">
                Diferença média de{' '}
                <strong className="text-white">+{formatarMoeda(comp.diferencaSemanalAprox)}/sem</strong> vs. aluguel,
                mas você usa o carro por 3 anos e no <strong className="text-emerald-300">mês 37 paga R$ 0 de aluguel</strong> — o elétrico é 100% seu!
              </p>
            </div>
          </div>
        </div>

        {/* Barra visual direta de Patrimônio ao final dos 36 meses */}
        <div className="mt-5 rounded-2xl border border-[#38BDF8]/22 bg-[#060E1F]/85 p-4 rv-tabular">
          <div className="flex items-center justify-between gap-2 mb-3">
            <p className="text-xs font-bold uppercase tracking-wider text-[#7DD3FC]">
              Seu patrimônio acumulado ao final dos 36 meses
            </p>
            <span className="text-xs text-[#94A3B8]">Usando o carro nos apps o período todo</span>
          </div>
          <div className="space-y-3">
            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-[#94A3B8]">Só Aluguel ({planoAluguelSelecionado.nome})</span>
                <span className="font-bold text-[#F87171]">R$ 0 (carro devolvido)</span>
              </div>
              <div className="h-2.5 w-full rounded-full bg-white/10 overflow-hidden">
                <div className="h-full w-1.5 rounded-full bg-[#F87171]/60" />
              </div>
            </div>
            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="font-semibold text-white">Plano Assinatura 36 Meses (R$ 1.700/sem · 50/50)</span>
                <span className="font-extrabold text-[#34D399]">
                  +{formatarMoeda(valorPatrimonio)} em carro elétrico quitado
                </span>
              </div>
              <div className="h-2.5 w-full rounded-full bg-white/10 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#2389FF] via-[#00D4FF] to-[#34D399] transition-all duration-300"
                  style={{ width: `${pctBarraPatrimonio}%` }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* 3 pilares compactos + CTAs */}
        <div className="mt-5 grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="rounded-xl border border-[#38BDF8]/18 bg-[#060E1F]/70 p-3.5 flex items-start gap-2.5">
            <Zap className="w-4 h-4 text-[#00D4FF] shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <p className="text-xs font-bold text-white">R$ 1.700/sem · 36 meses</p>
              <p className="text-[11.5px] text-[#94A3B8] mt-0.5">Sem entrada de banco nem burocracia de financiamento.</p>
            </div>
          </div>
          <div className="rounded-xl border border-[#38BDF8]/18 bg-[#060E1F]/70 p-3.5 flex items-start gap-2.5">
            <Scale className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <p className="text-xs font-bold text-white">Todos os custos divididos 50/50</p>
              <p className="text-[11.5px] text-[#94A3B8] mt-0.5">Seguro, IPVA, revisões, pneus e manutenção rachados ao meio.</p>
            </div>
          </div>
          <div className="rounded-xl border border-emerald-400/22 bg-[#060E1F]/70 p-3.5 flex items-start gap-2.5">
            <KeyRound className="w-4 h-4 text-[#34D399] shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <p className="text-xs font-bold text-white">Primeiro patrimônio quitado</p>
              <p className="text-[11.5px] text-[#94A3B8] mt-0.5">Terminou os 36 meses? Carro no seu nome e R$ 0 de aluguel.</p>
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
            Simulação ilustrativa (ref. 6.000 km/mês no Leapmotor B03X). O valor de mercado do carro após 36 meses varia
            conforme tabela FIPE, quilometragem e estado de conservação. Energia elétrica (recarga) não incluída por ser
            igual nos dois caminhos.
          </p>
        </div>
      </div>
    </ScrollReveal>
  );
};

export default PatrimonioAssinaturaComparison;
