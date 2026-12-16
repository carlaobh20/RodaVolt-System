import { gerarTabelaAmortizacao, type SistemaAmortizacao } from '@/shared/lib/amortizacao';
import { SEMANAS_POR_MES } from './simulacaoEmpresarial';
import type { FormaAquisicao } from '../types';

export type PrazoAssinaturaMeses = 24 | 36 | 42 | 48;

export type FaixaCdi = {
  id: string;
  /** Mês do projeto em que esta taxa passa a vigorar (1 = início). */
  mesInicio: number;
  dataLabel: string;
  taxaBrutaAaPct: number;
  observacao?: string;
};

export type PremissasAluguelVsAssinatura = {
  // Veículo & aquisição
  precoVeiculo: number;
  custoAtivacao: number;
  formaAquisicao: FormaAquisicao;
  valorEntrada: number;
  taxaJurosAmPct: number;
  prazoFinanciamentoMeses: number;
  sistemaAmortizacao: SistemaAmortizacao;

  // Custos operacionais diretos do carro (mensais/anuais) e estrutura PJ
  seguroMensal: number;
  ipvaAnual: number;
  licenciamentoAnual: number;
  rastreadorMensal: number;
  manutencaoMensal: number;
  lavagemMensal: number;
  contadorMensalRateado: number;
  aliquotaImpostoPct: number;

  // Cenário 1: Aluguel Tradicional (carro fica com a locadora e é vendido no final do horizonte)
  aluguelSemanalTradicional: number;
  ocupacaoTradicionalPct: number;
  inadimplenciaTradicionalPct: number;
  valorResidualVendaPct: number;
  custoVendaPct: number;
  /** Quando true, simula troca periódica do veículo (ex.: a cada 6m ou 12m) preservando o valor do bem. */
  giroFrotaTradicionalAtivo: boolean;
  /** Intervalo entre trocas de veículo no Giro de Frota (meses, ex.: 6 ou 12). */
  giroFrotaIntervaloMeses: number;
  /** Perda (ou ganho negativo) percentual sobre o preço do carro em cada troca (0 = vende pelo mesmo preço). */
  giroFrotaPerdaPorTrocaPct: number;
  /** Custo fixo por troca (documentação, transferência, emplacamento, laudo, preparo). */
  giroFrotaCustoTrocaReais: number;
  /** Dias parados sem receita de aluguel a cada troca de veículo. */
  giroFrotaDiasParadosPorTroca: number;

  // Cenário 2: Plano Assinatura / Fica com o Carro (Rent-to-Own)
  aluguelSemanalAssinatura: number;
  efetividadeAssinaturaPct: number;
  /** Percentual dos custos diretos do carro pago pelo motorista (ex.: 50 = racha 50/50). */
  rachaDespesasMotoristaPct: number;
  /** Entrada / taxa de adesão paga pelo motorista no mês 0. */
  taxaAdesaoEntradaMotorista: number;
  /** Valor residual da opção de compra pago pelo motorista na transferência (mês final). */
  valorOpcaoCompraFinal: number;

  // Horizonte e referências
  horizonteMeses: PrazoAssinaturaMeses;
  /** Mantido para compatibilidade; calculado automaticamente pela curva de CDI real. */
  cdiLiquidoAaPct: number;
  /** Taxa CDI bruta de referência atual (% a.a., ex.: 13,75%). */
  cdiBrutoAaPct: number;
  /** Se true, desconta IR da renda fixa (padrão 15% para prazos longos). */
  descontarIrCdi: boolean;
  /** Alíquota de IR aplicada ao CDI quando descontarIrCdi = true (ex.: 15%). */
  aliquotaIrCdiPct: number;
  /** Quantos meses já foram realizados (congelados no histórico); os demais são provisão futura. */
  mesesDecorridosCdi: number;
  /** Histórico/curva de mudanças do CDI ao longo do horizonte (sempre começa no Mês 1). */
  historicoCdi: FaixaCdi[];
  faturamentoBrutoMotoristaMes: number;
  custoEnergiaMotoristaMes: number;
};

export type ResultadoModeloComparativo = {
  /** Total desembolsado no dia 0 (entrada do carro + ativação) — base idêntica ao CDI. */
  capitalTotalInicial: number;
  /** Capital líquido desembolsado após descontar eventual taxa de adesão recebida no dia 0. */
  capitalDoBolso: number;
  receitaBrutaMensal: number;
  receitaEfetivaMensal: number;
  custoCarroDonoMensal: number;
  custoCarroMotoristaMensal: number;
  impostoMensal: number;
  parcelaMes1: number;
  parcelaMediaMensal: number;
  caixaMensalMes1: number;
  caixaMensalMedio: number;
  caixaAcumuladoOperacional: number;
  /** Soma de tudo que volta para o seu bolso no período (adesão + caixa mensal + venda/opção − saldo banco), sem reaplicar. */
  totalNaMaoSemCdi: number;
  /** Lucro líquido efetivo (totalNaMaoSemCdi − capitalTotalInicial), sem reaplicar o caixa mensal. */
  lucroLiquidoTotal: number;
  /** Diferença em R$ do lucro sem reaplicar em relação a deixar capitalTotalInicial no CDI. */
  diferencaVsCdiSemCdi: number;
  /** Patrimônio final total reaplicando o caixa mensal (e eventual adesão) no CDI até o mês final. */
  patrimonioFinalComCdi: number;
  /** Lucro líquido efetivo (patrimonioFinalComCdi − capitalTotalInicial) reaplicando o caixa mensal no CDI. */
  lucroLiquidoComCdi: number;
  /** Diferença em R$ do ganho com reaplicação em relação a deixar capitalTotalInicial no CDI. */
  diferencaVsCdiComCdi: number;
  saldoDevedorNoFim: number;
  valorFinalLiquidoAtivo: number;
  patrimonioFinalSemCdi: number;
  roiTotalPct: number;
  tirAnualPct: number | null;
  paybackMeses: number | null;
  lucroAnualMedioSemCdi: number;
  lucroAnualMedioComCdi: number;
  rentabAnualSemCdiPct: number | null;
  rentabAnualComCdiPct: number | null;
  pctDoCdiSemCdi: number | null;
  pctDoCdiComCdi: number | null;
  breakEvenOcupacaoPct: number | null;
  custoTotalMotoristaMensal: number;
  custoTotalMotoristaSemanalSemEnergia: number;
  sobraMensalMotorista: number;
  giroAtivo: boolean;
  numeroGiros: number;
  custoTotalGiros: number;
  sobraOperacionalMesNormal: number;
  totalJurosFinanciamento: number;
  aportesExtrasMensais: number;
  roiComCdiPct: number;
};

export type MetaPrecoAssinatura = {
  rotulo: string;
  tirAlvoAaPct: number;
  semanalMinima: number;
  semanalTotalMotoristaComRacha: number;
  caixaMensalDono: number;
  sobraMotorista: number;
};

export type LinhaSensibilidadeSemanal = {
  semanal: number;
  tradCaixaMes: number;
  tradLucroTotal: number;
  tradTirAaPct: number | null;
  assCaixaMes: number;
  assLucroTotal: number;
  assTirAaPct: number | null;
  assTotalSemanalMotorista: number;
  assSobraMotorista: number;
};

export type PontoEvolucaoComparativa = {
  mes: number;
  patrimonioTradicional: number;
  patrimonioAssinatura: number;
  patrimonioCdi: number;
};

export type ResultadoAluguelVsAssinatura = {
  custoDiretoTotalCarroMensal: number;
  valorFinanciado: number;
  tradicional: ResultadoModeloComparativo;
  assinatura: ResultadoModeloComparativo;
  cdi: {
    capitalReferenciaTradicional: number;
    patrimonioFinalTradicional: number;
    lucroTradicional: number;
    capitalReferenciaAssinatura: number;
    patrimonioFinalAssinatura: number;
    lucroAssinatura: number;
    taxaEfetivaLiquidaAaPct: number;
    taxaEfetivaBrutaAaPct: number;
    taxaAtualBrutaAaPct: number;
    taxaAtualLiquidaAaPct: number;
    mesesRealizados: number;
    mesesProvisao: number;
    lucroRealizado: number;
    lucroProvisao: number;
    lucroAnualMedio: number;
  };
  metasPrecoAssinatura: MetaPrecoAssinatura[];
  sensibilidade: LinhaSensibilidadeSemanal[];
  serieMensal: PontoEvolucaoComparativa[];
  veredito: {
    vencedor: 'tradicional' | 'assinatura' | 'cdi';
    titulo: string;
    resumo: string;
    alertas: string[];
  };
};

