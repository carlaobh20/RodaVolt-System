import { useState, useEffect } from 'react';
import { Gauge, Zap, Rocket, BatteryCharging, Users, ArrowRight, Maximize2, ChevronLeft, ChevronRight } from 'lucide-react';
import { Dialog } from '@/shared/components/ui/dialog';
import { MENOR_PRECO_SEMANAL } from '../lib/carData';
import frente from '../assets/b03x-hero.jpg';
import traseira from '../assets/b03x/traseira.jpg';
import painel from '../assets/b03x/painel.jpg';
import espaco from '../assets/b03x/espaco.jpg';
import ScrollReveal from './ScrollReveal';

const photos = [
  { src: frente, label: 'Frente', alt: 'Leapmotor B03X branco visto de frente e de lado com placa RodaVolt' },
  { src: traseira, label: 'Traseira', alt: 'Leapmotor B03X branco visto de traseira e lateral com placa RodaVolt' },
  { src: painel, label: 'Painel', alt: 'Painel digital e central multimídia do Leapmotor B03X' },
  { src: espaco, label: 'Espaço e teto', alt: 'Bancos traseiros amplos e teto panorâmico do Leapmotor B03X' },
];

const specs = [
  { icon: Gauge, value: 'Até 382 km', text: 'Autonomia (WLTP)' },
  { icon: Zap, value: '53 kWh', text: 'Bateria LFP (CTC 2.0)' },
  { icon: Rocket, value: '197 cv', text: '0–100 em 8,6 s' },
  { icon: BatteryCharging, value: '~16 min', text: '30→80% carga rápida DC' },
  { icon: Users, value: '405 L', text: 'Porta-malas · 5 lugares' },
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
            <h2>Leapmotor B03X, por dentro e por fora.</h2>
            <p>Explore o design branco limpo, o painel digital e o espaço de SUV compacto pensado para o seu turno.</p>
          </div>
        </ScrollReveal>

        <div className="pc-vehicle-layout">
          <ScrollReveal>
            <div className="pc-vehicle-gallery">
              <button
                type="button"
                className={`pc-vehicle-main ${selected <= 1 ? 'is-exterior' : ''}`}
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
                title={`Leapmotor B03X · ${photo.label}`}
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

              <div className="pc-vehicle-thumbnails" aria-label="Fotos do Leapmotor B03X">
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
              <h3>Leapmotor B03X</h3>
              <p className="pc-vehicle-meta">100% Elétrico · Automático · SUV compacto (bateria LFP 53 kWh)</p>
              <p className="pc-vehicle-description">
                Posição de dirigir elevada, cabine de piso plano com teto panorâmico e recarga rápida DC para rodar
                mais horas nos aplicativos com conforto de SUV.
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
            Imagens ilustrativas do Leapmotor B03X (especificações de referência global — versão 53 kWh). Acabamentos,
            autonomia homologada no Brasil e equipamentos podem variar conforme a versão entregue.
          </p>
        </ScrollReveal>
      </div>
    </section>
  );
};

export default VehicleShowcase;
