import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, CheckCircle2, ChevronDown, ChevronUp, Loader2, Target } from 'lucide-react';
import { useCurrentUsuario } from '@/shared/hooks/useCurrentUsuario';
import { toast } from '@/shared/components/ui/toast';
import { usePlanoDeAcao } from '@/features/plano-acao/hooks/usePlanoDeAcao';
import { converterSimulacaoParaPlanoDeAcao } from '@/features/plano-acao/intelligence/planoDeAcao';
import { PainelDePremissas } from './PainelDePremissas';
import { VisaoExecutivaCard } from './VisaoExecutivaCard';
import { AquisicaoInicialAlerta } from './AquisicaoInicialAlerta';
import { FluxoDeCaixaChart } from './FluxoDeCaixaChart';
import { SaldoDevedorPatrimonioChart } from './SaldoDevedorPatrimonioChart';
import { LinhaDoTempo } from './LinhaDoTempo';
import { EvolucaoDoCaixaChart } from './EvolucaoDoCaixaChart';
import { MomentoIdealDeCompraCard } from './MomentoIdealDeCompraCard';
import { FluxoDetalhadoTable } from './FluxoDetalhadoTable';
import { MargemDeSegurancaCard } from './MargemDeSegurancaCard';
import { useCenarios, useCriarCenario, useAtualizarCenario } from '../hooks/useSimulacao';
import { useSimulacaoResultado } from '../hooks/useSimulacaoResultado';
import { useMomentoDeCompra } from '../hooks/useMomentoDeCompra';
import { calcularMargemDeSeguranca, calcularRunway } from '../intelligence/margemDeSeguranca';
import {
  calcularComparacaoAmortizarVsComprar,
  calcularVeiculosDisponiveisAgora,
  PRESET_AION_QUITADO_PR,
  PRESET_ASSINATURA_36M_PR,
  PRESET_B03X_FINANCIADO_PR,
  PRESET_LOCADORA_PR_2026,
  PRESET_MISTO_1AV_2FIN_PR,
  PRESET_MISTO_2AV_2FIN_PR,
  resumirAmortizacaoExtra,
  type ModeloOperacaoFrota,
  type ModoCompraFutura,
  type OpcoesAvancadasSimulacao,
} from '../intelligence/simulacaoEmpresarial';
import type { CenarioSimulacaoInput } from '../types';

const OPCOES_STORAGE_KEY = 'rv_estrategia_opcoes_v1';

const OPCOES_PADRAO: OpcoesAvancadasSimulacao = {
  regimeTributario: 'faturamento',
  custoAtivacaoPorVeiculo: 3000,
  compraInicialMistaAtiva: false,
  veiculosIniciaisAvista: 1,
  veiculosIniciaisFinanciados: 2,
  formaCompraFutura: 'mesmo_inicial',
  usarGatilhoCaixaNovaCompra: false,
  gatilhoCaixaNovaCompra: 150000,
  modeloOperacao: 'aluguel',
  rachaCustosAssinaturaPct: 50,
  entradaAdesaoAssinatura: 0,
  prazoContratoAssinaturaMeses: 36,
  valorFinalAssinatura: 0,
};