// Presets prontos alinhados à realidade de Maringá-PR 2026 (IPVA locadora PJ PR = 1%)
export const PREMISSAS_PADRAO_B03X_ASSINATURA_36M: PremissasAluguelVsAssinatura = {
  precoVeiculo: 150000,
  custoAtivacao: 0,
  formaAquisicao: 'avista',
  valorEntrada: 150000,
  taxaJurosAmPct: 1.85,
  prazoFinanciamentoMeses: 48,
  sistemaAmortizacao: 'price',

  seguroMensal: 680,
  ipvaAnual: 1500,
  licenciamentoAnual: 95,
  rastreadorMensal: 79,
  manutencaoMensal: 500,
  lavagemMensal: 100,
  contadorMensalRateado: 200,
  aliquotaImpostoPct: 4,

  aluguelSemanalTradicional: 1400,
  ocupacaoTradicionalPct: 90,
  inadimplenciaTradicionalPct: 4,
  valorResidualVendaPct: 50,
  custoVendaPct: 3,
  giroFrotaTradicionalAtivo: false,
  giroFrotaIntervaloMeses: 6,
  giroFrotaPerdaPorTrocaPct: 0,
  giroFrotaCustoTrocaReais: 0,
  giroFrotaDiasParadosPorTroca: 0,

  aluguelSemanalAssinatura: 1700,
  efetividadeAssinaturaPct: 97,
  rachaDespesasMotoristaPct: 50,
  taxaAdesaoEntradaMotorista: 0,
  valorOpcaoCompraFinal: 0,

  horizonteMeses: 36,
  cdiBrutoAaPct: 13.75,
  descontarIrCdi: true,
  aliquotaIrCdiPct: 15,
  cdiLiquidoAaPct: 11.69,
  mesesDecorridosCdi: 0,
  historicoCdi: [
    {
      id: 'cdi-inicial',
      mesInicio: 1,
      dataLabel: 'Hoje (Mês 1)',
      taxaBrutaAaPct: 13.75,
      observacao: 'CDI atual de referência',
    },
  ],
  faturamentoBrutoMotoristaMes: 11500,
  custoEnergiaMotoristaMes: 780,
};

export const PREMISSAS_PADRAO_AION_HIBRIDO_36M: PremissasAluguelVsAssinatura = {
  ...PREMISSAS_PADRAO_B03X_ASSINATURA_36M,
  precoVeiculo: 139900,
  valorEntrada: 139900,
  seguroMensal: 640,
  ipvaAnual: 1400,
  manutencaoMensal: 450,
};

export type PresetAluguelVsAssinatura = {
  id: string;
  nome: string;
  subtitulo: string;
  premissas: PremissasAluguelVsAssinatura;
};

export const PRESETS_ALUGUEL_VS_ASSINATURA: PresetAluguelVsAssinatura[] = [
  {
    id: 'b03x-36m-site',
    nome: 'B03X 0 km · 36m (Site R$ 1.700)',
    subtitulo: 'R$ 150k à vista · R$ 1.700/sem · 50/50 · Aporte R$ 0',
    premissas: PREMISSAS_PADRAO_B03X_ASSINATURA_36M,
  },
  {
    id: 'aion-36m-1700',
    nome: 'AION UT · 36m (R$ 1.700)',
    subtitulo: 'R$ 139.900 à vista · R$ 1.700/sem · 50/50 · Aporte R$ 0',
    premissas: PREMISSAS_PADRAO_AION_HIBRIDO_36M,
  },
  {
    id: 'b03x-24m-aporte',
    nome: '24m + Aporte Final R$ 45k',
    subtitulo: 'R$ 150k · R$ 1.700/sem · Motorista dá R$ 45k no fim',
    premissas: {
      ...PREMISSAS_PADRAO_B03X_ASSINATURA_36M,
      horizonteMeses: 24,
      valorResidualVendaPct: 62,
      valorOpcaoCompraFinal: 45000,
    },
  },
  {
    id: 'b03x-48m-leve',
    nome: '48m Semanal Leve (R$ 1.500)',
    subtitulo: 'R$ 150k · R$ 1.500/sem · 48 meses · Folga p/ motorista',
    premissas: {
      ...PREMISSAS_PADRAO_B03X_ASSINATURA_36M,
      aluguelSemanalAssinatura: 1500,
      horizonteMeses: 48,
      valorResidualVendaPct: 40,
    },
  },
  {
    id: 'b03x-36m-hibrido',
    nome: '36m Híbrido (10k + 15k)',
    subtitulo: 'R$ 150k · R$ 1.600/sem · Adesão R$ 10k + Final R$ 15k',
    premissas: {
      ...PREMISSAS_PADRAO_B03X_ASSINATURA_36M,
      aluguelSemanalAssinatura: 1600,
      taxaAdesaoEntradaMotorista: 10000,
      valorOpcaoCompraFinal: 15000,
      horizonteMeses: 36,
    },
  },
  {
    id: 'assinatura-alav-30-36m',
    nome: 'Alavancado 30% · 36m (R$ 40,5k)',
    subtitulo: 'Carro R$ 135k · Entrada R$ 40,5k + 36× 1,65% · Retorno s/ entrada',
    premissas: {
      ...PREMISSAS_PADRAO_B03X_ASSINATURA_36M,
      precoVeiculo: 135000,
      formaAquisicao: 'financiado',
      valorEntrada: 40500,
      taxaJurosAmPct: 1.65,
      prazoFinanciamentoMeses: 36,
      horizonteMeses: 36,
      ipvaAnual: 1350,
      aluguelSemanalAssinatura: 1700,
      rachaDespesasMotoristaPct: 50,
    },
  },
  {
    id: 'b03x-fin-48m',
    nome: 'B03X Financiado · 48m',
    subtitulo: 'R$ 45k entrada + 48× 1,85% · R$ 1.700/sem · Quita banco',
    premissas: {
      ...PREMISSAS_PADRAO_B03X_ASSINATURA_36M,
      formaAquisicao: 'financiado',
      valorEntrada: 45000,
      taxaJurosAmPct: 1.85,
      prazoFinanciamentoMeses: 48,
      valorResidualVendaPct: 40,
      horizonteMeses: 48,
    },
  },
  {
    id: 'giro-6m-125k',
    nome: 'Giro 6m · R$ 125k (0% deprec.)',
    subtitulo: 'Compra R$ 125k e troca a cada 6m pelo mesmo preço',
    premissas: {
      ...PREMISSAS_PADRAO_B03X_ASSINATURA_36M,
      precoVeiculo: 125000,
      valorEntrada: 125000,
      ipvaAnual: 1250,
      giroFrotaTradicionalAtivo: true,
      giroFrotaIntervaloMeses: 6,
      giroFrotaPerdaPorTrocaPct: 0,
      giroFrotaCustoTrocaReais: 0,
      giroFrotaDiasParadosPorTroca: 0,
    },
  },
  {
    id: 'giro-12m-realista',
    nome: 'Giro 12m Realista (R$ 125k)',
    subtitulo: 'Troca anual (sem ICMS 64/06) · R$ 1,5k + 7d/giro',
    premissas: {
      ...PREMISSAS_PADRAO_B03X_ASSINATURA_36M,
      precoVeiculo: 125000,
      valorEntrada: 125000,
      ipvaAnual: 1250,
      giroFrotaTradicionalAtivo: true,
      giroFrotaIntervaloMeses: 12,
      giroFrotaPerdaPorTrocaPct: 0,
      giroFrotaCustoTrocaReais: 1500,
      giroFrotaDiasParadosPorTroca: 7,
    },
  },
];

function npv(cashflows: number[], rateMonthly: number): number {
  let total = 0;
  for (let t = 0; t < cashflows.length; t++) {
    total += cashflows[t] / Math.pow(1 + rateMonthly, t);
  }
  return total;
}

/**
 * Calcula a TIR anualizada (% a.a.) de forma estável via varredura + bisseção.
 * Retorna `null` se não houver mudança de sinal (fluxo sempre positivo ou sempre negativo).
 */
export function calcularTirAnualPct(cashflows: number[]): number | null {
  if (cashflows.length < 2) return null;
  const temPositivo = cashflows.some((c) => c > 0);
  const temNegativo = cashflows.some((c) => c < 0);
  if (!temPositivo || !temNegativo) return null;

  const minR = -0.25;
  const maxR = 0.5;
  const step = 0.0025;
  let prevR = minR;
  let prevV = npv(cashflows, prevR);

  for (let r = minR + step; r <= maxR + 1e-9; r += step) {
    const v = npv(cashflows, r);
    if (Number.isFinite(v) && Number.isFinite(prevV) && prevV * v <= 0) {
      let lo = prevR;
      let hi = r;
      let vLo = prevV;
      for (let i = 0; i < 40; i++) {
        const mid = (lo + hi) / 2;
        const vMid = npv(cashflows, mid);
        if (vLo * vMid <= 0) {
          hi = mid;
        } else {
          lo = mid;
          vLo = vMid;
        }
      }
      const tirMensal = (lo + hi) / 2;
      const tirAnual = (Math.pow(1 + tirMensal, 12) - 1) * 100;
      return Number.isFinite(tirAnual) ? tirAnual : null;
    }
    prevR = r;
    prevV = v;
  }

  return null;
}

function clamp(n: number, min: number, max: number): number {
  if (!Number.isFinite(n)) return min;
  return Math.min(max, Math.max(min, n));
}

export type CurvaCdiMensal = {
  taxasMensais: number[];
  taxasBrutasMensaisAaPct: number[];
  mesesRealizados: number;
  mesesProvisao: number;
  fatorRealizado: number;
  fatorProvisao: number;
  fatorTotal: number;
  taxaEfetivaLiquidaAaPct: number;
  taxaEfetivaBrutaAaPct: number;
  taxaAtualBrutaAaPct: number;
  taxaAtualLiquidaAaPct: number;
};

/**
 * Constrói a curva mês a mês do CDI respeitando todas as mudanças registradas em `historicoCdi`.
 * Os meses `1..mesesDecorridosCdi` são contabilizados como Realizado; os demais como Provisão.
 */
