import { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  Car,
  Zap,
  Fuel,
  Wrench,
  Shield,
  FileText,
  CircleDollarSign,
  CheckCircle2,
  Droplets,
  Calendar,
  CalendarDays,
  TrendingUp,
  CircleDot,
  Settings,
  Volume2,
  VolumeX,
  Gauge,
  Sparkles,
  Battery,
  Heart,
  Brain,
  Smile,
  ChevronDown,
  ArrowRight,
  Info,
  Landmark,
  PlugZap,
} from 'lucide-react';
import {
  carrosCombustao,
  planos,
  modelos,
  perfisRecarga,
  calcularEconomia,
  formatarMoeda,
  aluguelCombustaoSemanal,
  SEMANAS_POR_MES,
  PRECO_GASOLINA_PADRAO,
  PRECO_ETANOL_PADRAO,
  DATA_REFERENCIA_PREMISSAS,
  FRANQUIA_COMBUSTAO_KM_MES,
  type TipoCombustivel,
  type PeriodoVisualizacao,
  type PerfilRecarga,
  type ModoCompraProprio,
} from '../lib/carData';
import ScrollReveal from './ScrollReveal';

// Default para sedã Comfort (Corolla GLi 2.0) e rotina integral em app (6.000 km/mês ≈ 200 km/dia)
const defaultComfortCar = carrosCombustao.find((c) => c.id === 7) ?? carrosCombustao[0];

