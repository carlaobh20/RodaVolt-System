import { gerarTabelaAmortizacao, type SistemaAmortizacao } from '@/shared/lib/amortizacao';
import { SEMANAS_POR_MES } from './simulacaoEmpresarial';
import type { FormaAquisicao } from '../types';

export type PrazoAssinaturaMeses = 24 | 36 | 42 | 48;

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
  cdiLiquidoAaPct: number;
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
  breakEvenOcupacaoPct: number | null;
  custoTotalMotoristaMensal: number;
  custoTotalMotoristaSemanalSemEnergia: number;
  sobraMensalMotorista: number;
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

// Presets prontos alinhados à realidade de Maringá-PR 2026 (base limpa: R$ 139.900 exatos no AION UT)
export const PREMISSAS_PADRAO_AION_HIBRIDO_36M: PremissasAluguelVsAssinatura = {
  precoVeiculo: 139900,
  custoAtivacao: 0,
  formaAquisicao: 'avista',
  valorEntrada: 139900,
  taxaJurosAmPct: 1.85,
  prazoFinanciamentoMeses: 48,
  sistemaAmortizacao: 'price',

  seguroMensal: 640,
  ipvaAnual: 1400,
  licenciamentoAnual: 95,
  rastreadorMensal: 79,
  manutencaoMensal: 450,
  lavagemMensal: 100,
  contadorMensalRateado: 200,
  aliquotaImpostoPct: 4,

  aluguelSemanalTradicional: 1400,
  ocupacaoTradicionalPct: 90,
  inadimplenciaTradicionalPct: 4,
  valorResidualVendaPct: 50,
  custoVendaPct: 3,

  aluguelSemanalAssinatura: 1400,
  efetividadeAssinaturaPct: 97,
  rachaDespesasMotoristaPct: 50,
  taxaAdesaoEntradaMotorista: 0,
  valorOpcaoCompraFinal: 0,

  horizonteMeses: 36,
  cdiLiquidoAaPct: 12,
  faturamentoBrutoMotoristaMes: 10500,
  custoEnergiaMotoristaMes: 780,
};

export type PresetAluguelVsAssinatura = {
  id: string;
  nome: string;
  subtitulo: string;
  premissas: PremissasAluguelVsAssinatura;
};

