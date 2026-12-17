import type { MesSimulado } from './simulacaoEmpresarial';

// Épico 3 — Central de Decisão Empresarial. Agrupa a simulação mês a mês (o motor sempre roda em
// meses — é a granularidade que faz sentido pro cálculo de juros/amortização) em linhas ANO a
// ano, pedido explícito do Carlos pro Fluxo Detalhado (Card, antes do gráfico de Fluxo de Caixa).
//
// "Despesas" aqui é só o custo operacional (seguro/IPVA/rastreador/lavagem/manutenção/
// licenciamento) — a mesma definição que o "Custos" da legenda do gráfico de Fluxo de Caixa
// (Card 2) já usa, sem incluir a parcela do financiamento. "Amortização da dívida" é a parte da
// parcela que reduziu o principal (programada + extraordinária, se houver — Card 4), separada
// dos juros de propósito porque juros é despesa de verdade e amortização não é (é dinheiro que
// vira patrimônio, não custo). "Lucro líquido" mantém a MESMA definição usada em todo o resto do
// módulo (receita menos TODAS as despesas, incluindo a parcela inteira) — não inventei uma
// segunda definição de lucro só pra essa tabela bater "bonito" com as outras colunas.
export type FluxoAnual = {
  rotulo: string;
  mesInicio: number;
  mesFim: number;
  mesesNoAno: number;
  anoIncompleto: boolean;
  entrada: number;
  despesas: number;
  /** Parcela do financiamento paga no ano (juros + amortização programada). Soma de despesaBreakdown.parcelas. */
  parcela: number;
  /** Amortização de principal via parcela normal (Price), somada no ano. */
  amortizacaoProgramada: number;
  /** Amortização extraordinária (além da parcela) somada no ano — Card 4. */
  amortizacaoExtra: number;
  /** Juros do financiamento pagos no ano (parte de juros embutida na parcela). */
  jurosFinanciamento: number;
  /** amortizacaoProgramada + amortizacaoExtra do ano (mantém o nome antigo = total). */
  amortizacaoDaDivida: number;
  saldoDaDivida: number;
  lucroLiquido: number;
  /** Quantos veículos foram comprados dentro desse ano — soma de comprasNoMes dos meses do período. Pedido do Carlos (2026-08-09): "quero ver o momento de compra dos carros no fluxo". */
  veiculosComprados: number;
  /** Caixa disponível no ÚLTIMO mês do período (saldo, não soma — mesmo tratamento que saldoDaDivida). */
  caixaFinal: number;
  /** Soma dos juros de investimento ganhos nos meses do período (2026-08-10, "juros do dinheiro aplicado"). */
  jurosInvestimento: number;
  /** Soma do IR pago nos meses do período. */
  ir: number;
  /** Quantidade de veículos ativos na frota ao fim do período. */
  frotaFinal: number;
  /** Quantidade de veículos transferidos ao motorista no modelo Assinatura neste ano. */
  veiculosTransferidos: number;
  /** Entradas extras de assinatura (adesões + vendas/opções finais) somadas no ano. */
  entradasAssinatura: number;
  /** Lucro líquido REAL da operação da frota no ano (SEM juros do caixa parado). */
  lucroOperacionalFrota: number;
  /** Imposto referente apenas à operação dos carros no ano (sem IR dos juros do caixa). */
  irOperacional: number;
  /** Rendimento líquido de IR do caixa parado no ano (à parte). */
  jurosCaixaLiquido: number;
};

export type ResumoFluxoPeriodo = {
  totalEntradas: number;
  totalDespesas: number;
  totalParcelas: number;
  totalAmortProgramada: number;
  totalAmortExtra: number;
  totalAmortTotal: number;
  totalJurosDivida: number;
  totalJurosCaixa: number;
  totalJurosCaixaLiquido: number;
  totalIr: number;
  totalIrOperacional: number;
  totalLucroLiquido: number;
  totalLucroOperacionalFrota: number;
  totalVeiculosComprados: number;
  totalVeiculosTransferidos: number;
  totalEntradasAssinatura: number;
  mesesCount: number;
  mediaMensalEntradas: number;
  saldoDividaFinal: number;
  caixaFinal: number;
  frotaFinal: number;
  houveDivida: boolean;
  mesQuitacaoTotal: number | null;
};

