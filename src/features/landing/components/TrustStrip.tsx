import { Shield, Clock, Wallet, RefreshCw } from 'lucide-react';
import ScrollReveal from './ScrollReveal';

const items = [
  { icon: Shield, t: 'Seguro completo', d: 'Proteção total durante toda a locação' },
  { icon: Clock, t: 'Assistência 24h', d: 'Suporte rápido a qualquer hora' },
  { icon: Wallet, t: 'Sem taxas ocultas', d: 'Transparência do contrato ao pagamento' },
  { icon: RefreshCw, t: 'Cancelamento fácil', d: 'Flexibilidade para trocar de plano' },
];

const TrustStrip = () => (
  <section className="rv-section-elevated border-t border-[#94B8FF]/10">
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