export const PRESETS_ALUGUEL_VS_ASSINATURA: PresetAluguelVsAssinatura[] = [
  {
    id: 'aion-36m-puro',
    nome: 'AION R$ 139.900 · 36m Puro',
    subtitulo: 'Racha 50/50 · Sem entrada · Fica c/ carro',
    premissas: PREMISSAS_PADRAO_AION_HIBRIDO_36M,
  },
  {
    id: 'aion-48m-puro',
    nome: 'AION R$ 139.900 · 48m Puro',
    subtitulo: 'Racha 50/50 · 48 meses · Sem entrada',
    premissas: {
      ...PREMISSAS_PADRAO_AION_HIBRIDO_36M,
      valorResidualVendaPct: 40,
      horizonteMeses: 48,
    },
  },
  {
    id: 'aion-36m-hibrido',
    nome: 'AION R$ 139.900 · 36m Híbrido',
    subtitulo: 'Adesão R$ 10k + Opção final R$ 15k',
    premissas: {
      ...PREMISSAS_PADRAO_AION_HIBRIDO_36M,
      taxaAdesaoEntradaMotorista: 10000,
      valorOpcaoCompraFinal: 15000,
      horizonteMeses: 36,
    },
  },
  {
    id: 'b03x-fin-36m',
    nome: 'B03X Financiado · 36m',
    subtitulo: 'R$ 45k entrada + 48× 1,85% · Alerta banco',
    premissas: {
      ...PREMISSAS_PADRAO_AION_HIBRIDO_36M,
      precoVeiculo: 150000,
      formaAquisicao: 'financiado',
      valorEntrada: 45000,
      taxaJurosAmPct: 1.85,
      prazoFinanciamentoMeses: 48,
      seguroMensal: 680,
      ipvaAnual: 1500,
      aluguelSemanalTradicional: 1500,
      aluguelSemanalAssinatura: 1500,
      taxaAdesaoEntradaMotorista: 0,
      valorOpcaoCompraFinal: 0,
      horizonteMeses: 36,
    },
  },
  {
    id: 'b03x-fin-48m-hibrido',
    nome: 'B03X Financiado · 48m Híbrido',
    subtitulo: 'Quita c/ o banco · Adesão 10k + Opção 15k',
    premissas: {
      ...PREMISSAS_PADRAO_AION_HIBRIDO_36M,
      precoVeiculo: 150000,
      formaAquisicao: 'financiado',
      valorEntrada: 45000,
      taxaJurosAmPct: 1.85,
      prazoFinanciamentoMeses: 48,
      seguroMensal: 680,
      ipvaAnual: 1500,
      aluguelSemanalTradicional: 1500,
      aluguelSemanalAssinatura: 1400,
      taxaAdesaoEntradaMotorista: 10000,
      valorOpcaoCompraFinal: 15000,
      valorResidualVendaPct: 40,
      horizonteMeses: 48,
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
  const taxaCdiAnual = Math.max(0, p.cdiLiquidoAaPct || 0) / 100;
  const taxaCdiMensal = Math.pow(1 + taxaCdiAnual, 1 / 12) - 1;

  const rachaMotorista = clamp(p.rachaDespesasMotoristaPct || 0, 0, 100) / 100;
  const rachaDono = 1 - rachaMotorista;

  const saldoDevedorNoFim = saldoDevedorFimMes(horizonte);
  const parcelasNoHorizonte = Array.from({ length: horizonte }, (_, idx) => parcelaNoMes(idx + 1));
  const parcelaMes1 = parcelasNoHorizonte[0] ?? 0;
  const parcelaMedia = parcelasNoHorizonte.reduce((a, b) => a + b, 0) / horizonte;

  const capitalBase = entrada + ativacao;
  const fatorCdiHorizonte = Math.pow(1 + taxaCdiAnual, horizonte / 12);
  const patrimonioCdiBase = capitalBase * fatorCdiHorizonte;

  // --- Helper para simular Aluguel Tradicional para um semanal específico ---
  function rodarTradicional(semanal: number): ResultadoModeloComparativo {
    const capitalTotalInicial = capitalBase;
    const capitalDoBolso = capitalBase;
    const ocup = clamp(p.ocupacaoTradicionalPct || 0, 0, 100) / 100;
    const inad = clamp(p.inadimplenciaTradicionalPct || 0, 0, 99) / 100;
    const recBruta = Math.max(0, semanal) * SEMANAS_POR_MES;
    const recEfetiva = recBruta * ocup * (1 - inad);
    const impMes = recEfetiva * taxaImposto;

    const fluxosMensais = parcelasNoHorizonte.map((parc) => recEfetiva - custoDiretoTotalCarroMensal - contador - impMes - parc);
    const caixaAcumuladoOperacional = fluxosMensais.reduce((a, b) => a + b, 0);
    const caixaMensalMes1 = fluxosMensais[0] ?? 0;
    const caixaMensalMedio = caixaAcumuladoOperacional / horizonte;

    const valorResidualBruto = preco * (clamp(p.valorResidualVendaPct || 0, 0, 100) / 100);
    const custosVenda = valorResidualBruto * (clamp(p.custoVendaPct || 0, 0, 30) / 100);
    const valorFinalLiquidoAtivo = valorResidualBruto - custosVenda - saldoDevedorNoFim;

    const cfs = [-capitalDoBolso, ...fluxosMensais];
    cfs[cfs.length - 1] += valorFinalLiquidoAtivo;

    // Caixa mensal reaplicado no CDI
    let caixaComCdi = 0;
    for (const fx of fluxosMensais) {
      caixaComCdi = caixaComCdi * (1 + taxaCdiMensal) + fx;
    }

    const totalNaMaoSemCdi = caixaAcumuladoOperacional + valorFinalLiquidoAtivo;
    const patrimonioFinalSemCdi = totalNaMaoSemCdi;
    const patrimonioFinalComCdi = caixaComCdi + valorFinalLiquidoAtivo;
    const lucroLiquidoTotal = totalNaMaoSemCdi - capitalTotalInicial;
    const lucroLiquidoComCdi = patrimonioFinalComCdi - capitalTotalInicial;
    const diferencaVsCdiSemCdi = totalNaMaoSemCdi - patrimonioCdiBase;
    const diferencaVsCdiComCdi = patrimonioFinalComCdi - patrimonioCdiBase;
    const roiTotalPct = capitalTotalInicial > 0 ? (lucroLiquidoTotal / capitalTotalInicial) * 100 : 0;
    const tirAnualPct = calcularTirAnualPct(cfs);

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
      breakEvenOcupacaoPct,
      custoTotalMotoristaMensal,
      custoTotalMotoristaSemanalSemEnergia: Math.max(0, semanal),
      sobraMensalMotorista,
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
    const caixaMensalMes1 = fluxosMensais[0] ?? 0;
    const caixaMensalMedio = caixaAcumuladoOperacional / horizonte;

    // No fim do prazo, o veículo é transferido ao motorista:
    // você recebe a opção de compra final (se houver) e precisa quitar qualquer saldo devedor restante no banco.
    const valorFinalLiquidoAtivo = opcaoFinal - saldoDevedorNoFim;

    const cfs = [-capitalDoBolso, ...fluxosMensais];
    cfs[cfs.length - 1] += valorFinalLiquidoAtivo;

    // Comparação justa 1-para-1 sobre capitalTotalInicial: eventual adesão entra no caixa no mês 0 e rende CDI
    let caixaComCdi = adesao;
    for (const fx of fluxosMensais) {
      caixaComCdi = caixaComCdi * (1 + taxaCdiMensal) + fx;
    }

    const totalNaMaoSemCdi = adesao + caixaAcumuladoOperacional + valorFinalLiquidoAtivo;
    const patrimonioFinalSemCdi = totalNaMaoSemCdi;
    const patrimonioFinalComCdi = caixaComCdi + valorFinalLiquidoAtivo;
    const lucroLiquidoTotal = totalNaMaoSemCdi - capitalTotalInicial;
    const lucroLiquidoComCdi = patrimonioFinalComCdi - capitalTotalInicial;
    const diferencaVsCdiSemCdi = totalNaMaoSemCdi - patrimonioCdiBase;
    const diferencaVsCdiComCdi = patrimonioFinalComCdi - patrimonioCdiBase;
    const roiTotalPct = capitalTotalInicial > 0 ? (lucroLiquidoTotal / capitalTotalInicial) * 100 : 0;
    const tirAnualPct = calcularTirAnualPct(cfs);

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
      breakEvenOcupacaoPct,
      custoTotalMotoristaMensal,
      custoTotalMotoristaSemanalSemEnergia: custoSemEnergiaMes / SEMANAS_POR_MES,
      sobraMensalMotorista,
    };
  }

  const tradicional = rodarTradicional(p.aluguelSemanalTradicional);
  const assinatura = rodarAssinatura(p.aluguelSemanalAssinatura);

  // Benchmark CDI usando exatamente capitalBase (mesmo dinheiro colocado no dia 0 nos 3 caminhos)
  const cdi = {
    capitalReferenciaTradicional: capitalBase,
    patrimonioFinalTradicional: patrimonioCdiBase,
    lucroTradicional: patrimonioCdiBase - capitalBase,
    capitalReferenciaAssinatura: capitalBase,
    patrimonioFinalAssinatura: patrimonioCdiBase,
    lucroAssinatura: patrimonioCdiBase - capitalBase,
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
    { ...resolverSemanalParaTir(p.cdiLiquidoAaPct), rotulo: `Bater o CDI (${p.cdiLiquidoAaPct.toFixed(1).replace('.', ',')}% a.a.)` },
    { ...resolverSemanalParaTir(20), rotulo: 'Meta de negócio (20% a.a.)' },
    { ...resolverSemanalParaTir(tirTradicionalRef), rotulo: `Empatar Aluguel (${tirTradicionalRef.toFixed(1).replace('.', ',')}% a.a.)` },
  ];

  // --- Tabela de sensibilidade (R$ 1.200 a R$ 1.700/sem) ---
  const faixas = [1200, 1300, 1400, 1500, 1600, 1700];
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

  let caixaTradCdi = 0;
  let caixaAssCdi = adesao; // adesão entra no mês 0 no caixa da operação
  const serieMensal: PontoEvolucaoComparativa[] = [];

  for (let mes = 0; mes <= horizonte; mes++) {
    const saldoDev = saldoDevedorFimMes(mes);
    if (mes > 0) {
      const parc = parcelasNoHorizonte[mes - 1];
      const fxTrad = recEfetTrad - custoDiretoTotalCarroMensal - contador - impTrad - parc;
      const fxAss = recEfetAss - custoDonoAss - contador - impAss - parc;
      caixaTradCdi = caixaTradCdi * (1 + taxaCdiMensal) + fxTrad;
      caixaAssCdi = caixaAssCdi * (1 + taxaCdiMensal) + fxAss;
    }

    // Interpolação linear suave do valor de revenda do carro no Aluguel Tradicional
    const valorCarroTradMes = preco - ((preco - valorResidualFinalLiq) * mes) / horizonte;
    const patrimonioTradicional = caixaTradCdi + (valorCarroTradMes - saldoDev);

    // Na assinatura, a entrega do carro zera o ativo no mês final (em troca da opção de compra)
    const patrimonioAssinatura =
      mes === horizonte
        ? caixaAssCdi + opcaoFinal - saldoDev
        : caixaAssCdi + Math.max(0, valorCarroTradMes * (1 - mes / horizonte)) - saldoDev;

    const patrimonioCdi = tradicional.capitalDoBolso * Math.pow(1 + taxaCdiMensal, mes);

    serieMensal.push({
      mes,
      patrimonioTradicional: Math.round(patrimonioTradicional),
      patrimonioAssinatura: Math.round(patrimonioAssinatura),
      patrimonioCdi: Math.round(patrimonioCdi),
    });
  }

  // --- Veredito objetivo e alertas práticos ---
  const tirTrad = tradicional.tirAnualPct ?? -999;
  const tirAss = assinatura.tirAnualPct ?? -999;
  const tirCdi = p.cdiLiquidoAaPct;

  let vencedor: 'tradicional' | 'assinatura' | 'cdi' = 'cdi';
  let titulo = 'Neste cenário, deixar o dinheiro no CDI rende mais com risco zero';
  let resumo = `Nenhuma das duas modalidades superou o CDI líquido (${tirCdi.toFixed(1).replace('.', ',')}% a.a.). Ajuste o valor semanal, a taxa de financiamento, o prazo ou a adesão/opção de compra.`;

  if (tirAss >= tirTrad && tirAss > tirCdi) {
    vencedor = 'assinatura';
    titulo = `Plano Assinatura vence com TIR de ${tirAss.toFixed(1).replace('.', ',')}% a.a.`;
    resumo = `Supera o CDI em +${(tirAss - tirCdi).toFixed(1).replace('.', ',')} p.p./ano e gera caixa mensal líquido de R$ ${assinatura.caixaMensalMedio.toLocaleString('pt-BR', { maximumFractionDigits: 0 })}/mês com o racha de ${p.rachaDespesasMotoristaPct}% das despesas.`;
  } else if (tirTrad > tirAss && tirTrad > tirCdi) {
    vencedor = 'tradicional';
    titulo = `Aluguel Tradicional vence com TIR de ${tirTrad.toFixed(1).replace('.', ',')}% a.a.`;
    resumo = `Manter o veículo na frota (valor residual estimado de R$ ${(preco * (p.valorResidualVendaPct / 100)).toLocaleString('pt-BR', { maximumFractionDigits: 0 })} no mês ${horizonte}) supera o plano de assinatura (${tirAss > -900 ? `${tirAss.toFixed(1).replace('.', ',')}% a.a.` : 'negativo'}) e bate o CDI.`;
  }

  const alertas: string[] = [];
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
