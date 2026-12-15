import { ArrowRight, BatteryCharging, Car, CheckCircle2, Construction, MapPin, ShieldCheck, Zap } from 'lucide-react';
import { Link } from 'react-router-dom';
import eletropostoImg from '../assets/eletroposto-rodavolt.jpg';
import ScrollReveal from './ScrollReveal';

const etapasObra = [
  {
    numero: '01',
    titulo: 'Projeto & Viabilidade',
    status: 'Em andamento',
    ativo: true,
  },
  {
    numero: '02',
    titulo: 'Infra Copel & Totens',
    status: 'Próxima fase',
    ativo: false,
  },
  {
    numero: '03',
    titulo: 'Inauguração Maringá',
    status: 'Em breve',
    ativo: false,
  },
];

const ChargingHubSection = () => (
  <section
    id="eletroposto"
    aria-labelledby="eletroposto-heading"
    className="relative overflow-hidden py-16 sm:py-24"
    style={{
      background:
        'radial-gradient(ellipse 80% 55% at 50% 0%, rgba(35, 137, 255, 0.14), transparent 70%), linear-gradient(180deg, #040812 0%, #071022 50%, #040812 100%)',
    }}
  >
    <div className="pc-shell">
      <ScrollReveal>
        <div className="max-w-3xl">
          <div className="inline-flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-sky-400/35 bg-sky-500/10 px-3 py-1 text-xs font-semibold tracking-wide text-sky-300">
              <Zap className="h-3.5 w-3.5 text-[#00D4FF]" />
              Ecossistema RodaVolt · Maringá/PR
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/40 bg-amber-500/15 px-3 py-1 text-xs font-semibold tracking-wide text-amber-300">
              <Construction className="h-3.5 w-3.5" />
              Eletroposto em construção
            </span>
          </div>

          <h2 id="eletroposto-heading" className="mt-4 text-3xl font-bold tracking-tight text-white sm:text-5xl">
            Dois pilares elétricos.
            <br />
            <span className="bg-gradient-to-r from-[#38BDF8] via-[#00D4FF] to-[#2389FF] bg-clip-text text-transparent">
              Carros hoje. Eletroposto chegando.
            </span>
          </h2>

          <p className="mt-4 text-base leading-relaxed text-slate-300 sm:text-lg">
            A RodaVolt nasce para liderar a mobilidade elétrica em Maringá com duas frentes conectadas: locação de
            carros elétricos já disponível hoje e a construção do nosso próprio hub de recarga rápida.
          </p>
        </div>
      </ScrollReveal>

      {/* Os 2 produtos oficiais da marca */}
      <ScrollReveal delayMs={60}>
        <div className="mt-8 grid gap-4 sm:grid-cols-2">
          <a
            href="#veiculo"
            className="group flex items-start gap-4 rounded-2xl border border-emerald-400/25 bg-[#0B152A]/85 p-5 transition-all hover:border-emerald-400/50 hover:bg-[#0E1C36]"
          >
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-emerald-400/30 bg-emerald-500/15 text-emerald-300">
              <Car className="h-5 w-5" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">Produto 01</span>
                <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/35 bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300">
                  <CheckCircle2 className="h-3 w-3" />
                  Disponível hoje
                </span>
              </div>
              <h3 className="mt-1.5 text-lg font-bold text-white">Aluguel de Carros Elétricos</h3>
              <p className="mt-1 text-sm leading-relaxed text-slate-300">
                Leapmotor B03X e GAC AION UT Elite prontos para rodar nos aplicativos com plano semanal e App Motorista.
              </p>
            </div>
          </a>

          <div className="flex items-start gap-4 rounded-2xl border border-sky-400/35 bg-[#0B152A]/90 p-5 shadow-[0_0_32px_rgba(0,212,255,0.08)]">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-sky-400/35 bg-sky-500/15 text-[#00D4FF]">
              <BatteryCharging className="h-5 w-5" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">Produto 02</span>
                <span className="inline-flex items-center gap-1 rounded-full border border-amber-400/40 bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-amber-300">
                  <Construction className="h-3 w-3" />
                  Em construção · Maringá/PR
                </span>
              </div>
              <h3 className="mt-1.5 text-lg font-bold text-white">Eletroposto RodaVolt</h3>
              <p className="mt-1 text-sm leading-relaxed text-slate-300">
                Hub de recarga rápida DC e AC com tarifa exclusiva para motoristas da frota e abertura ao público
                elétrico da região.
              </p>
            </div>
          </div>
        </div>
      </ScrollReveal>

      {/* Showcase principal: Render arquitetônico + benefícios + cronograma */}
      <div className="mt-8 grid items-center gap-8 lg:grid-cols-12">
        <ScrollReveal delayMs={100} className="lg:col-span-7">
          <div className="relative overflow-hidden rounded-3xl border border-sky-400/30 bg-[#081224] shadow-[0_24px_70px_rgba(0,12,32,0.75)]">
            <div className="relative aspect-[16/10] w-full overflow-hidden">
              <img
                src={eletropostoImg}
                alt="Perspectiva noturna do futuro Eletroposto RodaVolt em Maringá com Zé Volt segurando a placa EM BREVE ao lado do carro elétrico recarregando"
                className="h-full w-full object-cover"
                loading="lazy"
                decoding="async"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#040812]/90 via-transparent to-[#040812]/40"
              />

              {/* Selo superior de construção */}
              <div className="absolute left-3.5 top-3.5 sm:left-5 sm:top-5">
                <span className="inline-flex items-center gap-2 rounded-full border border-amber-300/45 bg-[#040812]/80 px-3.5 py-1.5 text-xs font-bold tracking-wide text-amber-300 backdrop-blur-md">
                  <span className="h-2 w-2 rounded-full bg-amber-400 animate-pulse" />
                  EM CONSTRUÇÃO · MARINGÁ / PR
                </span>
              </div>

              {/* Faixa inferior dentro da imagem */}
              <div className="absolute inset-x-3.5 bottom-3.5 flex flex-wrap items-center justify-between gap-2 sm:inset-x-5 sm:bottom-5">
                <div className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-[#040812]/75 px-3 py-1.5 text-xs font-medium text-slate-200 backdrop-blur-md">
                  <MapPin className="h-3.5 w-3.5 text-[#00D4FF]" />
                  <span>Projeto Hub Maringá</span>
                </div>
                <div className="inline-flex items-center gap-1.5 rounded-xl border border-sky-400/30 bg-sky-500/20 px-3 py-1.5 text-xs font-semibold text-sky-200 backdrop-blur-md">
                  <Zap className="h-3.5 w-3.5 text-[#00D4FF]" />
                  <span>Recarga Rápida DC + AC</span>
                </div>
              </div>
            </div>
          </div>
          <p className="mt-2.5 text-xs text-slate-400">
            Perspectiva ilustrativa do conceito arquitetônico do Eletroposto RodaVolt em desenvolvimento para Maringá/PR.
          </p>
        </ScrollReveal>

        <ScrollReveal delayMs={140} className="lg:col-span-5">
          <div className="space-y-5">
            <div className="space-y-3.5">
              <div className="flex items-start gap-3.5 rounded-2xl border border-sky-400/15 bg-[#0B152A]/75 p-4">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-sky-500/15 text-[#00D4FF]">
                  <Zap className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-white">Recarga rápida para perder menos tempo parado</h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-300">
                    Baias projetadas com carregadores rápidos DC e semi-rápidos AC para encaixar na pausa do turno.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3.5 rounded-2xl border border-sky-400/15 bg-[#0B152A]/75 p-4">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-300">
                  <BatteryCharging className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-white">Tarifa diferenciada para motoristas RodaVolt</h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-300">
                    Quem aluga carro na RodaVolt terá condição especial de kWh integrada diretamente ao App Motorista.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3.5 rounded-2xl border border-sky-400/15 bg-[#0B152A]/75 p-4">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-500/20 text-sky-300">
                  <ShieldCheck className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-white">Estrutura segura, iluminada e aberta à cidade</h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-300">
                    Ponto de referência para motoristas de app e proprietários de carros elétricos em Maringá e região.
                  </p>
                </div>
              </div>
            </div>

            {/* Etapas da construção */}
            <div className="rounded-2xl border border-sky-400/20 bg-[#091326] p-4">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-sky-300">
                Andamento da implantação
              </p>
              <div className="mt-3 grid grid-cols-3 gap-2">
                {etapasObra.map((etapa) => (
                  <div
                    key={etapa.numero}
                    className={`rounded-xl border p-2.5 ${
                      etapa.ativo
                        ? 'border-sky-400/45 bg-sky-500/15 text-white'
                        : 'border-white/10 bg-white/[0.03] text-slate-400'
                    }`}
                  >
                    <p className="text-[10px] font-bold text-sky-300">{etapa.numero}</p>
                    <p className="mt-0.5 text-xs font-semibold leading-tight text-white">{etapa.titulo}</p>
                    <p className="mt-1 text-[10px] text-slate-300">{etapa.status}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link to="/quero-alugar" className="pc-primary-link">
                Quero rodar com a RodaVolt <ArrowRight size={17} />
              </Link>
              <a
                href="#planos"
                className="inline-flex items-center gap-1.5 rounded-full border border-sky-400/30 bg-white/[0.04] px-4 py-2.5 text-xs font-semibold text-sky-200 transition-colors hover:border-sky-400/60 hover:bg-sky-500/10"
              >
                Ver planos de carros elétricos
              </a>
            </div>
          </div>
        </ScrollReveal>
      </div>
    </div>
  </section>
);

export default ChargingHubSection;