const ComparadorSection = () => {
  const [carroSelecionado, setCarroSelecionado] = useState(defaultComfortCar);
  const [modeloEletrico, setModeloEletrico] = useState(modelos[0]);
  const [planoSelecionado, setPlanoSelecionado] = useState(planos[2]); // 6 meses (referência)
  const [kmMensal, setKmMensal] = useState(6000);
  const [tipoCombustivel, setTipoCombustivel] = useState<TipoCombustivel>('gasolina');
  const [precoGasolina, setPrecoGasolina] = useState(PRECO_GASOLINA_PADRAO);
  const [precoEtanol, setPrecoEtanol] = useState(PRECO_ETANOL_PADRAO);
  const [perfilRecarga, setPerfilRecarga] = useState<PerfilRecarga>('misto');
  const [modoProprio, setModoProprio] = useState<ModoCompraProprio>('financiado');
  const [periodoVisualizacao, setPeriodoVisualizacao] = useState<PeriodoVisualizacao>('mensal');

  const precoCombustivel = tipoCombustivel === 'gasolina' ? precoGasolina : precoEtanol;

  const resultado = useMemo(
    () =>
      calcularEconomia(carroSelecionado, kmMensal, precoCombustivel, planoSelecionado, tipoCombustivel, {
        perfilRecarga,
        modoProprio,
        modeloEletrico,
      }),
    [
      carroSelecionado,
      kmMensal,
      precoCombustivel,
      planoSelecionado,
      tipoCombustivel,
      perfilRecarga,
      modoProprio,
      modeloEletrico,
    ]
  );

  const ajustarPeriodo = (valorMensal: number) => {
    if (periodoVisualizacao === 'semanal') return valorMensal / SEMANAS_POR_MES;
    if (periodoVisualizacao === 'anual') return valorMensal * 12;
    return valorMensal;
  };

  const getLabelPeriodo = () => {
    if (periodoVisualizacao === 'semanal') return 'semanal';
    if (periodoVisualizacao === 'anual') return 'anual';
    return 'mensal';
  };

  const temExcedenteCombustao = resultado.combustaoAlugado.excedenteKm > 0;

  const linhasComparacao = [
    {
      label: 'Combustível / Energia',
      sublabel:
        resultado.eletrico.descontoRecargasGratis > 0
          ? `Já desconta ${planoSelecionado.recargasGratisMes} recarga(s) grátis/mês`
          : undefined,
      proprio: ajustarPeriodo(resultado.combustao.combustivel),
      alugadoCombustao: ajustarPeriodo(resultado.combustaoAlugado.combustivel),
      eletrico: ajustarPeriodo(resultado.eletrico.energia),
      icon: tipoCombustivel === 'gasolina' ? Fuel : Droplets,
    },
    {
      label: `Depreciação (${resultado.combustao.taxaDepreciacaoAnualPct}%/ano)`,
      proprio: ajustarPeriodo(resultado.combustao.depreciacao),
      alugadoCombustao: 0,
      eletrico: 0,
      icon: CircleDollarSign,
    },
    {
      label: 'Revisões (10k km)',
      sublabel: resultado.eletrico.ehAssinatura50 ? 'Na Assinatura 36m: 50% motorista' : undefined,
      proprio: ajustarPeriodo(resultado.combustao.revisao),
      alugadoCombustao: 0,
      eletrico: ajustarPeriodo(resultado.eletrico.revisao),
      icon: Settings,
    },
    {
      label: 'Pneus',
      sublabel: resultado.eletrico.ehAssinatura50 ? 'Na Assinatura 36m: 50% motorista' : undefined,
      proprio: ajustarPeriodo(resultado.combustao.pneus),
      alugadoCombustao: 0,
      eletrico: ajustarPeriodo(resultado.eletrico.pneus),
      icon: CircleDot,
    },
    {
      label: 'Manutenção corretiva',
      sublabel: resultado.eletrico.ehAssinatura50 ? 'Na Assinatura 36m: 50% motorista' : undefined,
      proprio: ajustarPeriodo(resultado.combustao.manutencaoGeral),
      alugadoCombustao: 0,
      eletrico: ajustarPeriodo(resultado.eletrico.manutencaoGeral),
      icon: Wrench,
    },
    {
      label: 'Seguro app (EAR)',
      sublabel: resultado.eletrico.ehAssinatura50 ? 'Na Assinatura 36m: 50% motorista' : undefined,
      proprio: ajustarPeriodo(resultado.combustao.seguro),
      alugadoCombustao: 0,
      eletrico: ajustarPeriodo(resultado.eletrico.seguro),
      icon: Shield,
    },
    {
      label: 'IPVA PR (1,9%) + Licenc.',
      sublabel: resultado.eletrico.ehAssinatura50 ? 'Na Assinatura 36m: 50% motorista' : undefined,
      proprio: ajustarPeriodo(resultado.combustao.ipva),
      alugadoCombustao: 0,
      eletrico: ajustarPeriodo(resultado.eletrico.ipva),
      icon: FileText,
    },
    {
      label: modoProprio === 'financiado' ? 'Juros financ. (48x) + entrada' : 'Custo de capital (CDI líq.)',
      proprio: ajustarPeriodo(resultado.combustao.custoCapital),
      alugadoCombustao: 0,
      eletrico: 0,
      icon: Landmark,
      noInclLabel: true,
    },
    {
      label: temExcedenteCombustao
        ? `Aluguel combustão (+ exced. >${(FRANQUIA_COMBUSTAO_KM_MES / 1000).toFixed(0)}k km)`
        : 'Aluguel combustão',
      proprio: 0,
      alugadoCombustao: ajustarPeriodo(resultado.combustaoAlugado.aluguel),
      eletrico: 0,
      icon: Car,
    },
    {
      label: 'Aluguel elétrico (RodaVolt)',
      proprio: 0,
      alugadoCombustao: 0,
      eletrico: ajustarPeriodo(resultado.eletrico.aluguel),
      icon: Zap,
    },
    {
      label: 'Valor de referência',
      proprio: carroSelecionado.valor,
      alugadoCombustao: carroSelecionado.valor,
      eletrico: modeloEletrico.valorReferencia,
      icon: Car,
      isValue: true,
    },
  ];

  const diffProprio =
    periodoVisualizacao === 'semanal'
      ? resultado.economiaSemanal
      : periodoVisualizacao === 'anual'
        ? resultado.economiaAnual
        : resultado.economiaMensal;

  const diffAlugado =
    periodoVisualizacao === 'semanal'
      ? resultado.economiaSemanalVsAlugado
      : periodoVisualizacao === 'anual'
        ? resultado.economiaAnualVsAlugado
        : resultado.economiaMensalVsAlugado;

  const pctProprio = Number(resultado.percentualEconomia);
  const pctAlugado = Number(resultado.percentualEconomiaVsAlugado);

  const kmPercent = ((kmMensal - 1000) / (8000 - 1000)) * 100;
  const gasPercent = ((precoGasolina - 5.5) / (8.0 - 5.5)) * 100;
  const ethPercent = ((precoEtanol - 3.2) / (6.0 - 3.2)) * 100;

  return (
    <section id="comparador" className="py-4 sm:py-6 bg-transparent relative">
      <div className="pc-shell relative z-10">
        {/* Toggle Período */}
        <div className="flex justify-center mb-7">
          <div className="inline-flex bg-[#081020] rounded-full p-1 border border-[#94B8FF]/18">
            {[
              { id: 'semanal' as const, label: 'Semanal', icon: Calendar },
              { id: 'mensal' as const, label: 'Mensal', icon: CalendarDays },
              { id: 'anual' as const, label: 'Anual', icon: TrendingUp },
            ].map((item) => {
              const Icon = item.icon;
              const active = periodoVisualizacao === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setPeriodoVisualizacao(item.id)}
                  className={`flex items-center gap-1.5 sm:gap-2 px-4 sm:px-5 py-2.5 rounded-full font-semibold text-xs sm:text-sm whitespace-nowrap transition-[background-color,color,box-shadow] duration-200 cursor-pointer ${
                    active
                      ? 'bg-[#2389FF] text-white shadow-[0_6px_20px_-4px_rgba(35,137,255,0.65)]'
                      : 'text-[#94A3B8] hover:text-white'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {item.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Painel de Configurações */}
        <div className="card-premium mb-7 p-5 sm:p-8">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-6">
            {/* Tipo de Combustível */}
            <div>
              <label className="text-[13px] font-semibold text-[#94A3B8] mb-2.5 block">Tipo de combustível</label>
              <div className="flex bg-[#060C1A] border border-[#94B8FF]/15 rounded-xl p-1">
                <button
                  type="button"
                  onClick={() => setTipoCombustivel('gasolina')}
                  className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-semibold transition-[background-color,color,box-shadow] duration-200 cursor-pointer ${
                    tipoCombustivel === 'gasolina'
                      ? 'bg-[#2389FF] text-white shadow-[0_6px_18px_-4px_rgba(35,137,255,0.6)]'
                      : 'text-[#94A3B8] hover:text-white'
                  }`}
                >
                  <Fuel className="w-4 h-4" />
                  Gasolina
                </button>
                <button
                  type="button"
                  onClick={() => setTipoCombustivel('etanol')}
                  className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-semibold transition-[background-color,color,box-shadow] duration-200 cursor-pointer ${
                    tipoCombustivel === 'etanol'
                      ? 'bg-[#2389FF] text-white shadow-[0_6px_18px_-4px_rgba(35,137,255,0.6)]'
                      : 'text-[#94A3B8] hover:text-white'
                  }`}
                >
                  <Droplets className="w-4 h-4" />
                  Etanol
                </button>
              </div>
            </div>

            {/* Seletor de Carro */}
            <div>
              <label htmlFor="comparador-modelo" className="text-[13px] font-semibold text-[#94A3B8] mb-2.5 block">
                Modelo de referência
              </label>
              <div className="relative">
                <select
                  id="comparador-modelo"
                  aria-label="Modelo para comparação"
                  value={carroSelecionado.id}
                  onChange={(e) => {
                    const carro = carrosCombustao.find((c) => c.id === Number(e.target.value));
                    if (carro) setCarroSelecionado(carro);
                  }}
                  className="w-full appearance-none rounded-xl border border-[#94B8FF]/18 bg-[#060C1A] px-3.5 py-2.5 pr-9 text-sm text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38BDF8]"
                >
                  {carrosCombustao.map((carro) => (
                    <option key={carro.id} value={carro.id} className="bg-[#0B1324] text-white">
                      {carro.categoria === 'Comfort' ? 'Comfort' : 'X'} · {carro.marca} {carro.modelo}
                    </option>
                  ))}
                </select>
                <ChevronDown className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#94A3B8]" />
              </div>
            </div>

            {/* Quilometragem */}
            <div>
              <label htmlFor="comparador-km" className="text-[13px] font-semibold text-[#94A3B8] mb-2 block">
                Km mensal:{' '}
                <span className="rv-tabular text-[#38BDF8] font-bold">{kmMensal.toLocaleString('pt-BR')} km</span>
              </label>
              <input
                id="comparador-km"
                type="range"
                aria-label="Quilometragem mensal"
                value={kmMensal}
                onChange={(e) => setKmMensal(Number(e.target.value))}
                min={1000}
                max={8000}
                step={100}
                className="rv-range-slider my-3.5"
                style={{
                  background: `linear-gradient(90deg, #2389FF 0%, #00D4FF ${kmPercent}%, rgba(148,184,255,0.18) ${kmPercent}%)`,
                }}
              />
              <div className="flex justify-between text-xs text-[#64748B] rv-tabular">
                <span>1.000 km</span>
                <span>8.000 km</span>
              </div>
            </div>

            {/* Preço do Combustível */}
            <div>
              {tipoCombustivel === 'gasolina' ? (
                <>
                  <label htmlFor="comparador-gasolina" className="text-[13px] font-semibold text-[#94A3B8] mb-2 block">
                    Gasolina (Maringá/PR):{' '}
                    <span className="rv-tabular text-[#E2EEFF] font-bold">
                      R$ {precoGasolina.toFixed(2).replace('.', ',')}
                    </span>
                  </label>
                  <input
                    id="comparador-gasolina"
                    type="range"
                    aria-label="Preço da gasolina"
                    value={precoGasolina}
                    onChange={(e) => setPrecoGasolina(Number(e.target.value))}
                    min={5.5}
                    max={8.0}
                    step={0.05}
                    className="rv-range-slider my-3.5"
                    style={{
                      background: `linear-gradient(90deg, #2389FF 0%, #00D4FF ${gasPercent}%, rgba(148,184,255,0.18) ${gasPercent}%)`,
                    }}
                  />
                  <div className="flex justify-between text-xs text-[#64748B] rv-tabular">
                    <span>R$ 5,50</span>
                    <span>R$ 8,00</span>
                  </div>
                </>
              ) : (
                <>
                  <label htmlFor="comparador-etanol" className="text-[13px] font-semibold text-[#94A3B8] mb-2 block">
                    Etanol (Maringá/PR):{' '}
                    <span className="rv-tabular text-[#E2EEFF] font-bold">
                      R$ {precoEtanol.toFixed(2).replace('.', ',')}
                    </span>
                  </label>
                  <input
                    id="comparador-etanol"
                    type="range"
                    aria-label="Preço do etanol"
                    value={precoEtanol}
                    onChange={(e) => setPrecoEtanol(Number(e.target.value))}
                    min={3.2}
                    max={6.0}
                    step={0.05}
                    className="rv-range-slider my-3.5"
                    style={{
                      background: `linear-gradient(90deg, #2389FF 0%, #00D4FF ${ethPercent}%, rgba(148,184,255,0.18) ${ethPercent}%)`,
                    }}
                  />
                  <div className="flex justify-between text-xs text-[#64748B] rv-tabular">
                    <span>R$ 3,20</span>
                    <span>R$ 6,00</span>
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Linha 2: Elétrico RodaVolt + Perfil de Recarga + Forma de Compra do Carro Próprio */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-5 mt-5 pt-5 border-t border-[#94B8FF]/12">
            <div>
              <label className="text-[13px] font-semibold text-[#94A3B8] mb-2 flex items-center gap-1.5">
                <Zap className="w-3.5 h-3.5 text-[#38BDF8]" />
                Qual elétrico RodaVolt?
              </label>
              <div className="grid grid-cols-2 bg-[#060C1A] border border-[#94B8FF]/15 rounded-xl p-1 gap-1">
                {modelos.map((m) => {
                  const active = modeloEletrico.id === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setModeloEletrico(m)}
                      className={`py-2 px-2.5 rounded-lg text-xs font-semibold transition-[background-color,color,box-shadow] duration-200 cursor-pointer text-center ${
                        active
                          ? 'bg-[#2389FF] text-white shadow-[0_6px_18px_-4px_rgba(35,137,255,0.6)]'
                          : 'text-[#94A3B8] hover:text-white'
                      }`}
                    >
                      <span className="block truncate">{m.nomeCurto}</span>
                      <span className={`block text-[10.5px] rv-tabular ${active ? 'text-[#E0F2FE]' : 'text-[#64748B]'}`}>
                        {m.bateriaKwh} kWh · {m.statusDisponibilidade === 'lancamento_em_breve' ? 'Em breve · 0 km' : 'Indisponível · Fila'}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="text-[13px] font-semibold text-[#94A3B8] mb-2 flex items-center gap-1.5">
                <PlugZap className="w-3.5 h-3.5 text-[#38BDF8]" />
                Onde você recarrega o elétrico?
              </label>
              <div className="grid grid-cols-3 bg-[#060C1A] border border-[#94B8FF]/15 rounded-xl p-1 gap-1">
                {(['casa', 'misto', 'eletroposto'] as const).map((id) => {
                  const cfg = perfisRecarga[id];
                  const active = perfilRecarga === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setPerfilRecarga(id)}
                      className={`py-2 px-2 rounded-lg text-xs font-semibold transition-[background-color,color,box-shadow] duration-200 cursor-pointer text-center ${
                        active
                          ? 'bg-[#2389FF] text-white shadow-[0_6px_18px_-4px_rgba(35,137,255,0.6)]'
                          : 'text-[#94A3B8] hover:text-white'
                      }`}
                    >
                      <span className="block">{cfg.curto}</span>
                      <span className={`block text-[10.5px] rv-tabular ${active ? 'text-[#E0F2FE]' : 'text-[#64748B]'}`}>
                        R$ {cfg.custoKwh.toFixed(2).replace('.', ',')}/kWh
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="text-[13px] font-semibold text-[#94A3B8] mb-2 flex items-center gap-1.5">
                <Landmark className="w-3.5 h-3.5 text-[#94A3B8]" />
                No comparativo, o carro próprio seria:
              </label>
              <div className="grid grid-cols-2 bg-[#060C1A] border border-[#94B8FF]/15 rounded-xl p-1 gap-1">
                <button
                  type="button"
                  onClick={() => setModoProprio('financiado')}
                  className={`py-2 px-3 rounded-lg text-xs font-semibold transition-[background-color,color,box-shadow] duration-200 cursor-pointer text-center ${
                    modoProprio === 'financiado'
                      ? 'bg-[#2389FF] text-white shadow-[0_6px_18px_-4px_rgba(35,137,255,0.6)]'
                      : 'text-[#94A3B8] hover:text-white'
                  }`}
                >
                  <span className="block">Financiado (48x)</span>
                  <span
                    className={`block text-[10.5px] ${modoProprio === 'financiado' ? 'text-[#E0F2FE]' : 'text-[#64748B]'}`}
                  >
                    20% entrada · 1,85% a.m.
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setModoProprio('avista')}
                  className={`py-2 px-3 rounded-lg text-xs font-semibold transition-[background-color,color,box-shadow] duration-200 cursor-pointer text-center ${
                    modoProprio === 'avista'
                      ? 'bg-[#2389FF] text-white shadow-[0_6px_18px_-4px_rgba(35,137,255,0.6)]'
                      : 'text-[#94A3B8] hover:text-white'
                  }`}
                >
                  <span className="block">Quitado à vista</span>
                  <span
                    className={`block text-[10.5px] ${modoProprio === 'avista' ? 'text-[#E0F2FE]' : 'text-[#64748B]'}`}
                  >
                    Custo de capital 0,9% a.m.
                  </span>
                </button>
              </div>
            </div>
          </div>

          {/* Info Cards + Seletor de Plano */}
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-3.5 mt-5 pt-5 border-t border-[#94B8FF]/12 items-stretch">
            <div className="p-3.5 bg-[#071020] border border-[#94B8FF]/10 rounded-xl flex flex-col justify-center text-center">
              <p className="text-xs text-[#94A3B8]">Consumo urbano est.</p>
              <p className="rv-tabular font-bold text-white mt-0.5">
                {resultado.combustao.consumoUsado.toFixed(1).replace('.', ',')} km/l
              </p>
            </div>
            <div className="p-3.5 bg-[#071020] border border-[#94B8FF]/10 rounded-xl flex flex-col justify-center text-center">
              <p className="text-xs text-[#94A3B8]">Energia elétrica</p>
              <p className="rv-tabular font-bold text-white mt-0.5">
                R$ {resultado.eletrico.custoKwhUsado.toFixed(2).replace('.', ',')}/kWh
              </p>
            </div>
            <div className="p-3.5 bg-[#071020] border border-[#94B8FF]/10 rounded-xl flex flex-col justify-center text-center">
              <p className="text-xs text-[#94A3B8]">Aluguel combustão</p>
              <p className="rv-tabular font-bold text-white mt-0.5">
                {formatarMoeda(aluguelCombustaoSemanal[carroSelecionado.categoria])}/sem
              </p>
            </div>
            <div className="p-3.5 bg-[#2389FF]/12 border border-[#38BDF8]/35 rounded-xl flex flex-col justify-center text-center">
              <p className="text-xs text-[#7DD3FC]">Plano elétrico (ref.)</p>
              <p className="rv-tabular font-bold text-[#38BDF8] mt-0.5">{formatarMoeda(planoSelecionado.preco)}/sem</p>
            </div>
            <div className="col-span-2 lg:col-span-1 flex flex-col justify-center">
              <label htmlFor="comparador-plano" className="text-xs font-semibold text-[#94A3B8] mb-1.5 block">
                Plano RodaVolt (ref.)
              </label>
              <div className="relative">
                <select
                  id="comparador-plano"
                  aria-label="Plano RodaVolt"
                  value={planoSelecionado.id}
                  onChange={(e) => {
                    const plano = planos.find((p) => p.id === Number(e.target.value));
                    if (plano) setPlanoSelecionado(plano);
                  }}
                  className="w-full appearance-none rounded-xl border border-[#38BDF8]/30 bg-[#060C1A] px-3 py-2.5 pr-8 text-xs sm:text-sm text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38BDF8]"
                >
                  {planos.map((plano) => (
                    <option key={plano.id} value={plano.id} className="bg-[#0B1324] text-white">
                      {plano.nome} · {formatarMoeda(plano.preco)}/sem
                      {plano.custosDivididos50 ? ' (50/50 · carro seu)' : plano.desconto > 0 ? ` (-${plano.desconto}%)` : ''}
                    </option>
                  ))}
                </select>
                <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#38BDF8]" />
              </div>
            </div>
          </div>

          {resultado.eletrico.ehAssinatura50 && (
            <div className="mt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-emerald-400/35 bg-emerald-500/10 px-4 py-3 text-xs sm:text-[13px] text-emerald-100">
              <div className="flex items-start gap-2.5">
                <Info className="w-4 h-4 shrink-0 mt-0.5 text-emerald-300" aria-hidden="true" />
                <p>
                  <strong className="text-white">Plano Assinatura 36 meses (R$ 1.700/sem):</strong> a tabela abaixo já
                  considera a sua metade (50%) estimada de seguro, IPVA, revisões, pneus e manutenção. Diferencial
                  exclusivo: ao concluir os 36 meses,{' '}
                  <strong className="text-emerald-300">o carro passa a ser seu patrimônio</strong>!
                </p>
              </div>
              <a
                href="#patrimonio-assinatura"
                className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-emerald-400/40 bg-emerald-500/15 px-3 py-1.5 text-xs font-bold text-emerald-200 transition hover:bg-emerald-500/25 hover:text-white"
              >
                Ver gráfico de 5 anos e patrimônio
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </a>
            </div>
          )}
        </div>

        {/* Tabela de Comparação - 3 Colunas */}
        <p className="pc-table-hint">Deslize a tabela para os lados para comparar as três opções →</p>
        <div
          className="pc-comparison-table card-premium overflow-hidden p-0"
          role="region"
          aria-label="Tabela comparativa de custos"
          tabIndex={0}
        >
          {/* Header */}
          <div className="grid grid-cols-4 gap-1 sm:gap-2 bg-[#081122] font-semibold text-xs sm:text-sm border-b border-[#94B8FF]/14">
            <div className="p-3 sm:p-4 text-[#94A3B8] flex items-center">Categoria</div>
            <div className="p-3 sm:p-4 text-center">
              <div className="text-[#CBD5E1] text-xs sm:text-sm font-bold">Próprio</div>
              <div className="text-[11px] text-[#64748B] hidden sm:block">
                {modoProprio === 'financiado' ? 'Financiado' : 'Quitado'}
              </div>
            </div>
            <div className="p-3 sm:p-4 text-center">
              <div className="text-[#CBD5E1] text-xs sm:text-sm font-bold">Alugado</div>
              <div className="text-[11px] text-[#64748B] hidden sm:block">Combustão</div>
            </div>
            <div className="p-3 sm:p-4 text-center rv-electric-col-cell border-t-2 border-[#00D4FF]">
              <div className="inline-flex items-center gap-1.5 text-[#38BDF8] text-xs sm:text-sm font-bold">
                <Zap className="w-3.5 h-3.5 text-[#00D4FF]" />
                Elétrico
              </div>
              <div className="text-[11px] text-[#7DD3FC] hidden sm:block">RodaVolt</div>
            </div>
          </div>

          {linhasComparacao.map((linha) => (
            <div
              key={linha.label}
              className="grid grid-cols-4 gap-1 sm:gap-2 border-t border-[#94B8FF]/10 items-center rv-tabular"
            >
              <div className="p-3 sm:px-4 sm:py-3.5 flex items-center gap-2">
                <linha.icon className="w-4 h-4 text-[#64748B] shrink-0" />
                <div>
                  <span className="text-xs sm:text-sm text-[#E2EEFF] leading-tight block">{linha.label}</span>
                  {linha.sublabel && (
                    <span className="text-[10.5px] text-[#34D399] block mt-0.5">{linha.sublabel}</span>
                  )}
                </div>
              </div>

              {/* Próprio Combustão */}
              <div className="p-3 sm:py-3.5 text-center">
                {linha.isValue ? (
                  <span className="font-semibold text-[#94A3B8] text-xs sm:text-sm">{formatarMoeda(linha.proprio)}</span>
                ) : (
                  <span className={`font-medium text-xs sm:text-sm ${linha.proprio > 0 ? 'text-[#CBD5E1]' : 'text-[#475569]'}`}>
                    {linha.proprio > 0 ? formatarMoeda(linha.proprio) : '—'}
                  </span>
                )}
              </div>

              {/* Alugado Combustão */}
              <div className="p-3 sm:py-3.5 text-center">
                {linha.isValue ? (
                  <span className="font-semibold text-[#94A3B8] text-xs sm:text-sm">
                    {formatarMoeda(linha.alugadoCombustao)}
                  </span>
                ) : (
                  <span
                    className={`font-medium text-xs sm:text-sm ${
                      linha.alugadoCombustao > 0
                        ? 'text-[#CBD5E1]'
                        : linha.proprio > 0 && !linha.noInclLabel
                          ? 'text-[#64748B]'
                          : 'text-[#475569]'
                    }`}
                  >
                    {linha.alugadoCombustao > 0
                      ? formatarMoeda(linha.alugadoCombustao)
                      : linha.proprio > 0 && !linha.noInclLabel
                        ? 'Incl.'
                        : '—'}
                  </span>
                )}
              </div>

              {/* Elétrico RodaVolt */}
              <div className="p-3 sm:py-3.5 text-center rv-electric-col-cell h-full flex items-center justify-center">
                {linha.isValue ? (
                  <span className="font-bold text-[#7DD3FC] text-xs sm:text-sm">{formatarMoeda(linha.eletrico)}</span>
                ) : (
                  <span
                    className={`font-semibold text-xs sm:text-sm ${
                      linha.eletrico > 0
                        ? 'text-[#E0F2FE]'
                        : linha.proprio > 0 && !linha.noInclLabel
                          ? 'text-[#34D399]'
                          : 'text-[#475569]'
                    }`}
                  >
                    {linha.eletrico > 0
                      ? formatarMoeda(linha.eletrico)
                      : linha.proprio > 0 && !linha.noInclLabel
                        ? 'Incl.'
                        : '—'}
                  </span>
                )}
              </div>
            </div>
          ))}

          {/* Total */}
          <div className="grid grid-cols-4 gap-1 sm:gap-2 bg-[#081122] border-t border-[#38BDF8]/30 items-center rv-tabular">
            <div className="p-4 font-bold text-xs sm:text-base text-white">
              Total / {periodoVisualizacao === 'semanal' ? 'sem' : periodoVisualizacao === 'anual' ? 'ano' : 'mês'}
            </div>
            <div className="p-4 text-center">
              <span className="text-sm sm:text-xl font-bold text-[#94A3B8]">
                {formatarMoeda(ajustarPeriodo(resultado.combustao.total))}
              </span>
            </div>
            <div className="p-4 text-center">
              <span className="text-sm sm:text-xl font-bold text-[#CBD5E1]">
                {formatarMoeda(ajustarPeriodo(resultado.combustaoAlugado.total))}
              </span>
            </div>
            <div className="p-4 text-center rv-electric-col-cell">
              <span className="text-base sm:text-2xl font-bold text-[#38BDF8]">
                {formatarMoeda(ajustarPeriodo(resultado.eletrico.total))}
              </span>
            </div>
          </div>

          {/* Resultado Resumo — 100% Honesto e Realista */}
          <div className="p-5 sm:p-8 bg-gradient-to-r from-[#0B1A33] via-[#0E2242] to-[#0A1930] border-t border-[#38BDF8]/20">
            <p className="text-center text-[#94A3B8] text-sm sm:text-base mb-5">
              Comparativo {getLabelPeriodo()} estimado do {modeloEletrico.nome} ({kmMensal.toLocaleString('pt-BR')} km/mês · recarga{' '}
              {perfisRecarga[perfilRecarga].curto.toLowerCase()})
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6 max-w-3xl mx-auto rv-tabular">
              {/* vs Próprio Combustão */}
              <div className="text-center p-5 bg-[#060E1D]/85 rounded-2xl border border-[#38BDF8]/22">
                <p className="text-xs sm:text-sm text-[#94A3B8] mb-1.5">
                  vs Próprio {modoProprio === 'financiado' ? 'Financiado' : 'Quitado'} ({carroSelecionado.modelo})
                </p>
                {diffProprio > 0 ? (
                  <>
                    <p className="text-3xl sm:text-4xl font-bold text-gradient-gold mb-1.5">
                      +{formatarMoeda(diffProprio)}
                    </p>
                    <div className="inline-flex items-center gap-1.5 text-[#34D399] text-xs sm:text-sm font-semibold">
                      <CheckCircle2 className="w-4 h-4" />
                      <span>{pctProprio}% de economia</span>
                    </div>
                  </>
                ) : (
                  <>
                    <p className="text-2xl sm:text-3xl font-bold text-[#F87171] mb-1.5">
                      {formatarMoeda(Math.abs(diffProprio))}
                    </p>
                    <div className="inline-flex items-center gap-1.5 text-[#94A3B8] text-xs sm:text-sm">
                      <Info className="w-3.5 h-3.5" />
                      <span>Diferença a mais nessa quilometragem</span>
                    </div>
                  </>
                )}
              </div>

              {/* vs Alugado Combustão */}
              <div className="text-center p-5 bg-[#060E1D]/85 rounded-2xl border border-[#38BDF8]/22">
                <p className="text-xs sm:text-sm text-[#94A3B8] mb-1.5">vs Alugado a Combustão ({carroSelecionado.categoria})</p>
                {diffAlugado > 0 ? (
                  <>
                    <p className="text-3xl sm:text-4xl font-bold text-gradient-gold mb-1.5">
                      +{formatarMoeda(diffAlugado)}
                    </p>
                    <div className="inline-flex items-center gap-1.5 text-[#34D399] text-xs sm:text-sm font-semibold">
                      <CheckCircle2 className="w-4 h-4" />
                      <span>{pctAlugado}% de economia</span>
                    </div>
                  </>
                ) : (
                  <>
                    <p className="text-2xl sm:text-3xl font-bold text-[#F87171] mb-1.5">
                      {formatarMoeda(Math.abs(diffAlugado))}
                    </p>
                    <div className="inline-flex items-center gap-1.5 text-[#94A3B8] text-xs sm:text-sm">
                      <Info className="w-3.5 h-3.5" />
                      <span>Diferença por categoria elétrica superior</span>
                    </div>
                  </>
                )}
              </div>
            </div>

            {periodoVisualizacao !== 'anual' && resultado.economiaAnual > 0 && (
              <p className="text-center text-sm sm:text-base text-[#CBD5E1] mt-5 rv-tabular">
                Em 12 meses, a economia frente ao carro próprio chega a{' '}
                <span className="text-[#34D399] font-bold">{formatarMoeda(resultado.economiaAnual)}</span>.
              </p>
            )}

            <p className="text-center text-[11.5px] text-[#64748B] mt-4 max-w-3xl mx-auto leading-relaxed">
              Premissas de referência Paraná ({DATA_REFERENCIA_PREMISSAS}): IPVA 1,9% + licenciamento, seguro EAR estimado, depreciação ajustada por km, consumo urbano estimado (−12% vs Inmetro) e {modeloEletrico.nome} a {modeloEletrico.premissaResumo}. Não inclui caução nem eventual franquia de km do plano elétrico — confirme as condições na contratação.
            </p>
          </div>
        </div>

        {/* Qualidade de Vida */}
        <ScrollReveal>
          <div className="mt-20">
            <div className="text-center mb-10">
              <h3 className="text-3xl sm:text-4xl font-bold text-white mb-3">
                Chegue em casa <span className="text-gradient-gold">menos cansado</span>
              </h3>
              <p className="text-[#94A3B8] max-w-[54ch] mx-auto text-[15.5px]">
                Além da previsibilidade financeira, dirigir um elétrico reduz o desgaste físico de turnos longos no trânsito.
              </p>
            </div>

            <div className="grid md:grid-cols-2 gap-6 max-w-5xl mx-auto">
              {/* Card Combustão */}
              <div className="rv-qol-legacy p-6 sm:p-7">
                <div className="flex items-center gap-3.5 mb-6">
                  <div className="w-10 h-10 rounded-xl bg-[#1E293B] border border-[#334155] flex items-center justify-center text-[#94A3B8]">
                    <Fuel className="w-5 h-5" />
                  </div>
                  <h4 className="text-xl font-bold text-[#CBD5E1]">Carro a combustão</h4>
                </div>

                <div className="space-y-4">
                  {[
                    { icon: Volume2, t: 'Ruído contínuo do motor', d: 'Barulho constante aumenta a fadiga auditiva ao longo do turno.' },
                    { icon: Gauge, t: 'Vibrações constantes', d: 'Motor e escapamento transmitem trepidação contínua ao volante e banco.' },
                    { icon: Wrench, t: 'Câmbio e manutenção pesada', d: 'Trânsito anda-e-para desgasta embreagem, câmbio, freios e exige paradas frequentes em oficina.' },
                    { icon: Brain, t: 'Maior carga mental', d: 'Preocupação recorrente com óleo, velas, correia, filtros e embreagem.' },
                  ].map((item) => (
                    <div key={item.t} className="flex items-start gap-3.5 py-2.5 border-b border-[#94A3B8]/10 last:border-0">
                      <item.icon className="w-4 h-4 text-[#64748B] mt-1 shrink-0" />
                      <div>
                        <p className="font-semibold text-[#E2E8F0] text-[14.5px]">{item.t}</p>
                        <p className="text-[13.5px] text-[#94A3B8] mt-0.5">{item.d}</p>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="mt-6 pt-4 border-t border-[#94A3B8]/15">
                  <p className="text-xs text-[#64748B]">Após 10h de trabalho</p>
                  <p className="text-[15.5px] font-bold text-[#94A3B8] mt-0.5">Maior desgaste físico e mental</p>
                </div>
              </div>

              {/* Card Elétrico */}
              <div className="rv-qol-electric p-6 sm:p-7">
                <div className="flex items-center gap-3.5 mb-6">
                  <div className="w-10 h-10 rounded-xl bg-[#2389FF]/18 border border-[#38BDF8]/40 flex items-center justify-center text-[#00D4FF]">
                    <Zap className="w-5 h-5" />
                  </div>
                  <h4 className="text-xl font-bold text-white">{modeloEletrico.nomeCurto} elétrico</h4>
                </div>

                <div className="space-y-4">
                  {[
                    { icon: VolumeX, t: 'Silêncio na cabine', d: 'Motor elétrico quase inaudível preserva sua concentração e o conforto do passageiro.' },
                    { icon: Sparkles, t: 'Zero vibração mecânica', d: 'Rodagem linear e suave mesmo em jornadas intensas pela cidade.' },
                    { icon: Battery, t: 'Torque instantâneo sem marchas', d: 'Retomadas rápidas e direção leve no trânsito pesado.' },
                    { icon: Heart, t: 'Manutenção simplificada', d: 'Sem óleo, correia ou embreagem — e com revisão preventiva inclusa no plano.' },
                  ].map((item) => (
                    <div key={item.t} className="flex items-start gap-3.5 py-2.5 border-b border-[#38BDF8]/12 last:border-0">
                      <item.icon className="w-4 h-4 text-[#38BDF8] mt-1 shrink-0" />
                      <div>
                        <p className="font-semibold text-white text-[14.5px]">{item.t}</p>
                        <p className="text-[13.5px] text-[#B8C9E0] mt-0.5">{item.d}</p>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="mt-6 pt-4 border-t border-[#38BDF8]/22">
                  <p className="text-xs text-[#7DD3FC]">Após 10h de trabalho</p>
                  <p className="text-[15.5px] font-bold text-[#38BDF8] mt-0.5">Direção silenciosa e menos fadiga</p>
                </div>
              </div>
            </div>

            {/* 4 benefícios finais */}
            <div className="mt-8 grid grid-cols-2 md:grid-cols-4 gap-4 max-w-5xl mx-auto">
              {[
                { icon: Smile, label: 'Menos estresse', desc: 'Direção tranquila' },
                { icon: Heart, label: 'Mais saúde', desc: 'Menos fadiga muscular' },
                { icon: Brain, label: 'Mente leve', desc: 'Zero surpresa mecânica' },
                { icon: Battery, label: 'Mais energia', desc: 'Para sua família' },
              ].map((item) => (
                <div key={item.label} className="rv-card-electric text-center p-4">
                  <div className="w-10 h-10 rounded-xl bg-[#2389FF]/14 border border-[#38BDF8]/25 flex items-center justify-center mx-auto mb-2.5 text-[#38BDF8]">
                    <item.icon className="w-4 h-4" />
                  </div>
                  <p className="font-bold text-white text-sm">{item.label}</p>
                  <p className="text-xs text-[#94A3B8] mt-0.5">{item.desc}</p>
                </div>
              ))}
            </div>

            <div className="text-center mt-10">
              <Link
                to={`/quero-alugar?fila=${modeloEletrico.id}&plano=${planoSelecionado.slug}`}
                className="rv-btn-electric px-8"
              >
                Entrar na fila de espera
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </ScrollReveal>
      </div>
    </section>
  );
};

export default ComparadorSection;
