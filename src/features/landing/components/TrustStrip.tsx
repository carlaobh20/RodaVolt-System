import { Shield, Clock, Wallet, RefreshCw } from 'lucide-react';
import ScrollReveal from './ScrollReveal';

const items = [
  { icon: Shield, t: 'Seguro e proteção', d: '100% incluso no aluguel ou dividido 50/50 na Assinatura 36 meses' },
  { icon: Clock, t: 'Fila transparente', d: 'Prioridade para carro 0 km (B03X em breve) e AION UT Elite' },
  { icon: Wallet, t: 'Regras no papel', d: 'Semanal, caução, franquia e divisão 50/50 claros antes de assinar' },
  { icon: RefreshCw, t: 'Aluguel ou Assinatura', d: 'Aluguel de 3 a 12 meses ou Assinatura 36 meses para ficar com o carro' },
];

const TrustStrip = () => (
  <section className="hidden md:block rv-section-elevated border-t border-[#94B8FF]/10">
    <div className="pc-shell grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 py-10">
      {items.map((it, i) => {
        const Icon = it.icon;
        return (
          <ScrollReveal key={it.t} delayMs={i * 60}>
            <div className="flex items-start gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-[#2389FF]/12 border border-[#38BDF8]/25 text-[#38BDF8] flex items-center justify-center shrink-0">
                <Icon className="w-4 h-4" />
              </div>
              <div>
                <div className="font-bold text-[15px] text-white">{it.t}</div>
                <div className="text-[#94A3B8] text-[13.5px] mt-0.5 leading-snug">{it.d}</div>
              </div>
            </div>
          </ScrollReveal>
        );
      })}
    </div>
  </section>
);

export default TrustStrip;
