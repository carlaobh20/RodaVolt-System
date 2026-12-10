import { Gauge, Volume2, Zap, ArrowRight, BarChart3 } from 'lucide-react';
import b03xHero from '../assets/b03x-hero.jpg';
import { MENOR_PRECO_SEMANAL } from '../lib/carData';
import ElectricHeroCanvas from './ElectricHeroCanvas';

const HeroSection = () => {
  const scrollTo = (id: string) => {
    const el = document.querySelector(id);
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  const highlights = [
    { icon: Gauge, label: 'Até 382 km (WLTP)' },
    { icon: Volume2, label: 'Condução silenciosa' },
    { icon: Zap, label: '100% elétrico' },
  ];

  return (
    <section id="home" className="pc-hero relative lg:min-h-screen flex items-center overflow-hidden">
      {/* Living electric particles & subtle branching plasma arcs (desktop) */}
      <div className="hidden lg:block">
        <ElectricHeroCanvas />
      </div>

      {/* Desktop Hero Vehicle Backdrop */}
      <div className="pc-hero-image hidden lg:block absolute inset-y-0 right-0 w-[66%] z-0">
        <img
          src={b03xHero}
          alt="Leapmotor B03X branco - SUV elétrico RodaVolt"
          className="w-full h-full object-cover object-[46%_54%] [mask-image:linear-gradient(90deg,transparent,#000_20%)] [-webkit-mask-image:linear-gradient(90deg,transparent,#000_20%)]"
          loading="eager"
        />
      </div>

      {/* Desktop Studio Electric Rim Light & Contrast Scrim */}
      <div
        className="hidden lg:block absolute right-[8%] top-[10%] w-[520px] h-[420px] z-[1] blur-2xl pointer-events-none"
        style={{
          background:
            'radial-gradient(circle, rgba(0, 212, 255, 0.20) 0%, rgba(35, 137, 255, 0.14) 45%, transparent 72%)',
        }}
      />
      <div
        className="hidden lg:block absolute inset-0 z-[2] pointer-events-none"
        style={{
          background:
            'linear-gradient(90deg, #040812 18%, rgba(4, 8, 18, 0.80) 42%, rgba(4, 8, 18, 0.14) 64%, rgba(4, 8, 18, 0.04) 100%)',
        }}
      />

      {/* ===== MOBILE LAYOUT (< lg): Foto limpa do carro + Valor + CTA, zero poluição ===== */}
      <div className="pc-shell relative z-10 w-full pt-[74px] pb-6 lg:hidden">
        <div className="relative rounded-2xl overflow-hidden border border-[#38BDF8]/25 bg-[#060D1E] shadow-[0_20px_50px_-20px_rgba(35,137,255,0.45)]">
          <img
            src={b03xHero}
            alt="Leapmotor B03X branco - SUV elétrico RodaVolt"
            className="w-full aspect-[16/10] object-cover object-center block"
            loading="eager"
          />
          <div className="absolute top-3 left-3 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#040812]/80 border border-[#38BDF8]/35 backdrop-blur-md text-[11px] font-semibold text-[#E0F2FE]">
            <Zap className="w-3 h-3 text-[#00D4FF]" />
            Leapmotor B03X · AION UT
          </div>
        </div>

        <div className="mt-5">
          <h1 className="text-white text-[30px] sm:text-[38px] font-bold leading-[1.08] tracking-[-0.03em]">
            Dirija o <span className="rv-text-electric">futuro</span>, sem comprar carro.
          </h1>
          <p className="text-[14.5px] text-[#B8C9E0] mt-2.5 leading-relaxed">
            Carros 100% elétricos com seguro e manutenção inclusos para Uber, 99 e InDrive.
          </p>

          {/* Valor direto em destaque */}
          <div className="mt-4 flex items-center justify-between gap-3 rounded-2xl bg-[#0B162C]/95 border border-[#38BDF8]/30 px-4 py-3.5">
            <div>
              <span className="block text-[11.5px] text-[#94A3B8] font-medium">A partir de</span>
              <span className="rv-tabular text-[26px] font-bold text-white leading-none">
                R$ {MENOR_PRECO_SEMANAL.toLocaleString('pt-BR')}
                <span className="text-[13px] text-[#7DD3FC] font-semibold">/sem</span>
              </span>
            </div>
            <button
              type="button"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#2389FF] to-[#00C2FF] text-white text-[13.5px] font-bold shadow-[0_8px_22px_-6px_rgba(0,194,255,0.65)] shrink-0 cursor-pointer"
              onClick={() => scrollTo('#planos')}
            >
              Ver planos
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="mt-3 flex items-center justify-center gap-5 text-[13px] font-semibold">
            <button
              type="button"
              onClick={() => scrollTo('#veiculo')}
              className="text-[#7DD3FC] hover:text-white transition-colors cursor-pointer"
            >
              Ver os 2 carros
            </button>
            <span className="text-[#334155]">•</span>
            <button
              type="button"
              onClick={() => scrollTo('#comparador')}
              className="inline-flex items-center gap-1.5 text-[#CBD5E1] hover:text-white transition-colors cursor-pointer"
            >
              <BarChart3 className="w-3.5 h-3.5 text-[#38BDF8]" />
              Simular economia
            </button>
          </div>
        </div>
      </div>

      {/* ===== DESKTOP LAYOUT (>= lg): Cinematográfico original preservado ===== */}
      <div className="pc-shell relative z-10 hidden lg:block">
        <div className="pc-hero-copy">
          <h1 className="text-white">
            Dirija o <span className="rv-text-electric">futuro</span>,
            <br />
            sem comprar carro.
          </h1>

          <p className="text-[16.5px] sm:text-[18px] text-[#B8C9E0] mt-6 max-w-[46ch] leading-relaxed">
            Leapmotor B03X e GAC AION UT Elite revisados e segurados para rodar no Uber, 99 e InDrive sem
            financiamento, manutenção preventiva ou capital travado.
          </p>

          <div className="flex flex-wrap gap-7 mt-8">
            {highlights.map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.label} className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-[#0F203D]/90 border border-[#38BDF8]/30 flex items-center justify-center text-[#38BDF8] shadow-[0_0_18px_-6px_rgba(0,212,255,0.55)]">
                    <Icon className="w-4 h-4" />
                  </div>
                  <span className="text-[13.5px] font-medium text-[#DBEAFE]">{item.label}</span>
                </div>
              );
            })}
          </div>

          <div className="flex flex-col sm:flex-row gap-3.5 mt-10">
            <button type="button" className="rv-btn-electric group" onClick={() => scrollTo('#planos')}>
              Ver planos de aluguel
              <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1" />
            </button>
            <button type="button" className="rv-btn-glass" onClick={() => scrollTo('#comparador')}>
              <BarChart3 className="w-4 h-4 text-[#38BDF8]" />
              Simular minha economia
            </button>
          </div>

          <div className="rv-hero-price-card">
            <div className="w-10 h-10 rounded-xl bg-[#2389FF]/15 border border-[#38BDF8]/30 flex items-center justify-center text-[#00D4FF] shrink-0">
              <Zap className="w-5 h-5" />
            </div>
            <div>
              <span className="block text-[12px] text-[#94A3B8] font-medium">Planos de ref. a partir de</span>
              <span className="rv-tabular text-2xl sm:text-3xl font-bold text-white leading-tight">
                R$ {MENOR_PRECO_SEMANAL.toLocaleString('pt-BR')}
                <span className="text-sm text-[#7DD3FC] font-semibold">/sem</span>
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default HeroSection;
