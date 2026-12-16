import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, Clock, Sparkles, Zap } from 'lucide-react';
import { PLANO_ASSINATURA, PRECO_BASE_ALUGUEL, planos, type Plano } from '../lib/carData';
import PatrimonioAssinaturaComparison from './PatrimonioAssinaturaComparison';
import ScrollReveal from './ScrollReveal';

function obterTagPlano(plano: Plano, isRecomendado: boolean): { texto: string; destaqueVerde: boolean } {
  if (plano.tipo === 'assinatura') {
    return { texto: 'Tire um 0 km · Fica seu em 36m · Custos 50/50', destaqueVerde: true };
  }
  const economiaSemanal = Math.max(0, PRECO_BASE_ALUGUEL - plano.preco);
  if (economiaSemanal > 0) {
    return {
      texto: `R$ ${economiaSemanal.toLocaleString('pt-BR')}/sem a menos${isRecomendado ? ' · Recomendado' : ''}`,
      destaqueVerde: true,
    };
  }
  return { texto: 'Aluguel tradicional · Seguro e revisão inclusos', destaqueVerde: false };
}

const PlansSection = () => {
  // No mobile, inicia no plano Assinatura 36m para dar visibilidade à modalidade com posse do carro
  const [selectedPlanId, setSelectedPlanId] = useState<number>(PLANO_ASSINATURA.id);
  const mobilePlan = planos.find((p) => p.id === selectedPlanId) ?? planos[0];
  const mobileIsAssinatura = mobilePlan.tipo === 'assinatura';
  const mobileIsHot = mobilePlan.id === 3 || mobileIsAssinatura;
  const mobileTag = obterTagPlano(mobilePlan, mobilePlan.id === 3);

  return (
    <section id="planos" className="rv-section-dark py-12 sm:py-20 lg:py-24">
      <div className="pc-shell">
        <ScrollReveal>
          <div className="mb-6 sm:mb-10">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#38BDF8]/35 bg-[#0A1E3D]/90 px-3 py-1 text-[11.5px] font-semibold text-[#7DD3FC] mb-3">
              <Clock className="w-3.5 h-3.5 text-[#00D4FF]" aria-hidden="true" />
              Fila de espera aberta · Leapmotor B03X (0 km em breve) e GAC AION UT Elite
            </span>
            <h2 className="text-[26px] sm:text-4xl font-bold text-white leading-tight">
              Escolha seu plano ou Assinatura 36 meses
            </h2>
            <p className="text-[#94A3B8] text-[14px] sm:text-[15.5px] mt-2 sm:mt-3 max-w-[66ch]">
              No aluguel tradicional (3, 6 e 12 meses), seguro e manutenção preventiva são 100% inclusos. Já na{' '}
              <strong className="text-white">Assinatura 36 meses (R$ 1.700/sem)</strong>, você pode{' '}
              <strong className="text-[#34D399]">tirar um carro elétrico 0 km</strong> com custos divididos 50/50 — e ao
              final dos 36 meses, esse carro 0 km é seu.
            </p>
            <p className="text-[#64748B] text-[11.5px] sm:text-xs mt-1.5">
              Valores de referência — caução, franquia de km e regras contratuais confirmados antes da assinatura.
            </p>
          </div>
        </ScrollReveal>

        {/* ===== MOBILE (< md): Abas limpas + 1 único card de preço focado ===== */}
        <div className="md:hidden">
          <div
            className="grid grid-cols-4 gap-1 p-1 rounded-2xl bg-[#081020] border border-[#94B8FF]/18 mb-4"
            role="tablist"
            aria-label="Selecione o plano RodaVolt"
          >
            {planos.map((p) => {
              const active = p.id === mobilePlan.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setSelectedPlanId(p.id)}
                  className={`py-2.5 px-1 rounded-xl text-[11.5px] font-bold transition-[background-color,color,box-shadow] duration-200 cursor-pointer text-center leading-tight ${
                    active
                      ? 'bg-[#2389FF] text-white shadow-[0_6px_18px_-4px_rgba(35,137,255,0.65)]'
                      : 'text-[#94A3B8] hover:text-white'
                  }`}
                >
                  {p.nomeCurtoMobile ?? p.nome}
                </button>
              );
            })}
          </div>

          <div className={`rv-plan-card ${mobileIsHot ? 'is-featured' : ''}`}>
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-[18px] font-bold text-white">{mobilePlan.nome}</h3>
              {mobileIsAssinatura ? (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-400/15 border border-emerald-400/40 text-[11px] font-semibold text-emerald-300">
                  <Sparkles className="w-3 h-3" /> 0 km seu
                </span>
              ) : mobilePlan.id === 3 ? (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#2389FF]/20 border border-[#38BDF8]/40 text-[11px] font-semibold text-[#7DD3FC]">
                  <Zap className="w-3 h-3 text-[#00D4FF]" /> Recomendado
                </span>
              ) : null}
            </div>

            <div className="rv-tabular text-[38px] font-bold text-white mt-3 leading-none">
              R$ {mobilePlan.preco.toLocaleString('pt-BR')}
              <span className="text-[14px] text-[#94A3B8] font-medium ml-1">/sem</span>
            </div>

            <div
              className={`mt-2.5 text-[12.5px] font-semibold ${
                mobileTag.destaqueVerde ? 'text-[#34D399]' : 'text-[#38BDF8]'
              }`}
            >
              {mobileTag.texto}
            </div>

            <ul className="mt-5 space-y-2.5 mb-6">
              {mobilePlan.beneficios.map((it) => (
                <li key={it} className="flex items-start gap-2.5 text-[13.5px] text-[#CBD5E1]">
                  <Check
                    className={`w-4 h-4 shrink-0 mt-0.5 ${mobileIsAssinatura ? 'text-[#34D399]' : mobileIsHot ? 'text-[#00D4FF]' : 'text-[#38BDF8]'}`}
                    strokeWidth={2.8}
                  />
                  <span>{it}</span>
                </li>
              ))}
            </ul>

            <Link to={`/quero-alugar?plano=${mobilePlan.slug}`} className="rv-btn-electric w-full">
              Entrar na fila · {mobilePlan.nome}
            </Link>
          </div>
        </div>

        {/* ===== DESKTOP / TABLET (>= md): 4 cards lado a lado ===== */}
        <div className="hidden md:grid md:grid-cols-2 lg:grid-cols-4 gap-5">
          {planos.map((p, i) => {
            const isAssinatura = p.tipo === 'assinatura';
            const isRecomendado = p.id === 3;
            const isHighlighted = isAssinatura || isRecomendado;
            const tag = obterTagPlano(p, isRecomendado);

            return (
              <ScrollReveal key={p.id} delayMs={i * 80}>
                <div className={`rv-plan-card h-full ${isHighlighted ? 'is-featured' : ''}`}>
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-[19px] font-bold text-white">{p.nome}</h3>
                    {isAssinatura ? (
                      <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/40 bg-emerald-400/15 px-2.5 py-0.5 text-[10.5px] font-bold uppercase tracking-wide text-emerald-300">
                        <Sparkles className="w-3 h-3" aria-hidden="true" />
                        0 km seu
                      </span>
                    ) : isRecomendado ? (
                      <Zap className="w-4 h-4 text-[#00D4FF]" aria-hidden="true" />
                    ) : null}
                  </div>

                  <div className="rv-tabular text-[34px] font-bold text-white mt-3 leading-none">
                    R$ {p.preco.toLocaleString('pt-BR')}
                    <span className="text-[13.5px] text-[#94A3B8] font-medium ml-1">/sem</span>
                  </div>

                  <div
                    className={`mt-3 text-[12.5px] font-semibold ${
                      tag.destaqueVerde ? 'text-[#34D399]' : 'text-[#38BDF8]'
                    }`}
                  >
                    {tag.texto}
                  </div>

                  <ul className="mt-6 space-y-3 mb-7">
                    {p.beneficios.map((it) => (
                      <li key={it} className="flex items-start gap-2.5 text-[13.5px] text-[#CBD5E1]">
                        <Check
                          className={`w-4 h-4 shrink-0 mt-0.5 ${isAssinatura ? 'text-[#34D399]' : isRecomendado ? 'text-[#00D4FF]' : 'text-[#38BDF8]'}`}
                          strokeWidth={2.8}
                        />
                        <span>{it}</span>
                      </li>
                    ))}
                  </ul>

                  <Link
                    to={`/quero-alugar?plano=${p.slug}`}
                    className={`mt-auto ${isHighlighted ? 'rv-btn-electric w-full' : 'rv-btn-glass w-full'}`}
                  >
                    Entrar na fila
                    <span className="sr-only"> do plano {p.nome}</span>
                  </Link>
                </div>
              </ScrollReveal>
            );
          })}
        </div>

        {/* ===== COMPARATIVO INTERATIVO: SÓ ALUGAR VS. CONSTRUIR PATRIMÔNIO EM 36 MESES ===== */}
        <PatrimonioAssinaturaComparison />
      </div>
    </section>
  );
};

export default PlansSection;