export function construirCurvaCdiMensal(p: PremissasAluguelVsAssinatura, horizonte: number): CurvaCdiMensal {
  const ir = p.descontarIrCdi ? clamp(p.aliquotaIrCdiPct ?? 15, 0, 27.5) / 100 : 0;
  const fallbackBruta = Number.isFinite(p.cdiBrutoAaPct)
    ? Math.max(0, p.cdiBrutoAaPct)
    : ir < 0.99
      ? Math.max(0, (p.cdiLiquidoAaPct || 11.69) / (1 - ir))
      : 13.75;

  const faixasOrdenadas = [...(Array.isArray(p.historicoCdi) && p.historicoCdi.length > 0 ? p.historicoCdi : [])]
    .filter((f) => Number.isFinite(f.mesInicio) && Number.isFinite(f.taxaBrutaAaPct))
    .sort((a, b) => a.mesInicio - b.mesInicio);

  const mesesRealizados = Math.round(clamp(p.mesesDecorridosCdi || 0, 0, horizonte));
  const mesesProvisao = Math.max(0, horizonte - mesesRealizados);

  const taxasMensais: number[] = [];
  const taxasBrutasMensaisAaPct: number[] = [];
  let fatorRealizado = 1;
  let fatorProvisao = 1;
  let fatorBrutoTotal = 1;

  for (let m = 1; m <= horizonte; m++) {
    let taxaBrutaAa = fallbackBruta;
    for (const faixa of faixasOrdenadas) {
      if (faixa.mesInicio <= m) {
        taxaBrutaAa = Math.max(0, faixa.taxaBrutaAaPct);
      } else {
        break;
      }
    }
    const taxaLiquidaAa = taxaBrutaAa * (1 - ir);
    const rMensalLiq = Math.pow(1 + taxaLiquidaAa / 100, 1 / 12) - 1;
    const rMensalBruto = Math.pow(1 + taxaBrutaAa / 100, 1 / 12) - 1;

    taxasMensais.push(rMensalLiq);
    taxasBrutasMensaisAaPct.push(taxaBrutaAa);
    fatorBrutoTotal *= 1 + rMensalBruto;

    if (m <= mesesRealizados) {
      fatorRealizado *= 1 + rMensalLiq;
    } else {
      fatorProvisao *= 1 + rMensalLiq;
    }
  }

  const fatorTotal = fatorRealizado * fatorProvisao;
  const taxaEfetivaLiquidaAaPct = horizonte > 0 ? (Math.pow(fatorTotal, 12 / horizonte) - 1) * 100 : 0;
  const taxaEfetivaBrutaAaPct = horizonte > 0 ? (Math.pow(fatorBrutoTotal, 12 / horizonte) - 1) * 100 : 0;
  const taxaAtualBrutaAaPct =
    taxasBrutasMensaisAaPct[taxasBrutasMensaisAaPct.length - 1] ?? fallbackBruta;
  const taxaAtualLiquidaAaPct = taxaAtualBrutaAaPct * (1 - ir);

  return {
    taxasMensais,
    taxasBrutasMensaisAaPct,
    mesesRealizados,
    mesesProvisao,
    fatorRealizado,
    fatorProvisao,
    fatorTotal,
    taxaEfetivaLiquidaAaPct,
    taxaEfetivaBrutaAaPct,
    taxaAtualBrutaAaPct,
    taxaAtualLiquidaAaPct,
  };
}

function calcularPaybackMeses(capitalInicial: number, adesaoInicial: number, fluxosMensais: number[]): number | null {
  if (capitalInicial <= 0) return 0;
  let acumulado = adesaoInicial;
  if (acumulado >= capitalInicial) return 0;
  for (let idx = 0; idx < fluxosMensais.length; idx++) {
    acumulado += fluxosMensais[idx];
    if (acumulado >= capitalInicial) return idx + 1;
  }
  return null;
}

