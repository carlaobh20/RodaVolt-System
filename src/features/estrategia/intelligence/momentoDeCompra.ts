import { calcularParcela, SEMANAS_POR_MES, type OpcoesAvancadasSimulacao } from './simulacaoEmpresarial';
import type { CenarioSimulacaoInput } from '../types';

// Épico 3 — Central de Decisão Empresarial, Card 10 (Momento Ideal para Comprar o Próximo
// Veículo). Alinhado 100% com as regras financeiras de simulacaoEmpresarial.ts: inclui
// custo_abertura_empresa, contador_mensal, taxa_juros_investimento_aa_pct, taxa_ir_pct
// (conforme regimeTributario) e custoAtivacaoPorVeiculo.

export const HORIZONTE_COMPARACAO_MESES = 24;
export const OPCOES_ESPERA_MESES = [0, 3, 6] as const;

export type OpcaoMomentoCompra = {
  mesesDeEspera: number;
  podeComprarNoMomento: boolean;
  caixaNoMomentoDaCompra: number;
  patrimonioLiquidoNoHorizonte: number;
  caixaNoHorizonte: number;
  faltaParaEntrada: number;
};

export type SeloMomentoCompra = 'compre' | 'espere' | 'nao_compre';

export type ComparacaoMomentoCompra = {
  horizonteMeses: number;
  opcoes: OpcaoMomentoCompra[];
  melhorOpcaoMesesDeEspera: number | null;
  justificativa: string;
  selo: SeloMomentoCompra;
  diferencaVsAlternativa: number | null;
  mesesAteConseguirComprar: number | null;
};

type VeiculoSim = {
  mesCompra: number;
  valorOriginal: number;
  saldoDevedor: number;
  parcela: number;
};

