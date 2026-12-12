import { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  BatteryCharging,
  Building2,
  Calculator,
  CheckCircle2,
  Clock,
  Cpu,
  Flame,
  Gauge,
  Play,
  PlugZap,
  ShieldCheck,
  Sparkles,
  Square,
  TrendingUp,
  Zap,
} from 'lucide-react';
import { Card } from '@/shared/components/ui/card';
import { Badge } from '@/shared/components/ui/badge';
import { Button } from '@/shared/components/ui/button';
import { formatMoeda } from '@/shared/lib/format';
import { cn } from '@/shared/lib/utils';
import {
  PRESETS_ELETROPOSTO,
  calcularEletroposto,
  type PremissasEletroposto,
  type PresetEletropostoId,
} from '../intelligence/simuladorEletroposto';

type AbaEletroposto = 'simulador' | 'piloto_ocpp';

type PerfilRecarga = 'frota_rodavolt' | 'visitante';

interface BaiaPiloto {
  id: string;
  codigo: string;
  tipo: 'DC' | 'AC';
  conector: string;
  potenciaMaxKw: number;
  status: 'disponivel' | 'carregando';
  perfil?: PerfilRecarga;
  veiculoLabel?: string;
  potenciaAtualKw: number;
  kwhEntregue: number;
  segundosDecorridos: number;
  socEstimadoPct: number;
  tarifaKwh: number;
}

interface SessaoPilotoHistorico {
  id: string;
  baia: string;
  perfil: PerfilRecarga;
  veiculo: string;
  kwh: number;
  duracaoMin: number;
  valorTotal: number;
  encerradaEm: string;
}

const BAIAS_INICIAIS: BaiaPiloto[] = [
  {
    id: 'dc-01',
    codigo: 'RV-DC01',
    tipo: 'DC',
    conector: 'CCS2 · Carga Rápida',
    potenciaMaxKw: 60,
    status: 'disponivel',
    potenciaAtualKw: 0,
    kwhEntregue: 0,
    segundosDecorridos: 0,
    socEstimadoPct: 0,
    tarifaKwh: 1.45,
  },
  {
    id: 'dc-02',
    codigo: 'RV-DC02',
    tipo: 'DC',
    conector: 'CCS2 · Carga Rápida',
    potenciaMaxKw: 60,
    status: 'disponivel',
    potenciaAtualKw: 0,
    kwhEntregue: 0,
    segundosDecorridos: 0,
    socEstimadoPct: 0,
    tarifaKwh: 2.29,
  },
  {
    id: 'ac-01',
    codigo: 'RV-AC01',
    tipo: 'AC',
    conector: 'Tipo 2 · Semi-rápida',
    potenciaMaxKw: 22,
    status: 'disponivel',
    potenciaAtualKw: 0,
    kwhEntregue: 0,
    segundosDecorridos: 0,
    socEstimadoPct: 0,
    tarifaKwh: 1.45,
  },
  {
    id: 'ac-02',
    codigo: 'RV-AC02',
    tipo: 'AC',
    conector: 'Tipo 2 · Semi-rápida',
    potenciaMaxKw: 22,
    status: 'disponivel',
    potenciaAtualKw: 0,
    kwhEntregue: 0,
    segundosDecorridos: 0,
    socEstimadoPct: 0,
    tarifaKwh: 2.15,
  },
];

const PROTOCOLOS_EXPANSAO = [
  {
    titulo: 'OCPP 1.6J / 2.0.1 (WebSocket)',
    descricao: 'Protocolo universal compatível com carregadores WEG WEMOB, Intelbras, ABB, Wallbox e Livoltek.',
    status: 'Arquitetura preparada',
  },
  {
    titulo: 'Desconto direto no fechamento semanal',
    descricao: 'Motorista da frota encosta o carro, autentica no App RodaVolt e a recarga entra com tarifa reduzida.',
    status: 'Fase 2 · Integração App',
  },
  {
    titulo: 'Pix automático & Roaming (Tupi / Zletric)',
    descricao: 'Visitantes externos pagam via QR Code na hora ou aparecem no mapa de redes parceiras de Maringá.',
    status: 'Fase 2 · Comercial',
  },
  {
    titulo: 'Medição inteligente Copel + Energia Solar',
    descricao: 'Monitoramento de demanda contratada em tempo real para evitar ultrapassagem e integrar usina fotovoltaica.',
    status: 'Fase 3 · Eficiência',
  },
];

