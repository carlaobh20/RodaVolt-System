import { CentroInteligenciaFrota } from '@/features/frota/components/inteligencia/CentroInteligenciaFrota';

export function MapaTelemetriaPage() {
  return (
    <div className="mx-auto max-w-7xl space-y-6 p-4 sm:p-6 lg:p-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#0F1D33]">Mapa ao Vivo & Telemetria</h1>
        <p className="mt-1 text-sm text-[#5B7290]">
          Acompanhe em tempo real onde cada carro elétrico da RodaVolt está rodando em Maringá/PR e gerencie os conectores de telemetria da frota.
        </p>
      </div>

      <CentroInteligenciaFrota />
    </div>
  );
}