function simularOpcaoMesAMes(
  cenario: CenarioSimulacaoInput,
  opcoes: OpcoesAvancadasSimulacao,
  mesesDeEspera: number,
  horizonte: number,
  tentarComprarNovo: boolean
): {
  podeComprarNoMomento: boolean;
  caixaNoMomentoDaCompra: number;
  caixaNoHorizonte: number;
  patrimonioLiquidoNoHorizonte: number;
  faltaParaEntrada: number;
} {
  const regime = opcoes.regimeTributario ?? 'faturamento';
  const custoAtivacao = Math.max(0, opcoes.custoAtivacaoPorVeiculo ?? 0);
  const custoTotalPorVeiculo = cenario.valor_entrada_por_veiculo + cenario.valor_financiado_por_veiculo;
  const desembolsoAvista = custoTotalPorVeiculo + custoAtivacao;
  const entradaFin =
    cenario.valor_financiado_por_veiculo > 0
      ? cenario.valor_entrada_por_veiculo
      : Math.round(custoTotalPorVeiculo * 0.3);
  const financiadoPorCarro =
    cenario.valor_financiado_por_veiculo > 0
      ? cenario.valor_financiado_por_veiculo
      : Math.max(0, custoTotalPorVeiculo - entradaFin);
  const desembolsoFinanciado = entradaFin + custoAtivacao;
  const parcelaFinanciado = calcularParcela(financiadoPorCarro, cenario.taxa_juros_am_pct, cenario.prazo_financiamento_meses);

  const modalidadeInicialPadrao: 'avista' | 'financiado' =
    cenario.forma_aquisicao === 'avista' || cenario.valor_financiado_por_veiculo <= 0 ? 'avista' : 'financiado';
  const modalidadeFutura: 'avista' | 'financiado' =
    opcoes.formaCompraFutura === 'financiado'
      ? 'financiado'
      : opcoes.formaCompraFutura === 'avista'
        ? 'avista'
        : opcoes.compraInicialMistaAtiva
          ? 'financiado'
          : modalidadeInicialPadrao;
  const desembolsoProximo = modalidadeFutura === 'avista' ? desembolsoAvista : desembolsoFinanciado;
  const saldoProximo = modalidadeFutura === 'avista' ? 0 : financiadoPorCarro;
  const parcelaProxima = modalidadeFutura === 'avista' ? 0 : parcelaFinanciado;
  const minimoSegurancaProximo = desembolsoProximo + cenario.reserva_de_seguranca;
  const gatilhoAtivo = Boolean(opcoes.usarGatilhoCaixaNovaCompra && (opcoes.gatilhoCaixaNovaCompra ?? 0) > 0);
  const pisoProximo = gatilhoAtivo
    ? Math.max(opcoes.gatilhoCaixaNovaCompra ?? 0, minimoSegurancaProximo)
    : minimoSegurancaProximo;

  const aluguelMensalPorVeiculo = cenario.aluguel_esperado_semanal_por_veiculo * SEMANAS_POR_MES;
  const ocupacao = cenario.ocupacao_esperada_pct / 100;
  const inadimplencia = cenario.inadimplencia_esperada_pct / 100;
  const depreciacaoAm = cenario.depreciacao_am_pct / 100;
  const depreciacaoContabilMensal = (custoTotalPorVeiculo * 0.2) / 12;
  const taxaInvestAm = Math.pow(1 + cenario.taxa_juros_investimento_aa_pct / 100, 1 / 12) - 1;
  const fatorCustoDono =
    opcoes.modeloOperacao === 'assinatura'
      ? 1 - Math.min(100, Math.max(0, opcoes.rachaCustosAssinaturaPct ?? 50)) / 100
      : 1;
  const custoOpPorVeiculo =
    (cenario.seguro_mensal_por_veiculo +
      cenario.ipva_anual_por_veiculo / 12 +
      cenario.rastreador_mensal_por_veiculo +
      cenario.lavagem_mensal_por_veiculo +
      cenario.manutencao_mensal_por_veiculo +
      cenario.licenciamento_anual_por_veiculo / 12) *
    fatorCustoDono;

  let caixa = cenario.capital_disponivel - cenario.custo_abertura_empresa;
  const veiculos: VeiculoSim[] = [];
  const filaInicial: ('avista' | 'financiado')[] = [];
  if (opcoes.compraInicialMistaAtiva) {
    const qtdAv = Math.max(0, Math.round(opcoes.veiculosIniciaisAvista ?? 1));
    const qtdFin = Math.max(0, Math.round(opcoes.veiculosIniciaisFinanciados ?? 2));
    for (let i = 0; i < qtdAv; i++) filaInicial.push('avista');
    for (let i = 0; i < qtdFin; i++) filaInicial.push('financiado');
  } else {
    const qtd = Math.max(0, Math.round(cenario.veiculos_iniciais));
    for (let i = 0; i < qtd; i++) filaInicial.push(modalidadeInicialPadrao);
  }
  for (const mod of filaInicial.slice(0, Math.max(0, cenario.objetivo_veiculos))) {
    const desemb = mod === 'avista' ? desembolsoAvista : desembolsoFinanciado;
    if (caixa < desemb + cenario.reserva_de_seguranca) break;
    caixa -= desemb;
    veiculos.push({
      mesCompra: 0,
      valorOriginal: custoTotalPorVeiculo,
      saldoDevedor: mod === 'avista' ? 0 : financiadoPorCarro,
      parcela: mod === 'avista' ? 0 : parcelaFinanciado,
    });
  }

  let podeComprarNoMomento = false;
  let caixaNoMomentoDaCompra = caixa;
  let faltaParaEntrada = 0;

  if (tentarComprarNovo && mesesDeEspera === 0) {
    caixaNoMomentoDaCompra = caixa;
    podeComprarNoMomento = caixa >= pisoProximo;
    faltaParaEntrada = Math.max(0, pisoProximo - caixa);
    if (podeComprarNoMomento) {
      caixa -= desembolsoProximo;
      veiculos.push({
        mesCompra: 0,
        valorOriginal: custoTotalPorVeiculo,
        saldoDevedor: saldoProximo,
        parcela: parcelaProxima,
      });
    }
  }

  for (let mes = 1; mes <= horizonte; mes++) {
    let parcelas = 0;
    let jurosFin = 0;
    for (const v of veiculos) {
      if (v.saldoDevedor <= 0) continue;
      const juros = v.saldoDevedor * (cenario.taxa_juros_am_pct / 100);
      const amort = Math.min(v.parcela - juros, v.saldoDevedor);
      const cobrada = Math.min(v.parcela, v.saldoDevedor + juros);
      v.saldoDevedor = Math.max(0, v.saldoDevedor - amort);
      parcelas += cobrada;
      jurosFin += cobrada - amort;
    }

    const frota = veiculos.length;
    const receita = frota * aluguelMensalPorVeiculo * ocupacao * (1 - inadimplencia);
    const despesaOp = frota * custoOpPorVeiculo + cenario.contador_mensal;
    const jurosInvest = caixa > 0 ? caixa * taxaInvestAm : 0;

    let imposto = 0;
    if (cenario.taxa_ir_pct > 0) {
      if (regime === 'faturamento') {
        imposto = Math.max(0, receita + jurosInvest) * (cenario.taxa_ir_pct / 100);
      } else {
        const baseReal = receita + jurosInvest - despesaOp - jurosFin - frota * depreciacaoContabilMensal;
        imposto = Math.max(0, baseReal) * (cenario.taxa_ir_pct / 100);
      }
    }

    const lucroOp = receita - despesaOp - parcelas;
    const lucroLiquido = lucroOp + jurosInvest - imposto;
    if (cenario.reinvestir_lucro) {
      caixa += lucroLiquido;
    } else if (lucroLiquido < 0) {
      caixa += lucroLiquido;
    }

    if (tentarComprarNovo && mes === mesesDeEspera) {
      caixaNoMomentoDaCompra = caixa;
      podeComprarNoMomento = caixa >= pisoProximo;
      faltaParaEntrada = Math.max(0, pisoProximo - caixa);
      if (podeComprarNoMomento) {
        caixa -= desembolsoProximo;
        veiculos.push({
          mesCompra: mes,
          valorOriginal: custoTotalPorVeiculo,
          saldoDevedor: saldoProximo,
          parcela: parcelaProxima,
        });
      }
    }
  }

  let valorFrota = 0;
  let divida = 0;
  for (const v of veiculos) {
    valorFrota += v.valorOriginal * Math.pow(1 - depreciacaoAm, horizonte - v.mesCompra);
    divida += v.saldoDevedor;
  }

  return {
    podeComprarNoMomento,
    caixaNoMomentoDaCompra,
    caixaNoHorizonte: caixa,
    patrimonioLiquidoNoHorizonte: caixa + (valorFrota - divida),
    faltaParaEntrada,
  };
}