function CampoNumerico({
  label,
  valor,
  onChange,
  step = 1,
  min = 0,
  prefixo,
  sufixo,
  dica,
}: {
  label: string;
  valor: number;
  onChange: (v: number) => void;
  step?: number;
  min?: number;
  prefixo?: string;
  sufixo?: string;
  dica?: string;
}) {
  return (
    <label className="block">
      <span className="block text-xs font-semibold text-[#1E3354]">{label}</span>
      <div className="mt-1 flex items-center rounded-xl border border-[#D4E6FF] bg-[#F8FBFF] px-3 py-2 focus-within:border-brand-500 focus-within:ring-2 focus-within:ring-brand-500/20">
        {prefixo && <span className="mr-1.5 text-xs font-medium text-[#647B99]">{prefixo}</span>}
        <input
          type="number"
          value={valor}
          step={step}
          min={min}
          onChange={(e) => {
            const parsed = Number(e.target.value);
            onChange(Number.isFinite(parsed) ? Math.max(min, parsed) : min);
          }}
          className="w-full bg-transparent text-sm font-semibold text-[#0F1D33] outline-none tabular-nums"
        />
        {sufixo && <span className="ml-1.5 text-xs font-medium text-[#647B99]">{sufixo}</span>}
      </div>
      {dica && <span className="mt-1 block text-[11px] text-[#647B99]">{dica}</span>}
    </label>
  );
}

function formatarDuracaoSimulada(segundos: number): string {
  const min = Math.floor(segundos / 60);
  const seg = segundos % 60;
  return `${String(min).padStart(2, '0')}:${String(seg).padStart(2, '0')}`;
}