export function calcularAluguelVsAssinatura(p: PremissasAluguelVsAssinatura): ResultadoAluguelVsAssinatura {
  const preco = Math.max(0, p.precoVeiculo || 0);
  const ativacao = Math.max(0, p.custoAtivacao || 0);
  const horizonte = p.horizonteMeses;
  const entrada = p.formaAquisicao === 'avista' ? preco : clamp(p.valorEntrada || 0, 0, preco);
  const valorFinanciado = p.formaAquisicao === 'avista' ? 0 : Math.max(0, preco - entrada);
  const prazoFin = Math.max(1, Math.round(p.prazoFinanciamentoMeses || 1));
  const taxaFin = Math.max(0, p.taxaJurosAmPct || 0);
  const tabelaFin = valorFinanciado > 0 ? gerarTabelaAmortizacao(valorFinanciado, taxaFin, prazoFin, p.sistemaAmortizacao) : [];

  const parcelaNoMes = (mes: number) => (mes >= 1 && mes <= tabelaFin.length ? tabelaFin[mes - 1].parcela : 0);
  const saldoDevedorFimMes = (mes: number) => {
    if (tabelaFin.length === 0) return 0;
    if (mes <= 0) return valorFinanciado;
    if (mes >= tabelaFin.length) return 0;
    return tabelaFin[mes - 1].saldoDevedor;
  };

  const custoDiretoTotalCarroMensal =
    Math.max(0, p.seguroMensal || 0) +
    Math.max(0, p.ipvaAnual || 0) / 12 +
    Math.max(0, p.licenciamentoAnual || 0) / 12 +
    Math.max(0, p.rastreadorMensal || 0) +
    Math.max(0, p.manutencaoMensal || 0) +
    Math.max(0, p.lavagemMensal || 0);

  const contador = Math.max(0, p.contadorMensalRateado || 0);
  const taxaImposto = clamp(p.aliquotaImpostoPct || 0, 0, 50) / 100;
  const curvaCdi = construirCurvaCdiMensal(p, horizonte);
  const taxaCdiEfetivaAaPct = curvaCdi.taxaEfetivaLiquidaAaPct;
  const anosHorizonte = horizonte / 12;

  const rachaMotorista = clamp(p.rachaDespesasMotoristaPct || 0, 0, 100) / 100;
  const rachaDono = 1 - rachaMotorista;

  const saldoDevedorNoFim = saldoDevedorFimMes(horizonte);
  const parcelasNoHorizonte = Array.from({ length: horizonte }, (_, idx) => parcelaNoMes(idx + 1));
  const totalJurosNoHorizonte = tabelaFin.slice(0, horizonte).reduce((acc, row) => acc + row.juros, 0);
  const parcelaMes1 = parcelasNoHorizonte[0] ?? 0;
  const parcelaMedia = parcelasNoHorizonte.reduce((a, b) => a + b, 0) / horizonte;

  const capitalBase = entrada + ativacao;
  const patrimonioCdiBase = capitalBase * curvaCdi.fatorTotal;
  const lucroCdiRealizado = capitalBase * (curvaCdi.fatorRealizado - 1);
  const lucroCdiProvisao = capitalBase * curvaCdi.fatorRealizado * (curvaCdi.fatorProvisao - 1);

  // --- Helper para simular Aluguel Tradicional para um semanal específico ---
  function rodarTradicional(semanal: number): ResultadoModeloComparativo {
    const capitalTotalInicial = capitalBase;
    const capitalDoBolso = capitalBase;
    const ocup = clamp(p.ocupacaoTradicionalPct || 0, 0, 100) / 100;
    const inad = clamp(p.inadimplenciaTradicionalPct || 0, 0, 99) / 100;
    const recBruta = Math.max(0, semanal) * SEMANAS_POR_MES;
    const recEfetiva = recBruta * ocup * (1 - inad);
    const impMes = recEfetiva * taxaImposto;

    const fluxosBase = parcelasNoHorizonte.map((parc) => recEfetiva - custoDiretoTotalCarroMensal - contador - impMes - parc);
    const sobraOperacionalMesNormal = fluxosBase.reduce((a, b) => a + b, 0) / horizonte;
    const fluxosMensais = [...fluxosBase];

    const giroAtivo = Boolean(p.giroFrotaTradicionalAtivo);
    let numeroGiros = 0;
    let custoTotalGiros = 0;
    let valorFinalLiquidoAtivo = 0;

    if (giroAtivo) {
      const intervalo = Math.max(1, Math.round(clamp(p.giroFrotaIntervaloMeses || 6, 1, horizonte)));
      const perdaPorTrocaReais = preco * (clamp(p.giroFrotaPerdaPorTrocaPct ?? 0, -10, 30) / 100);
      const custoTroca = Math.max(0, p.giroFrotaCustoTrocaReais || 0);
      const diasParados = clamp(p.giroFrotaDiasParadosPorTroca || 0, 0, 30);
      const perdaVacancia = recEfetiva * (1 - taxaImposto) * (diasParados / 30);

      for (let m = 1; m <= horizonte; m++) {
        if (m < horizonte && m % intervalo === 0) {
          const atritoTroca = custoTroca + perdaPorTrocaReais + perdaVacancia;
          fluxosMensais[m - 1] -= atritoTroca;
          custoTotalGiros += Math.max(0, atritoTroca);
        }
      }

      const mesesUltimoCiclo = horizonte % intervalo === 0 ? intervalo : horizonte % intervalo;
      const perdaSaida = perdaPorTrocaReais * (mesesUltimoCiclo / intervalo);
      const valorSaidaBruto = Math.max(0, preco - perdaSaida - custoTroca);
      custoTotalGiros += Math.max(0, perdaSaida + custoTroca);
      valorFinalLiquidoAtivo = valorSaidaBruto - saldoDevedorNoFim;
      numeroGiros = Math.max(1, Math.ceil(horizonte / intervalo));
    } else {
      const valorResidualBruto = preco * (clamp(p.valorResidualVendaPct || 0, 0, 100) / 100);
      const custosVenda = valorResidualBruto * (clamp(p.custoVendaPct || 0, 0, 30) / 100);
      valorFinalLiquidoAtivo = valorResidualBruto - custosVenda - saldoDevedorNoFim;
    }

    const caixaAcumuladoOperacional = fluxosMensais.reduce((a, b) => a + b, 0);
    const aportesExtrasMensais = fluxosMensais.reduce((acc, fx) => acc + (fx < 0 ? -fx : 0), 0);
    const caixaMensalMes1 = fluxosMensais[0] ?? 0;
    const caixaMensalMedio = caixaAcumuladoOperacional / horizonte;

    const cfs = [-capitalDoBolso, ...fluxosMensais];
    cfs[cfs.length - 1] += valorFinalLiquidoAtivo;

    // Caixa mensal reaplicado na curva real do CDI (respeitando mudanças de taxa mês a mês)
    let caixaComCdi = 0;
    for (let idx = 0; idx < fluxosMensais.length; idx++) {
      const rMes = curvaCdi.taxasMensais[idx] ?? 0;
      caixaComCdi = caixaComCdi * (1 + rMes) + fluxosMensais[idx];
    }

    const totalNaMaoSemCdi = caixaAcumuladoOperacional + valorFinalLiquidoAtivo;
    const patrimonioFinalSemCdi = totalNaMaoSemCdi;
    const patrimonioFinalComCdi = caixaComCdi + valorFinalLiquidoAtivo;
    const lucroLiquidoTotal = totalNaMaoSemCdi - capitalTotalInicial;
    const lucroLiquidoComCdi = patrimonioFinalComCdi - capitalTotalInicial;
    const diferencaVsCdiSemCdi = totalNaMaoSemCdi - patrimonioCdiBase;
    const diferencaVsCdiComCdi = patrimonioFinalComCdi - patrimonioCdiBase;
    const roiTotalPct = capitalTotalInicial > 0 ? (lucroLiquidoTotal / capitalTotalInicial) * 100 : 0;
    const roiComCdiPct = capitalTotalInicial > 0 ? (lucroLiquidoComCdi / capitalTotalInicial) * 100 : 0;
    const tirAnualPct = calcularTirAnualPct(cfs);
    const paybackMeses = calcularPaybackMeses(capitalTotalInicial, 0, fluxosMensais);
    const lucroAnualMedioSemCdi = anosHorizonte > 0 ? lucroLiquidoTotal / anosHorizonte : 0;
    const lucroAnualMedioComCdi = anosHorizonte > 0 ? lucroLiquidoComCdi / anosHorizonte : 0;
    const rentabAnualSemCdiPct = calcRentabAnualComposta(capitalTotalInicial, totalNaMaoSemCdi, lucroLiquidoTotal, anosHorizonte);
    const rentabAnualComCdiPct = calcRentabAnualComposta(capitalTotalInicial, patrimonioFinalComCdi, lucroLiquidoComCdi, anosHorizonte);
    const pctDoCdiSemCdi =
      taxaCdiEfetivaAaPct > 0.01 && rentabAnualSemCdiPct !== null
        ? (rentabAnualSemCdiPct / taxaCdiEfetivaAaPct) * 100
        : null;
    const pctDoCdiComCdi =
      taxaCdiEfetivaAaPct > 0.01 && rentabAnualComCdiPct !== null
        ? (rentabAnualComCdiPct / taxaCdiEfetivaAaPct) * 100
        : null;

    const despFixaMes1 = custoDiretoTotalCarroMensal + contador + parcelaMes1;
    const recMinima = taxaImposto < 0.99 ? despFixaMes1 / (1 - taxaImposto) : Infinity;
    const breakEvenOcupacaoPct = recBruta > 0 && inad < 1 ? (recMinima / (recBruta * (1 - inad))) * 100 : null;

    const custoTotalMotoristaMensal = recBruta + Math.max(0, p.custoEnergiaMotoristaMes || 0);
    const sobraMensalMotorista = Math.max(0, p.faturamentoBrutoMotoristaMes || 0) - custoTotalMotoristaMensal;

    return {
      capitalTotalInicial,
      capitalDoBolso,
      receitaBrutaMensal: recBruta,
      receitaEfetivaMensal: recEfetiva,
      custoCarroDonoMensal: custoDiretoTotalCarroMensal,
      custoCarroMotoristaMensal: 0,
      impostoMensal: impMes,
      parcelaMes1,
      parcelaMediaMensal: parcelaMedia,
      caixaMensalMes1,
      caixaMensalMedio,
      caixaAcumuladoOperacional,
      totalNaMaoSemCdi,
      lucroLiquidoTotal,
      diferencaVsCdiSemCdi,
      patrimonioFinalComCdi,
      lucroLiquidoComCdi,
      diferencaVsCdiComCdi,
      saldoDevedorNoFim,
      valorFinalLiquidoAtivo,
      patrimonioFinalSemCdi,
      roiTotalPct,
      tirAnualPct,
      paybackMeses,
      lucroAnualMedioSemCdi,
      lucroAnualMedioComCdi,
      rentabAnualSemCdiPct,
      rentabAnualComCdiPct,
      pctDoCdiSemCdi,
      pctDoCdiComCdi,
      breakEvenOcupacaoPct,
      custoTotalMotoristaMensal,
      custoTotalMotoristaSemanalSemEnergia: Math.max(0, semanal),
      sobraMensalMotorista,
      giroAtivo,
      numeroGiros,
      custoTotalGiros,
      sobraOperacionalMesNormal,
      totalJurosFinanciamento: totalJurosNoHorizonte,
      aportesExtrasMensais,
      roiComCdiPct,
    };
  }

  // --- Helper para simular Plano Assinatura (Fica com o Carro) para um semanal específico ---
  function rodarAssinatura(semanal: number): ResultadoModeloComparativo {
    const adesao = Math.max(0, p.taxaAdesaoEntradaMotorista || 0);
    const opcaoFinal = Math.max(0, p.valorOpcaoCompraFinal || 0);
    const capitalTotalInicial = capitalBase;
    const capitalDoBolso = Math.max(1, capitalBase - adesao);
    const efet = clamp(p.efetividadeAssinaturaPct || 0, 0, 100) / 100;
    const recBruta = Math.max(0, semanal) * SEMANAS_POR_MES;
    const recEfetiva = recBruta * efet;
    const impMes = recEfetiva * taxaImposto;

    const custoCarroDono = custoDiretoTotalCarroMensal * rachaDono;
    const custoCarroMotorista = custoDiretoTotalCarroMensal * rachaMotorista;

    const fluxosMensais = parcelasNoHorizonte.map((parc) => recEfetiva - custoCarroDono - contador - impMes - parc);
    const caixaAcumuladoOperacional = fluxosMensais.reduce((a, b) => a + b, 0);
    const aportesExtrasMensais = fluxosMensais.reduce((acc, fx) => acc + (fx < 0 ? -fx : 0), 0);
    const caixaMensalMes1 = fluxosMensais[0] ?? 0;
    const caixaMensalMedio = caixaAcumuladoOperacional / horizonte;

    // No fim do prazo, o veículo é transferido ao motorista:
    // você recebe a opção de compra final (se houver) e precisa quitar qualquer saldo devedor restante no banco.
    const valorFinalLiquidoAtivo = opcaoFinal - saldoDevedorNoFim;

    const cfs = [-capitalDoBolso, ...fluxosMensais];
    cfs[cfs.length - 1] += valorFinalLiquidoAtivo;

    // Comparação justa 1-para-1 sobre capitalTotalInicial: adesão e sobras mensais rendem a curva real do CDI
    let caixaComCdi = adesao;
    for (let idx = 0; idx < fluxosMensais.length; idx++) {
      const rMes = curvaCdi.taxasMensais[idx] ?? 0;
      caixaComCdi = caixaComCdi * (1 + rMes) + fluxosMensais[idx];
    }

    const totalNaMaoSemCdi = adesao + caixaAcumuladoOperacional + valorFinalLiquidoAtivo;
    const patrimonioFinalSemCdi = totalNaMaoSemCdi;
    const patrimonioFinalComCdi = caixaComCdi + valorFinalLiquidoAtivo;
    const lucroLiquidoTotal = totalNaMaoSemCdi - capitalTotalInicial;
    const lucroLiquidoComCdi = patrimonioFinalComCdi - capitalTotalInicial;
    const diferencaVsCdiSemCdi = totalNaMaoSemCdi - patrimonioCdiBase;
    const diferencaVsCdiComCdi = patrimonioFinalComCdi - patrimonioCdiBase;
    const roiTotalPct = capitalTotalInicial > 0 ? (lucroLiquidoTotal / capitalTotalInicial) * 100 : 0;
    const roiComCdiPct = capitalTotalInicial > 0 ? (lucroLiquidoComCdi / capitalTotalInicial) * 100 : 0;
    const tirAnualPct = calcularTirAnualPct(cfs);
    const paybackMeses = calcularPaybackMeses(capitalTotalInicial, adesao, fluxosMensais);
    const lucroAnualMedioSemCdi = anosHorizonte > 0 ? lucroLiquidoTotal / anosHorizonte : 0;
    const lucroAnualMedioComCdi = anosHorizonte > 0 ? lucroLiquidoComCdi / anosHorizonte : 0;
    const rentabAnualSemCdiPct = calcRentabAnualComposta(capitalTotalInicial, totalNaMaoSemCdi, lucroLiquidoTotal, anosHorizonte);
    const rentabAnualComCdiPct = calcRentabAnualComposta(capitalTotalInicial, patrimonioFinalComCdi, lucroLiquidoComCdi, anosHorizonte);
    const pctDoCdiSemCdi =
      taxaCdiEfetivaAaPct > 0.01 && rentabAnualSemCdiPct !== null
        ? (rentabAnualSemCdiPct / taxaCdiEfetivaAaPct) * 100
        : null;
    const pctDoCdiComCdi =
      taxaCdiEfetivaAaPct > 0.01 && rentabAnualComCdiPct !== null
        ? (rentabAnualComCdiPct / taxaCdiEfetivaAaPct) * 100
        : null;

    const despFixaMes1 = custoCarroDono + contador + parcelaMes1;
    const recMinima = taxaImposto < 0.99 ? despFixaMes1 / (1 - taxaImposto) : Infinity;
    const breakEvenOcupacaoPct = recBruta > 0 ? (recMinima / recBruta) * 100 : null;

    const custoSemEnergiaMes = recBruta + custoCarroMotorista;
    const custoTotalMotoristaMensal = custoSemEnergiaMes + Math.max(0, p.custoEnergiaMotoristaMes || 0);
    const sobraMensalMotorista = Math.max(0, p.faturamentoBrutoMotoristaMes || 0) - custoTotalMotoristaMensal;

    return {
      capitalTotalInicial,
      capitalDoBolso,
      receitaBrutaMensal: recBruta,
      receitaEfetivaMensal: recEfetiva,
      custoCarroDonoMensal: custoCarroDono,
      custoCarroMotoristaMensal: custoCarroMotorista,
      impostoMensal: impMes,
      parcelaMes1,
      parcelaMediaMensal: parcelaMedia,
      caixaMensalMes1,
      caixaMensalMedio,
      caixaAcumuladoOperacional,
      totalNaMaoSemCdi,
      lucroLiquidoTotal,
      diferencaVsCdiSemCdi,
      patrimonioFinalComCdi,
      lucroLiquidoComCdi,
      diferencaVsCdiComCdi,
      saldoDevedorNoFim,
      valorFinalLiquidoAtivo,
      patrimonioFinalSemCdi,
      roiTotalPct,
      tirAnualPct,
      paybackMeses,
      lucroAnualMedioSemCdi,
      lucroAnualMedioComCdi,
      rentabAnualSemCdiPct,
      rentabAnualComCdiPct,
      pctDoCdiSemCdi,
      pctDoCdiComCdi,
      breakEvenOcupacaoPct,
      custoTotalMotoristaMensal,
      custoTotalMotoristaSemanalSemEnergia: custoSemEnergiaMes / SEMANAS_POR_MES,
      sobraMensalMotorista,
      giroAtivo: false,
      numeroGiros: 0,
      custoTotalGiros: 0,
      sobraOperacionalMesNormal: caixaMensalMedio,
      totalJurosFinanciamento: totalJurosNoHorizonte,
      aportesExtrasMensais,
      roiComCdiPct,
    };
  }

  const tradicional = rodarTradicional(p.aluguelSemanalTradicional);
  const assinatura = rodarAssinatura(p.aluguelSemanalAssinatura);

  // Benchmark CDI usando exatamente capitalBase + curva mensal variável (Realizado vs. Provisão)
  const cdi = {
    capitalReferenciaTradicional: capitalBase,
    patrimonioFinalTradicional: patrimonioCdiBase,
    lucroTradicional: patrimonioCdiBase - capitalBase,
    capitalReferenciaAssinatura: capitalBase,
    patrimonioFinalAssinatura: patrimonioCdiBase,
    lucroAssinatura: patrimonioCdiBase - capitalBase,
    taxaEfetivaLiquidaAaPct: taxaCdiEfetivaAaPct,
    taxaEfetivaBrutaAaPct: curvaCdi.taxaEfetivaBrutaAaPct,
    taxaAtualBrutaAaPct: curvaCdi.taxaAtualBrutaAaPct,
    taxaAtualLiquidaAaPct: curvaCdi.taxaAtualLiquidaAaPct,
    mesesRealizados: curvaCdi.mesesRealizados,
    mesesProvisao: curvaCdi.mesesProvisao,
    lucroRealizado: lucroCdiRealizado,
    lucroProvisao: lucroCdiProvisao,
    lucroAnualMedio: anosHorizonte > 0 ? (patrimonioCdiBase - capitalBase) / anosHorizonte : 0,
  };

  // --- Preço semanal mínimo na Assinatura para bater metas de TIR ---
  function resolverSemanalParaTir(tirAlvoAaPct: number): MetaPrecoAssinatura {
    const targetM = Math.pow(1 + tirAlvoAaPct / 100, 1 / 12) - 1;
    const cap = assinatura.capitalDoBolso;
    const valorFinal = Math.max(0, p.valorOpcaoCompraFinal || 0) - saldoDevedorNoFim;

    // PV das parcelas de financiamento ao longo do horizonte
    let pvParcelas = 0;
    let pvAnuidade = 0;
    for (let t = 1; t <= horizonte; t++) {
      const fatorDesc = targetM === 0 ? 1 : 1 / Math.pow(1 + targetM, t);
      pvAnuidade += fatorDesc;
      pvParcelas += parcelasNoHorizonte[t - 1] * fatorDesc;
    }
    const pvFinal = targetM === 0 ? valorFinal : valorFinal / Math.pow(1 + targetM, horizonte);

    // Precisamos: recEfetiva*(1 - imp) - custoCarroDono - contador = (cap + pvParcelas - pvFinal) / pvAnuidade
    const margemOperacionalMensalNecessaria = (cap + pvParcelas - pvFinal) / pvAnuidade;
    const custoCarroDono = custoDiretoTotalCarroMensal * rachaDono;
    const recEfetivaNecessaria = (margemOperacionalMensalNecessaria + custoCarroDono + contador) / Math.max(0.01, 1 - taxaImposto);
    const efet = Math.max(0.01, clamp(p.efetividadeAssinaturaPct || 0, 1, 100) / 100);
    const semanalMinima = Math.max(0, recEfetivaNecessaria / (SEMANAS_POR_MES * efet));
    const custoMotoristaRacha = custoDiretoTotalCarroMensal * rachaMotorista;
    const semanalTotalMotoristaComRacha = semanalMinima + custoMotoristaRacha / SEMANAS_POR_MES;
    const caixaMensalDono = margemOperacionalMensalNecessaria - parcelaMedia;
    const sobraMotorista =
      Math.max(0, p.faturamentoBrutoMotoristaMes || 0) -
      (semanalMinima * SEMANAS_POR_MES + custoMotoristaRacha + Math.max(0, p.custoEnergiaMotoristaMes || 0));

    return {
      rotulo: '',
      tirAlvoAaPct,
      semanalMinima,
      semanalTotalMotoristaComRacha,
      caixaMensalDono,
      sobraMotorista,
    };
  }

  const tirTradicionalRef = tradicional.tirAnualPct !== null && tradicional.tirAnualPct > 0 ? tradicional.tirAnualPct : 25;
  const metasPrecoAssinatura: MetaPrecoAssinatura[] = [
    { ...resolverSemanalParaTir(0), rotulo: 'Empate real (0% lucro)' },
    { ...resolverSemanalParaTir(taxaCdiEfetivaAaPct), rotulo: `Bater o CDI (${taxaCdiEfetivaAaPct.toFixed(2).replace('.', ',')}% a.a.)` },
    { ...resolverSemanalParaTir(20), rotulo: 'Meta de negócio (20% a.a.)' },
    { ...resolverSemanalParaTir(tirTradicionalRef), rotulo: `Empatar Aluguel (${tirTradicionalRef.toFixed(1).replace('.', ',')}% a.a.)` },
  ];

  // --- Tabela de sensibilidade (R$ 1.300 a R$ 1.900/sem) ---
  const faixas = [1300, 1400, 1500, 1600, 1700, 1800, 1900];
  const sensibilidade: LinhaSensibilidadeSemanal[] = faixas.map((sem) => {
    const t = rodarTradicional(sem);
    const a = rodarAssinatura(sem);
    return {
      semanal: sem,
      tradCaixaMes: t.caixaMensalMedio,
      tradLucroTotal: t.lucroLiquidoTotal,
      tradTirAaPct: t.tirAnualPct,
      assCaixaMes: a.caixaMensalMedio,
      assLucroTotal: a.lucroLiquidoTotal,
      assTirAaPct: a.tirAnualPct,
      assTotalSemanalMotorista: a.custoTotalMotoristaSemanalSemEnergia,
      assSobraMotorista: a.sobraMensalMotorista,
    };
  });

  // --- Série mensal para gráfico de evolução patrimonial (caixa reaplicado no CDI + equity) ---
  const ocupTrad = clamp(p.ocupacaoTradicionalPct || 0, 0, 100) / 100;
  const inadTrad = clamp(p.inadimplenciaTradicionalPct || 0, 0, 99) / 100;
  const recEfetTrad = Math.max(0, p.aluguelSemanalTradicional) * SEMANAS_POR_MES * ocupTrad * (1 - inadTrad);
  const impTrad = recEfetTrad * taxaImposto;

  const efetAss = clamp(p.efetividadeAssinaturaPct || 0, 0, 100) / 100;
  const recEfetAss = Math.max(0, p.aluguelSemanalAssinatura) * SEMANAS_POR_MES * efetAss;
  const impAss = recEfetAss * taxaImposto;
  const custoDonoAss = custoDiretoTotalCarroMensal * rachaDono;

  const valorResidualFinalBruto = preco * (clamp(p.valorResidualVendaPct || 0, 0, 100) / 100);
  const valorResidualFinalLiq = valorResidualFinalBruto * (1 - clamp(p.custoVendaPct || 0, 0, 30) / 100);
  const adesao = Math.max(0, p.taxaAdesaoEntradaMotorista || 0);
  const opcaoFinal = Math.max(0, p.valorOpcaoCompraFinal || 0);

  const giroAtivoTrad = Boolean(p.giroFrotaTradicionalAtivo);
  const intervaloGiro = Math.max(1, Math.round(clamp(p.giroFrotaIntervaloMeses || 6, 1, horizonte)));
  const perdaPorTrocaGiro = preco * (clamp(p.giroFrotaPerdaPorTrocaPct ?? 0, -10, 30) / 100);
  const custoTrocaGiro = Math.max(0, p.giroFrotaCustoTrocaReais || 0);
  const diasParadosGiro = clamp(p.giroFrotaDiasParadosPorTroca || 0, 0, 30);
  const perdaVacanciaGiroTrad = recEfetTrad * (1 - taxaImposto) * (diasParadosGiro / 30);
  const mesesUltimoCicloGiro = horizonte % intervaloGiro === 0 ? intervaloGiro : horizonte % intervaloGiro;
  const valorSaidaBrutoGiro = Math.max(0, preco - perdaPorTrocaGiro * (mesesUltimoCicloGiro / intervaloGiro) - custoTrocaGiro);

  let caixaTradCdi = 0;
  let caixaAssCdi = adesao; // adesão entra no mês 0 no caixa da operação
  let patrimonioCdiMes = capitalBase;
  const serieMensal: PontoEvolucaoComparativa[] = [];

  for (let mes = 0; mes <= horizonte; mes++) {
    const saldoDev = saldoDevedorFimMes(mes);
    if (mes > 0) {
      const rMes = curvaCdi.taxasMensais[mes - 1] ?? 0;
      const parc = parcelasNoHorizonte[mes - 1];
      let fxTrad = recEfetTrad - custoDiretoTotalCarroMensal - contador - impTrad - parc;
      if (giroAtivoTrad && mes < horizonte && mes % intervaloGiro === 0) {
        fxTrad -= custoTrocaGiro + perdaPorTrocaGiro + perdaVacanciaGiroTrad;
      }
      const fxAss = recEfetAss - custoDonoAss - contador - impAss - parc;
      caixaTradCdi = caixaTradCdi * (1 + rMes) + fxTrad;
      caixaAssCdi = caixaAssCdi * (1 + rMes) + fxAss;
      patrimonioCdiMes = patrimonioCdiMes * (1 + rMes);
    }

    // Interpolação linear suave do valor de revenda padrão do carro (usada na Assinatura e no Aluguel sem giro)
    const valorCarroDepreciadoMes = preco - ((preco - valorResidualFinalLiq) * mes) / horizonte;
    let valorCarroTradMes = valorCarroDepreciadoMes;
    if (giroAtivoTrad) {
      if (mes === horizonte) {
        valorCarroTradMes = valorSaidaBrutoGiro;
      } else {
        const mesNoCiclo = mes % intervaloGiro;
        valorCarroTradMes = Math.max(0, preco - perdaPorTrocaGiro * (mesNoCiclo / intervaloGiro));
      }
    }
    const patrimonioTradicional = caixaTradCdi + (valorCarroTradMes - saldoDev);

    // Na assinatura, a entrega do carro zera o ativo no mês final (em troca da opção de compra)
    const patrimonioAssinatura =
      mes === horizonte
        ? caixaAssCdi + opcaoFinal - saldoDev
        : caixaAssCdi + Math.max(0, valorCarroDepreciadoMes * (1 - mes / horizonte)) - saldoDev;

    serieMensal.push({
      mes,
      patrimonioTradicional: Math.round(patrimonioTradicional),
      patrimonioAssinatura: Math.round(patrimonioAssinatura),
      patrimonioCdi: Math.round(patrimonioCdiMes),
    });
  }

  // --- Veredito objetivo e alertas práticos ---
  const tirTrad = tradicional.tirAnualPct ?? -999;
  const tirAss = assinatura.tirAnualPct ?? -999;
  const tirCdi = taxaCdiEfetivaAaPct;

  let vencedor: 'tradicional' | 'assinatura' | 'cdi' = 'cdi';
  let titulo = 'Neste cenário, deixar o dinheiro no CDI rende mais com risco zero';
  let resumo = `Nenhuma das duas modalidades superou o CDI líquido (${tirCdi.toFixed(1).replace('.', ',')}% a.a.). Ajuste o valor semanal, a taxa de financiamento, o prazo ou a adesão/opção de compra.`;

  if (tirAss >= tirTrad && tirAss > tirCdi) {
    vencedor = 'assinatura';
    titulo = `Plano Assinatura vence com TIR de ${tirAss.toFixed(1).replace('.', ',')}% a.a.`;
    resumo = `Supera o CDI em +${(tirAss - tirCdi).toFixed(1).replace('.', ',')} p.p./ano e gera caixa mensal líquido de R$ ${assinatura.caixaMensalMedio.toLocaleString('pt-BR', { maximumFractionDigits: 0 })}/mês com o racha de ${p.rachaDespesasMotoristaPct}% das despesas.`;
  } else if (tirTrad > tirAss && tirTrad > tirCdi) {
    vencedor = 'tradicional';
    titulo = giroAtivoTrad
      ? `Aluguel com Giro (${intervaloGiro}m) vence com TIR de ${tirTrad.toFixed(1).replace('.', ',')}% a.a.`
      : `Aluguel Tradicional vence com TIR de ${tirTrad.toFixed(1).replace('.', ',')}% a.a.`;
    resumo = giroAtivoTrad
      ? `Trocar o veículo a cada ${intervaloGiro} meses mantendo o capital preservado (R$ ${Math.max(0, valorSaidaBrutoGiro).toLocaleString('pt-BR', { maximumFractionDigits: 0 })} no mês ${horizonte}) supera o plano de assinatura (${tirAss > -900 ? `${tirAss.toFixed(1).replace('.', ',')}% a.a.` : 'negativo'}) e bate o CDI com folga.`
      : `Manter o veículo na frota (valor residual estimado de R$ ${(preco * (p.valorResidualVendaPct / 100)).toLocaleString('pt-BR', { maximumFractionDigits: 0 })} no mês ${horizonte}) supera o plano de assinatura (${tirAss > -900 ? `${tirAss.toFixed(1).replace('.', ',')}% a.a.` : 'negativo'}) e bate o CDI.`;
  }

  const alertas: string[] = [];
  if (giroAtivoTrad && intervaloGiro < 12) {
    alertas.push(
      `Giro abaixo de 12 meses (${intervaloGiro}m): atenção ao Convênio ICMS 64/2006 (Venda Direta 0 km CNPJ exige manter o carro por 12 meses para não recolher diferencial de ICMS) e ao risco de a Receita enquadrar vendas frequentes (< 12m) como revenda de mercadoria em vez de ativo imobilizado. Para girar a cada ${intervaloGiro}m sem risco de ICMS 64/06, opere com seminovos de oportunidade (abaixo da FIPE) e valide o CNAE/tributação com seu contador.`
    );
  }
  if (giroAtivoTrad && custoTrocaGiro === 0 && diasParadosGiro === 0 && (p.giroFrotaPerdaPorTrocaPct ?? 0) <= 0) {
    alertas.push(
      `Giro de Frota em cenário ideal (0% perda, R$ 0 custo e 0 dias parados): excelente para ver o teto teórico do modelo. Teste também o botão "Realista" (ex.: R$ 1.500/troca + 7 dias parados) para validar sua margem real de segurança.`
    );
  }
  if (giroAtivoTrad && p.formaAquisicao === 'financiado') {
    alertas.push(
      `Giro de Frota com financiamento: trocar o carro a cada ${intervaloGiro} meses exige quitar ou transferir a alienação fiduciária no banco a cada troca (IOF/tarifa de quitação). O giro sem desvalorização flui muito melhor comprando à vista.`
    );
  }
  if (saldoDevedorNoFim > 100) {
    alertas.push(
      `Atenção ao banco: no mês ${horizonte} ainda haverá R$ ${saldoDevedorNoFim.toLocaleString('pt-BR', { maximumFractionDigits: 0 })} de saldo devedor no financiamento. Para transferir o carro ao motorista na Assinatura, esse saldo precisa ser quitado antes — considere alinhar o prazo da assinatura (${horizonte}m) ao prazo do financiamento (${prazoFin}m).`
    );
  }
  if (assinatura.sobraMensalMotorista < 2500) {
    alertas.push(
      `Bolso do motorista apertado na Assinatura: somando semanal + racha + energia (R$ ${assinatura.custoTotalMotoristaMensal.toLocaleString('pt-BR', { maximumFractionDigits: 0 })}/mês), sobrariam apenas R$ ${Math.max(0, assinatura.sobraMensalMotorista).toLocaleString('pt-BR', { maximumFractionDigits: 0 })}/mês para o motorista — risco elevado de inadimplência ou devolução antecipada.`
    );
  }
  if (p.formaAquisicao === 'financiado' && assinatura.aportesExtrasMensais > 100) {
    alertas.push(
      `Fluxo de caixa negativo na Assinatura financiada: a parcela do banco supera a sobra operacional — você precisaria completar R$ ${Math.round(assinatura.aportesExtrasMensais).toLocaleString('pt-BR')} do bolso ao longo de ${horizonte}m. Aumente a entrada, estique para 48× ou negocie juros menores.`
    );
  }
  if (p.formaAquisicao === 'financiado' && taxaFin > 1.55) {
    alertas.push(
      `Juro alto (${taxaFin.toFixed(2).replace('.', ',')}% a.m. ≈ ${((Math.pow(1 + taxaFin / 100, 12) - 1) * 100).toFixed(1).replace('.', ',')}% a.a.): negociar taxa ≤ 1,49% a.m. ou aumentar a entrada melhora drasticamente a margem líquida.`
    );
  }
  if (p.valorOpcaoCompraFinal === 0) {
    alertas.push(
      `Risco jurídico/fiscal: transferir o carro por R$ 0 no mês ${horizonte} pode ser enquadrado como leasing irregular ou doação (ITCMD 4% PR). Recomenda-se cobrar uma Opção de Compra residual definida (ex.: R$ 15.000 a R$ 20.000) em contrato de Locação com Opção de Compra.`
    );
  }

  return {
    custoDiretoTotalCarroMensal,
    valorFinanciado,
    tradicional,
    assinatura,
    cdi,
    metasPrecoAssinatura,
    sensibilidade,
    serieMensal,
    veredito: { vencedor, titulo, resumo, alertas },
  };
}

