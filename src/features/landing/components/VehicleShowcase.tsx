import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Gauge,
  Zap,
  Rocket,
  BatteryCharging,
  Users,
  ArrowRight,
  Maximize2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Sparkles,
  type LucideIcon,
} from 'lucide-react';
import { Dialog } from '@/shared/components/ui/dialog';
import { MENOR_PRECO_SEMANAL, PLANO_ASSINATURA, modelos } from '../lib/carData';
import b03xFrente from '../assets/b03x-hero.jpg';
import b03xTraseira from '../assets/b03x/traseira.jpg';
import b03xPainel from '../assets/b03x/painel.jpg';
import b03xEspaco from '../assets/b03x/espaco.jpg';
import aionExterior from '../assets/aion-ut-hero.jpg';
import aionPainel from '../assets/aion-ut/painel.jpg';
import aionEspaco from '../assets/aion-ut/espaco.jpg';
import aionTeto from '../assets/aion-ut/teto.jpg';
import ScrollReveal from './ScrollReveal';

interface VehiclePhoto {
  src: string;
  label: string;
  alt: string;
  isExterior?: boolean;
}

interface VehicleSpec {
  icon: LucideIcon;
  value: string;
  text: string;
}

interface FleetVehicle {
  id: 'b03x' | 'aion-ut';
  nome: string;
  badge: string;
  resumoCurto: string;
  meta: string;
  descricao: string;
  thumb: string;
  photos: VehiclePhoto[];
  specs: VehicleSpec[];
  credit: string;
}

const fleetVehicles: FleetVehicle[] = [
  {
    id: 'b03x',
    nome: 'Leapmotor B03X',
    badge: 'SUV Compacto',
    resumoCurto: '53 kWh · Até 382 km (WLTP) · 405 L',
    meta: '100% Elétrico · Automático · SUV compacto (bateria LFP 53 kWh)',
    descricao:
      'Posição de dirigir elevada, cabine de piso plano com teto panorâmico e recarga rápida DC para rodar mais horas nos aplicativos com conforto de SUV.',
    thumb: b03xTraseira,
    photos: [
      {
        src: b03xTraseira,
        label: 'Traseira',
        alt: 'Leapmotor B03X branco visto de traseira e lateral com placa RodaVolt',
        isExterior: true,
      },
      {
        src: b03xPainel,
        label: 'Painel',
        alt: 'Painel digital e central multimídia do Leapmotor B03X',
      },
      {
        src: b03xEspaco,
        label: 'Espaço e teto',
        alt: 'Bancos traseiros amplos e teto panorâmico do Leapmotor B03X',
      },
      {
        src: b03xFrente,
        label: 'Frente',
        alt: 'Leapmotor B03X branco visto de frente e de lado com placa RodaVolt',
        isExterior: true,
      },
    ],
    specs: [
      { icon: Gauge, value: 'Até 382 km', text: 'Autonomia (WLTP)' },
      { icon: Zap, value: '53 kWh', text: 'Bateria LFP (CTC 2.0)' },
      { icon: Rocket, value: '197 cv', text: '0–100 em 8,6 s' },
      { icon: BatteryCharging, value: '~16 min', text: '30→80% carga rápida DC' },
      { icon: Users, value: '405 L', text: 'Porta-malas · 5 lugares' },
    ],
    credit:
      'Imagens ilustrativas do Leapmotor B03X (especificações de referência global — versão 53 kWh). Acabamentos, autonomia homologada no Brasil e equipamentos podem variar conforme a versão entregue.',
  },
  {
    id: 'aion-ut',
    nome: 'GAC AION UT Elite',
    badge: 'Hatch Médio',
    resumoCurto: '60 kWh · 310 km (Inmetro) · 204 cv',
    meta: '100% Elétrico · Automático · Hatch médio (versão Elite 60 kWh)',
    descricao:
      'Cabine espaçosa para passageiros, 204 cv com torque instantâneo no trânsito urbano e recarga rápida para você rodar mais horas com menos cansaço.',
    thumb: aionExterior,
    photos: [
      {
        src: aionExterior,
        label: 'Exterior',
        alt: 'GAC AION UT Elite branco visto de frente e de lado com placa RodaVolt',
        isExterior: true,
      },
      {
        src: aionPainel,
        label: 'Painel',
        alt: 'Painel digital e central multimídia do GAC AION UT Elite',
      },
      {
        src: aionEspaco,
        label: 'Espaço interno',
        alt: 'Bancos traseiros e espaço para passageiros do GAC AION UT Elite',
      },
      {
        src: aionTeto,
        label: 'Teto panorâmico',
        alt: 'Vista interna do teto panorâmico do GAC AION UT Elite',
      },
    ],
    specs: [
      { icon: Gauge, value: '310 km', text: 'Autonomia (Inmetro)' },
      { icon: Zap, value: '60 kWh', text: 'Bateria LFP' },
      { icon: Rocket, value: '204 cv', text: '0–100 em 7,3 s' },
      { icon: BatteryCharging, value: '24 min', text: '30→80% carga rápida DC' },
      { icon: Users, value: '340 L', text: 'Porta-malas · 5 lugares' },
    ],
    credit:
      'Imagens ilustrativas do GAC AION UT Elite. Interior: divulgação GAC. Acabamentos e equipamentos podem variar conforme a versão entregue.',
  },
];

