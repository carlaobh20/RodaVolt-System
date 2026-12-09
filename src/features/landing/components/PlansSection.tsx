import { Link } from 'react-router-dom';
import { Check, Zap } from 'lucide-react';
import { planos } from '../lib/carData';
import ScrollReveal from './ScrollReveal';

const PRECO_BASE_SEMANAL = planos[0]?.preco ?? 1700;

const PlansSection = () => (
  <section id="planos" className="rv-section-dark py-20 sm:py-24">
    <div className="pc-shell">
      <ScrollReveal>
        <div className="mb-10">
          <h2 className="text-3xl sm:text-4xl font-bold text-white">Escolha quanto tempo quer rodar</h2>
          <p className="text-[#94A3B8] text-[15.5px] mt-3 max-w-[56ch]">
            Todos os planos incluem seguro (conforme apólice), manutenção preventiva e acesso ao App Motorista RodaVolt.
          </p>
          <p className="text-[#64748B] text-xs mt-2">
            Valores e modalidades de referência — caução, franquia de km e pacotes definitivos são confirmados na contratação.
          </p>
        </div>
      </ScrollReveal>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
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

export default PlansSection;
