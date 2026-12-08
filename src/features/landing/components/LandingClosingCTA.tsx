import { Link } from 'react-router-dom';
import { ArrowRight, Zap } from 'lucide-react';
import ScrollReveal from './ScrollReveal';

const LandingClosingCTA = () => (
  <section className="pc-closing">
    <div className="pc-shell">
      <ScrollReveal>
        <div className="pc-closing-panel">
          <Zap size={36} className="rv-closing-bolt" />
          <h2>
            Pronto para uma
            <br />
            nova forma de rodar?
          </h2>
          <p>Compare os custos, escolha seu plano e comece a dirigir um elétrico pronto para o seu dia a dia.</p>
          <div className="pc-closing-actions">
            <Link className="pc-primary-link" to="/quero-alugar">
              Quero meu carro agora <ArrowRight size={17} />
            </Link>
            <a href="#comparador">
              Rever minha simulação <ArrowRight size={15} />
            </a>
          </div>
        </div>
      </ScrollReveal>
    </div>
  </section>
);

export default LandingClosingCTA;