const VehicleShowcase = () => {
  const [vehicleIndex, setVehicleIndex] = useState(0);
  const [selected, setSelected] = useState(0);
  const [galleryOpen, setGalleryOpen] = useState(false);

  const vehicle = fleetVehicles[vehicleIndex];
  const statusModelo = modelos.find((m) => m.id === vehicle.id) ?? modelos[0];
  const photo = vehicle.photos[selected] ?? vehicle.photos[0];

  const handleSelectVehicle = (index: number) => {
    setVehicleIndex(index);
    setSelected(0);
  };

  const photoCount = vehicle.photos.length;
  const changePhoto = (direction: number) =>
    setSelected((current) => (current + direction + photoCount) % photoCount);

  useEffect(() => {
    if (!galleryOpen) return;
    function handleKey(e: KeyboardEvent) {
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        e.preventDefault();
        const dir = e.key === 'ArrowLeft' ? -1 : 1;
        setSelected((current) => (current + dir + photoCount) % photoCount);
      }
    }
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [galleryOpen, photoCount]);

  return (
    <section id="veiculo" className="pc-vehicle-section">
      <div className="pc-shell">
        <ScrollReveal>
          <div className="pc-vehicle-heading">
            <h2>Nossa frota elétrica e fila de espera.</h2>
            <p className="hidden sm:block">
              O Leapmotor B03X será lançado em breve e fará parte da nossa frota 0 km. O GAC AION UT Elite está
              indisponível no momento. Escolha o modelo abaixo e garanta sua posição na fila de espera.
            </p>
            <p className="sm:hidden">
              B03X chega em breve (0 km) e AION UT está indisponível no momento — entre na fila de espera.
            </p>
          </div>
        </ScrollReveal>

        {/* Seletor compacto de 1 linha no mobile + Cards visuais com miniatura no desktop */}
        <ScrollReveal delayMs={40}>
          <div
            className="grid grid-cols-2 gap-1.5 sm:gap-3.5 p-1 sm:p-0 rounded-2xl sm:rounded-none bg-[#081020] sm:bg-transparent border border-[#94B8FF]/18 sm:border-0 mb-4 sm:mb-7"
            role="tablist"
            aria-label="Escolha o modelo elétrico da frota RodaVolt"
          >
            {fleetVehicles.map((item, idx) => {
              const active = idx === vehicleIndex;
              const info = modelos.find((m) => m.id === item.id);
              const ehEmBreve = info?.statusDisponibilidade === 'lancamento_em_breve';
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => handleSelectVehicle(idx)}
                  className={`group flex items-center justify-center sm:justify-start gap-3 sm:gap-4 px-3 py-2.5 sm:p-3.5 rounded-xl sm:rounded-2xl sm:border text-center sm:text-left transition-[border-color,background-color,box-shadow] duration-200 cursor-pointer ${
                    active
                      ? 'bg-[#2389FF] sm:bg-[#0F203D]/95 sm:border-[#38BDF8]/70 shadow-[0_6px_20px_-6px_rgba(35,137,255,0.65)] sm:shadow-[0_0_28px_-8px_rgba(0,212,255,0.55)]'
                      : 'bg-transparent sm:bg-[#0B1324]/80 sm:border-[#94B8FF]/16 hover:border-[#38BDF8]/40 sm:hover:bg-[#0D1A30]/90'
                  }`}
                >
                  <div className="hidden sm:block w-28 aspect-[16/10] rounded-xl overflow-hidden bg-[#060D1E] border border-white/10 shrink-0">
                    <img
                      src={item.thumb}
                      alt={item.nome}
                      className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                      loading="eager"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="hidden sm:flex items-center gap-2 flex-wrap">
                      <span
                        className={`text-[10.5px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full border ${
                          ehEmBreve
                            ? 'bg-cyan-400/15 text-cyan-200 border-cyan-300/40'
                            : 'bg-amber-400/15 text-amber-200 border-amber-300/40'
                        }`}
                      >
                        {info?.statusCurto ?? item.badge}
                      </span>
                      <span
                        className={`text-[10.5px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full ${
                          active
                            ? 'bg-[#2389FF]/25 text-[#7DD3FC] border border-[#38BDF8]/40'
                            : 'bg-white/5 text-[#94A3B8] border border-white/10'
                        }`}
                      >
                        {item.badge}
                      </span>
                    </div>
                    <p
                      className={`text-[13.5px] sm:text-[18px] font-bold truncate sm:mt-1.5 ${
                        active ? 'text-white' : 'text-[#CBD5E1] sm:text-white'
                      }`}
                    >
                      {item.nome}
                    </p>
                    <p
                      className={`text-[10.5px] sm:text-[12.5px] mt-0.5 truncate ${
                        active ? 'text-[#E0F2FE] sm:text-[#94A3B8]' : 'text-[#94A3B8] sm:text-[#94A3B8]'
                      }`}
                    >
                      <span className="sm:hidden">{info?.statusCurto ?? item.badge}</span>
                      <span className="hidden sm:inline">{item.resumoCurto}</span>
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </ScrollReveal>

        <div className="pc-vehicle-layout">
          <ScrollReveal>
            <div className="pc-vehicle-gallery">
              <button
                type="button"
                className={`pc-vehicle-main ${photo.isExterior ? 'is-exterior' : ''}`}
                aria-label={`Ampliar foto: ${vehicle.nome} — ${photo.label}`}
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
                title={`${vehicle.nome} · ${photo.label}`}
                description="Use as setas para explorar as fotos. Escape fecha a galeria."
                className="pc-vehicle-dialog"
              >
                <img src={photo.src} alt={photo.alt} className="pc-gallery-full" />
                <div className="pc-gallery-controls">
                  <button type="button" onClick={() => changePhoto(-1)} aria-label="Foto anterior">
                    <ChevronLeft size={18} /> Anterior
                  </button>
                  <span aria-live="polite" className="rv-tabular text-[#94A3B8]">
                    {selected + 1} / {vehicle.photos.length}
                  </span>
                  <button type="button" onClick={() => changePhoto(1)} aria-label="Próxima foto">
                    Próxima <ChevronRight size={18} />
                  </button>
                </div>
              </Dialog>

              <div className="pc-vehicle-thumbnails" aria-label={`Fotos do ${vehicle.nome}`}>
                {vehicle.photos.map((item, index) => (
                  <button
                    key={`${vehicle.id}-${item.label}`}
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
              <div
                className={`mb-3 inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11.5px] font-bold uppercase tracking-wide ${
                  statusModelo.statusDisponibilidade === 'lancamento_em_breve'
                    ? 'border-cyan-300/40 bg-cyan-400/15 text-cyan-200'
                    : 'border-amber-300/40 bg-amber-400/15 text-amber-200'
                }`}
              >
                {statusModelo.statusDisponibilidade === 'lancamento_em_breve' ? (
                  <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                ) : (
                  <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                )}
                {statusModelo.statusBadge}
              </div>

              <h3>{vehicle.nome}</h3>
              <p className="pc-vehicle-meta">{vehicle.meta}</p>

              <div
                className={`mt-3 rounded-xl border p-3.5 text-[13px] leading-relaxed ${
                  statusModelo.statusDisponibilidade === 'lancamento_em_breve'
                    ? 'border-[#38BDF8]/30 bg-[#0A1E3D]/70 text-[#DBEAFE]'
                    : 'border-amber-400/30 bg-amber-500/10 text-amber-100'
                }`}
              >
                {statusModelo.statusDetalhe}
              </div>

              <p className="pc-vehicle-description hidden sm:block mt-3">{vehicle.descricao}</p>
              <div className="pc-vehicle-price mt-4 sm:mt-4">
                <span>Aluguel a partir de</span>
                <strong>
                  R$ {MENOR_PRECO_SEMANAL.toLocaleString('pt-BR')}
                  <small>/semana</small>
                </strong>
                <span className="mt-1 block text-[12px] font-semibold text-[#34D399]">
                  ou Assinatura 36m por R$ {PLANO_ASSINATURA.preco.toLocaleString('pt-BR')}/sem (carro seu)
                </span>
              </div>
              <Link to={statusModelo.ctaFilaHref} className="pc-primary-link">
                {statusModelo.ctaFilaLabel} <ArrowRight size={17} />
              </Link>
              <a href="#planos" className="pc-vehicle-secondary">
                Ver planos e Assinatura 36 meses <ArrowRight size={15} />
              </a>
            </div>
          </ScrollReveal>
        </div>

        <ScrollReveal delayMs={140}>
          <ul className="pc-vehicle-specs">
            {vehicle.specs.map(({ icon: Icon, value, text }) => (
              <li key={`${vehicle.id}-${text}`}>
                <Icon aria-hidden="true" />
                <div>
                  <strong>{value}</strong>
                  <span>{text}</span>
                </div>
              </li>
            ))}
          </ul>
          <p className="pc-vehicle-credit">{vehicle.credit}</p>
        </ScrollReveal>
      </div>
    </section>
  );
};

export default VehicleShowcase;