export function EletropostoPage() {
  const [aba, setAba] = useState<AbaEletroposto>('simulador');
  const [presetAtivo, setPresetAtivo] = useState<PresetEletropostoId>('estacao_rapida');
  const [premissas, setPremissas] = useState<PremissasEletroposto>(
    () => PRESETS_ELETROPOSTO.find((p) => p.id === 'estacao_rapida')!.premissas
  );

  // Estado da bancada piloto OCPP (apenas em memória — claramente rotulado como teste)
  const [baias, setBaias] = useState<BaiaPiloto[]>(BAIAS_INICIAIS);
  const [historicoPiloto, setHistoricoPiloto] = useState<SessaoPilotoHistorico[]>([]);

  const resultado = useMemo(() => calcularEletroposto(premissas), [premissas]);

  const temBaiaAtiva = baias.some((b) => b.status === 'carregando');

  // Tick simulado (1 segundo real = 1 minuto acelerado de bancada para validar UX/tarifação)
  useEffect(() => {
    if (!temBaiaAtiva) return;
    const id = window.setInterval(() => {
      setBaias((atual) =>
        atual.map((baia) => {
          if (baia.status !== 'carregando') return baia;
          const potenciaEfetiva = baia.tipo === 'DC' ? baia.potenciaMaxKw * 0.88 : baia.potenciaMaxKw * 0.92;
          // 1 tick = 1 minuto simulado (potencia / 60 kWh por tick)
          const deltaKwh = potenciaEfetiva / 60;
          const novoKwh = baia.kwhEntregue + deltaKwh;
          const novoSoc = Math.min(98, baia.socEstimadoPct + (deltaKwh / 55) * 100);
          return {
            ...baia,
            potenciaAtualKw: Number(potenciaEfetiva.toFixed(1)),
            kwhEntregue: Number(novoKwh.toFixed(2)),
            segundosDecorridos: baia.segundosDecorridos + 60,
            socEstimadoPct: Math.round(novoSoc),
          };
        })
      );
    }, 1000);
    return () => window.clearInterval(id);
  }, [temBaiaAtiva]);

  function selecionarPreset(id: PresetEletropostoId) {
    const encontrado = PRESETS_ELETROPOSTO.find((p) => p.id === id);
    if (!encontrado) return;
    setPresetAtivo(id);
    setPremissas({ ...encontrado.premissas });
  }

  function atualizarCampo<K extends keyof PremissasEletroposto>(campo: K, valor: PremissasEletroposto[K]) {
    setPremissas((prev) => ({ ...prev, [campo]: valor }));
  }

  function iniciarSessaoPiloto(baiaId: string, perfil: PerfilRecarga) {
    setBaias((atual) =>
      atual.map((baia) => {
        if (baia.id !== baiaId) return baia;
        const tarifa = perfil === 'frota_rodavolt' ? premissas.tarifaKwhFrota : premissas.tarifaKwhPublico;
        const veiculo =
          perfil === 'frota_rodavolt'
            ? baia.tipo === 'DC'
              ? 'Leapmotor B03X · Frota RodaVolt'
              : 'GAC AION UT · Frota RodaVolt'
            : 'Visitante Externo · Pix/App';
        return {
          ...baia,
          status: 'carregando',
          perfil,
          veiculoLabel: veiculo,
          potenciaAtualKw: Number((baia.potenciaMaxKw * 0.88).toFixed(1)),
          kwhEntregue: 0.4,
          segundosDecorridos: 60,
          socEstimadoPct: 32,
          tarifaKwh: tarifa,
        };
      })
    );
  }

  function encerrarSessaoPiloto(baiaId: string) {
    setBaias((atual) => {
      const alvo = atual.find((b) => b.id === baiaId);
      if (alvo && alvo.status === 'carregando') {
        const registro: SessaoPilotoHistorico = {
          id: `${baiaId}-${Date.now()}`,
          baia: alvo.codigo,
          perfil: alvo.perfil ?? 'visitante',
          veiculo: alvo.veiculoLabel ?? 'Teste de bancada',
          kwh: alvo.kwhEntregue,
          duracaoMin: Math.max(1, Math.round(alvo.segundosDecorridos / 60)),
          valorTotal: Number((alvo.kwhEntregue * alvo.tarifaKwh).toFixed(2)),
          encerradaEm: new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }),
        };
        setHistoricoPiloto((prev) => [registro, ...prev].slice(0, 8));
      }

      return atual.map((baia) =>
        baia.id === baiaId
          ? {
              ...baia,
              status: 'disponivel',
              perfil: undefined,
              veiculoLabel: undefined,
              potenciaAtualKw: 0,
              kwhEntregue: 0,
              segundosDecorridos: 0,
              socEstimadoPct: 0,
            }
          : baia
      );
    });
  }

  const potenciaAtivaPilotoKw = baias.reduce((acc, b) => acc + (b.status === 'carregando' ? b.potenciaAtualKw : 0), 0);
  const baiasAtivasCount = baias.filter((b) => b.status === 'carregando').length;
  const receitaPilotoSimulada =
    historicoPiloto.reduce((acc, s) => acc + s.valorTotal, 0) +
    baias.reduce((acc, b) => acc + (b.status === 'carregando' ? b.kwhEntregue * b.tarifaKwh : 0), 0);

  return (
    <div className="mx-auto max-w-7xl space-y-6 p-4 sm:p-6 lg:p-8">
      {/* Cabeçalho com selo explícito de projeto em construção */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="info" className="gap-1">
              <Zap className="h-3 w-3" />
              Eletroposto RodaVolt · Maringá/PR
            </Badge>
            <Badge variant="warning">Laboratório & Projeto em Construção</Badge>
          </div>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-[#0F1D33]">
            Eletroposto RodaVolt — Simulador & Painel Piloto
          </h1>
          <p className="mt-1 max-w-3xl text-sm text-[#5B7290]">
            Projete o retorno financeiro do primeiro hub de recarga da RodaVolt em Maringá (tarifa Copel, CAPEX e
            comparativo com CDI) e teste a operação das baias no ambiente piloto OCPP antes da instalação física.
          </p>
        </div>

        {/* Seletor de abas */}
        <div
          role="tablist"
          aria-label="Módulos do Eletroposto"
          className="inline-flex rounded-xl border border-[#D4E6FF] bg-white p-1 shadow-xs"
        >
          <button
            type="button"
            role="tab"
            aria-selected={aba === 'simulador'}
            onClick={() => setAba('simulador')}
            className={cn(
              'inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors',
              aba === 'simulador'
                ? 'bg-brand-600 text-white shadow-xs'
                : 'text-[#526987] hover:bg-[#F3F8FF] hover:text-[#0F1D33]'
            )}
          >
            <Calculator className="h-3.5 w-3.5" />
            Simulador de Viabilidade
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={aba === 'piloto_ocpp'}
            onClick={() => setAba('piloto_ocpp')}
            className={cn(
              'inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors',
              aba === 'piloto_ocpp'
                ? 'bg-brand-600 text-white shadow-xs'
                : 'text-[#526987] hover:bg-[#F3F8FF] hover:text-[#0F1D33]'
            )}
          >
            <PlugZap className="h-3.5 w-3.5" />
            Painel Piloto OCPP
          </button>
        </div>
      </div>

      {aba === 'simulador' ? (
        <div className="space-y-6">
          {/* Presets de porte do Eletroposto */}
          <div className="grid gap-3 md:grid-cols-3">
            {PRESETS_ELETROPOSTO.map((preset) => {
              const ativo = presetAtivo === preset.id;
              const calc = calcularEletroposto(preset.premissas);
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => selecionarPreset(preset.id)}
                  className={cn(
                    'rv-card-surface rounded-2xl border p-4 text-left transition-all',
                    ativo
                      ? 'border-brand-500 bg-[#F0F7FF] ring-2 ring-brand-500/20'
                      : 'border-[#DCEBFF] bg-white hover:border-[#A8CCFF]'
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-bold text-[#0F1D33]">{preset.nome}</span>
                    <Badge variant={ativo ? 'info' : 'secondary'}>{preset.destaque}</Badge>
                  </div>
                  <p className="mt-1 text-xs text-[#5B7290]">{preset.subtitulo}</p>
                  <div className="mt-3 flex items-baseline justify-between border-t border-[#E6F0FF] pt-2.5 text-xs">
                    <span className="text-[#647B99]">CAPEX estimado</span>
                    <span className="font-bold text-[#0F1D33] tabular-nums">{formatMoeda(calc.capexTotal)}</span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* KPIs principais */}
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Card className="p-4">
              <div className="flex items-center justify-between text-xs font-medium text-[#5B7290]">
                <span>Investimento total (CAPEX)</span>
                <Building2 className="h-4 w-4 text-brand-600" />
              </div>
              <p className="mt-2 text-2xl font-bold text-[#0F1D33] tabular-nums">{formatMoeda(resultado.capexTotal)}</p>
              <p className="mt-1 text-xs text-[#647B99]">
                {resultado.totalVagas} vagas · {resultado.potenciaInstaladaKw} kW instalados
              </p>
            </Card>

            <Card className="p-4">
              <div className="flex items-center justify-between text-xs font-medium text-[#5B7290]">
                <span>Lucro líquido mensal</span>
                <TrendingUp className="h-4 w-4 text-emerald-600" />
              </div>
              <p
                className={cn(
                  'mt-2 text-2xl font-bold tabular-nums',
                  resultado.lucroLiquidoMensal >= 0 ? 'text-emerald-600' : 'text-red-600'
                )}
              >
                {formatMoeda(resultado.lucroLiquidoMensal)}
              </p>
              <p className="mt-1 text-xs text-[#647B99]">
                Margem líquida {resultado.margemLiquidaPct.toFixed(1)}% · {resultado.kwhMesTotal.toLocaleString('pt-BR')}{' '}
                kWh/mês
              </p>
            </Card>

            <Card className="p-4">
              <div className="flex items-center justify-between text-xs font-medium text-[#5B7290]">
                <span>Payback & ROI anual</span>
                <Clock className="h-4 w-4 text-sky-600" />
              </div>
              <p className="mt-2 text-2xl font-bold text-[#0F1D33] tabular-nums">
                {resultado.paybackMeses ? `${resultado.paybackMeses.toFixed(1)} meses` : 'Sem retorno'}
              </p>
              <p className="mt-1 text-xs text-[#647B99]">
                ROI {resultado.roiAnualPct.toFixed(1)}% a.a. (CDI líq. {resultado.cdiLiquidoAnualPct.toFixed(1)}%)
              </p>
            </Card>

            <Card className="p-4">
              <div className="flex items-center justify-between text-xs font-medium text-[#5B7290]">
                <span>Economia p/ frota RodaVolt</span>
                <Sparkles className="h-4 w-4 text-amber-500" />
              </div>
              <p className="mt-2 text-2xl font-bold text-[#0F1D33] tabular-nums">
                {formatMoeda(resultado.economiaMensalMotoristasFrota)}
              </p>
              <p className="mt-1 text-xs text-[#647B99]">
                /mês economizados pelos motoristas vs. {formatMoeda(premissas.tarifaConcorrenciaReferencia)}/kWh
              </p>
            </Card>
          </div>

          {/* Grid principal: Premissas ajustáveis à esquerda + DRE & Veredito CDI à direita */}
          <div className="grid gap-6 lg:grid-cols-12">
            {/* Premissas */}
            <Card className="p-5 lg:col-span-7">
              <h2 className="text-base font-bold text-[#0F1D33]">Parâmetros do projeto (Maringá/PR)</h2>
              <p className="mt-0.5 text-xs text-[#5B7290]">
                Ajuste equipamentos, obra Copel, demanda diária e tarifas para testar a conta na ponta do lápis.
              </p>

              <div className="mt-4 space-y-5">
                <div>
                  <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-[#647B99]">
                    1. Estrutura & CAPEX
                  </p>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <CampoNumerico
                      label="Carregadores AC 22 kW"
                      valor={premissas.qtdAc22}
                      onChange={(v) => atualizarCampo('qtdAc22', Math.round(v))}
                      sufixo="un."
                      dica={`Ref. ${formatMoeda(premissas.custoUnitAc22)}/un.`}
                    />
                    <CampoNumerico
                      label="Carregadores DC 60 kW"
                      valor={premissas.qtdDc60}
                      onChange={(v) => atualizarCampo('qtdDc60', Math.round(v))}
                      sufixo="un."
                      dica={`Ref. ${formatMoeda(premissas.custoUnitDc60)}/un.`}
                    />
                    <CampoNumerico
                      label="Carregadores DC 120 kW"
                      valor={premissas.qtdDc120}
                      onChange={(v) => atualizarCampo('qtdDc120', Math.round(v))}
                      sufixo="un."
                      dica={`Ref. ${formatMoeda(premissas.custoUnitDc120)}/un.`}
                    />
                    <CampoNumerico
                      label="Subestação Copel + Obra + Cobertura"
                      valor={premissas.custoInfraObra}
                      onChange={(v) => atualizarCampo('custoInfraObra', v)}
                      step={5000}
                      prefixo="R$"
                      dica="Transformador, cabeamento, piso e identidade visual"
                    />
                  </div>
                </div>

                <div className="border-t border-[#E6F0FF] pt-4">
                  <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-[#647B99]">
                    2. Movimento diário & Energia Copel
                  </p>
                  <div className="grid gap-3 sm:grid-cols-3">
                    <CampoNumerico
                      label="Recargas/dia (Frota)"
                      valor={premissas.sessoesDiaFrota}
                      onChange={(v) => atualizarCampo('sessoesDiaFrota', v)}
                      sufixo="/dia"
                    />
                    <CampoNumerico
                      label="Recargas/dia (Público)"
                      valor={premissas.sessoesDiaPublico}
                      onChange={(v) => atualizarCampo('sessoesDiaPublico', v)}
                      sufixo="/dia"
                    />
                    <CampoNumerico
                      label="Média por recarga"
                      valor={premissas.kwhMedioPorSessao}
                      onChange={(v) => atualizarCampo('kwhMedioPorSessao', v)}
                      sufixo="kWh"
                      dica="~30% → 85% da bateria"
                    />
                  </div>
                </div>

                <div className="border-t border-[#E6F0FF] pt-4">
                  <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-[#647B99]">
                    3. Tarifas & Custos fixos
                  </p>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <CampoNumerico
                      label="Custo energia Copel"
                      valor={premissas.custoKwhCopel}
                      onChange={(v) => atualizarCampo('custoKwhCopel', v)}
                      step={0.02}
                      prefixo="R$"
                      sufixo="/kWh"
                    />
                    <CampoNumerico
                      label="Tarifa Frota RodaVolt"
                      valor={premissas.tarifaKwhFrota}
                      onChange={(v) => atualizarCampo('tarifaKwhFrota', v)}
                      step={0.05}
                      prefixo="R$"
                      sufixo="/kWh"
                    />
                    <CampoNumerico
                      label="Tarifa Público Externo"
                      valor={premissas.tarifaKwhPublico}
                      onChange={(v) => atualizarCampo('tarifaKwhPublico', v)}
                      step={0.05}
                      prefixo="R$"
                      sufixo="/kWh"
                    />
                    <CampoNumerico
                      label="Custo fixo mensal"
                      valor={premissas.custoFixoMensal}
                      onChange={(v) => atualizarCampo('custoFixoMensal', v)}
                      step={250}
                      prefixo="R$"
                      sufixo="/mês"
                      dica="Ponto, demanda contratada, OCPP e limpeza"
                    />
                  </div>
                </div>
              </div>
            </Card>

            {/* DRE e Veredito vs CDI */}
            <div className="space-y-4 lg:col-span-5">
              <Card className="p-5">
                <h2 className="text-base font-bold text-[#0F1D33]">DRE mensal estimado do Eletroposto</h2>
                <p className="mt-0.5 text-xs text-[#5B7290]">
                  {resultado.sessoesMesTotal.toLocaleString('pt-BR')} recargas/mês · Break-even em{' '}
                  <strong>{resultado.pontoEquilibrioSessoesDia} recargas/dia</strong>
                </p>

                <dl className="mt-4 space-y-2.5 text-sm">
                  <div className="flex items-center justify-between">
                    <dt className="text-[#5B7290]">
                      Receita Frota RodaVolt ({resultado.kwhMesFrota.toLocaleString('pt-BR')} kWh)
                    </dt>
                    <dd className="font-semibold text-[#0F1D33] tabular-nums">
                      {formatMoeda(resultado.receitaMensalFrota)}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between">
                    <dt className="text-[#5B7290]">
                      Receita Público Externo ({resultado.kwhMesPublico.toLocaleString('pt-BR')} kWh)
                    </dt>
                    <dd className="font-semibold text-[#0F1D33] tabular-nums">
                      {formatMoeda(resultado.receitaMensalPublico)}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between border-t border-[#E6F0FF] pt-2 font-semibold">
                    <dt className="text-[#0F1D33]">Receita bruta mensal</dt>
                    <dd className="text-[#0F1D33] tabular-nums">{formatMoeda(resultado.receitaMensalBruta)}</dd>
                  </div>

                  <div className="flex items-center justify-between text-xs text-[#647B99]">
                    <dt>(-) Energia elétrica Copel</dt>
                    <dd className="tabular-nums">- {formatMoeda(resultado.custoEnergiaMensal)}</dd>
                  </div>
                  <div className="flex items-center justify-between text-xs text-[#647B99]">
                    <dt>(-) Gateway Pix / Plataforma OCPP ({premissas.taxaGatewayOcppPct}%)</dt>
                    <dd className="tabular-nums">- {formatMoeda(resultado.taxaGatewayMensal)}</dd>
                  </div>
                  <div className="flex items-center justify-between text-xs text-[#647B99]">
                    <dt>(-) Impostos estimados ({premissas.aliquotaImpostoPct}%)</dt>
                    <dd className="tabular-nums">- {formatMoeda(resultado.impostoMensal)}</dd>
                  </div>
                  <div className="flex items-center justify-between text-xs text-[#647B99]">
                    <dt>(-) Custos fixos mensais</dt>
                    <dd className="tabular-nums">- {formatMoeda(resultado.custoFixoMensal)}</dd>
                  </div>

                  <div className="flex items-center justify-between border-t border-[#D4E6FF] pt-3 text-base font-bold">
                    <dt className="text-[#0F1D33]">Resultado líquido / mês</dt>
                    <dd
                      className={cn(
                        'tabular-nums',
                        resultado.lucroLiquidoMensal >= 0 ? 'text-emerald-600' : 'text-red-600'
                      )}
                    >
                      {formatMoeda(resultado.lucroLiquidoMensal)}
                    </dd>
                  </div>
                </dl>
              </Card>

              {/* Veredito vs CDI */}
              <Card
                className={cn(
                  'border p-5',
                  resultado.vantagemSobreCdiMensal >= 0
                    ? 'border-emerald-200 bg-emerald-50/70'
                    : 'border-amber-200 bg-amber-50/70'
                )}
              >
                <div className="flex items-start gap-3">
                  <div
                    className={cn(
                      'flex h-9 w-9 shrink-0 items-center justify-center rounded-xl',
                      resultado.vantagemSobreCdiMensal >= 0
                        ? 'bg-emerald-600 text-white'
                        : 'bg-amber-500 text-white'
                    )}
                  >
                    {resultado.vantagemSobreCdiMensal >= 0 ? (
                      <CheckCircle2 className="h-5 w-5" />
                    ) : (
                      <Flame className="h-5 w-5" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <h3 className="text-sm font-bold text-[#0F1D33]">
                      {resultado.vantagemSobreCdiMensal >= 0
                        ? 'Supera o CDI com folga + fortalece a marca'
                        : 'Abaixo do CDI neste volume — precisa mais fluxo'}
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-[#4B617E]">
                      Os mesmos <strong>{formatMoeda(resultado.capexTotal)}</strong> aplicados no CDI líquido (
                      {resultado.cdiLiquidoAnualPct.toFixed(1)}% a.a.) renderiam{' '}
                      <strong>{formatMoeda(resultado.cdiLiquidoMensal)}/mês</strong>. O Eletroposto gera{' '}
                      <strong>{formatMoeda(resultado.lucroLiquidoMensal)}/mês</strong> (
                      {resultado.vantagemSobreCdiMensal >= 0 ? '+' : ''}
                      {formatMoeda(resultado.vantagemSobreCdiMensal)}/mês sobre o CDI) e ainda entrega{' '}
                      <strong>{formatMoeda(resultado.economiaMensalMotoristasFrota)}/mês</strong> de vantagem para os
                      motoristas RodaVolt.
                    </p>
                  </div>
                </div>
              </Card>
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Banner explícito de Ambiente Piloto */}
          <Card className="border-amber-300 bg-amber-50/80 p-4">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-2.5">
                <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
                <div>
                  <p className="text-sm font-bold text-amber-950">
                    AMBIENTE PILOTO · SIMULAÇÃO DE BANCADA (OCPP 1.6J / 2.0.1)
                  </p>
                  <p className="mt-0.5 text-xs text-amber-900">
                    Nenhum carregador físico conectado ainda. Use os botões abaixo para simular recargas (1 segundo = 1
                    minuto acelerado) e validar a experiência de tarifação da frota RodaVolt versus visitantes externos.
                  </p>
                </div>
              </div>
              <Badge variant="warning" className="shrink-0">
                Modo Bancada
              </Badge>
            </div>
          </Card>

          {/* Resumo da bancada */}
          <div className="grid gap-3 sm:grid-cols-3">
            <Card className="p-4">
              <div className="flex items-center justify-between text-xs font-medium text-[#5B7290]">
                <span>Baias em recarga (piloto)</span>
                <Activity className="h-4 w-4 text-sky-600" />
              </div>
              <p className="mt-2 text-2xl font-bold text-[#0F1D33] tabular-nums">
                {baiasAtivasCount} <span className="text-sm font-normal text-[#647B99]">/ {baias.length}</span>
              </p>
            </Card>
            <Card className="p-4">
              <div className="flex items-center justify-between text-xs font-medium text-[#5B7290]">
                <span>Potência instantânea</span>
                <Gauge className="h-4 w-4 text-brand-600" />
              </div>
              <p className="mt-2 text-2xl font-bold text-[#0F1D33] tabular-nums">
                {potenciaAtivaPilotoKw.toFixed(1)} <span className="text-sm font-normal text-[#647B99]">kW</span>
              </p>
            </Card>
            <Card className="p-4">
              <div className="flex items-center justify-between text-xs font-medium text-[#5B7290]">
                <span>Receita acumulada no teste</span>
                <Zap className="h-4 w-4 text-emerald-600" />
              </div>
              <p className="mt-2 text-2xl font-bold text-emerald-600 tabular-nums">
                {formatMoeda(receitaPilotoSimulada)}
              </p>
            </Card>
          </div>

          {/* Grid das 4 baias interativas */}
          <div className="grid gap-4 md:grid-cols-2">
            {baias.map((baia) => {
              const ativa = baia.status === 'carregando';
              const valorParcial = baia.kwhEntregue * baia.tarifaKwh;
              return (
                <Card
                  key={baia.id}
                  className={cn(
                    'p-5 transition-all',
                    ativa && 'border-sky-400 ring-1 ring-sky-400/30'
                  )}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <div
                        className={cn(
                          'flex h-10 w-10 items-center justify-center rounded-xl',
                          ativa ? 'bg-sky-500 text-white' : 'bg-[#EEF5FF] text-brand-600'
                        )}
                      >
                        <BatteryCharging className="h-5 w-5" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="text-sm font-bold text-[#0F1D33]">{baia.codigo}</h3>
                          <Badge variant={baia.tipo === 'DC' ? 'info' : 'secondary'}>{baia.potenciaMaxKw} kW</Badge>
                        </div>
                        <p className="text-xs text-[#647B99]">{baia.conector}</p>
                      </div>
                    </div>

                    <Badge variant={ativa ? 'success' : 'secondary'}>
                      {ativa ? 'Carregando (Teste)' : 'Disponível'}
                    </Badge>
                  </div>

                  {ativa ? (
                    <div className="mt-4 space-y-3">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-[#0F1D33]">{baia.veiculoLabel}</span>
                        <span className="font-semibold text-sky-600 tabular-nums">
                          {baia.potenciaAtualKw} kW · {formatMoeda(baia.tarifaKwh)}/kWh
                        </span>
                      </div>

                      <div>
                        <div className="flex items-center justify-between text-[11px] text-[#647B99]">
                          <span>Carga estimada da bateria</span>
                          <span className="font-semibold text-[#0F1D33] tabular-nums">{baia.socEstimadoPct}%</span>
                        </div>
                        <div className="mt-1 h-2 overflow-hidden rounded-full bg-[#DCEBFF]">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-[#2389FF] to-[#00D4FF] transition-all duration-500"
                            style={{ width: `${baia.socEstimadoPct}%` }}
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-3 gap-2 rounded-xl border border-[#E2EEFF] bg-[#F6FAFF] p-3 text-center">
                        <div>
                          <p className="text-[10px] text-[#647B99]">Energia</p>
                          <p className="text-sm font-bold text-[#0F1D33] tabular-nums">
                            {baia.kwhEntregue.toFixed(2)} kWh
                          </p>
                        </div>
                        <div>
                          <p className="text-[10px] text-[#647B99]">Tempo simul.</p>
                          <p className="text-sm font-bold text-[#0F1D33] tabular-nums">
                            {formatarDuracaoSimulada(baia.segundosDecorridos)}
                          </p>
                        </div>
                        <div>
                          <p className="text-[10px] text-[#647B99]">Valor parcial</p>
                          <p className="text-sm font-bold text-emerald-600 tabular-nums">
                            {formatMoeda(valorParcial)}
                          </p>
                        </div>
                      </div>

                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="w-full"
                        onClick={() => encerrarSessaoPiloto(baia.id)}
                      >
                        <Square className="mr-1.5 h-3.5 w-3.5" />
                        Encerrar sessão teste
                      </Button>
                    </div>
                  ) : (
                    <div className="mt-4 flex flex-wrap gap-2">
                      <Button
                        type="button"
                        size="sm"
                        className="flex-1"
                        onClick={() => iniciarSessaoPiloto(baia.id, 'frota_rodavolt')}
                      >
                        <Play className="mr-1.5 h-3.5 w-3.5" />
                        Testar Frota ({formatMoeda(premissas.tarifaKwhFrota)}/kWh)
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="flex-1"
                        onClick={() => iniciarSessaoPiloto(baia.id, 'visitante')}
                      >
                        <Zap className="mr-1.5 h-3.5 w-3.5" />
                        Testar Externo ({formatMoeda(premissas.tarifaKwhPublico)}/kWh)
                      </Button>
                    </div>
                  )}
                </Card>
              );
            })}
          </div>

          {/* Histórico das sessões de teste encerradas */}
          {historicoPiloto.length > 0 && (
            <Card className="p-5">
              <h3 className="text-sm font-bold text-[#0F1D33]">Histórico das sessões de teste encerradas</h3>
              <div className="mt-3 overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#E4EEFF] text-[#647B99]">
                      <th className="py-2 pr-3 font-semibold">Baia</th>
                      <th className="py-2 pr-3 font-semibold">Veículo / Perfil</th>
                      <th className="py-2 pr-3 font-semibold">Energia</th>
                      <th className="py-2 pr-3 font-semibold">Duração</th>
                      <th className="py-2 pr-3 font-semibold">Total</th>
                      <th className="py-2 font-semibold">Encerrada</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EEF4FF]">
                    {historicoPiloto.map((s) => (
                      <tr key={s.id}>
                        <td className="py-2.5 pr-3 font-semibold text-[#0F1D33]">{s.baia}</td>
                        <td className="py-2.5 pr-3 text-[#4B617E]">{s.veiculo}</td>
                        <td className="py-2.5 pr-3 tabular-nums text-[#0F1D33]">{s.kwh.toFixed(2)} kWh</td>
                        <td className="py-2.5 pr-3 tabular-nums text-[#4B617E]">{s.duracaoMin} min</td>
                        <td className="py-2.5 pr-3 font-semibold text-emerald-600 tabular-nums">
                          {formatMoeda(s.valorTotal)}
                        </td>
                        <td className="py-2.5 text-[#647B99]">{s.encerradaEm}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          )}

          {/* Roadmap técnico OCPP */}
          <Card className="p-5">
            <div className="flex items-center gap-2">
              <Cpu className="h-4 w-4 text-brand-600" />
              <h3 className="text-sm font-bold text-[#0F1D33]">
                Arquitetura pronta para expansão (OCPP & Rede Própria)
              </h3>
            </div>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              {PROTOCOLOS_EXPANSAO.map((item) => (
                <div key={item.titulo} className="rounded-xl border border-[#E2EEFF] bg-[#F8FBFF] p-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[#0F1D33]">{item.titulo}</span>
                    <Badge variant="secondary">{item.status}</Badge>
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#5B7290]">{item.descricao}</p>
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