function lerOpcoesLocais(): OpcoesAvancadasSimulacao {
  if (typeof window === 'undefined') return OPCOES_PADRAO;
  try {
    const raw = window.localStorage.getItem(OPCOES_STORAGE_KEY);
    if (!raw) return OPCOES_PADRAO;
    const parsed = JSON.parse(raw) as Partial<OpcoesAvancadasSimulacao>;
    const formaCompraFutura: ModoCompraFutura =
      parsed.formaCompraFutura === 'financiado' || parsed.formaCompraFutura === 'avista'
        ? parsed.formaCompraFutura
        : 'mesmo_inicial';
    const modeloOperacao: ModeloOperacaoFrota = parsed.modeloOperacao === 'assinatura' ? 'assinatura' : 'aluguel';
    return {
      regimeTributario: parsed.regimeTributario === 'lucro_real' ? 'lucro_real' : 'faturamento',
      custoAtivacaoPorVeiculo:
        typeof parsed.custoAtivacaoPorVeiculo === 'number' && parsed.custoAtivacaoPorVeiculo >= 0
          ? parsed.custoAtivacaoPorVeiculo
          : 3000,
      compraInicialMistaAtiva: Boolean(parsed.compraInicialMistaAtiva),
      veiculosIniciaisAvista:
        typeof parsed.veiculosIniciaisAvista === 'number' && parsed.veiculosIniciaisAvista >= 0
          ? Math.round(parsed.veiculosIniciaisAvista)
          : 1,
      veiculosIniciaisFinanciados:
        typeof parsed.veiculosIniciaisFinanciados === 'number' && parsed.veiculosIniciaisFinanciados >= 0
          ? Math.round(parsed.veiculosIniciaisFinanciados)
          : 2,
      formaCompraFutura,
      usarGatilhoCaixaNovaCompra: Boolean(parsed.usarGatilhoCaixaNovaCompra),
      gatilhoCaixaNovaCompra:
        typeof parsed.gatilhoCaixaNovaCompra === 'number' && parsed.gatilhoCaixaNovaCompra >= 0
          ? parsed.gatilhoCaixaNovaCompra
          : 150000,
      modeloOperacao,
      rachaCustosAssinaturaPct:
        typeof parsed.rachaCustosAssinaturaPct === 'number' && parsed.rachaCustosAssinaturaPct >= 0 && parsed.rachaCustosAssinaturaPct <= 100
          ? parsed.rachaCustosAssinaturaPct
          : 50,
      entradaAdesaoAssinatura:
        typeof parsed.entradaAdesaoAssinatura === 'number' && parsed.entradaAdesaoAssinatura >= 0
          ? parsed.entradaAdesaoAssinatura
          : 0,
      prazoContratoAssinaturaMeses:
        typeof parsed.prazoContratoAssinaturaMeses === 'number' && parsed.prazoContratoAssinaturaMeses >= 1
          ? Math.round(parsed.prazoContratoAssinaturaMeses)
          : 36,
      valorFinalAssinatura:
        typeof parsed.valorFinalAssinatura === 'number' && parsed.valorFinalAssinatura >= 0
          ? parsed.valorFinalAssinatura
          : 0,
    };
  } catch {
    return OPCOES_PADRAO;
  }
}

const CENARIO_PADRAO: CenarioSimulacaoInput = {
  nome: 'Cenário principal — RodaVolt PR',
  capital_disponivel: 65000,
  veiculos_iniciais: 1,
  forma_aquisicao: 'financiado',
  valor_entrada_por_veiculo: 45000,
  valor_financiado_por_veiculo: 105000,
  taxa_juros_am_pct: 1.85,
  prazo_financiamento_meses: 48,
  aluguel_esperado_semanal_por_veiculo: 1400,
  ocupacao_esperada_pct: 90,
  inadimplencia_esperada_pct: 4,
  seguro_mensal_por_veiculo: 640,
  ipva_anual_por_veiculo: 1400,
  rastreador_mensal_por_veiculo: 79,
  lavagem_mensal_por_veiculo: 100,
  manutencao_mensal_por_veiculo: 450,
  depreciacao_am_pct: 1.5,
  licenciamento_anual_por_veiculo: 95,
  reinvestir_lucro: true,
  objetivo_veiculos: 10,
  prazo_desejado_meses: 60,
  amortizacao_estrategia: 'nunca',
  amortizacao_valor_manual: null,
  reserva_de_seguranca: 10000,
  taxa_juros_investimento_aa_pct: 10.5,
  custo_abertura_empresa: 1500,
  contador_mensal: 400,
  taxa_ir_pct: 4.0,
};

function extrairInput(c: Record<string, unknown>): CenarioSimulacaoInput {
  const { id: _id, empresa_id: _empresaId, criado_em: _criadoEm, atualizado_em: _atualizadoEm, ...resto } = c;
  return resto as CenarioSimulacaoInput;
}

