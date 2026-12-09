import { useState, useEffect } from 'react';
import { Gauge, Zap, Rocket, BatteryCharging, Users, ArrowRight, Maximize2, ChevronLeft, ChevronRight } from 'lucide-react';
import { Dialog } from '@/shared/components/ui/dialog';
import { MENOR_PRECO_SEMANAL } from '../lib/carData';
import exterior from '../assets/aion-ut-hero.jpg';
import painel from '../assets/aion-ut/painel.jpg';
import espaco from '../assets/aion-ut/espaco.jpg';
import teto from '../assets/aion-ut/teto.jpg';
import ScrollReveal from './ScrollReveal';

const photos = [
  { src: exterior, label: 'Exterior', alt: 'AION UT visto de frente e de lado' },
  { src: painel, label: 'Painel', alt: 'Painel e central multimídia do AION UT' },
  { src: espaco, label: 'Espaço interno', alt: 'Bancos traseiros e espaço para passageiros do AION UT' },
  { src: teto, label: 'Teto panorâmico', alt: 'Vista interna do teto panorâmico do AION UT' },
];

const specs = [
  { icon: Gauge, value: '310 km', text: 'Autonomia (Inmetro)' },
  { icon: Zap, value: '60 kWh', text: 'Bateria LFP' },
  { icon: Rocket, value: '204 cv', text: '0–100 em 7,3 s' },
  { icon: BatteryCharging, value: '24 min', text: '30→80% carga rápida DC' },
  { icon: Users, value: '340 L', text: 'Porta-malas · 5 lugares' },
];

const VehicleShowcase = () => {
  const [selected, setSelected] = useState(0);
  const [galleryOpen, setGalleryOpen] = useState(false);
  const photo = photos[selected];
  const changePhoto = (direction: number) =>
    setSelected((current) => (current + direction + photos.length) % photos.length);

  useEffect(() => {
    if (!galleryOpen) return;
    function handleKey(e: KeyboardEvent) {
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        e.preventDefault();
        changePhoto(e.key === 'ArrowLeft' ? -1 : 1);
      }
    }
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [galleryOpen]);

  return (
    <section id="veiculo" className="pc-vehicle-section">
      <div className="pc-shell">
        <ScrollReveal>
          <div className="pc-vehicle-heading">
            <h2>AION UT Elite, por dentro e por fora.</h2>
            <p>Explore o espaço, o painel digital e os detalhes do carro elétrico que acompanha seu turno.</p>
          </div>
        </ScrollReveal>

        <div className="pc-vehicle-layout">
          <ScrollReveal>
            <div className="pc-vehicle-gallery">
              <button
                type="button"
                className={`pc-vehicle-main ${selected === 0 ? 'is-exterior' : ''}`}
                aria-label={`Ampliar foto: ${photo.label}`}
                onClick={() => setGalleryOpen(true)}
              >
                <img src={photo.src} alt={photo.alt} loading="eager" width="1280" height="720" />
                <span className="pc-gallery-expand">
                  <Maximize2 size={15} /> Ver galeria
                </span>
              </button>

              <Dialog
                open={galleryOpen}
                onOpenChange={setGalleryOpen}
                title={`AION UT · ${photo.label}`}
                description="Use as setas para explorar as fotos. Escape fecha a galeria."
                className="pc-vehicle-dialog"
              >
                <img src={photo.src} alt={photo.alt} className="pc-gallery-full" />
                <div className="pc-gallery-controls">
                  <button type="button" onClick={() => changePhoto(-1)} aria-label="Foto anterior">
                    <ChevronLeft size={18} /> Anterior
                  </button>
                  <span aria-live="polite" className="rv-tabular text-[#94A3B8]">
                    {selected + 1} / {photos.length}
                  </span>
                  <button type="button" onClick={() => changePhoto(1)} aria-label="Próxima foto">
                    Próxima <ChevronRight size={18} />
                  </button>
                </div>
              </Dialog>

              <div className="pc-vehicle-thumbnails" aria-label="Fotos do AION UT">
                {photos.map((item, index) => (
                  <button
                    key={item.label}
                    type="button"
                    aria-pressed={selected === index}
                    onClick={() => setSelected(index)}
                  >
                    <img src={item.src} alt="" loading="eager" width="240" height="135" />
                    <span>{item.label}</span>
                  </button>
                ))}
              </div>
            </div>
          </ScrollReveal>

          <ScrollReveal delayMs={100}>
            <div className="pc-vehicle-overview">
              <h3>AION UT Elite</h3>
              <p className="pc-vehicle-meta">100% Elétrico · Automático · Hatch médio (versão Elite 60 kWh)</p>
              <p className="pc-vehicle-description">
                Cabine espaçosa para passageiros, torque instantâneo no trânsito urbano e recarga rápida para você
                rodar mais horas com menos cansaço.
              </p>
              <div className="pc-vehicle-price">
                <span>Planos de ref. a partir de</span>
                <strong>
                  R$ {MENOR_PRECO_SEMANAL.toLocaleString('pt-BR')}<small>/semana</small>
                </strong>
              </div>
              <a href="#planos" className="pc-primary-link">
                Conhecer os planos <ArrowRight size={17} />
              </a>
              <a href="#comparador" className="pc-vehicle-secondary">
                Simular meus custos <ArrowRight size={15} />
              </a>
            </div>
          </ScrollReveal>
        </div>

        <ScrollReveal delayMs={140}>
          <ul className="pc-vehicle-specs">
            {specs.map(({ icon: Icon, value, text }) => (
              <li key={value}>
                <Icon aria-hidden="true" />
                <div>
                  <strong>{value}</strong>
                  <span>{text}</span>
                </div>
              </li>
            ))}
          </ul>
          <p className="pc-vehicle-credit">
            Imagens ilustrativas. Interior: divulgação GAC. Acabamentos e equipamentos podem variar conforme a versão.
          </p>
        </ScrollReveal>
      </div>
    </section>
  );
};

export default VehicleShowcase;