export type ComparacaoPrazoAssinatura = {
  prazoMeses: 24 | 36 | 48;
  residualTradicionalPct: number;
  capitalInicial: number;
  lucroCdi: number;
  lucroTradicionalSemCdi: number;
  lucroTradicionalComCdi: number;
  lucroAssinaturaSemCdi: number;
  lucroAssinaturaComCdi: number;
  rentabAnualSemCdiPct: number | null;
  rentabAnualComCdiPct: number | null;
  pctDoCdiSemCdi: number | null;
  pctDoCdiComCdi: number | null;
  paybackMeses: number | null;
  tirAssinaturaAaPct: number | null;
  tirTradicionalAaPct: number | null;
  caixaMensalMedio: number;
  saldoDevedorNoFim: number;
  sobraMensalMotorista: number;
  totalPagoMotorista: number;
  aporteFinalMinimoBaterCdi: number;
  aporteFinalParaTirAlvo25Aa: number;
  bateCdiSemCdi: boolean;
  bateCdiComCdi: boolean;
  statusViabilidade: 'excelente' | 'bom' | 'precisa_aporte' | 'alerta_banco';
  resumoCurto: string;
};

function arredondarCima500(valor: number): number {
  if (!Number.isFinite(valor) || valor <= 0) return 0;
  return Math.ceil(valor / 500) * 500;
}

