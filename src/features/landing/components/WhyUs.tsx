import { Zap, CreditCard, Wrench, Star } from 'lucide-react';
import ScrollReveal from './ScrollReveal';

const items = [
  { icon: Zap, t: 'Frota 100% elétrica', d: 'Sem gasolina, sem barulho e com energia muito mais barata por km.' },
  { icon: CreditCard, t: 'Zero capital travado', d: 'Sem financiamento bancário e sem R$ 140 mil imobilizados no veículo.' },
  { icon: Wrench, t: 'Manutenção inclusa', d: 'Revisões, pneus e desgaste natural cobertos pela nossa estrutura.' },
  { icon: Star, t: 'Experiência premium', d: 'Suporte próximo e transparente do cadastro à devolução.' },
];

const WhyUs = () => (
  <section id="porque" className="rv-section-elevated py-20 sm:py-24">
    <div className="pc-shell">
      <ScrollReveal>
        <h2 className="text-3xl sm:text-4xl font-bold text-white">Você roda. O resto é com a gente.</h2>
      </ScrollReveal>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 mt-10">
        {items.map((it, i) => {
          const Icon = it.icon;
          return (
            <ScrollReveal key={it.t} delayMs={i * 70}>
              <div className="rv-card-electric p-6 h-full">
                <div className="rv-icon-box mb-4">
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="font-bold text-[17px] text-white">{it.t}</h3>
                <p className="text-[#94A3B8] text-[14px] leading-relaxed mt-2">{it.d}</p>
              </div>
            </ScrollReveal>
          );
        })}
      </div>
    </div>
  </section>
);

export default WhyUs;