export function agruparFluxoPorAno(meses: MesSimulado[]): FluxoAnual[] {
  const mesesOperacionais = meses.filter((m) => m.mes > 0);
  if (mesesOperacionais.length === 0) return [];

  const ultimoMes = mesesOperacionais[mesesOperacionais.length - 1].mes;
  const numAnos = Math.ceil(ultimoMes / 12);
  const anos: FluxoAnual[] = [];

  for (let ano = 1; ano <= numAnos; ano++) {
    const mesInicio = (ano - 1) * 12 + 1;
    const mesFim = Math.min(ano * 12, ultimoMes);
    const mesesDoAno = mesesOperacionais.filter((m) => m.mes >= mesInicio && m.mes <= mesFim);
    if (mesesDoAno.length === 0) continue;

    const entrada = mesesDoAno.reduce((acc, m) => acc + m.receitaMensal, 0);
    // Fase 4.2 (2026-08-13) — despesaSemParcelaMensal/amortizacaoTotalMensal passaram a nascer no
    // motor (MesSimulado), exatamente com a mesma conta que já estava aqui — a auditoria dessa
    // fase achou que FluxoDetalhadoTable.tsx/FluxoDeCaixaChart.tsx recalculavam isso de novo, cada
    // um por conta própria, em vez de reusar o que este arquivo já fazia. Agora os 3 lugares somam
    // o mesmo campo, em vez de cada um refazer a subtração/soma à sua maneira.
    const despesas = mesesDoAno.reduce((acc, m) => acc + m.despesaSemParcelaMensal, 0);
    // Amortização (2026-08-14) — programada/extra/total agora agregadas separadas, só somando os
    // campos que o motor já calcula por mês. amortizacaoDaDivida continua sendo o TOTAL (soma dos
    // dois), pra não quebrar nenhum consumidor antigo.
    const parcela = mesesDoAno.reduce((acc, m) => acc + m.despesaBreakdown.parcelas, 0);
    const amortizacaoProgramada = mesesDoAno.reduce((acc, m) => acc + m.amortizacaoProgramadaMensal, 0);
    const amortizacaoExtra = mesesDoAno.reduce((acc, m) => acc + m.amortizacaoExtraMensal, 0);
    const jurosFinanciamento = mesesDoAno.reduce((acc, m) => acc + m.jurosFinanciamentoMensal, 0);
    const amortizacaoDaDivida = mesesDoAno.reduce((acc, m) => acc + m.amortizacaoTotalMensal, 0);
    const lucroLiquido = mesesDoAno.reduce((acc, m) => acc + m.lucroMensal, 0);
    const saldoDaDivida = mesesDoAno[mesesDoAno.length - 1].saldoDevedorTotal;
    const anoIncompleto = mesesDoAno.length < 12;
    const veiculosComprados = mesesDoAno.reduce((acc, m) => acc + m.comprasNoMes, 0);
    const caixaFinal = mesesDoAno[mesesDoAno.length - 1].caixaDisponivel;
    const jurosInvestimento = mesesDoAno.reduce((acc, m) => acc + m.jurosInvestimentoMensal, 0);
    const ir = mesesDoAno.reduce((acc, m) => acc + m.irMensal, 0);
    const frotaFinal = mesesDoAno[mesesDoAno.length - 1].frota;
    const veiculosTransferidos = mesesDoAno.reduce((acc, m) => acc + m.veiculosTransferidosNoMes, 0);
    const entradasAssinatura = mesesDoAno.reduce((acc, m) => acc + m.entradasAssinaturaMensal, 0);
    const lucroOperacionalFrota = mesesDoAno.reduce((acc, m) => acc + m.lucroOperacionalFrotaMensal, 0);
    const irOperacional = mesesDoAno.reduce((acc, m) => acc + m.irOperacionalMensal, 0);
    const jurosCaixaLiquido = mesesDoAno.reduce((acc, m) => acc + m.jurosCaixaLiquidoMensal, 0);

    anos.push({
      rotulo: anoIncompleto ? `Ano ${ano} (${mesesDoAno.length} meses)` : `Ano ${ano}`,
      mesInicio,
      mesFim,
      mesesNoAno: mesesDoAno.length,
      anoIncompleto,
      entrada,
      despesas,
      parcela,
      amortizacaoProgramada,
      amortizacaoExtra,
      jurosFinanciamento,
      amortizacaoDaDivida,
      saldoDaDivida,
      lucroLiquido,
      veiculosComprados,
      caixaFinal,
      jurosInvestimento,
      ir,
      frotaFinal,
      veiculosTransferidos,
      entradasAssinatura,
      lucroOperacionalFrota,
      irOperacional,
      jurosCaixaLiquido,
    });
  }

  return anos;
}

