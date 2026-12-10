import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, Zap } from 'lucide-react';
import { planos } from '../lib/carData';
import ScrollReveal from './ScrollReveal';

const PRECO_BASE_SEMANAL = planos[0]?.preco ?? 1700;

const PlansSection = () => {
  // No mobile, inicia no plano recomendado (6 Meses) para mostrar 1 único card limpo em vez de 4 empilhados
  const [selectedPlanId, setSelectedPlanId] = useState<number>(planos[2]?.id ?? planos[0].id);
  const mobilePlan = planos.find((p) => p.id === selectedPlanId) ?? planos[0];
  const mobileIsHot = mobilePlan.id === 3;
  const mobileEconomia = Math.max(0, PRECO_BASE_SEMANAL - mobilePlan.preco);
  const mobileTag =
    mobilePlan.id === 1
      ? 'Carro 0 km · 18 meses'
      : mobileEconomia > 0
        ? `R$ ${mobileEconomia.toLocaleString('pt-BR')}/sem a menos${mobileIsHot ? ' · Recomendado' : ''}`
        : mobilePlan.destaque ?? 'Plano de referência';

  return (
    <section id="planos" className="rv-section-dark py-12 sm:py-20 lg:py-24">
      <div className="pc-shell">
        <ScrollReveal>
          <div className="mb-6 sm:mb-10">
            <h2 className="text-[26px] sm:text-4xl font-bold text-white leading-tight">
              Escolha seu plano semanal
            </h2>
            <p className="text-[#94A3B8] text-[14px] sm:text-[15.5px] mt-2 sm:mt-3 max-w-[56ch]">
              Seguro, manutenção preventiva e App Motorista inclusos em todos os planos.
            </p>
            <p className="text-[#64748B] text-[11.5px] sm:text-xs mt-1.5">
              Valores de referência — caução, franquia de km e pacote final confirmados na contratação.
            </p>
          </div>
        </ScrollReveal>

        {/* ===== MOBILE (< md): Abas limpas + 1 único card de preço focado ===== */}
        <div className="md:hidden">
          <div
            className="grid grid-cols-4 gap-1 p-1 rounded-2xl bg-[#081020] border border-[#94B8FF]/18 mb-4"
            role="tablist"
            aria-label="Selecione o prazo do plano"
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
                  className={`py-2.5 px-1.5 rounded-xl text-[12px] font-bold transition-[background-color,color,box-shadow] duration-200 cursor-pointer text-center ${
                    active
                      ? 'bg-[#2389FF] text-white shadow-[0_6px_18px_-4px_rgba(35,137,255,0.65)]'
                      : 'text-[#94A3B8] hover:text-white'
                  }`}
                >
                  {p.nome}
                </button>
              );
            })}
          </div>

          <div className={`rv-plan-card ${mobileIsHot ? 'is-featured' : ''}`}>
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-[18px] font-bold text-white">{mobilePlan.nome}</h3>
              {mobileIsHot && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#2389FF]/20 border border-[#38BDF8]/40 text-[11px] font-semibold text-[#7DD3FC]">
                  <Zap className="w-3 h-3 text-[#00D4FF]" /> Recomendado
                </span>
              )}
            </div>

            <div className="rv-tabular text-[38px] font-bold text-white mt-3 leading-none">
              R$ {mobilePlan.preco.toLocaleString('pt-BR')}
              <span className="text-[14px] text-[#94A3B8] font-medium ml-1">/sem</span>
            </div>

            <div
              className={`mt-2.5 text-[12.5px] font-semibold ${
                mobileEconomia > 0 ? 'text-[#34D399]' : 'text-[#38BDF8]'
              }`}
            >
              {mobileTag}
            </div>

            <ul className="mt-5 space-y-2.5 mb-6">
              {mobilePlan.beneficios.map((it) => (
                <li key={it} className="flex items-start gap-2.5 text-[13.5px] text-[#CBD5E1]">
                  <Check
                    className={`w-4 h-4 shrink-0 mt-0.5 ${mobileIsHot ? 'text-[#00D4FF]' : 'text-[#38BDF8]'}`}
                    strokeWidth={2.8}
                  />
                  <span>{it}</span>
                </li>
              ))}
            </ul>

            <Link to="/quero-alugar" className="rv-btn-electric w-full">
              Quero este plano
              <span className="sr-only"> {mobilePlan.nome}</span>
            </Link>
          </div>
        </div>

        {/* ===== DESKTOP / TABLET (>= md): 4 cards lado a lado ===== */}
        <div className="hidden md:grid md:grid-cols-2 lg:grid-cols-4 gap-5">
          {planos.map((p, i) => {
            const isHot = p.id === 3;
            const economiaSemanal = Math.max(0, PRECO_BASE_SEMANAL - p.preco);
            const tag =
              p.id === 1
                ? 'Carro 0 km · 18 meses'
                : economiaSemanal > 0
                  ? `R$ ${economiaSemanal.toLocaleString('pt-BR')}/sem a menos${isHot ? ' · Recomendado' : ''}`
                  : p.destaque ?? 'Plano de referência';

            return (
              <ScrollReveal key={p.id} delayMs={i * 80}>
                <div className={`rv-plan-card h-full ${isHot ? 'is-featured' : ''}`}>
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-[19px] font-bold text-white">{p.nome}</h3>
                    {isHot && <Zap className="w-4 h-4 text-[#00D4FF]" aria-hidden="true" />}
                  </div>

                  <div className="rv-tabular text-[34px] font-bold text-white mt-3 leading-none">
                    R$ {p.preco.toLocaleString('pt-BR')}
                    <span className="text-[13.5px] text-[#94A3B8] font-medium ml-1">/sem</span>
                  </div>

                  <div
                    className={`mt-3 text-[12.5px] font-semibold ${
                      economiaSemanal > 0 ? 'text-[#34D399]' : 'text-[#38BDF8]'
                    }`}
                  >
                    {tag}
                  </div>

                  <ul className="mt-6 space-y-3 mb-7">
                    {p.beneficios.map((it) => (
                      <li key={it} className="flex items-start gap-2.5 text-[13.5px] text-[#CBD5E1]">
                        <Check
                          className={`w-4 h-4 shrink-0 mt-0.5 ${isHot ? 'text-[#00D4FF]' : 'text-[#38BDF8]'}`}
                          strokeWidth={2.8}
                        />
                        <span>{it}</span>
                      </li>
                    ))}
                  </ul>

                  <Link
                    to="/quero-alugar"
                    className={`mt-auto ${isHot ? 'rv-btn-electric w-full' : 'rv-btn-glass w-full'}`}
                  >
                    Escolher
                    <span className="sr-only"> plano {p.nome}</span>
                  </Link>
                </div>
              </ScrollReveal>
            );
          })}
        </div>
      </div>
    </section>
  );
};

export default PlansSection;
