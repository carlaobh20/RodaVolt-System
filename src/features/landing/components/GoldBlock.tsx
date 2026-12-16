import { ArrowRight } from 'lucide-react';
import { PLANO_ASSINATURA, PRECO_BASE_ALUGUEL, planos } from '../lib/carData';
import ScrollReveal from './ScrollReveal';

const offs: { label: string; value: string; destaque?: boolean }[] = [
  ...planos
    .filter((p) => p.tipo === 'aluguel' && p.preco < PRECO_BASE_ALUGUEL)
    .map((p) => ({
      label: `Aluguel ${p.meses} meses`,
      value: `−R$ ${(PRECO_BASE_ALUGUEL - p.preco).toLocaleString('pt-BR')}/sem`,
    })),
  {
    label: `Assinatura ${PLANO_ASSINATURA.meses} meses`,
    value: `R$ ${PLANO_ASSINATURA.preco.toLocaleString('pt-BR')}/sem · 0 km seu`,
    destaque: true,
  },
];

const GoldBlock = () => {
  const go = (id: string) => document.querySelector(id)?.scrollIntoView({ behavior: 'smooth' });

  return (
    <section className="hidden md:block rv-section-dark py-12 sm:py-16">
      <div className="pc-shell">
        <ScrollReveal>
          <div
            className="rounded-[26px] p-8 sm:p-12 border border-[#38BDF8]/30 grid grid-cols-1 lg:grid-cols-[1fr_auto] gap-8 items-center shadow-[0_24px_60px_-24px_rgba(35,137,255,0.35)]"
            style={{
              background:
                'radial-gradient(640px 340px at 74% 30%, rgba(0, 212, 255, 0.22), transparent 62%), linear-gradient(135deg, rgba(35, 137, 255, 0.14), rgba(8, 16, 34, 0.92))',
            }}
          >
            <div>
              <h3 className="text-3xl sm:text-4xl font-bold text-white max-w-md leading-tight">
                Aluguel com desconto ou tire um 0 km para ser seu.
              </h3>
              <p className="text-[#B8C9E0] mt-3.5 max-w-md text-[15px] leading-relaxed">
                No aluguel tradicional, quanto maior o prazo menor a semanal. Já na Assinatura 36 meses (R$ 1.700/sem),
                você pode tirar um carro elétrico 0 km, dividir os custos 50/50 e ficar com ele no final.
              </p>
              <button type="button" onClick={() => go('#planos')} className="rv-btn-electric mt-7">
                Ver planos e fila de espera
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>

            <div className="flex flex-col gap-3">
              {offs.map(({ label, value, destaque }) => (
                <div
                  key={label}
                  className={`rounded-2xl px-6 py-4 min-w-[260px] flex items-center justify-between gap-6 ${
                    destaque
                      ? 'bg-emerald-500/12 border border-emerald-400/40'
                      : 'bg-[#060E1F]/80 border border-[#38BDF8]/22'
                  }`}
                >
                  <span className="text-[13px] text-[#CBD5E1]">{label}</span>
                  <span
                    className={`rv-tabular text-[18px] font-bold ${
                      destaque ? 'text-[#34D399]' : 'text-[#38BDF8]'
                    }`}
                  >
                    {value}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </ScrollReveal>
      </div>
    </section>
  );
};

export default GoldBlock;