export function compararMomentoDeCompra(
  cenario: CenarioSimulacaoInput,
  opcoesAvancadas: OpcoesAvancadasSimulacao = {}
): ComparacaoMomentoCompra {
  const custoAtivacao = Math.max(0, opcoesAvancadas.custoAtivacaoPorVeiculo ?? 0);
  const desembolsoEntrada = cenario.valor_entrada_por_veiculo + custoAtivacao;

  const opcoes: OpcaoMomentoCompra[] = OPCOES_ESPERA_MESES.map((mesesDeEspera) => {
    const res = simularOpcaoMesAMes(cenario, opcoesAvancadas, mesesDeEspera, HORIZONTE_COMPARACAO_MESES, true);
    return {
      mesesDeEspera,
      ...res,
    };
  });

  const baselineSemComprar = simularOpcaoMesAMes(cenario, opcoesAvancadas, 0, HORIZONTE_COMPARACAO_MESES, false);
  const opcoesViaveis = opcoes.filter((o) => o.podeComprarNoMomento);
  let melhorOpcaoMesesDeEspera: number | null = null;
  let justificativa: string;
  let diferencaVsAlternativa: number | null = null;
  let selo: SeloMomentoCompra = 'nao_compre';

  if (opcoesViaveis.length === 0) {
    justificativa = `Nem hoje, nem em 3 ou 6 meses o caixa livre após a frota inicial cobre o desembolso de ${formatMoedaSimples(desembolsoEntrada)} mantendo a reserva de ${formatMoedaSimples(cenario.reserva_de_seguranca)}.`;
    selo = 'nao_compre';
  } else {
    const melhor = opcoesViaveis.reduce((a, b) => (b.patrimonioLiquidoNoHorizonte > a.patrimonioLiquidoNoHorizonte ? b : a));
    if (melhor.patrimonioLiquidoNoHorizonte < baselineSemComprar.patrimonioLiquidoNoHorizonte) {
      selo = 'nao_compre';
      diferencaVsAlternativa = baselineSemComprar.patrimonioLiquidoNoHorizonte - melhor.patrimonioLiquidoNoHorizonte;
      justificativa = `Com os juros e custos atuais, NÃO comprar mais um veículo projeta ${formatMoedaSimples(baselineSemComprar.patrimonioLiquidoNoHorizonte)} em ${HORIZONTE_COMPARACAO_MESES} meses (${formatMoedaSimples(diferencaVsAlternativa)} acima da melhor janela de compra). Melhore taxa/entrada ou reduza custos antes de expandir.`;
    } else {
      melhorOpcaoMesesDeEspera = melhor.mesesDeEspera;
      const agora = opcoes.find((o) => o.mesesDeEspera === 0);

      if (melhor.mesesDeEspera === 0) {
        selo = 'compre';
        const segundaMelhor = opcoesViaveis
          .filter((o) => o.mesesDeEspera !== 0)
          .sort((a, b) => b.patrimonioLiquidoNoHorizonte - a.patrimonioLiquidoNoHorizonte)[0];
        const diferenca = segundaMelhor ? melhor.patrimonioLiquidoNoHorizonte - segundaMelhor.patrimonioLiquidoNoHorizonte : 0;
        diferencaVsAlternativa = segundaMelhor ? diferenca : null;
        justificativa = agora?.podeComprarNoMomento
          ? `Comprar agora projeta ${formatMoedaSimples(melhor.patrimonioLiquidoNoHorizonte)} de patrimônio líquido em ${HORIZONTE_COMPARACAO_MESES} meses${segundaMelhor ? `, ${formatMoedaSimples(diferenca)} a mais do que esperar ${segundaMelhor.mesesDeEspera} meses` : ''} — superando manter o caixa aplicado (${formatMoedaSimples(baselineSemComprar.patrimonioLiquidoNoHorizonte)}).`
          : `Comprar agora não é viável (caixa insuficiente para a entrada), mas ainda assim é a opção com maior patrimônio projetado entre as testadas.`;
      } else {
        selo = 'espere';
        diferencaVsAlternativa = agora ? melhor.patrimonioLiquidoNoHorizonte - agora.patrimonioLiquidoNoHorizonte : null;
        justificativa = `Esperar ${melhor.mesesDeEspera} meses projeta ${formatMoedaSimples(melhor.patrimonioLiquidoNoHorizonte)} de patrimônio líquido em ${HORIZONTE_COMPARACAO_MESES} meses — ${agora?.podeComprarNoMomento ? 'melhor do que comprar agora, preservando caixa e juros' : 'hoje ainda falta caixa livre após a frota inicial e a reserva de segurança'}.`;
      }
    }
  }

  let mesesAteConseguirComprar: number | null = null;
  for (let m = 0; m <= 36; m++) {
    const res = simularOpcaoMesAMes(cenario, opcoesAvancadas, m, m, true);
    if (res.podeComprarNoMomento) {
      mesesAteConseguirComprar = m;
      break;
    }
  }

  return {
    horizonteMeses: HORIZONTE_COMPARACAO_MESES,
    opcoes,
    melhorOpcaoMesesDeEspera,
    justificativa,
    selo,
    diferencaVsAlternativa,
    mesesAteConseguirComprar,
  };
}

function formatMoedaSimples(valor: number): string {
  return valor.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}
