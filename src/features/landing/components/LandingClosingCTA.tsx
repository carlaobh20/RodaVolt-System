import { Link } from 'react-router-dom';
import { ArrowRight, Zap } from 'lucide-react';
import zeVoltPointing from '../assets/ze-volt-cta-apontando.png';
import ScrollReveal from './ScrollReveal';

const LandingClosingCTA = () => (
  <section className="pc-closing">
    <div className="pc-shell">
      <ScrollReveal>
        <div className="pc-closing-panel pc-closing-panel--mascot">
          <div className="pc-closing-mascot-wrap">
            <img
              className="pc-closing-mascot"
              src={zeVoltPointing}
              alt="Zé Volt apontando para o botão Quero meu carro agora"
              width={569}
              height={760}
              loading="lazy"
              decoding="async"
            />
          </div>
          <div className="pc-closing-copy">
            <Zap size={34} className="rv-closing-bolt" />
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
        </div>
      </ScrollReveal>
    </div>
  </section>
);

export default LandingClosingCTA;
