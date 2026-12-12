import { Gauge, Volume2, Zap, ArrowRight, BarChart3 } from 'lucide-react';
import b03xHeroMascote from '../assets/b03x-hero-mascote.jpg';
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
      {/* Living electric particles & branching plasma arcs (mobile + desktop) */}
      <ElectricHeroCanvas />

      {/* Desktop Hero Vehicle Backdrop */}
      <div className="pc-hero-image hidden lg:block absolute inset-y-0 right-0 w-[68%] z-0">
        <img
          src={b03xHeroMascote}
          alt="Avatar RodaVolt segurando o conector de recarga ao lado do Leapmotor B03X branco com compartimento aberto"
          className="w-full h-full object-cover object-[52%_48%] [mask-image:linear-gradient(90deg,transparent,#000_18%)] [-webkit-mask-image:linear-gradient(90deg,transparent,#000_18%)]"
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
            'linear-gradient(90deg, #040812 16%, rgba(4, 8, 18, 0.78) 34%, rgba(4, 8, 18, 0.16) 52%, rgba(4, 8, 18, 0.02) 72%, transparent 100%)',
        }}
      />

      {/* ===== MOBILE LAYOUT (< lg): Raio + Apresentação + Palco integrado full-bleed do carro + Preço ===== */}
      <div className="pc-shell relative z-10 w-full pt-[82px] pb-7 lg:hidden">
        {/* Raio central elétrico + filamentos de energia */}
        <div className="flex items-center justify-center gap-3 mb-4" aria-hidden="true">
          <span className="h-px flex-1 max-w-[92px] bg-gradient-to-r from-transparent via-[#2389FF]/60 to-[#00D4FF]" />
          <span className="rv-mobile-bolt-crest flex items-center justify-center w-11 h-11 rounded-full bg-gradient-to-b from-[#0E2448] to-[#071226] border border-[#38BDF8]/45 shadow-[0_0_28px_-4px_rgba(0,212,255,0.65)]">
            <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none">
              <defs>
                <linearGradient id="rvHeroBoltGrad" x1="4" y1="2" x2="20" y2="22" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#E0F7FF" />
                  <stop offset="45%" stopColor="#00D4FF" />
                  <stop offset="100%" stopColor="#2389FF" />
                </linearGradient>
              </defs>
              <path
                d="M13.6 2L4.8 13.1h6.1L9.9 22l9.3-11.5h-6.1L13.6 2Z"
                fill="url(#rvHeroBoltGrad)"
              />
            </svg>
          </span>
          <span className="h-px flex-1 max-w-[92px] bg-gradient-to-l from-transparent via-[#2389FF]/60 to-[#00D4FF]" />
        </div>

        {/* Apresentação principal */}
        <div className="text-center">
          <h1 className="text-white text-[34px] sm:text-[42px] font-bold leading-[1.04] tracking-[-0.035em] mx-auto max-w-[14ch]">
            Dirija o <span className="rv-text-electric">futuro</span>, sem comprar carro.
          </h1>
          <p className="text-[14.5px] text-[#B8C9E0] mt-3 leading-relaxed mx-auto max-w-[36ch]">
            Aluguel de carros 100% elétricos para rodar no Uber, 99 e InDrive com seguro, manutenção e app inclusos.
          </p>
        </div>

        {/* Palco integrado full-bleed do Leapmotor B03X fundido no fundo elétrico (sem card/moldura) */}
        <div className="relative -mx-5 mt-3 overflow-hidden">
          <div
            className="absolute inset-x-[12%] top-[10%] bottom-[16%] rounded-full blur-2xl pointer-events-none"
            style={{
              background:
                'radial-gradient(ellipse at center, rgba(0, 212, 255, 0.24) 0%, rgba(35, 137, 255, 0.12) 52%, transparent 76%)',
            }}
          />
          <img
            src={b03xHeroMascote}
            alt="Avatar RodaVolt segurando o conector de recarga ao lado do Leapmotor B03X branco com compartimento aberto"
            className="relative z-[1] w-full aspect-[16/10] object-cover object-[54%_46%] block"
            style={{
              maskImage: 'linear-gradient(180deg, transparent 0%, #000 10%, #000 86%, transparent 100%)',
              WebkitMaskImage: 'linear-gradient(180deg, transparent 0%, #000 10%, #000 86%, transparent 100%)',
            }}
            loading="eager"
          />
        </div>

        {/* Barra de valor direto + ação principal */}
        <div className="relative z-10 -mt-3 flex items-center justify-between gap-3 rounded-2xl bg-[#091429]/90 border border-[#38BDF8]/30 px-4 py-3.5 shadow-[0_18px_40px_-14px_rgba(0,0,0,0.75)] backdrop-blur-md">
          <div>
            <span className="block text-[12px] text-[#94A3B8] font-medium">Planos a partir de</span>
            <span className="rv-tabular text-[26px] font-bold text-white leading-none">
              R$ {MENOR_PRECO_SEMANAL.toLocaleString('pt-BR')}
              <span className="text-[13px] text-[#7DD3FC] font-semibold">/sem</span>
            </span>
          </div>
          <button
            type="button"
            className="inline-flex items-center gap-1.5 px-4 py-3 rounded-xl bg-gradient-to-r from-[#2389FF] to-[#00C2FF] text-white text-[13.5px] font-bold shadow-[0_8px_24px_-6px_rgba(0,194,255,0.65)] shrink-0 cursor-pointer transition-transform duration-200 active:scale-[0.98]"
            onClick={() => scrollTo('#planos')}
          >
            Ver planos
            <ArrowRight className="w-4 h-4" />
          </button>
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