function calcRentabAnualComposta(capital: number, final: number, lucro: number, anos: number): number | null {
  if (capital <= 0 || anos <= 0) return null;
  if (final > 0) return (Math.pow(final / capital, 1 / anos) - 1) * 100;
  return (lucro / capital / anos) * 100;
}

/**
 * Simula simultaneamente 24 meses, 36 meses e 48 meses com as premissas atuais do admin,
 * resolvendo automaticamente o aporte final mínimo para bater o CDI e para atingir 25% a.a. de TIR.
 */
export function compararPrazosAssinatura(p: PremissasAluguelVsAssinatura): ComparacaoPrazoAssinatura[] {
  const prazos: ReadonlyArray<{ prazo: 24 | 36 | 48; residualPct: number }> = [
    { prazo: 24, residualPct: 62 },
    { prazo: 36, residualPct: 50 },
    { prazo: 48, residualPct: 40 },
  ];

  return prazos.map(({ prazo, residualPct }) => {
    const premissasPrazo: PremissasAluguelVsAssinatura = {
      ...p,
      horizonteMeses: prazo,
      valorResidualVendaPct: residualPct,
    };
    const res = calcularAluguelVsAssinatura(premissasPrazo);
    const anos = prazo / 12;
    const cap = res.cdi.capitalReferenciaAssinatura;

    const rentabSemCdi = calcRentabAnualComposta(cap, res.assinatura.totalNaMaoSemCdi, res.assinatura.lucroLiquidoTotal, anos);
    const rentabComCdi = calcRentabAnualComposta(cap, res.assinatura.patrimonioFinalComCdi, res.assinatura.lucroLiquidoComCdi, anos);

    // Aporte final mínimo (em R$) no mês `prazo` para empatar o CDI no modo dinheiro puro
    const semOpcaoFinal = res.assinatura.totalNaMaoSemCdi - Math.max(0, p.valorOpcaoCompraFinal || 0);
    const faltaParaCdi = res.cdi.patrimonioFinalAssinatura - semOpcaoFinal;
    const aporteFinalMinimoBaterCdi = arredondarCima500(faltaParaCdi);

    // Aporte final necessário no mês `prazo` para entregar 25% a.a. de TIR real
    const rAlvoMensal = Math.pow(1.25, 1 / 12) - 1;
    const entradaFin = p.formaAquisicao === 'avista' ? Math.max(0, p.precoVeiculo) : clamp(p.valorEntrada || 0, 0, Math.max(0, p.precoVeiculo));
    const valorFin = p.formaAquisicao === 'avista' ? 0 : Math.max(0, p.precoVeiculo - entradaFin);
    const tabelaFin =
      valorFin > 0
        ? gerarTabelaAmortizacao(valorFin, Math.max(0, p.taxaJurosAmPct || 0), Math.max(1, Math.round(p.prazoFinanciamentoMeses || 1)), p.sistemaAmortizacao)
        : [];
    const fluxoOperacionalSemParcela = res.assinatura.caixaMensalMedio + res.assinatura.parcelaMediaMensal;
    let pvFluxos = 0;
    for (let t = 1; t <= prazo; t++) {
      const parc = t <= tabelaFin.length ? tabelaFin[t - 1].parcela : 0;
      const fx = fluxoOperacionalSemParcela - parc;
      pvFluxos += fx / Math.pow(1 + rAlvoMensal, t);
    }
    const pvNecessarioNoFim = res.assinatura.capitalDoBolso - pvFluxos;
    const valorLiquidoNecessarioNoFim = pvNecessarioNoFim * Math.pow(1 + rAlvoMensal, prazo);
    const aporteBruto25 = valorLiquidoNecessarioNoFim + res.assinatura.saldoDevedorNoFim;
    const aporteFinalParaTirAlvo25Aa = arredondarCima500(aporteBruto25);

    const bateCdiSemCdi = res.assinatura.lucroLiquidoTotal >= res.cdi.lucroAssinatura;
    const bateCdiComCdi = res.assinatura.lucroLiquidoComCdi >= res.cdi.lucroAssinatura;

    const totalPagoMotorista =
      Math.max(0, p.taxaAdesaoEntradaMotorista || 0) +
      (res.assinatura.receitaBrutaMensal + res.assinatura.custoCarroMotoristaMensal) * prazo +
      Math.max(0, p.valorOpcaoCompraFinal || 0);

    let statusViabilidade: ComparacaoPrazoAssinatura['statusViabilidade'] = 'precisa_aporte';
    let resumoCurto = `Sem aporte final, faltam ${formatarRealSimples(aporteFinalMinimoBaterCdi)} no mês ${prazo} para bater o CDI.`;

    if (res.assinatura.saldoDevedorNoFim > 100) {
      statusViabilidade = 'alerta_banco';
      resumoCurto = `Ainda restam ${formatarRealSimples(res.assinatura.saldoDevedorNoFim)} no financiamento no mês ${prazo}.`;
    } else if (bateCdiSemCdi && (res.assinatura.tirAnualPct ?? 0) >= 22) {
      statusViabilidade = 'excelente';
      resumoCurto =
        p.valorOpcaoCompraFinal > 0
          ? `Bate o CDI com folga e entrega ${((res.assinatura.tirAnualPct ?? 0)).toFixed(1).replace('.', ',')}% a.a. de TIR com o aporte atual.`
          : `Fecha muito bem mesmo com aporte R$ 0 e bate o CDI em dinheiro puro.`;
    } else if (bateCdiComCdi) {
      statusViabilidade = 'bom';
      resumoCurto = `Bate o CDI reaplicando o caixa; com aporte de ${formatarRealSimples(aporteFinalMinimoBaterCdi)} já ganha até sem reaplicar.`;
    }

    return {
      prazoMeses: prazo,
      residualTradicionalPct: residualPct,
      capitalInicial: cap,
      lucroCdi: res.cdi.lucroAssinatura,
      lucroTradicionalSemCdi: res.tradicional.lucroLiquidoTotal,
      lucroTradicionalComCdi: res.tradicional.lucroLiquidoComCdi,
      lucroAssinaturaSemCdi: res.assinatura.lucroLiquidoTotal,
      lucroAssinaturaComCdi: res.assinatura.lucroLiquidoComCdi,
      rentabAnualSemCdiPct: rentabSemCdi,
      rentabAnualComCdiPct: rentabComCdi,
      pctDoCdiSemCdi: res.assinatura.pctDoCdiSemCdi,
      pctDoCdiComCdi: res.assinatura.pctDoCdiComCdi,
      paybackMeses: res.assinatura.paybackMeses,
      tirAssinaturaAaPct: res.assinatura.tirAnualPct,
      tirTradicionalAaPct: res.tradicional.tirAnualPct,
      caixaMensalMedio: res.assinatura.caixaMensalMedio,
      saldoDevedorNoFim: res.assinatura.saldoDevedorNoFim,
      sobraMensalMotorista: res.assinatura.sobraMensalMotorista,
      totalPagoMotorista,
      aporteFinalMinimoBaterCdi,
      aporteFinalParaTirAlvo25Aa,
      bateCdiSemCdi,
      bateCdiComCdi,
      statusViabilidade,
      resumoCurto,
    };
  });
}