export function resumirFluxoPeriodo(meses: MesSimulado[]): ResumoFluxoPeriodo {
  const mesesOperacionais = meses.filter((m) => m.mes > 0);
  const ultimo = mesesOperacionais[mesesOperacionais.length - 1] ?? meses[0];

  const totalEntradas = mesesOperacionais.reduce((acc, m) => acc + m.receitaMensal, 0);
  const totalDespesas = mesesOperacionais.reduce((acc, m) => acc + m.despesaSemParcelaMensal, 0);
  const totalParcelas = mesesOperacionais.reduce((acc, m) => acc + m.despesaBreakdown.parcelas, 0);
  const totalAmortProgramada = mesesOperacionais.reduce((acc, m) => acc + m.amortizacaoProgramadaMensal, 0);
  const totalAmortExtra = mesesOperacionais.reduce((acc, m) => acc + m.amortizacaoExtraMensal, 0);
  const totalAmortTotal = mesesOperacionais.reduce((acc, m) => acc + m.amortizacaoTotalMensal, 0);
  const totalJurosDivida = mesesOperacionais.reduce((acc, m) => acc + m.jurosFinanciamentoMensal, 0);
  const totalJurosCaixa = mesesOperacionais.reduce((acc, m) => acc + m.jurosInvestimentoMensal, 0);
  const totalJurosCaixaLiquido = mesesOperacionais.reduce((acc, m) => acc + m.jurosCaixaLiquidoMensal, 0);
  const totalIr = mesesOperacionais.reduce((acc, m) => acc + m.irMensal, 0);
  const totalIrOperacional = mesesOperacionais.reduce((acc, m) => acc + m.irOperacionalMensal, 0);
  const totalLucroLiquido = mesesOperacionais.reduce((acc, m) => acc + m.lucroMensal, 0);
  const totalLucroOperacionalFrota = mesesOperacionais.reduce((acc, m) => acc + m.lucroOperacionalFrotaMensal, 0);
  const totalVeiculosComprados = mesesOperacionais.reduce((acc, m) => acc + m.comprasNoMes, 0);
  const totalVeiculosTransferidos = mesesOperacionais.reduce((acc, m) => acc + m.veiculosTransferidosNoMes, 0);
  const totalEntradasAssinatura = meses.reduce((acc, m) => acc + m.entradasAssinaturaMensal, 0);

  const mesesCount = mesesOperacionais.length;
  const mediaMensalEntradas = mesesCount > 0 ? totalEntradas / mesesCount : 0;
  const saldoDividaFinal = ultimo?.saldoDevedorTotal ?? 0;
  const caixaFinal = ultimo?.caixaDisponivel ?? 0;
  const frotaFinal = ultimo?.frota ?? 0;

  const houveDivida = meses.some((m) => m.saldoDevedorTotal > 0.01 || m.amortizacaoTotalMensal > 0.01);
  let mesQuitacaoTotal: number | null = null;
  if (houveDivida && saldoDividaFinal < 0.01) {
    for (let i = 0; i < mesesOperacionais.length; i++) {
      const m = mesesOperacionais[i];
      if (m.saldoDevedorTotal < 0.01) {
        const ficaZeradoAteOFim = mesesOperacionais.slice(i).every((prox) => prox.saldoDevedorTotal < 0.01);
        if (ficaZeradoAteOFim) {
          mesQuitacaoTotal = m.mes;
          break;
        }
      }
    }
  }

  return {
    totalEntradas,
    totalDespesas,
    totalParcelas,
    totalAmortProgramada,
    totalAmortExtra,
    totalAmortTotal,
    totalJurosDivida,
    totalJurosCaixa,
    totalJurosCaixaLiquido,
    totalIr,
    totalIrOperacional,
    totalLucroLiquido,
    totalLucroOperacionalFrota,
    totalVeiculosComprados,
    totalVeiculosTransferidos,
    totalEntradasAssinatura,
    mesesCount,
    mediaMensalEntradas,
    saldoDividaFinal,
    caixaFinal,
    frotaFinal,
    houveDivida,
    mesQuitacaoTotal,
  };
}
