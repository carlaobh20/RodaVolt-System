import { ArrowRight } from 'lucide-react';
import { planos } from '../lib/carData';
import ScrollReveal from './ScrollReveal';

const PRECO_BASE = planos[0]?.preco ?? 1700;
const offs: [string, string][] = planos
  .filter((p) => p.id !== 1)
  .map((p) => [`${p.meses} meses`, `−R$ ${(PRECO_BASE - p.preco).toLocaleString('pt-BR')}/sem`]);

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
                Quanto mais tempo, menos você paga.
              </h3>
              <p className="text-[#B8C9E0] mt-3.5 max-w-md text-[15px] leading-relaxed">
                Descontos progressivos para quem roda com previsibilidade. Do trimestral ao anual, o valor semanal cai e
                os bônus de recarga aumentam.
              </p>
              <button type="button" onClick={() => go('#planos')} className="rv-btn-electric mt-7">
                Ver planos
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>

            <div className="flex flex-col gap-3">
              {offs.map(([label, value]) => (
                <div
                  key={label}
                  className="bg-[#060E1F]/80 border border-[#38BDF8]/22 rounded-2xl px-6 py-4 min-w-[220px] flex items-center justify-between gap-6"
                >
                  <span className="text-[13px] text-[#CBD5E1]">{label}</span>
                  <span className="rv-tabular text-[20px] font-bold text-[#38BDF8]">{value}</span>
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