function formatarRealSimples(v: number): string {
  return `R$ ${Math.round(v).toLocaleString('pt-BR')}`;
}

export function mesclarFaixaCdi(historico: FaixaCdi[], nova: FaixaCdi): FaixaCdi[] {
  const mes = Math.max(1, Math.round(nova.mesInicio));
  const semDuplicado = historico.filter((f) => f.mesInicio !== mes);
  return [...semDuplicado, { ...nova, mesInicio: mes }].sort((a, b) => a.mesInicio - b.mesInicio);
}

export type EstudoAlavancagemAssinatura = {
  precoVeiculo: number;
  entradaAlav: number;
  entradaPct: number;
  capitalEntrada: number;
  valorFinanciado: number;
  prazoFinanciamentoMeses: number;
  taxaJurosAmPct: number;
  parcelaBancoMes1: number;
  totalJurosBanco: number;
  saldoDevedorNoFim: number;
  sobraMensalAntesBanco: number;
  sobraMensalAposBanco: number;
  aportesExtrasMensais: number;
  coberturaParcelaDscr: number | null;
  multiplicadorCapital: number;
  carrosComMesmoCapital: number;
  capitalUsadoMultiplosCarros: number;
  reservaSobraCapital: number;
  sobraMensalMultiplosCarros: number;
  parcelaTotalMultiplosCarros: number;
  lucroMultiplosCarrosSemCdi: number;
  lucroMultiplosCarrosComCdi: number;
  rentabMultiplosCarrosSemCdiPct: number | null;
  rentabMultiplosCarrosComCdiPct: number | null;
  ganhoRentabilidadeSemCdiPp: number;
  ganhoRentabilidadeComCdiPp: number;
  alavancagemPositiva: boolean;
  avista: ResultadoModeloComparativo;
  financiado: ResultadoModeloComparativo;
  cdiSobreEntrada: number;
  cdiSobreAvista: number;
};

