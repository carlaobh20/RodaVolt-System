import { Link } from 'react-router-dom';
import { Check, Zap } from 'lucide-react';
import ScrollReveal from './ScrollReveal';

const plans = [
  {
    nome: 'Zero KM',
    preco: '1.700',
    tag: 'Carro 0 km',
    isDiscount: false,
    hot: false,
    items: ['Fidelidade 18 meses', 'Garantia de fábrica', 'Seguro incluso', 'Manutenção preventiva'],
  },
  {
    nome: '3 Meses',
    preco: '1.500',
    tag: '12% de desconto',
    isDiscount: true,
    hot: false,
    items: ['Sem entrada', 'Assistência 24h', 'Seguro incluso', 'Manutenção inclusa'],
  },
  {
    nome: '6 Meses',
    preco: '1.400',
    tag: '18% de desconto · Mais escolhido',
    isDiscount: true,
    hot: true,
    items: ['Melhor custo-benefício', 'Assistência 24h', 'Seguro incluso', '1 recarga grátis/mês'],
  },
  {
    nome: '12 Meses',
    preco: '1.300',
    tag: '24% de desconto',
    isDiscount: true,
    hot: false,
    items: ['Máxima economia', 'Assistência 24h', 'Seguro incluso', '2 recargas grátis/mês'],
  },
];

const PlansSection = () => (
  <section id="planos" className="rv-section-dark py-20 sm:py-24">
    <div className="pc-shell">
      <ScrollReveal>
        <div className="mb-10">
          <h2 className="text-3xl sm:text-4xl font-bold text-white">Escolha quanto tempo quer rodar</h2>
          <p className="text-[#94A3B8] text-[15.5px] mt-3 max-w-[54ch]">
            Todos os planos incluem seguro completo, manutenção preventiva e acesso ao App Motorista RodaVolt.
          </p>
          <p className="text-[#64748B] text-xs mt-2">
            Valores e modalidades de referência — os pacotes definitivos serão confirmados na contratação.
          </p>
        </div>
      </ScrollReveal>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
        {plans.map((p, i) => (
          <ScrollReveal key={p.nome} delayMs={i * 80}>
            <div className={`rv-plan-card h-full ${p.hot ? 'is-featured' : ''}`}>
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-[19px] font-bold text-white">{p.nome}</h3>
                {p.hot && <Zap className="w-4 h-4 text-[#00D4FF]" aria-hidden="true" />}
              </div>

              <div className="rv-tabular text-[34px] font-bold text-white mt-3 leading-none">
                R$ {p.preco}
                <span className="text-[13.5px] text-[#94A3B8] font-medium ml-1">/sem</span>
              </div>

              <div
                className={`mt-3 text-[12.5px] font-semibold ${
                  p.isDiscount ? 'text-[#34D399]' : 'text-[#38BDF8]'
                }`}
              >
                {p.tag}
              </div>

              <ul className="mt-6 space-y-3 mb-7">
                {p.items.map((it) => (
                  <li key={it} className="flex items-start gap-2.5 text-[13.5px] text-[#CBD5E1]">
                    <Check
                      className={`w-4 h-4 shrink-0 mt-0.5 ${p.hot ? 'text-[#00D4FF]' : 'text-[#38BDF8]'}`}
                      strokeWidth={2.8}
                    />
                    <span>{it}</span>
                  </li>
                ))}
              </ul>

              <Link
                to="/quero-alugar"
                className={`mt-auto ${p.hot ? 'rv-btn-electric w-full' : 'rv-btn-glass w-full'}`}
              >
                Escolher
                <span className="sr-only"> plano {p.nome}</span>
              </Link>
            </div>
          </ScrollReveal>
        ))}
      </div>
    </div>
  </section>
);

export default PlansSection;
