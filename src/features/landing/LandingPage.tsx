import './landing.css';
import Header from './components/Header';
import HeroSection from './components/HeroSection';
import DriverAppSection from './components/DriverAppSection';
import WhyUs from './components/WhyUs';
import TrustStrip from './components/TrustStrip';
import PlansSection from './components/PlansSection';
import VehicleShowcase from './components/VehicleShowcase';
import ChargingHubSection from './components/ChargingHubSection';
import ComparadorSection from './components/ComparadorSection';
import DriverPhases from './components/DriverPhases';
import GoldBlock from './components/GoldBlock';
import FAQSection from './components/FAQSection';
import LandingClosingCTA from './components/LandingClosingCTA';
import Footer from './components/Footer';
import WhatsAppButton from './components/WhatsAppButton';
import FuelCalculator from './components/FuelCalculator';
import EnergyConduit from './components/EnergyConduit';
import ScrollReveal from './components/ScrollReveal';

export function LandingPage() {
  return (
    <div className="rodavolt-landing">
      <a href="#main-content" className="pc-skip-link">
        Pular para o conteúdo
      </a>
      <Header />
      <main id="main-content">
        <HeroSection />
        <EnergyConduit />
        <WhyUs />
        <EnergyConduit />
        <PlansSection />
        <EnergyConduit />
        <VehicleShowcase />
        <EnergyConduit />
        <ChargingHubSection />
        <EnergyConduit />
        <div className="pc-comparison-wrap">
          <ScrollReveal>
            <div className="pc-shell pc-section-heading">
              <h2>
                Três caminhos.
                <br />
                <span>Uma decisão informada.</span>
              </h2>
              <p>
                Compare carro próprio, aluguel a combustão e aluguel elétrico. Ajuste quilometragem, combustível e
                plano para a sua rotina real nos aplicativos.
              </p>
            </div>
          </ScrollReveal>
          <ComparadorSection />
          <ScrollReveal>
            <div id="calculadora" className="pc-shell pc-quick-calculator">
              <div>
                <h2>
                  Da gasolina
                  <br />à energia elétrica.
                </h2>
                <p>
                  Arraste o controle ao lado e veja em tempo real a diferença entre abastecer na bomba e rodar com
                  energia elétrica.
                </p>
                <p className="pc-estimate-note mt-4">
                  Estimativa baseada em consumo urbano de app em Maringá/PR (ref. 15,5 kWh/100 km na tomada no Leapmotor
                  B03X; ~16,5 kWh/100 km no GAC AION UT Elite, conforme o perfil de recarga escolhido). Considera apenas
                  combustível/energia, sem incluir aluguel.
                </p>
              </div>
              <FuelCalculator />
            </div>
          </ScrollReveal>
          <div className="pc-shell pc-estimate-note">
            Simulações ilustrativas com as premissas cadastradas no site. Os resultados variam conforme quilometragem,
            modelo e plano escolhido. Consulte as condições do contrato.
          </div>
        </div>
        <EnergyConduit />
        <DriverAppSection />
        <TrustStrip />
        <DriverPhases />
        <GoldBlock />
        <FAQSection />
        <LandingClosingCTA />
      </main>
      <Footer />
      <WhatsAppButton />
    </div>
  );
}

export default LandingPage;