/**
 * Compara lado a lado comprar o mesmo carro À Vista (100% capital próprio) vs. Financiado (ex.: 30% de entrada),
 * calculando toda a rentabilidade (Lucro, ROI, % a.a., % do CDI, TIR e Payback) exatamente sobre o capital colocado de entrada,
 * além do efeito multiplicador de quantos carros cabem com o mesmo capital de 1 carro à vista.
 */
export function calcularAlavancagemAssinatura(p: PremissasAluguelVsAssinatura): EstudoAlavancagemAssinatura {
  const preco = Math.max(0, p.precoVeiculo || 0);
  const ativacao = Math.max(0, p.custoAtivacao || 0);
  const entradaAlav =
    p.formaAquisicao === 'financiado'
      ? clamp(p.valorEntrada || 0, 0, preco)
      : Math.round(preco * 0.3);
  const prazoFinAlav =
    p.formaAquisicao === 'financiado'
      ? Math.max(1, Math.round(p.prazoFinanciamentoMeses || p.horizonteMeses))
      : p.horizonteMeses;

  const resAvista = calcularAluguelVsAssinatura({
    ...p,
    formaAquisicao: 'avista',
    valorEntrada: preco,
  });
  const resFinanciado = calcularAluguelVsAssinatura({
    ...p,
    formaAquisicao: 'financiado',
    valorEntrada: entradaAlav,
    prazoFinanciamentoMeses: prazoFinAlav,
  });

  const capitalAvista = preco + ativacao;
  const capitalEntrada = entradaAlav + ativacao;
  const entradaPct = preco > 0 ? (entradaAlav / preco) * 100 : 0;
  const valorFinanciado = Math.max(0, preco - entradaAlav);
  const parcelaBancoMes1 = resFinanciado.assinatura.parcelaMes1;
  const sobraMensalAntesBanco = resAvista.assinatura.caixaMensalMedio;
  const sobraMensalAposBanco = resFinanciado.assinatura.caixaMensalMedio;
  const coberturaParcelaDscr = parcelaBancoMes1 > 0 ? sobraMensalAntesBanco / parcelaBancoMes1 : null;
  const multiplicadorCapital = capitalEntrada > 0 ? capitalAvista / capitalEntrada : 1;

  const carrosComMesmoCapital =
    capitalEntrada >= 1000 ? Math.min(10, Math.max(1, Math.floor(capitalAvista / capitalEntrada))) : 1;
  const capitalUsadoMultiplosCarros = carrosComMesmoCapital * capitalEntrada;
  const reservaSobraCapital = Math.max(0, capitalAvista - capitalUsadoMultiplosCarros);
  const sobraMensalMultiplosCarros = carrosComMesmoCapital * sobraMensalAposBanco;
  const parcelaTotalMultiplosCarros = carrosComMesmoCapital * parcelaBancoMes1;

  const fatorCdi =
    resAvista.cdi.capitalReferenciaAssinatura > 0
      ? resAvista.cdi.patrimonioFinalAssinatura / resAvista.cdi.capitalReferenciaAssinatura
      : 1;
  const anos = p.horizonteMeses / 12;

  const lucroMultiplosCarrosSemCdi = carrosComMesmoCapital * resFinanciado.assinatura.lucroLiquidoTotal;
  const lucroMultiplosCarrosComCdi =
    carrosComMesmoCapital * resFinanciado.assinatura.lucroLiquidoComCdi + reservaSobraCapital * (fatorCdi - 1);

  const rentabMultiplosCarrosSemCdiPct = calcRentabAnualComposta(
    capitalAvista,
    capitalAvista + lucroMultiplosCarrosSemCdi,
    lucroMultiplosCarrosSemCdi,
    anos
  );
  const rentabMultiplosCarrosComCdiPct = calcRentabAnualComposta(
    capitalAvista,
    capitalAvista + lucroMultiplosCarrosComCdi,
    lucroMultiplosCarrosComCdi,
    anos
  );

  const ganhoRentabilidadeSemCdiPp =
    (resFinanciado.assinatura.rentabAnualSemCdiPct ?? 0) - (resAvista.assinatura.rentabAnualSemCdiPct ?? 0);
  const ganhoRentabilidadeComCdiPp =
    (resFinanciado.assinatura.rentabAnualComCdiPct ?? 0) - (resAvista.assinatura.rentabAnualComCdiPct ?? 0);

  const alavancagemPositiva = Boolean(
    resFinanciado.assinatura.rentabAnualComCdiPct !== null &&
      resAvista.assinatura.rentabAnualComCdiPct !== null &&
      resFinanciado.assinatura.rentabAnualComCdiPct > resAvista.assinatura.rentabAnualComCdiPct &&
      sobraMensalAposBanco >= 0 &&
      resFinanciado.assinatura.saldoDevedorNoFim <= 100
  );

  return {
    precoVeiculo: preco,
    entradaAlav,
    entradaPct,
    capitalEntrada,
    valorFinanciado,
    prazoFinanciamentoMeses: prazoFinAlav,
    taxaJurosAmPct: p.taxaJurosAmPct,
    parcelaBancoMes1,
    totalJurosBanco: resFinanciado.assinatura.totalJurosFinanciamento,
    saldoDevedorNoFim: resFinanciado.assinatura.saldoDevedorNoFim,
    sobraMensalAntesBanco,
    sobraMensalAposBanco,
    aportesExtrasMensais: resFinanciado.assinatura.aportesExtrasMensais,
    coberturaParcelaDscr,
    multiplicadorCapital,
    carrosComMesmoCapital,
    capitalUsadoMultiplosCarros,
    reservaSobraCapital,
    sobraMensalMultiplosCarros,
    parcelaTotalMultiplosCarros,
    lucroMultiplosCarrosSemCdi,
    lucroMultiplosCarrosComCdi,
    rentabMultiplosCarrosSemCdiPct,
    rentabMultiplosCarrosComCdiPct,
    ganhoRentabilidadeSemCdiPp,
    ganhoRentabilidadeComCdiPp,
    alavancagemPositiva,
    avista: resAvista.assinatura,
    financiado: resFinanciado.assinatura,
    cdiSobreEntrada: resFinanciado.cdi.lucroAssinatura,
    cdiSobreAvista: resAvista.cdi.lucroAssinatura,
  };
}
