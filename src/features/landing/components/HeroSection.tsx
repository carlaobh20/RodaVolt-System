import { Gauge, Volume2, Zap, ArrowRight, BarChart3, Clock } from 'lucide-react';
import { MENOR_PRECO_SEMANAL, PLANO_ASSINATURA } from '../lib/carData';
import ElectricHeroCanvas from './ElectricHeroCanvas';
import HeroMascotStage from './HeroMascotStage';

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
    <section id="home" className="pc-hero relative flex items-center overflow-hidden">
      {/* Living electric particles & branching plasma arcs (mobile + desktop) */}
      <ElectricHeroCanvas />

      {/* Desktop Hero Vehicle + Animated Mascot Stage (locked 16:9 — zero car distortion) */}
      <div className="pc-hero-image hidden lg:block">
        <HeroMascotStage variant="desktop" />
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
            'linear-gradient(90deg, #040812 14%, rgba(4, 8, 18, 0.78) 29%, rgba(4, 8, 18, 0.14) 44%, transparent 58%)',
        }}
      />

      {/* ===== MOBILE LAYOUT (< lg): Raio + Apresentação + Palco 16:9 fixo com animação do mascote + Preço ===== */}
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
          <span className="mb-3 inline-flex items-center gap-1.5 rounded-full border border-[#38BDF8]/35 bg-[#0A1E3D]/90 px-3 py-1 text-[11px] font-semibold text-[#7DD3FC]">
            <Clock className="h-3 w-3 text-[#00D4FF]" aria-hidden="true" />
            Fila de espera aberta · B03X em breve · AION UT
          </span>
          <h1 className="text-white text-[34px] sm:text-[42px] font-bold leading-[1.04] tracking-[-0.035em] mx-auto max-w-[14ch]">
            Dirija o <span className="rv-text-electric">futuro</span>, sem comprar carro.
          </h1>
          <p className="text-[14.5px] text-[#B8C9E0] mt-3 leading-relaxed mx-auto max-w-[36ch]">
            Você pode tirar um <strong className="text-white">carro elétrico 0 km</strong> — e na Assinatura 36 meses
            esse carro 0 km pode ser seu. Fila aberta para B03X (em breve) e AION UT.
          </p>
        </div>

        {/* Palco 16:9 fixo do Leapmotor B03X + entrada animada do mascote (0% distorção) */}
        <div className="relative -mx-5 mt-3 overflow-hidden">
          <div
            className="absolute inset-x-[12%] top-[10%] bottom-[16%] rounded-full blur-2xl pointer-events-none"
            style={{
              background:
                'radial-gradient(ellipse at center, rgba(0, 212, 255, 0.24) 0%, rgba(35, 137, 255, 0.12) 52%, transparent 76%)',
            }}
          />
          <HeroMascotStage
            variant="mobile"
            className="relative z-[1] [mask-image:linear-gradient(180deg,transparent_0%,#000_8%,#000_92%,transparent_100%)] [-webkit-mask-image:linear-gradient(180deg,transparent_0%,#000_8%,#000_92%,transparent_100%)]"
          />
        </div>

        {/* Barra de valor direto + ação principal */}
        <div className="relative z-10 -mt-3 flex items-center justify-between gap-3 rounded-2xl bg-[#091429]/90 border border-[#38BDF8]/30 px-4 py-3.5 shadow-[0_18px_40px_-14px_rgba(0,0,0,0.75)] backdrop-blur-md">
          <div>
            <span className="block text-[11.5px] text-[#94A3B8] font-medium">Aluguel a partir de</span>
            <span className="rv-tabular text-[24px] font-bold text-white leading-none">
              R$ {MENOR_PRECO_SEMANAL.toLocaleString('pt-BR')}
              <span className="text-[12.5px] text-[#7DD3FC] font-semibold">/sem</span>
            </span>
            <span className="mt-1 block text-[11px] font-semibold text-[#34D399]">
              Assinatura 36m: R$ {PLANO_ASSINATURA.preco.toLocaleString('pt-BR')}/sem · Carro 0 km seu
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
          <span className="mb-4 inline-flex items-center gap-2 rounded-full border border-[#38BDF8]/35 bg-[#0A1E3D]/90 px-3.5 py-1.5 text-[12.5px] font-semibold text-[#7DD3FC] shadow-[0_0_24px_-8px_rgba(0,212,255,0.5)]">
            <Clock className="h-3.5 w-3.5 text-[#00D4FF]" aria-hidden="true" />
            Fila de espera aberta · Leapmotor B03X (em breve) e GAC AION UT Elite
          </span>

          <h1 className="text-white">
            Dirija o <span className="rv-text-electric">futuro</span>,
            <br />
            sem comprar carro.
          </h1>

          <p className="text-[16.5px] sm:text-[18px] text-[#B8C9E0] mt-6 max-w-[46ch] leading-relaxed">
            Você pode tirar um <strong className="text-white">carro elétrico 0 km</strong> e, na{' '}
            <strong className="text-[#34D399]">Assinatura 36 meses</strong>, esse carro 0 km pode ser seu — ou escolher
            nossos planos de aluguel semanal. Fila aberta para Leapmotor B03X (em breve) e GAC AION UT Elite.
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
              Ver planos e fila de espera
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
              <span className="block text-[12px] text-[#94A3B8] font-medium">Aluguel de ref. a partir de</span>
              <span className="rv-tabular text-2xl sm:text-3xl font-bold text-white leading-tight">
                R$ {MENOR_PRECO_SEMANAL.toLocaleString('pt-BR')}
                <span className="text-sm text-[#7DD3FC] font-semibold">/sem</span>
              </span>
              <span className="mt-0.5 block text-[12px] font-semibold text-[#34D399]">
                Assinatura 36m: R$ {PLANO_ASSINATURA.preco.toLocaleString('pt-BR')}/sem · Tire um 0 km e fique com ele
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default HeroSection;