// Épico 3 — Central de Decisão Empresarial (reconstrução completa, 2026-08-09). Fase 1: motor v2
// (saldo devedor/depreciação/patrimônio por veículo) + premissas em cards + Card 1 (Visão
// Executiva) + Card 2 (Fluxo de Caixa). Fase 2: Card 3 (Saldo Devedor×Patrimônio), Card 5 (Linha
// do Tempo), Card 6 (Evolução do Caixa), Card 7 (Evolução do Patrimônio). Fase 3 (mesmo dia):
// Card 4 (Amortização — motor passou a agir sobre amortizacao_estrategia) e Card 10 (Momento
// Ideal de Compra — motor isolado em intelligence/momentoDeCompra.ts, não reaproveita o motor
// principal porque a pergunta é outra: "comprar o próximo agora ou esperar", não "crescer até o
// objetivo"). Sem botão "Simular" — cada alteração recalcula na hora (tudo useMemo local) e salva
// sozinha no banco alguns segundos depois de parar de digitar (autosave debounced, não a cada
// tecla).
export function SimulacaoEmpresarial() {
  const navigate = useNavigate();
  const { data: usuario } = useCurrentUsuario();
  const { data: cenarios, isLoading: carregandoCenarios } = useCenarios();
  const criar = useCriarCenario(usuario?.empresa_id ?? undefined, usuario?.id);
  const atualizar = useAtualizarCenario();
  const { plano: planoAtual, salvarPlano, isSaving: salvandoPlano } = usePlanoDeAcao();

  const [input, setInput] = useState<CenarioSimulacaoInput>(CENARIO_PADRAO);
  const [opcoesAvancadas, setOpcoesAvancadas] = useState<OpcoesAvancadasSimulacao>(() => lerOpcoesLocais());
  const [inicializado, setInicializado] = useState(false);
  const [mostrarAnalisesExtras, setMostrarAnalisesExtras] = useState(false);
  const [status, setStatus] = useState<'idle' | 'salvando' | 'salvo'>('idle');
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const cenarioIdRef = useRef<string | null>(null);

  // Carrega o cenário mais recente uma única vez — não sobrescreve o que o dono está digitando
  // se o React Query revalidar a lista em segundo plano depois disso.
  useEffect(() => {
    if (inicializado || carregandoCenarios) return;
    if (cenarios && cenarios.length > 0) {
      cenarioIdRef.current = cenarios[0].id;
      setInput(extrairInput(cenarios[0]));
    }
    setInicializado(true);
  }, [inicializado, carregandoCenarios, cenarios]);

  useEffect(() => {
    if (!inicializado) return;
    setStatus('salvando');
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    timeoutRef.current = setTimeout(() => {
      if (cenarioIdRef.current) {
        atualizar.mutate({ id: cenarioIdRef.current, payload: input }, { onSuccess: () => setStatus('salvo') });
      } else {
        criar.mutate(input, {
          onSuccess: (novo) => {
            cenarioIdRef.current = novo.id;
            setStatus('salvo');
          },
        });
      }
    }, 1200);
    return () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [input, inicializado]);

  const resultado = useSimulacaoResultado(inicializado ? input : null, opcoesAvancadas);
  const momentoDeCompra = useMomentoDeCompra(inicializado ? input : null, opcoesAvancadas);
  // Mês 0 é marco de aquisição; KPIs operacionais (Margem de Segurança, Visão Executiva, Dinheiro do Bolso)
  // refletem o 1º mês operacional (meses[1]), com fallback para meses[0] se prazo=0.
  const mesAtual = resultado?.meses[1] ?? resultado?.meses[0];
  const temAlgumFinanciamento =
    input.forma_aquisicao !== 'avista' ||
    Boolean(opcoesAvancadas.compraInicialMistaAtiva) ||
    opcoesAvancadas.formaCompraFutura === 'financiado';

  function atualizarCampo(patch: Partial<CenarioSimulacaoInput>) {
    setInput((prev) => ({ ...prev, ...patch }));
  }

  function atualizarOpcoesAvancadas(patch: Partial<OpcoesAvancadasSimulacao>) {
    setOpcoesAvancadas((prev) => {
      const next = { ...prev, ...patch };
      try {
        window.localStorage.setItem(OPCOES_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignora erro de quota/privacidade em localStorage
      }
      return next;
    });
  }

  function aplicarPresetPr2026() {
    setInput((prev) => ({ ...prev, ...PRESET_LOCADORA_PR_2026 }));
    atualizarOpcoesAvancadas({
      regimeTributario: 'faturamento',
      custoAtivacaoPorVeiculo: 3000,
      compraInicialMistaAtiva: false,
      formaCompraFutura: 'mesmo_inicial',
      usarGatilhoCaixaNovaCompra: false,
      modeloOperacao: 'aluguel',
    });
  }

  function aplicarPresetAionQuitado() {
    setInput((prev) => ({ ...prev, ...PRESET_AION_QUITADO_PR }));
    atualizarOpcoesAvancadas({
      regimeTributario: 'faturamento',
      custoAtivacaoPorVeiculo: 2500,
      compraInicialMistaAtiva: false,
      formaCompraFutura: 'mesmo_inicial',
      usarGatilhoCaixaNovaCompra: false,
      modeloOperacao: 'aluguel',
    });
  }

  function aplicarPresetB03xFinanciado() {
    setInput((prev) => ({ ...prev, ...PRESET_B03X_FINANCIADO_PR }));
    atualizarOpcoesAvancadas({
      regimeTributario: 'faturamento',
      custoAtivacaoPorVeiculo: 3000,
      compraInicialMistaAtiva: false,
      formaCompraFutura: 'mesmo_inicial',
      usarGatilhoCaixaNovaCompra: false,
      modeloOperacao: 'aluguel',
    });
  }

  function aplicarPresetMisto1Av2Fin() {
    setInput((prev) => ({ ...prev, ...PRESET_MISTO_1AV_2FIN_PR }));
    atualizarOpcoesAvancadas({
      regimeTributario: 'faturamento',
      custoAtivacaoPorVeiculo: 3000,
      compraInicialMistaAtiva: true,
      veiculosIniciaisAvista: 1,
      veiculosIniciaisFinanciados: 2,
      formaCompraFutura: 'financiado',
      usarGatilhoCaixaNovaCompra: true,
      gatilhoCaixaNovaCompra: 150000,
      modeloOperacao: 'aluguel',
    });
  }

  function aplicarPresetMisto2Av2Fin() {
    setInput((prev) => ({ ...prev, ...PRESET_MISTO_2AV_2FIN_PR }));
    atualizarOpcoesAvancadas({
      regimeTributario: 'faturamento',
      custoAtivacaoPorVeiculo: 3000,
      compraInicialMistaAtiva: true,
      veiculosIniciaisAvista: 2,
      veiculosIniciaisFinanciados: 2,
      formaCompraFutura: 'financiado',
      usarGatilhoCaixaNovaCompra: true,
      gatilhoCaixaNovaCompra: 150000,
      modeloOperacao: 'aluguel',
    });
  }

  function aplicarPresetAssinatura36m() {
    setInput((prev) => ({ ...prev, ...PRESET_ASSINATURA_36M_PR }));
    atualizarOpcoesAvancadas({
      regimeTributario: 'faturamento',
      custoAtivacaoPorVeiculo: 3000,
      compraInicialMistaAtiva: false,
      formaCompraFutura: 'mesmo_inicial',
      usarGatilhoCaixaNovaCompra: false,
      modeloOperacao: 'assinatura',
      rachaCustosAssinaturaPct: 50,
      entradaAdesaoAssinatura: 5000,
      prazoContratoAssinaturaMeses: 36,
      valorFinalAssinatura: 5000,
    });
  }

  if (!inicializado || carregandoCenarios) {
    return (
      <div className="space-y-4">
        <div className="h-64 cockpit-shimmer rounded-2xl" />
        <div className="h-96 cockpit-shimmer rounded-2xl" />
      </div>
    );
  }

  async function definirComoPlanoDeAcao() {
    const novoPlano = converterSimulacaoParaPlanoDeAcao(input, opcoesAvancadas, planoAtual.ajustesManuais);
    try {
      await salvarPlano(novoPlano);
      toast.success('Simulação definida como Plano de Ação oficial!');
    } catch {
      toast.success('Plano de Ação salvo localmente.');
    }
    navigate('/plano-de-acao');
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          disabled={salvandoPlano}
          onClick={definirComoPlanoDeAcao}
          className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-emerald-500 disabled:opacity-60"
        >
          {salvandoPlano ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Target className="h-3.5 w-3.5" />}
          Definir esta simulação como Plano de Ação
          <ArrowRight className="h-3.5 w-3.5" />
        </button>

        <div className="flex items-center gap-1.5 text-xs text-neutral-400">
          {status === 'salvando' ? (
            <>
              <Loader2 className="h-3 w-3 animate-spin" /> Salvando…
            </>
          ) : status === 'salvo' ? (
            <>
              <CheckCircle2 className="h-3 w-3 text-emerald-500" /> Salvo
            </>
          ) : null}
        </div>
      </div>

      {/* Margem de Segurança da Operação — fica ACIMA das premissas de propósito (missão
          "copiloto financeiro", 2026-08-10): é a primeira coisa que o dono deve ver ao abrir a
          tela, antes até de mexer em qualquer campo — "posso dormir tranquilo?" em menos de 3
          segundos. */}
      {mesAtual && resultado && (
        <MargemDeSegurancaCard
          margem={calcularMargemDeSeguranca(input, mesAtual, opcoesAvancadas)}
          runway={calcularRunway(resultado.meses, input.reserva_de_seguranca)}
        />
      )}

      {/* Layout mudou de "30% premissas à esquerda / 70% resultado à direita" pra "premissas em
          faixa larga no topo, resultado embaixo" (pedido do Carlos, 2026-08-09) — preenche as
          premissas primeiro, os gráficos vêm depois, sem coluna estreita competindo por espaço. */}
      <PainelDePremissas
        valor={input}
        onChange={atualizarCampo}
        opcoesAvancadas={opcoesAvancadas}
        onChangeOpcoesAvancadas={atualizarOpcoesAvancadas}
        onAplicarPresetPr2026={aplicarPresetPr2026}
        onAplicarPresetAionQuitado={aplicarPresetAionQuitado}
        onAplicarPresetB03xFinanciado={aplicarPresetB03xFinanciado}
        onAplicarPresetMisto1Av2Fin={aplicarPresetMisto1Av2Fin}
        onAplicarPresetMisto2Av2Fin={aplicarPresetMisto2Av2Fin}
        onAplicarPresetAssinatura36m={aplicarPresetAssinatura36m}
        resumoAmortizacao={resultado ? resumirAmortizacaoExtra(resultado.meses, input) : undefined}
        comparacaoAmortizar={calcularComparacaoAmortizarVsComprar(input, opcoesAvancadas)}
        veiculosDisponiveisAgora={calcularVeiculosDisponiveisAgora(input, opcoesAvancadas)}
      />

      <div className="min-w-0 space-y-4">
        {resultado && <AquisicaoInicialAlerta aquisicaoInicial={resultado.aquisicaoInicial} />}
        {mesAtual && resultado && (
          <VisaoExecutivaCard
            mesAtual={mesAtual}
            payback={resultado.payback}
            rentabilidade={resultado.rentabilidade}
            modeloOperacao={opcoesAvancadas.modeloOperacao}
          />
        )}
        {resultado && (
          <FluxoDetalhadoTable
            meses={resultado.meses}
            reservaMinima={input.reserva_de_seguranca}
            amortizacaoEstrategia={input.amortizacao_estrategia}
            amortizacaoValorManual={input.amortizacao_valor_manual}
            onChangeAmortizacao={atualizarCampo}
            temFinanciamento={temAlgumFinanciamento}
            rentabilidade={resultado.rentabilidade}
            modeloOperacao={opcoesAvancadas.modeloOperacao}
          />
        )}
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
          {resultado && (
            <EvolucaoDoCaixaChart
              meses={resultado.meses}
              reservaMinima={input.reserva_de_seguranca}
              gatilhoNovaCompra={
                opcoesAvancadas.usarGatilhoCaixaNovaCompra ? (opcoesAvancadas.gatilhoCaixaNovaCompra ?? 0) : 0
              }
            />
          )}
          {resultado && <SaldoDevedorPatrimonioChart meses={resultado.meses} />}
        </div>
        {resultado && <LinhaDoTempo meses={resultado.meses} />}

        <div className="rounded-2xl border border-[#DCEBFF] bg-[#F8FBFF] dark:border-sky-400/20 dark:bg-[#08152C]">
          <button
            type="button"
            onClick={() => setMostrarAnalisesExtras((v) => !v)}
            className="flex w-full items-center justify-between gap-2 px-4 py-3 text-left text-xs font-bold text-[#0F1D33] transition hover:bg-[#EDF5FF]/60 dark:text-sky-100 dark:hover:bg-sky-500/10"
          >
            <span>Ver análises complementares (Fluxo mês a mês e Momento Ideal de Compra)</span>
            {mostrarAnalisesExtras ? (
              <ChevronUp className="h-4 w-4 shrink-0 text-brand-600 dark:text-cyan-300" />
            ) : (
              <ChevronDown className="h-4 w-4 shrink-0 text-brand-600 dark:text-cyan-300" />
            )}
          </button>
          {mostrarAnalisesExtras && (
            <div className="space-y-4 border-t border-[#E1EEFF] p-4 dark:border-sky-400/15">
              {resultado && <FluxoDeCaixaChart meses={resultado.meses} />}
              {momentoDeCompra && <MomentoIdealDeCompraCard comparacao={momentoDeCompra} />}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
