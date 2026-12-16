import { Zap, CreditCard, Wrench, Star } from 'lucide-react';
import ScrollReveal from './ScrollReveal';

const items = [
  { icon: Zap, t: 'Frota 100% elétrica', d: 'Sem gasolina, sem barulho e com energia muito mais barata por km.' },
  { icon: CreditCard, t: 'Zero capital travado', d: 'Sem financiamento bancário e sem R$ 140 mil imobilizados no veículo.' },
  { icon: Wrench, t: 'Suporte e manutenção', d: 'Revisões e seguro 100% inclusos no aluguel tradicional ou divididos 50/50 na Assinatura 36 meses.' },
  { icon: Star, t: 'Experiência premium', d: 'Suporte próximo e transparente do cadastro à devolução.' },
];

const WhyUs = () => (
  <section id="porque" className="rv-section-elevated py-12 sm:py-20 lg:py-24">
    <div className="pc-shell">
      <ScrollReveal>
        <h2 className="text-[26px] sm:text-4xl font-bold text-white">Você roda. O resto é com a gente.</h2>
      </ScrollReveal>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5 mt-6 sm:mt-10">
        {items.map((it, i) => {
          const Icon = it.icon;
          return (
            <ScrollReveal key={it.t} delayMs={i * 70}>
              <div className="rv-card-electric p-4 sm:p-6 h-full">
                <div className="rv-icon-box mb-3 sm:mb-4">
                  <Icon className="w-4 h-4 sm:w-5 sm:h-5" />
                </div>
                <h3 className="font-bold text-[14.5px] sm:text-[17px] text-white leading-snug">{it.t}</h3>
                <p className="text-[#94A3B8] text-[12.5px] sm:text-[14px] leading-relaxed mt-1.5 sm:mt-2">{it.d}</p>
              </div>
            </ScrollReveal>
          );
        })}
      </div>
    </div>
  </section>
);

export default WhyUs;
