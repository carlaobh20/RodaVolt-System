import driverAppPhoto from '../assets/rodavolt-app-na-mao.png';
import { ArrowRight, BrainCircuit, Target, Wallet } from 'lucide-react';
import ScrollReveal from './ScrollReveal';

const DriverAppSection = () => (
  <section id="app-motorista" className="pc-app-section">
    <div className="pc-shell pc-app-grid">
      <ScrollReveal>
        <h2>
          Seu carro é elétrico.
          <br />
          Sua rotina, <span>mais inteligente.</span>
        </h2>
        <p className="pc-lead">
          App Motorista e Copiloto RodaVolt: uma visão organizada da sua operação, do planejamento do dia ao
          acompanhamento dos seus resultados.
        </p>
        <div className="pc-app-features">
          <div>
            <Target />
            <span>
              <strong>Planeje sua meta</strong>Organize quanto precisa faturar no turno com clareza.
            </span>
          </div>
          <div>
            <Wallet />
            <span>
              <strong>Acompanhe sua rotina</strong>Ganhos, gastos e recargas reunidos no mesmo painel.
            </span>
          </div>
          <div>
            <BrainCircuit />
            <span>
              <strong>Conte com o Copiloto</strong>Insights práticos gerados a partir dos seus registros.
            </span>
          </div>
        </div>
        <a href="/login" className="pc-primary-link">
          Acessar portal do motorista <ArrowRight size={17} />
        </a>
      </ScrollReveal>

      <ScrollReveal delayMs={120}>
        <div className="pc-app-visual">
          <img
            className="pc-app-photo"
            src={driverAppPhoto}
            alt="Luva do Zé Volt segurando um celular com a interface ilustrativa do App Motorista RodaVolt"
            width={1122}
            height={1402}
            loading="lazy"
            decoding="async"
          />
          <p className="pc-illustration-caption">Visão ilustrativa dos recursos sem dados reais de operação</p>
        </div>
      </ScrollReveal>
    </div>
  </section>
);

export default DriverAppSection;
