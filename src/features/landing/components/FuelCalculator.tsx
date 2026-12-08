import { useState, useMemo } from 'react';
import { Calculator, Zap, Fuel, Droplets } from 'lucide-react';
import {
  calcularComparativoRapidoEnergia,
  perfisRecarga,
  type PerfilRecarga,
  type TipoCombustivel,
} from '../lib/carData';

const FuelCalculator = () => {
  const [gastoCombustivel, setGastoCombustivel] = useState(2400);
  const [tipoCombustivel, setTipoCombustivel] = useState<TipoCombustivel>('gasolina');
  const [perfilRecarga, setPerfilRecarga] = useState<PerfilRecarga>('misto');

  const calc = useMemo(
    () => calcularComparativoRapidoEnergia(gastoCombustivel, perfilRecarga, tipoCombustivel),
    [gastoCombustivel, perfilRecarga, tipoCombustivel]
  );

  const formatBRL = (v: number) =>
    `R$ ${v.toLocaleString('pt-BR', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`;

  const sliderPct = ((gastoCombustivel - 500) / (5000 - 500)) * 100;
  const electricBarWidth = Math.max(14, Math.min(95, Math.round(calc.ratio * 100)));

  return (
    <div className="card-premium p-6 sm:p-7 shadow-[0_24px_54px_-22px_rgba(35,137,255,0.35)]">
      <div className="flex items-center gap-2.5 mb-1">
        <div className="w-9 h-9 rounded-xl bg-[#2389FF]/16 border border-[#38BDF8]/30 flex items-center justify-center text-[#38BDF8]">
          <Calculator className="w-4 h-4" />
        </div>
        <h3 className="text-xl sm:text-2xl font-bold text-white">Calculadora de combustível</h3>
      </div>
      <p className="text-[13.5px] text-[#94A3B8] mb-5">
        Quanto você gasta na bomba por mês hoje?
      </p>

      {/* Combustível + Perfil de Recarga */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-5">
        <div className="flex bg-[#060C1A] border border-[#94B8FF]/15 rounded-xl p-1 gap-1">
          <button
            type="button"
            onClick={() => setTipoCombustivel('gasolina')}
            className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              tipoCombustivel === 'gasolina' ? 'bg-[#2389FF] text-white' : 'text-[#94A3B8] hover:text-white'
            }`}
          >
            <Fuel className="w-3.5 h-3.5" />
            Gasolina
          </button>
          <button
            type="button"
            onClick={() => setTipoCombustivel('etanol')}
            className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              tipoCombustivel === 'etanol' ? 'bg-[#2389FF] text-white' : 'text-[#94A3B8] hover:text-white'
            }`}
          >
            <Droplets className="w-3.5 h-3.5" />
            Etanol
          </button>
        </div>

        <div className="grid grid-cols-3 bg-[#060C1A] border border-[#94B8FF]/15 rounded-xl p-1 gap-1">
          {(['casa', 'misto', 'eletroposto'] as const).map((id) => (
            <button
              key={id}
              type="button"
              onClick={() => setPerfilRecarga(id)}
              className={`py-2 px-1 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer ${
                perfilRecarga === id ? 'bg-[#2389FF] text-white' : 'text-[#94A3B8] hover:text-white'
              }`}
            >
              {id === 'eletroposto' ? 'Posto DC' : perfisRecarga[id].curto}
            </button>
          ))}
        </div>
      </div>

      {/* Slider */}
      <div className="mb-6">
        <div className="flex justify-between items-center mb-2">
          <label htmlFor="fuel-calc-range" className="text-xs font-medium text-[#94A3B8]">
            Gasto mensal atual ({tipoCombustivel === 'gasolina' ? 'gasolina' : 'etanol'})
          </label>
          <span className="rv-tabular text-lg sm:text-xl font-bold text-[#38BDF8]">{formatBRL(gastoCombustivel)}</span>
        </div>
        <input
          id="fuel-calc-range"
          type="range"
          min="500"
          max="5000"
          step="100"
          value={gastoCombustivel}
          onChange={(e) => setGastoCombustivel(Number(e.target.value))}
          className="rv-range-slider my-2"
          style={{
            background: `linear-gradient(90deg, #2389FF 0%, #00D4FF ${sliderPct}%, rgba(148,184,255,0.18) ${sliderPct}%)`,
          }}
          aria-label="Gasto mensal com combustível"
        />
        <div className="flex justify-between text-[11px] text-[#64748B] rv-tabular mt-1">
          <span>R$ 500</span>
          <span>≈ {calc.kmEstimadoMes.toLocaleString('pt-BR')} km/mês</span>
          <span>R$ 5.000</span>
        </div>
      </div>

      {/* Animated Visual Energy Comparison Bars */}
      <div className="space-y-4 mb-6 rv-tabular">
        <div>
          <div className="flex justify-between items-baseline text-xs mb-1.5">
            <span className="text-[#94A3B8] font-medium">
              Na bomba ({tipoCombustivel === 'gasolina' ? 'gasolina' : 'etanol'})
            </span>
            <span className="text-[#F87171] font-bold text-base">{formatBRL(gastoCombustivel)}</span>
          </div>
          <div className="h-3 rounded-full bg-[#071020] overflow-hidden border border-[#94B8FF]/12">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#475569] to-[#64748B] transition-[width] duration-300"
              style={{ width: '100%' }}
            />
          </div>
        </div>

        <div>
          <div className="flex justify-between items-baseline text-xs mb-1.5">
            <span className="text-[#7DD3FC] font-medium">
              No elétrico ({perfisRecarga[perfilRecarga].curto} · R$ {calc.custoKwh.toFixed(2).replace('.', ',')}/kWh)
            </span>
            <span className="text-[#38BDF8] font-bold text-base">{formatBRL(calc.gastoEletrico)}</span>
          </div>
          <div className="h-3 rounded-full bg-[#071020] overflow-hidden border border-[#38BDF8]/25">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#2389FF] to-[#00D4FF] shadow-[0_0_16px_rgba(0,212,255,0.75)] transition-[width] duration-300"
              style={{ width: `${electricBarWidth}%` }}
            />
          </div>
        </div>
      </div>

      {/* Economia mensal */}
      <div className="rounded-2xl p-5 text-center relative overflow-hidden bg-gradient-to-br from-[#0D2142] via-[#0B1C36] to-[#081E2B] border border-[#38BDF8]/32">
        <Zap
          className="absolute -right-2 -top-2 w-16 h-16 text-[#00D4FF]/10 pointer-events-none"
          fill="currentColor"
          aria-hidden="true"
        />
        <div className="relative z-10 rv-tabular">
          <p className="text-xs font-medium text-[#CBD5E1] mb-1">Economia estimada por mês em energia</p>
          <p className="text-3xl sm:text-4xl font-bold text-[#34D399] leading-none mb-1.5">{formatBRL(calc.economia)}</p>
          <p className="text-xs font-semibold text-[#7DD3FC]">
            Cerca de {calc.percentual}% menos gasto (R$ {calc.custoKmEletrico.toFixed(2).replace('.', ',')}/km vs R${' '}
            {calc.custoKmCombustao.toFixed(2).replace('.', ',')}/km)
          </p>
        </div>
      </div>
    </div>
  );
};

export default FuelCalculator;
