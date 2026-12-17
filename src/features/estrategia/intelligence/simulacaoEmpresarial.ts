import { calcularParcelaPrice as calcularParcela } from '@/shared/lib/amortizacao';
import type { CenarioSimulacaoInput } from '../types';

// Épico 3 — Central de Decisão Empresarial (2026-08-09, reconstrução completa a pedido do
// Carlos — "considere a implementação atual apenas como rascunho"). Este arquivo substitui a
// versão anterior por inteiro: agora rastreia CADA VEÍCULO individualmente (saldo devedor,
// valor depreciado), não só "comprou/não comprou" — sem isso não dá pra responder "quando o
// patrimônio supera a dívida" nem "quanto vale a empresa hoje", que são o coração da Fase 1.
//
// Fase 3 (2026-08-09): o motor passou a agir sobre `amortizacao_estrategia`/`amortizacao_valor_manual`
// (Card 4) — amortização extraordinária, além da parcela normal do financiamento (Price/francesa).
// Ver `calcularValorAmortizacaoExtra` e `aplicarAmortizacaoExtra` abaixo pra semântica de cada
// estratégia.
//
// 2026-08-10 — juros sobre caixa parado + custos administrativos + IR: pedido do Carlos pra
// "sistema mais inteligente". Caixa disponível agora rende (taxa_juros_investimento_aa_pct,
// convertida pra mensal composta), a empresa tem custo de abertura (uma vez) e contador (mensal,
// não por veículo), e o lucro líquido reportado em todo o módulo passou a ser DEPOIS de IR — antes
// disso "lucro líquido" era só receita − despesa, o que já era o nome errado pro que era mostrado.
// Todos os campos novos nascem com default 0 no schema, então cenário nenhum muda de
// comportamento até o dono preencher algum desses valores.
//
// Continua sendo um simulador de CENÁRIO HIPOTÉTICO, independente do dado real da frota (mesmo
// racional já registrado na v1) — responde "o que estou planejando", a Timeline de Crescimento/
// Capital Allocation Center (dado real) continuam respondendo "o que já aconteceu".

export type RegimeTributario = 'faturamento' | 'lucro_real';
export type ModoCompraFutura = 'mesmo_inicial' | 'financiado' | 'avista';
export type ModeloOperacaoFrota = 'aluguel' | 'assinatura';

export type OpcoesAvancadasSimulacao = {
  /** 'faturamento' = Simples Anexo III / Lucro Presumido sem ISS (alíquota sobre receita bruta + rendimento financeiro).
   *  'lucro_real' = alíquota sobre lucro contábil real (receita + rendimento − despesas operacionais − juros do financiamento − depreciação contábil 20%/ano; NUNCA deduz principal da dívida). */
  regimeTributario?: RegimeTributario;
  /** Custo inicial de ativação por veículo (emplacamento, insulfilm, instalação de rastreador/bloqueador). */
  custoAtivacaoPorVeiculo?: number;
  /** Quando true, compra uma combinação inicial de carros à vista + financiados no Mês 0. */
  compraInicialMistaAtiva?: boolean;
  /** Quantidade de carros comprados à vista na largada (quando compraInicialMistaAtiva = true). */
  veiculosIniciaisAvista?: number;
  /** Quantidade de carros comprados financiados na largada (quando compraInicialMistaAtiva = true). */
  veiculosIniciaisFinanciados?: number;
  /** Modalidade de compra para os PRÓXIMOS veículos após a largada (mês >= 1). */
  formaCompraFutura?: ModoCompraFutura;
  /** Quando true, só compra o próximo veículo quando o caixa atingir `gatilhoCaixaNovaCompra` (ex.: R$ 150.000). */
  usarGatilhoCaixaNovaCompra?: boolean;
  /** Piso de caixa que dispara a compra de +1 veículo (sempre respeitando também desembolso + reserva mínima). */
  gatilhoCaixaNovaCompra?: number;
  /** Modelo de operação da frota: 'aluguel' tradicional (carro fica na locadora) ou 'assinatura' (racha custos, adesão, opção final e transferência ao motorista). */
  modeloOperacao?: ModeloOperacaoFrota;
  /** % dos custos diretos do veículo (seguro, IPVA, rastreador, lavagem, manutenção, licenciamento) pagos pelo motorista na Assinatura (ex.: 50 = racha 50/50). */
  rachaCustosAssinaturaPct?: number;
  /** Entrada / taxa de adesão paga pelo motorista na assinatura de cada veículo (R$). */
  entradaAdesaoAssinatura?: number;
  /** Prazo do contrato de assinatura em meses (ex.: 24, 36, 48) após o qual o carro é transferido ao motorista. */
  prazoContratoAssinaturaMeses?: number;
  /** Valor de venda / opção final pago pelo motorista ao transferir o carro no fim do contrato (R$). */
  valorFinalAssinatura?: number;
};

/** Preset realista para locadora de veículos elétricos no Paraná em 2026 — Lucro Presumido sem ISS (11,33%):
 *  IPVA 1,0% frota locadora PR (~R$ 1.400/ano em carro de R$ 140k), licenciamento PR R$ 95,
 *  seguro comercial APP EV, rastreador, manutenção/pneus (~6.000 km/mês), depreciação 1,5% a.m. e contador. */
export const PRESET_LOCADORA_PR_2026: Partial<CenarioSimulacaoInput> = {
  ocupacao_esperada_pct: 90,
  inadimplencia_esperada_pct: 4,
  ipva_anual_por_veiculo: 1400,
  licenciamento_anual_por_veiculo: 95,
  seguro_mensal_por_veiculo: 640,
  rastreador_mensal_por_veiculo: 79,
  lavagem_mensal_por_veiculo: 100,
  manutencao_mensal_por_veiculo: 450,
  depreciacao_am_pct: 1.5,
  contador_mensal: 450,
  taxa_ir_pct: 11.33,
  reserva_de_seguranca: 10000,
  taxa_juros_investimento_aa_pct: 10.5,
};

/** Preset realista para o GAC AION UT Elite (já quitado / à vista, R$ 139.900) no Simples Nacional Anexo III sem ISS (~4% para 1–2 carros). */
export const PRESET_AION_QUITADO_PR: Partial<CenarioSimulacaoInput> = {
  capital_disponivel: 155000,
  veiculos_iniciais: 1,
  forma_aquisicao: 'avista',
  valor_entrada_por_veiculo: 139900,
  valor_financiado_por_veiculo: 0,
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
  reserva_de_seguranca: 10000,
  taxa_juros_investimento_aa_pct: 10.5,
  custo_abertura_empresa: 1500,
  contador_mensal: 400,
  taxa_ir_pct: 4.0,
};

/** Preset realista para o Leapmotor B03X financiado (R$ 150.000 = 30% entrada + 48× 1,85% a.m.) no Simples Anexo III sem ISS (~4%). */
export const PRESET_B03X_FINANCIADO_PR: Partial<CenarioSimulacaoInput> = {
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
  seguro_mensal_por_veiculo: 680,
  ipva_anual_por_veiculo: 1500,
  rastreador_mensal_por_veiculo: 79,
  lavagem_mensal_por_veiculo: 100,
  manutencao_mensal_por_veiculo: 450,
  depreciacao_am_pct: 1.5,
  licenciamento_anual_por_veiculo: 95,
  reserva_de_seguranca: 10000,
  taxa_juros_investimento_aa_pct: 10.5,
  custo_abertura_empresa: 1500,
  contador_mensal: 400,
  taxa_ir_pct: 4.0,
};

/** Preset Misto: 1 carro à vista + 2 financiados na largada e compra +1 financiado sempre que o caixa bater R$ 150.000. */
export const PRESET_MISTO_1AV_2FIN_PR: Partial<CenarioSimulacaoInput> = {
  capital_disponivel: 400000,
  veiculos_iniciais: 3,
  forma_aquisicao: 'financiado',
  valor_entrada_por_veiculo: 45000,
  valor_financiado_por_veiculo: 105000,
  taxa_juros_am_pct: 1.85,
  prazo_financiamento_meses: 48,
  aluguel_esperado_semanal_por_veiculo: 1400,
  ocupacao_esperada_pct: 90,
  inadimplencia_esperada_pct: 4,
  seguro_mensal_por_veiculo: 680,
  ipva_anual_por_veiculo: 1500,
  rastreador_mensal_por_veiculo: 79,
  lavagem_mensal_por_veiculo: 100,
  manutencao_mensal_por_veiculo: 450,
  depreciacao_am_pct: 1.5,
  licenciamento_anual_por_veiculo: 95,
  reinvestir_lucro: true,
  objetivo_veiculos: 10,
  prazo_desejado_meses: 60,
  reserva_de_seguranca: 50000,
  taxa_juros_investimento_aa_pct: 11.69,
  custo_abertura_empresa: 1500,
  contador_mensal: 400,
  taxa_ir_pct: 4.0,
};

/** Preset Misto: 2 carros à vista + 2 financiados na largada e compra +1 financiado sempre que o caixa bater R$ 150.000. */
export const PRESET_MISTO_2AV_2FIN_PR: Partial<CenarioSimulacaoInput> = {
  ...PRESET_MISTO_1AV_2FIN_PR,
  capital_disponivel: 550000,
  veiculos_iniciais: 4,
};

/** Preset Plano Assinatura 36m (R$ 1.700/sem · Racha 50% de custos · transferência ao motorista no mês 36). */
export const PRESET_ASSINATURA_36M_PR: Partial<CenarioSimulacaoInput> = {
  capital_disponivel: 65000,
  veiculos_iniciais: 1,
  forma_aquisicao: 'financiado',
  valor_entrada_por_veiculo: 45000,
  valor_financiado_por_veiculo: 105000,
  taxa_juros_am_pct: 1.85,
  prazo_financiamento_meses: 36,
  aluguel_esperado_semanal_por_veiculo: 1700,
  ocupacao_esperada_pct: 95,
  inadimplencia_esperada_pct: 3,
  seguro_mensal_por_veiculo: 680,
  ipva_anual_por_veiculo: 1500,
  rastreador_mensal_por_veiculo: 79,
  lavagem_mensal_por_veiculo: 100,
  manutencao_mensal_por_veiculo: 450,
  depreciacao_am_pct: 1.5,
  licenciamento_anual_por_veiculo: 95,
  reinvestir_lucro: true,
  objetivo_veiculos: 10,
  prazo_desejado_meses: 36,
  reserva_de_seguranca: 10000,
  taxa_juros_investimento_aa_pct: 11.69,
  custo_abertura_empresa: 1500,
  contador_mensal: 400,
  taxa_ir_pct: 4.0,
};

export type DespesaBreakdown = {
  parcelas: number;
  seguro: number;
  ipva: number;
  rastreador: number;
  lavagem: number;
  manutencao: number;
  licenciamento: number;
  /** Contador — custo fixo da EMPRESA, não multiplicado pela frota (2026-08-10). */
  administrativo: number;
};

export type MesSimulado = {
  mes: number;
  frota: number;
  frotaAvista: number;
  frotaFinanciada: number;
  caixaDisponivel: number;
  valorTotalFrota: number;
  saldoDevedorTotal: number;
  patrimonioLiquido: number;
  capitalInvestidoAcumulado: number;
  receitaMensal: number;
  despesaMensal: number;
  despesaBreakdown: DespesaBreakdown;
  /** Geração de caixa operacional líquida do mês (receita + juros de investimento − despesas operacionais − parcela − IR). */
  lucroMensal: number;
  lucroAcumulado: number;
  /** Depreciação econômica estimada da frota neste mês (perda de valor real dos veículos no mês). */
  depreciacaoMensal: number;
  /** Resultado econômico real do mês: receita + juros do caixa − despesas operacionais − juros do financiamento − depreciação − IR (não desconta principal da dívida, mas desconta desgaste patrimonial do carro). */
  lucroEconomicoMensal: number;
  /** Variação real do caixa no mês — difere do lucro quando o mês inclui a entrada de um veículo comprado (capex) ou amortização extra. */
  fluxoLivreMensal: number;
  /** Juros ganhos neste mês sobre o caixa que estava disponível no início do mês (2026-08-10,
   * "dinheiro aplicado"). Sempre creditado no caixa, independente de reinvestir_lucro — é
   * rendimento passivo do que já está na conta, não uma decisão de reinvestimento. */
  jurosInvestimentoMensal: number;
  jurosInvestimentoAcumulado: number;
  /** IR do mês — incide sobre receita + juros de investimento − despesas, só se esse total for
   * positivo. Sempre descontado do caixa, independente de reinvestir_lucro (imposto não é
   * opcional). */
  irMensal: number;
  irAcumulado: number;
  /** Amortização extraordinária aplicada neste mês (além da parcela normal) — 0 se a estratégia é 'nunca' ou não se aplicou neste mês específico. */
  amortizacaoExtraMensal: number;
  /** Soma de toda amortização extraordinária desde o mês 0 — o que a estratégia escolhida já tirou de dívida além do cronograma padrão. */
  amortizacaoExtraAcumulada: number;
  /** Parte da parcela normal (Price) que é amortização de principal, não juros — soma de todos os veículos financiados neste mês. Usado no Fluxo Detalhado (Card "ano a ano"). */
  amortizacaoProgramadaMensal: number;
  /** Juros do FINANCIAMENTO embutidos na parcela deste mês (parcela cobrada − amortização
   * programada), somados sobre todos os veículos com saldo. Já era calculado no loop (compõe a
   * parcela e entra na despesa via despesaBreakdown.parcelas) — passa a ser exposto pra o Fluxo
   * Detalhado poder mostrar "Juros da dívida" separado da amortização. Não é conta nova: é a mesma
   * decomposição da Tabela Price (parcela = juros + amortização programada), sem nenhuma alteração
   * de fórmula. NÃO confundir com jurosInvestimentoMensal (rendimento do caixa parado). */
  jurosFinanciamentoMensal: number;
  /** Quantos veículos foram comprados NESTE mês especificamente (mesCompra === mes) — iniciais contam no mês 0. Não confundir com `frota`: `frota` é capturado ANTES da compra deste mês rodar (proposital — um veículo comprado agora ainda não gera receita neste mês), então `frota` só reflete essa compra a partir do mês seguinte. `comprasNoMes` existe pra marcar o momento exato da compra (gráfico/tabela), sem depender desse deslocamento de um mês do `frota`. */
  comprasNoMes: number;
  comprasNoMesAvista: number;
  comprasNoMesFinanciada: number;
  valorDaEmpresa: number;
  roiAcumuladoPct: number | null;
  /** Auditoria 2026-08-13, Parte 12 — lucro do mês ÷ capital próprio investido acumulado (mesma
   * base do ROI acumulado, nunca patrimônio/equity — evita duas definições de "capital próprio"
   * dentro do mesmo módulo). null quando não há capital próprio investido ainda (mostrar "—"). */
  retornoMensalSobreCapitalPropioPct: number | null;
  /** Fase 4.1 (2026-08-13) — movido de DinheiroDoBolsoCard.tsx. Lucro acumulado até este mês,
   * travado entre 0 e o capital PRÓPRIO investido até aqui: nunca negativo (não faz sentido
   * "recuperar menos que zero") e nunca acima do capital investido (acima disso não é mais
   * "recuperação", é lucro de verdade — o que ROI/Payback já respondem). Mesma definição de
   * `calcularCapitalRecuperado` em src/features/frota/intelligence/investmentSimulator.ts
   * (Épico 4, veículo real) — domínio diferente (lá é um veículo real com lucro confirmado; aqui
   * é o cenário hipotético inteiro, capital investido acumulado ao longo de N compras simuladas),
   * mas a mesma fórmula, o que reforça que essa é a definição certa nesta base de código.
   * null quando não há capital próprio investido ainda (nada a recuperar) — mesmo padrão de
   * roiAcumuladoPct. */
  capitalRecuperadoAcumulado: number | null;
  /** capitalInvestidoAcumulado − capitalRecuperadoAcumulado — quanto do capital próprio ainda não
   * voltou pro bolso do dono. null no mesmo caso acima. */
  capitalAindaAEmpatado: number | null;
  /** capitalRecuperadoAcumulado ÷ capitalInvestidoAcumulado × 100 — mesma base do ROI acumulado.
   * null no mesmo caso acima. */
  percentualRecuperadoPct: number | null;
  /** Fase 4.2 (2026-08-13) — movido de FluxoDetalhadoTable.tsx/FluxoDeCaixaChart.tsx, que
   * recalculavam isso cada um por conta própria (`despesaMensal - despesaBreakdown.parcelas`).
   * `fluxoAnual.ts` (motor) já fazia exatamente essa mesma conta pra agregar por ano — a auditoria
   * da Fase 4.2 achou essa duplicação e centralizou aqui: despesa operacional pura (seguro, IPVA,
   * rastreador, lavagem, manutenção, licenciamento, contador), SEM a parcela do financiamento —
   * mesma definição de "Despesas"/"Custos" já usada na tabela e no gráfico. */
  despesaSemParcelaMensal: number;
  /** Fase 4.2 (2026-08-13) — mesma origem do campo acima: `amortizacaoProgramadaMensal +
   * amortizacaoExtraMensal`, que FluxoDetalhadoTable.tsx e fluxoAnual.ts recalculavam cada um por
   * conta própria. Parte da parcela (+ eventual amortização extra) que reduziu o principal da
   * dívida neste mês — não é despesa (despesa é só o juros, já embutido em despesaBreakdown.parcelas). */
  amortizacaoTotalMensal: number;
  /** Fase 4.2 (2026-08-13) — movido de EvolucaoPatrimonioCard.tsx. patrimonioLiquido ÷
   * capitalInvestidoAcumulado × 100: quanto do patrimônio construído nos carros representa, em
   * proporção, o capital PRÓPRIO que entrou. Conceito DIFERENTE de roiAcumuladoPct (que usa LUCRO,
   * não patrimônio) e de percentualRecuperadoPct (que usa lucro travado em [0, capital investido],
   * não patrimônio) — os três dividem por capitalInvestidoAcumulado, mas o numerador de cada um
   * responde uma pergunta diferente. null quando não há capital próprio investido ainda (mesmo
   * padrão dos outros percentuais desta lista). */
  patrimonioSobreCapitalInvestidoPct: number | null;
  /** Entradas extras do modelo Assinatura no mês (adesões de novos contratos + valores finais de venda/transferência). */
  entradasAssinaturaMensal: number;
  /** Quantidade de veículos que encerraram o contrato de assinatura e foram transferidos ao motorista neste mês. */
  veiculosTransferidosNoMes: number;
  /** Imposto (IR/Simples/Presumido) referente apenas à operação da frota (sem o imposto dos juros do caixa). */
  irOperacionalMensal: number;
  /** Rendimento do caixa parado já líquido de IR neste mês (separado do lucro da frota). */
  jurosCaixaLiquidoMensal: number;
  /** Lucro líquido REAL da operação dos carros neste mês (SEM juros do caixa parado): aluguel − despesas − parcela − IR operacional + entradas extras de assinatura. */
  lucroOperacionalFrotaMensal: number;
  /** Lucro líquido acumulado REAL da operação dos carros (SEM juros do caixa parado), incluindo eventual adesão do Mês 0. */
  lucroOperacionalFrotaAcumulado: number;
};

export type RentabilidadeHorizonte = {
  capitalInicialTotal: number;
  capitalProprioEmpregado: number;
  patrimonioFinalTotal: number;
  ganhoPatrimonialTotal: number;
  /** Juros líquidos de IR gerados pelo caixa parado ao longo do horizonte (exibidos à parte). */
  jurosCaixaLiquidoTotal: number;
  /** Ganho patrimonial REAL gerado apenas pela operação dos carros (SEM juros do caixa). */
  ganhoLiquidoOperacaoFrota: number;
  /** Quanto o capital próprio aportado nos carros virou no fim do horizonte (capitalProprioEmpregado + ganhoLiquidoOperacaoFrota). */
  patrimonioFinalOperacaoFrota: number;
  /** Quanto renderia o MESMO capital próprio aportado nos carros se ficasse 100% no CDI. */
  ganhoCdiSobreAporte: number;
  horizonteMeses: number;
  /** Rentabilidade anual composta (% a.a., CAGR) da operação dos carros (SEM juros do caixa) sobre o capital próprio aportado nos carros. */
  rentabilidadeAnualCompostaPct: number | null;
  /** Rentabilidade anual simples média (% a.a.) da operação dos carros (SEM juros do caixa) sobre o capital próprio aportado nos carros. */
  rentabilidadeAnualSimplesPct: number | null;
  /** Ritmo anualizado do 1º mês operacional (SEM juros do caixa) sobre o capital próprio aportado nos carros: (lucroOperacionalMes1 / capitalInvestidoMes1) * 12 * 100. */
  retornoAnualizadoMes1Pct: number | null;
  cdiReferenciaAaPct: number;
  /** Quanto o aporte nos carros viraria se ficasse aplicado no CDI pelo mesmo prazo. */
  patrimonioFinalCdi: number;
  /** Diferença em R$ entre o ganho real da operação dos carros e deixar o mesmo aporte no CDI. */
  diferencaVsCdi: number;
  pctDoCdi: number | null;
  veiculosTransferidosTotal: number;
  entradasExtrasAssinaturaTotal: number;
};

/** Fase 4.1 (2026-08-13) — movido de AmortizacaoCard.tsx (Prioridade 7 da missão "copiloto
 * financeiro", 2026-08-10). Não depende de nenhum mês específico da simulação (usa só os
 * parâmetros do cenário) — por isso fica no nível raiz de SimulacaoResultado, ao lado de
 * aquisicaoInicial/payback, não dentro de cada MesSimulado. */
export type ComparacaoAmortizarVsComprar = {
  valeAmortizar: boolean;
  /** Quanto a.a. de juros deixa de ser pago amortizando (taxa do financiamento × 12). */
  economiaAmortizarAaPct: number;
  /** Quanto a.a. renderia o mesmo dinheiro comprando mais um veículo (receita líquida anual do
   * próximo carro ÷ custo total dele). 0 quando o custo total é 0. */
  retornoComprarAaPct: number;
};

/** Auditoria 2026-08-13, Parte 13 — nasce no motor (nunca no componente React). 'recuperado' só
 * quando o lucro acumulado alcança o capital próprio investido em algum mês; 'sem_capital' quando
 * nenhum capital próprio jamais foi investido no horizonte (nada a recuperar); 'nao_recuperado'
 * quando houve capital investido mas o lucro acumulado nunca o alcançou dentro do horizonte —
 * nunca inventamos uma data nesse caso. */
export type PaybackResultado = { estado: 'recuperado'; mes: number } | { estado: 'nao_recuperado' } | { estado: 'sem_capital' };

/** Auditoria 2026-08-13, Parte 14/15 — o que aconteceu na tentativa de compra inicial (mês 0),
 * sempre presente (não só quando dá errado) pra Visão Executiva poder mostrar "desejados vs.
 * adquiridos" mesmo no caso feliz. */
export type AquisicaoInicial = {
  veiculosDesejados: number;
  veiculosAdquiridos: number;
  /** Caixa disponível antes de qualquer compra (já descontado custo_abertura_empresa). */
  capitalDisponivel: number;
  /** Custo mínimo do PRÓXIMO veículo que não coube (entrada + reserva de segurança) — null quando
   * todos os veículos desejados foram adquiridos (não há "próximo" bloqueado). */
  capitalNecessario: number | null;
  /** max(0, capitalNecessario - capitalDisponivel) no momento exato do bloqueio. 0 quando não há bloqueio. */
  capitalFaltante: number;
};

export type SimulacaoResultado = {
  meses: MesSimulado[];
  objetivoAlcancadoNoMes: number | null;
  frotaFinal: number;
  aquisicaoInicial: AquisicaoInicial;
  payback: PaybackResultado;
  rentabilidade: RentabilidadeHorizonte;
};

/** Fase 4.1 (2026-08-13, movida de AmortizacaoCard.tsx) — compara duas taxas anualizadas, não
 * valores em R$: (a) juros que deixam de ser pagos ao amortizar (taxa do financiamento × 12)
 * contra (b) o retorno que o mesmo dinheiro renderia comprando mais um veículo (receita líquida
 * anual do próximo carro ÷ custo total dele). Simplificação assumida (DEC-022, preservada da
 * versão original): não considera composição nem o efeito de crescer a frota mês a mês (o motor
 * principal já faz essa conta completa — isso aqui é uma comparação rápida de ORDEM DE GRANDEZA,
 * pensada pra responder "essa direção faz sentido", não pra substituir a simulação). Não duplica
 * nenhuma função de amortização existente (PMT/Price/saldo devedor) — é um cálculo independente,
 * baseado só em receita/despesa esperada por veículo e na taxa de juros do financiamento. */
export function calcularComparacaoAmortizarVsComprar(
  cenario: CenarioSimulacaoInput,
  opcoes: OpcoesAvancadasSimulacao = {}
): ComparacaoAmortizarVsComprar {
  const aluguelMensalPorVeiculo = cenario.aluguel_esperado_semanal_por_veiculo * SEMANAS_POR_MES;
  const ocupacao = cenario.ocupacao_esperada_pct / 100;
  const inadimplencia = cenario.inadimplencia_esperada_pct / 100;
  const receitaMensalPorVeiculo = aluguelMensalPorVeiculo * ocupacao * (1 - inadimplencia);
  const regime = opcoes.regimeTributario ?? 'faturamento';
  const custoAtivacao = Math.max(0, opcoes.custoAtivacaoPorVeiculo ?? 0);
  const fatorCustoDono =
    opcoes.modeloOperacao === 'assinatura'
      ? 1 - Math.min(100, Math.max(0, opcoes.rachaCustosAssinaturaPct ?? 50)) / 100
      : 1;
  const impostoPorVeiculo = regime === 'faturamento' ? receitaMensalPorVeiculo * (cenario.taxa_ir_pct / 100) : 0;
  const receitaLiquidaPorVeiculo =
    receitaMensalPorVeiculo -
    impostoPorVeiculo -
    (cenario.seguro_mensal_por_veiculo +
      cenario.ipva_anual_por_veiculo / 12 +
      cenario.rastreador_mensal_por_veiculo +
      cenario.lavagem_mensal_por_veiculo +
      cenario.manutencao_mensal_por_veiculo +
      cenario.licenciamento_anual_por_veiculo / 12) *
      fatorCustoDono;
  const custoTotalPorVeiculo = cenario.valor_entrada_por_veiculo + cenario.valor_financiado_por_veiculo + custoAtivacao;
  const depreciacaoAnualPorVeiculo =
    (cenario.valor_entrada_por_veiculo + cenario.valor_financiado_por_veiculo) *
    (1 - Math.pow(1 - Math.max(0, cenario.depreciacao_am_pct) / 100, 12));
  const retornoLiquidoAnual = receitaLiquidaPorVeiculo * 12 - depreciacaoAnualPorVeiculo;
  const retornoComprarAaPct = custoTotalPorVeiculo > 0 ? (retornoLiquidoAnual / custoTotalPorVeiculo) * 100 : 0;
  const economiaAmortizarAaPct = (Math.pow(1 + Math.max(0, cenario.taxa_juros_am_pct) / 100, 12) - 1) * 100;
  return { valeAmortizar: economiaAmortizarAaPct >= retornoComprarAaPct, economiaAmortizarAaPct, retornoComprarAaPct };
}

/** Fase 4.2 (2026-08-13, movida de PainelDePremissas.tsx) — "dá pra comprar quantos veículos
 * agora", com o capital_disponivel BRUTO do cenário (não o caixa já simulado mês a mês — é uma
 * pergunta sobre o presente, respondida antes de rodar qualquer mês). Mesma regra de sempre:
 * capital menos a reserva de segurança, dividido pela entrada por veículo, arredondado pra baixo
 * (não dá pra comprar "meio carro"), nunca negativo. Retorna 0 quando a entrada é 0 (divisão por
 * zero não faz sentido aqui — "entrada 0" geralmente significa forma de aquisição ainda não
 * configurada, não "carro de graça"). Reproduz exatamente o comportamento anterior — nenhum
 * arredondamento, reserva ou tratamento de capital insuficiente foi alterado. */
export function calcularVeiculosDisponiveisAgora(
  cenario: CenarioSimulacaoInput,
  opcoes: OpcoesAvancadasSimulacao = {}
): number {
  const custoAtivacao = Math.max(0, opcoes.custoAtivacaoPorVeiculo ?? 0);
  const precoVeiculo = cenario.valor_entrada_por_veiculo + cenario.valor_financiado_por_veiculo;
  const entradaBase =
    cenario.forma_aquisicao === 'avista' && !opcoes.compraInicialMistaAtiva
      ? precoVeiculo
      : cenario.valor_financiado_por_veiculo > 0
        ? cenario.valor_entrada_por_veiculo
        : Math.round(precoVeiculo * 0.3);
  const desembolsoPorVeiculo = entradaBase + custoAtivacao;
  if (desembolsoPorVeiculo <= 0) return 0;
  const caixaAposAbertura = cenario.capital_disponivel - cenario.custo_abertura_empresa;
  return Math.max(0, Math.floor((caixaAposAbertura - cenario.reserva_de_seguranca) / desembolsoPorVeiculo));
}

/** Resumo da amortização extraordinária no horizonte inteiro — nasce no motor (nunca no card), só
 * lê campos já calculados de MesSimulado + o valor configurado do cenário. Serve pro AmortizacaoCard
 * distinguir CONFIGURADO x APLICADO sem refazer nenhuma conta. */
export type ResumoAmortizacaoExtra = {
  /** Valor por evento que o dono configurou (amortizacao_valor_manual). 0 quando não se aplica. */
  configuradoPorEvento: number;
  /** Total efetivamente amortizado a mais no horizonte = amortizacaoExtraAcumulada do último mês. */
  totalAplicado: number;
  /** true quando, em ALGUM mês-evento, aplicou-se um valor > 0 porém MENOR que o configurado —
   * sinal de que o caixa ou o saldo devedor limitou o pagamento naquele mês. Não marca meses com
   * 0 (dívida já quitada ou estratégia sem evento naquele mês não são "limitação"). */
  algumMesLimitadoPorCaixa: boolean;
  /** Quantidade de meses (mês > 0) em que houve amortização extraordinária efetiva. */
  mesesComAmortizacao: number;
};

/** Fase amortização (2026-08-14) — agrega o que o motor já calculou por mês. Sem fórmula financeira
 * nova: `totalAplicado` é o acumulado do último mês; `algumMesLimitadoPorCaixa` só compara o valor
 * aplicado (motor) com o configurado (cenário). O teto de caixa/saldo é decidido dentro de
 * `simularCrescimentoEmpresarial` (Math.min com caixaDisponivel e com o saldo devedor) — aqui só se
 * observa o resultado. */
export function resumirAmortizacaoExtra(meses: MesSimulado[], cenario: CenarioSimulacaoInput): ResumoAmortizacaoExtra {
  const usaValorManual =
    cenario.amortizacao_estrategia === 'todo_mes' ||
    cenario.amortizacao_estrategia === 'a_cada_6_meses' ||
    cenario.amortizacao_estrategia === 'manual';
  const configuradoPorEvento = usaValorManual ? (cenario.amortizacao_valor_manual ?? 0) : 0;
  const totalAplicado = meses.length > 0 ? meses[meses.length - 1].amortizacaoExtraAcumulada : 0;
  const algumMesLimitadoPorCaixa =
    configuradoPorEvento > 0 &&
    meses.some((m) => m.amortizacaoExtraMensal > 0.005 && m.amortizacaoExtraMensal < configuradoPorEvento - 0.005);
  const mesesComAmortizacao = meses.filter((m) => m.mes > 0 && m.amortizacaoExtraMensal > 0.005).length;
  return { configuradoPorEvento, totalAplicado, algumMesLimitadoPorCaixa, mesesComAmortizacao };
}

type VeiculoSimulado = {
  mesCompra: number;
  modalidade: 'avista' | 'financiado';
  valorOriginal: number;
  saldoDevedor: number;
  parcela: number;
  transferido: boolean;
};

// Exportada (Fase 3) — o motor de "Momento Ideal de Comprar" (momentoDeCompra.ts) precisa da
// mesma fórmula Price/francesa pra projetar um veículo isolado, sem duplicar a conta aqui.
// 2026-08-10 (Épico 4 "Ativo Financeiro") — a fórmula da Tabela Price virou utilitário
// compartilhado (o financiamento REAL de cada veículo em /frota também precisa dela agora).
// Re-exportada aqui com o nome antigo pra não quebrar quem já importava `calcularParcela`
// deste arquivo (ex. momentoDeCompra.ts).
export { calcularParcela };

export const SEMANAS_POR_MES = 52 / 12;

// Quanto amortizar extraordinariamente ESTE mês, antes de saber se dá pra aplicar (o caller
// ainda limita ao caixa disponível e ao saldo devedor total). 'manual' aplica uma única vez, no
// mês 1 — o schema guarda só um valor escalar (não uma lista de mês→valor), então "manual" aqui
// significa "um aporte extraordinário único, logo no início do horizonte simulado", não uma data
// livre. Se você quiser escolher o mês exato, isso vira um campo novo (me avisa).
function calcularValorAmortizacaoExtra(cenario: CenarioSimulacaoInput, mes: number, lucroMensal: number): number {
  const valorManual = cenario.amortizacao_valor_manual ?? 0;
  switch (cenario.amortizacao_estrategia) {
    case 'sobra_do_mes':
      return mes > 0 ? Math.max(0, lucroMensal) : 0;
    case 'todo_mes':
      return mes > 0 ? valorManual : 0;
    case 'a_cada_6_meses':
      return mes > 0 && mes % 6 === 0 ? valorManual : 0;
    case 'manual':
      return mes === 1 ? valorManual : 0;
    case 'quando_sobrar_caixa':
      // Sinalizado pelo caller com Infinity: "amortize o que sobrar" — só faz sentido depois que
      // a frota já atingiu o objetivo (antes disso, "sobra" de caixa é capital de crescimento,
      // não sobra de verdade — reinvestir_lucro já está usando pra comprar veículo).
      return Infinity;
    case 'nunca':
    default:
      return 0;
  }
}

/** Reduz o saldo devedor dos veículos (mais antigos primeiro) até esgotar `valorDisponivel` ou quitar tudo. Retorna o total efetivamente amortizado. */
function aplicarAmortizacaoExtra(veiculos: VeiculoSimulado[], valorDisponivel: number): number {
  let restante = valorDisponivel;
  let totalAmortizado = 0;
  for (const v of veiculos) {
    if (restante <= 0) break;
    if (v.saldoDevedor <= 0) continue;
    const amortizar = Math.min(v.saldoDevedor, restante);
    v.saldoDevedor -= amortizar;
    restante -= amortizar;
    totalAmortizado += amortizar;
  }
  return totalAmortizado;
}

export function simularCrescimentoEmpresarial(
  cenario: CenarioSimulacaoInput,
  opcoes: OpcoesAvancadasSimulacao = {}
): SimulacaoResultado {
  const regimeTributario: RegimeTributario = opcoes.regimeTributario ?? 'faturamento';
  const custoAtivacao = Math.max(0, opcoes.custoAtivacaoPorVeiculo ?? 0);
  const modeloOperacao: ModeloOperacaoFrota = opcoes.modeloOperacao === 'assinatura' ? 'assinatura' : 'aluguel';
  const isAssinatura = modeloOperacao === 'assinatura';
  const rachaMotoristaPct = isAssinatura ? Math.min(100, Math.max(0, opcoes.rachaCustosAssinaturaPct ?? 50)) : 0;
  const fatorCustoDono = 1 - rachaMotoristaPct / 100;
  const entradaAdesao = isAssinatura ? Math.max(0, opcoes.entradaAdesaoAssinatura ?? 0) : 0;
  const prazoAssinaturaMeses = Math.max(1, Math.round(opcoes.prazoContratoAssinaturaMeses ?? 36));
  const valorFinalPorCarro = isAssinatura ? Math.max(0, opcoes.valorFinalAssinatura ?? 0) : 0;

  const custoTotalPorVeiculo = cenario.valor_entrada_por_veiculo + cenario.valor_financiado_por_veiculo;
  const desembolsoAvista = custoTotalPorVeiculo + custoAtivacao;
  const entradaFinanciado =
    cenario.valor_financiado_por_veiculo > 0
      ? cenario.valor_entrada_por_veiculo
      : Math.round(custoTotalPorVeiculo * 0.3);
  const valorFinanciadoPorCarro =
    cenario.valor_financiado_por_veiculo > 0
      ? cenario.valor_financiado_por_veiculo
      : Math.max(0, custoTotalPorVeiculo - entradaFinanciado);
  const desembolsoFinanciado = entradaFinanciado + custoAtivacao;
  const desembolsoLiquidoAvista = Math.max(0, desembolsoAvista - entradaAdesao);
  const desembolsoLiquidoFinanciado = Math.max(0, desembolsoFinanciado - entradaAdesao);
  const parcelaFinanciado = calcularParcela(
    valorFinanciadoPorCarro,
    cenario.taxa_juros_am_pct,
    cenario.prazo_financiamento_meses
  );
  const ipvaMensalPorVeiculo = cenario.ipva_anual_por_veiculo / 12;
  const licenciamentoMensalPorVeiculo = cenario.licenciamento_anual_por_veiculo / 12;
  const aluguelMensalPorVeiculo = cenario.aluguel_esperado_semanal_por_veiculo * SEMANAS_POR_MES;
  const ocupacao = cenario.ocupacao_esperada_pct / 100;
  const inadimplencia = cenario.inadimplencia_esperada_pct / 100;
  const depreciacaoAm = cenario.depreciacao_am_pct / 100;
  const depreciacaoContabilMensalPorVeiculo = (custoTotalPorVeiculo * 0.2) / 12; // 20% a.a. RFB (Lucro Real)

  const taxaJurosInvestimentoAm = Math.pow(1 + cenario.taxa_juros_investimento_aa_pct / 100, 1 / 12) - 1;

  const veiculos: VeiculoSimulado[] = [];
  const aberturaAplicada = Math.max(0, cenario.custo_abertura_empresa);
  let caixaDisponivel = cenario.capital_disponivel - aberturaAplicada;
  // Rastreia apenas o capital REAL que saiu do bolso do proprietário (nunca infla quando novos carros são comprados com lucro reinvestido da própria empresa).
  let capitalInicialNaoEmpregado = Math.max(0, cenario.capital_disponivel - aberturaAplicada);
  let capitalInvestidoAcumulado = Math.min(aberturaAplicada, Math.max(0, cenario.capital_disponivel));
  let lucroAcumulado = 0;
  let lucroOperacionalFrotaAcumulado = 0;
  let jurosCaixaLiquidoAcumulado = 0;
  let lucroRetiradoAcumulado = 0;
  let amortizacaoExtraAcumulada = 0;
  let jurosInvestimentoAcumulado = 0;
  let irAcumulado = 0;
  const comprasPorMes = new Map<number, number>();
  const comprasAvistaPorMes = new Map<number, number>();
  const comprasFinanciadasPorMes = new Map<number, number>();
  const adesoesPorMes = new Map<number, number>();

  function comprarVeiculo(mes: number, modalidade: 'avista' | 'financiado') {
    const desembolso = modalidade === 'avista' ? desembolsoAvista : desembolsoFinanciado;
    const saldoDevedor = modalidade === 'avista' ? 0 : valorFinanciadoPorCarro;
    const parcela = modalidade === 'avista' ? 0 : parcelaFinanciado;
    veiculos.push({
      mesCompra: mes,
      modalidade,
      valorOriginal: custoTotalPorVeiculo,
      saldoDevedor,
      parcela,
      transferido: false,
    });
    caixaDisponivel -= desembolso;
    if (isAssinatura && entradaAdesao > 0) {
      caixaDisponivel += entradaAdesao;
      adesoesPorMes.set(mes, (adesoesPorMes.get(mes) ?? 0) + entradaAdesao);
    }
    const parcelaDoBolso = Math.min(desembolso, capitalInicialNaoEmpregado);
    capitalInicialNaoEmpregado -= parcelaDoBolso;
    capitalInvestidoAcumulado += parcelaDoBolso;
    comprasPorMes.set(mes, (comprasPorMes.get(mes) ?? 0) + 1);
    if (modalidade === 'avista') {
      comprasAvistaPorMes.set(mes, (comprasAvistaPorMes.get(mes) ?? 0) + 1);
    } else {
      comprasFinanciadasPorMes.set(mes, (comprasFinanciadasPorMes.get(mes) ?? 0) + 1);
    }
  }

  const modalidadeInicialPadrao: 'avista' | 'financiado' =
    cenario.forma_aquisicao === 'avista' || cenario.valor_financiado_por_veiculo <= 0 ? 'avista' : 'financiado';

  const capitalDisponivelParaAquisicaoInicial = caixaDisponivel;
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
  const filaInicialLimitada = filaInicial.slice(0, Math.max(0, cenario.objetivo_veiculos));
  const veiculosIniciaisDesejados = filaInicialLimitada.length;

  let capitalNecessarioBloqueio: number | null = null;
  let capitalFaltanteBloqueio = 0;
  for (const mod of filaInicialLimitada) {
    const desembLiquido = mod === 'avista' ? desembolsoLiquidoAvista : desembolsoLiquidoFinanciado;
    const custoMinimoItem = desembLiquido + cenario.reserva_de_seguranca;
    if (caixaDisponivel < custoMinimoItem) {
      capitalNecessarioBloqueio = custoMinimoItem;
      capitalFaltanteBloqueio = Math.max(0, custoMinimoItem - caixaDisponivel);
      break;
    }
    comprarVeiculo(0, mod);
  }
  const aquisicaoInicial: AquisicaoInicial = {
    veiculosDesejados: veiculosIniciaisDesejados,
    veiculosAdquiridos: veiculos.length,
    capitalDisponivel: capitalDisponivelParaAquisicaoInicial,
    capitalNecessario: capitalNecessarioBloqueio,
    capitalFaltante: capitalFaltanteBloqueio,
  };

  // Regra de compra dos próximos veículos (mês >= 1): modalidade + eventual gatilho de caixa (ex.: R$ 150.000)
  const modalidadeFutura: 'avista' | 'financiado' =
    opcoes.formaCompraFutura === 'financiado'
      ? 'financiado'
      : opcoes.formaCompraFutura === 'avista'
        ? 'avista'
        : opcoes.compraInicialMistaAtiva
          ? 'financiado'
          : modalidadeInicialPadrao;
  const desembolsoFuturo = modalidadeFutura === 'avista' ? desembolsoAvista : desembolsoFinanciado;
  const desembolsoLiquidoFuturo = modalidadeFutura === 'avista' ? desembolsoLiquidoAvista : desembolsoLiquidoFinanciado;
  const minimoSegurancaFuturo = desembolsoLiquidoFuturo + cenario.reserva_de_seguranca;
  const gatilhoAtivo = Boolean(opcoes.usarGatilhoCaixaNovaCompra && (opcoes.gatilhoCaixaNovaCompra ?? 0) > 0);
  const pisoParaComprarProximo = gatilhoAtivo
    ? Math.max(opcoes.gatilhoCaixaNovaCompra ?? 0, minimoSegurancaFuturo)
    : minimoSegurancaFuturo;

  const meses: MesSimulado[] = [];
  let objetivoAlcancadoNoMes: number | null = veiculos.length >= cenario.objetivo_veiculos ? 0 : null;

  for (let mes = 0; mes <= cenario.prazo_desejado_meses; mes++) {
    // Mês 0 é estritamente o marco inicial (abertura + compra inicial / capex).
    // A 1ª receita, 1ª parcela e despesas operacionais começam no Mês 1 — evitando o bug de
    // contar `prazo + 1` meses de faturamento e antecipar a 1ª parcela pro dia da compra.
    if (mes === 0) {
      const frota0 = veiculos.length;
      const frotaAvista0 = veiculos.filter((v) => v.modalidade === 'avista').length;
      const frotaFinanciada0 = frota0 - frotaAvista0;
      const valorTotalFrota0 = frota0 * custoTotalPorVeiculo;
      const saldoDevedorTotal0 = veiculos.reduce((acc, v) => acc + v.saldoDevedor, 0);
      const patrimonioLiquido0 = valorTotalFrota0 - saldoDevedorTotal0;
      const adesaoMes0 = adesoesPorMes.get(0) ?? 0;
      lucroOperacionalFrotaAcumulado = adesaoMes0;
      const zeroBreakdown: DespesaBreakdown = {
        parcelas: 0,
        seguro: 0,
        ipva: 0,
        rastreador: 0,
        lavagem: 0,
        manutencao: 0,
        licenciamento: 0,
        administrativo: 0,
      };
      meses.push({
        mes: 0,
        frota: frota0,
        frotaAvista: frotaAvista0,
        frotaFinanciada: frotaFinanciada0,
        caixaDisponivel,
        valorTotalFrota: valorTotalFrota0,
        saldoDevedorTotal: saldoDevedorTotal0,
        patrimonioLiquido: patrimonioLiquido0,
        capitalInvestidoAcumulado,
        receitaMensal: adesaoMes0,
        despesaMensal: 0,
        despesaBreakdown: zeroBreakdown,
        lucroMensal: 0,
        lucroAcumulado: 0,
        depreciacaoMensal: 0,
        lucroEconomicoMensal: 0,
        fluxoLivreMensal: caixaDisponivel - cenario.capital_disponivel,
        jurosInvestimentoMensal: 0,
        jurosInvestimentoAcumulado: 0,
        irMensal: 0,
        irAcumulado: 0,
        amortizacaoExtraMensal: 0,
        amortizacaoExtraAcumulada: 0,
        amortizacaoProgramadaMensal: 0,
        jurosFinanciamentoMensal: 0,
        comprasNoMes: comprasPorMes.get(0) ?? 0,
        comprasNoMesAvista: comprasAvistaPorMes.get(0) ?? 0,
        comprasNoMesFinanciada: comprasFinanciadasPorMes.get(0) ?? 0,
        valorDaEmpresa: caixaDisponivel + patrimonioLiquido0,
        roiAcumuladoPct: capitalInvestidoAcumulado > 0 ? (adesaoMes0 / capitalInvestidoAcumulado) * 100 : null,
        retornoMensalSobreCapitalPropioPct: capitalInvestidoAcumulado > 0 ? 0 : null,
        capitalRecuperadoAcumulado:
          capitalInvestidoAcumulado > 0 ? Math.min(Math.max(0, adesaoMes0), capitalInvestidoAcumulado) : null,
        capitalAindaAEmpatado:
          capitalInvestidoAcumulado > 0
            ? capitalInvestidoAcumulado - Math.min(Math.max(0, adesaoMes0), capitalInvestidoAcumulado)
            : null,
        percentualRecuperadoPct:
          capitalInvestidoAcumulado > 0
            ? (Math.min(Math.max(0, adesaoMes0), capitalInvestidoAcumulado) / capitalInvestidoAcumulado) * 100
            : null,
        despesaSemParcelaMensal: 0,
        amortizacaoTotalMensal: 0,
        patrimonioSobreCapitalInvestidoPct:
          capitalInvestidoAcumulado > 0 ? (patrimonioLiquido0 / capitalInvestidoAcumulado) * 100 : null,
        entradasAssinaturaMensal: adesaoMes0,
        veiculosTransferidosNoMes: 0,
        irOperacionalMensal: 0,
        jurosCaixaLiquidoMensal: 0,
        lucroOperacionalFrotaMensal: 0,
        lucroOperacionalFrotaAcumulado: adesaoMes0,
      });
      continue;
    }

    const veiculosAtivosNoMes = veiculos.filter((v) => !v.transferido);

    let parcelasDoMes = 0;
    let amortizacaoProgramadaDoMes = 0;
    let jurosFinanciamentoDoMes = 0;
    for (const v of veiculosAtivosNoMes) {
      if (v.saldoDevedor <= 0) continue;
      const juros = v.saldoDevedor * (cenario.taxa_juros_am_pct / 100);
      const amortizacaoDaParcela = Math.min(v.parcela - juros, v.saldoDevedor);
      const parcelaCobrada = Math.min(v.parcela, v.saldoDevedor + juros);
      v.saldoDevedor = Math.max(0, v.saldoDevedor - amortizacaoDaParcela);
      parcelasDoMes += parcelaCobrada;
      amortizacaoProgramadaDoMes += amortizacaoDaParcela;
      jurosFinanciamentoDoMes += parcelaCobrada - amortizacaoDaParcela;
    }

    const frota = veiculosAtivosNoMes.length;
    const frotaAvista = veiculosAtivosNoMes.filter((v) => v.modalidade === 'avista').length;
    const frotaFinanciada = frota - frotaAvista;
    const receitaAluguelMensal = frota * aluguelMensalPorVeiculo * ocupacao * (1 - inadimplencia);
    const despesaBreakdown: DespesaBreakdown = {
      parcelas: parcelasDoMes,
      seguro: frota * cenario.seguro_mensal_por_veiculo * fatorCustoDono,
      ipva: frota * ipvaMensalPorVeiculo * fatorCustoDono,
      rastreador: frota * cenario.rastreador_mensal_por_veiculo * fatorCustoDono,
      lavagem: frota * cenario.lavagem_mensal_por_veiculo * fatorCustoDono,
      manutencao: frota * cenario.manutencao_mensal_por_veiculo * fatorCustoDono,
      licenciamento: frota * licenciamentoMensalPorVeiculo * fatorCustoDono,
      administrativo: cenario.contador_mensal,
    };
    const despesaMensal = Object.values(despesaBreakdown).reduce((a, b) => a + b, 0);
    const despesaSemParcelaMensal = despesaMensal - despesaBreakdown.parcelas;
    const lucroOperacionalMensal = receitaAluguelMensal - despesaMensal;

    const caixaAntesDoMes = caixaDisponivel;

    const jurosInvestimentoMensal = caixaAntesDoMes > 0 ? caixaAntesDoMes * taxaJurosInvestimentoAm : 0;
    jurosInvestimentoAcumulado += jurosInvestimentoMensal;

    // Depreciação econômica real dos veículos que operaram neste mês (antes de eventual compra ou transferência ao fim do mês)
    let depreciacaoMensal = 0;
    for (const v of veiculosAtivosNoMes) {
      const mesesAntes = Math.max(0, mes - 1 - v.mesCompra);
      const valorInicioMes = v.valorOriginal * Math.pow(1 - depreciacaoAm, mesesAntes);
      depreciacaoMensal += valorInicioMes * depreciacaoAm;
    }

    // Tributação realista para locadora brasileira:
    // - 'faturamento' (Simples Anexo III sem ISS / Lucro Presumido sem ISS): incide sobre receita bruta + rendimento financeiro.
    // - 'lucro_real': deduz despesas operacionais + juros do financiamento + depreciação contábil (20%/ano),
    //   NUNCA deduzindo amortização do principal da dívida.
    let irMensal = 0;
    let irOperacionalMensal = 0;
    if (cenario.taxa_ir_pct > 0) {
      if (regimeTributario === 'faturamento') {
        irMensal = Math.max(0, receitaAluguelMensal + jurosInvestimentoMensal) * (cenario.taxa_ir_pct / 100);
        irOperacionalMensal = Math.max(0, receitaAluguelMensal) * (cenario.taxa_ir_pct / 100);
      } else {
        const depreciacaoContabilDoMes = frota * depreciacaoContabilMensalPorVeiculo;
        const baseLucroReal =
          receitaAluguelMensal + jurosInvestimentoMensal - despesaSemParcelaMensal - jurosFinanciamentoDoMes - depreciacaoContabilDoMes;
        irMensal = Math.max(0, baseLucroReal) * (cenario.taxa_ir_pct / 100);
        const baseOpLucroReal =
          receitaAluguelMensal - despesaSemParcelaMensal - jurosFinanciamentoDoMes - depreciacaoContabilDoMes;
        irOperacionalMensal = Math.max(0, baseOpLucroReal) * (cenario.taxa_ir_pct / 100);
      }
    }
    irAcumulado += irMensal;
    const irJurosCaixaMensal = Math.max(0, irMensal - irOperacionalMensal);
    const jurosCaixaLiquidoMensal = jurosInvestimentoMensal - irJurosCaixaMensal;
    jurosCaixaLiquidoAcumulado += jurosCaixaLiquidoMensal;

    const lucroAntesDeIR = lucroOperacionalMensal + jurosInvestimentoMensal;
    const lucroOperacionalPuro = lucroAntesDeIR - irMensal;
    const lucroOperacionalFrotaPuro = receitaAluguelMensal - despesaMensal - irOperacionalMensal;

    // Quando reinvestir_lucro = true, o resultado líquido operacional (pós-IR) entra no caixa.
    // Quando reinvestir_lucro = false, o lucro positivo líquido (pós-IR) é distribuído ao dono (sem sangrar o caixa com IR);
    // prejuízo líquido (lucroOperacionalPuro < 0) SEMPRE sai do caixa da empresa.
    if (cenario.reinvestir_lucro) {
      caixaDisponivel += lucroOperacionalPuro;
    } else if (lucroOperacionalPuro < 0) {
      caixaDisponivel += lucroOperacionalPuro;
    }

    while (
      veiculos.filter((v) => !v.transferido).length < cenario.objetivo_veiculos &&
      custoTotalPorVeiculo > 0 &&
      desembolsoFuturo > 0 &&
      caixaDisponivel >= pisoParaComprarProximo
    ) {
      comprarVeiculo(mes, modalidadeFutura);
    }

    // Transferência de contratos de assinatura que fecham o prazo neste mês (após operarem o último mês).
    const vencendoNesteMes = isAssinatura
      ? veiculosAtivosNoMes.filter((v) => mes - v.mesCompra === prazoAssinaturaMeses)
      : [];
    let valorFinalRecebidoNoMes = 0;
    let quitacaoTransferenciaNoMes = 0;
    for (const v of vencendoNesteMes) {
      if (valorFinalPorCarro > 0) {
        valorFinalRecebidoNoMes += valorFinalPorCarro;
        caixaDisponivel += valorFinalPorCarro;
      }
      if (v.saldoDevedor > 0) {
        const quitacao = v.saldoDevedor;
        v.saldoDevedor = 0;
        caixaDisponivel -= quitacao;
        quitacaoTransferenciaNoMes += quitacao;
      }
      v.transferido = true;
    }

    const entradasAssinaturaMensal = (adesoesPorMes.get(mes) ?? 0) + valorFinalRecebidoNoMes;
    const receitaMensal = receitaAluguelMensal + entradasAssinaturaMensal;
    const lucroMensal = lucroOperacionalPuro + entradasAssinaturaMensal;
    const lucroOperacionalFrotaMensal = lucroOperacionalFrotaPuro + entradasAssinaturaMensal;
    const lucroEconomicoMensal =
      receitaAluguelMensal +
      entradasAssinaturaMensal -
      despesaSemParcelaMensal -
      jurosFinanciamentoDoMes -
      depreciacaoMensal -
      irOperacionalMensal;
    lucroAcumulado += lucroMensal;
    lucroOperacionalFrotaAcumulado += lucroOperacionalFrotaMensal;

    // Amortização extraordinária SEMPRE respeita o piso da reserva de segurança.
    // Na estratégia 'sobra_do_mes', usa o lucro REAL da operação da frota (sem juros do caixa parado).
    let amortizacaoExtraOperacional = 0;
    if (cenario.amortizacao_estrategia === 'sobra_do_mes' && !cenario.reinvestir_lucro) {
      const sobraPositiva = Math.max(0, lucroOperacionalFrotaPuro);
      if (sobraPositiva > 0) {
        amortizacaoExtraOperacional = aplicarAmortizacaoExtra(veiculos, sobraPositiva);
      }
      if (lucroOperacionalPuro > 0) {
        lucroRetiradoAcumulado += Math.max(0, lucroOperacionalPuro - amortizacaoExtraOperacional);
      }
    } else {
      if (!cenario.reinvestir_lucro && lucroOperacionalPuro > 0) {
        lucroRetiradoAcumulado += lucroOperacionalPuro;
      }
      const caixaAcimaReserva = Math.max(0, caixaDisponivel - cenario.reserva_de_seguranca);
      if (caixaAcimaReserva > 0) {
        let valorAlvo = calcularValorAmortizacaoExtra(cenario, mes, lucroOperacionalFrotaMensal);
        if (valorAlvo === Infinity) {
          valorAlvo = veiculos.filter((v) => !v.transferido).length >= cenario.objetivo_veiculos ? caixaAcimaReserva : 0;
        }
        if (valorAlvo > 0) {
          amortizacaoExtraOperacional = aplicarAmortizacaoExtra(veiculos, Math.min(valorAlvo, caixaAcimaReserva));
          caixaDisponivel -= amortizacaoExtraOperacional;
          if (Math.abs(caixaDisponivel - cenario.reserva_de_seguranca) < 1e-6) {
            caixaDisponivel = cenario.reserva_de_seguranca;
          }
        }
      }
    }
    const amortizacaoExtraMensal = amortizacaoExtraOperacional + quitacaoTransferenciaNoMes;
    amortizacaoExtraAcumulada += amortizacaoExtraMensal;

    const fluxoLivreMensal = caixaDisponivel - caixaAntesDoMes;

    let valorTotalFrota = 0;
    let saldoDevedorTotal = 0;
    for (const v of veiculos) {
      if (v.transferido) continue;
      const mesesDesdeCompra = mes - v.mesCompra;
      valorTotalFrota += v.valorOriginal * Math.pow(1 - depreciacaoAm, mesesDesdeCompra);
      saldoDevedorTotal += v.saldoDevedor;
    }
    const patrimonioLiquido = valorTotalFrota - saldoDevedorTotal;
    // ROI, retorno mensal e recuperação de capital medem ESTRITAMENTE a operação dos carros (sem juros do caixa parado).
    const roiAcumuladoPct = capitalInvestidoAcumulado > 0 ? (lucroOperacionalFrotaAcumulado / capitalInvestidoAcumulado) * 100 : null;
    const retornoMensalSobreCapitalPropioPct =
      capitalInvestidoAcumulado > 0 ? (lucroOperacionalFrotaMensal / capitalInvestidoAcumulado) * 100 : null;
    const capitalRecuperadoAcumulado =
      capitalInvestidoAcumulado > 0 ? Math.min(Math.max(0, lucroOperacionalFrotaAcumulado), capitalInvestidoAcumulado) : null;
    const capitalAindaAEmpatado = capitalRecuperadoAcumulado === null ? null : capitalInvestidoAcumulado - capitalRecuperadoAcumulado;
    const percentualRecuperadoPct = capitalRecuperadoAcumulado === null ? null : (capitalRecuperadoAcumulado / capitalInvestidoAcumulado) * 100;
    const amortizacaoTotalMensal = amortizacaoProgramadaDoMes + amortizacaoExtraMensal;
    const patrimonioSobreCapitalInvestidoPct = capitalInvestidoAcumulado > 0 ? (patrimonioLiquido / capitalInvestidoAcumulado) * 100 : null;

    meses.push({
      mes,
      frota,
      frotaAvista,
      frotaFinanciada,
      caixaDisponivel,
      valorTotalFrota,
      saldoDevedorTotal,
      patrimonioLiquido,
      capitalInvestidoAcumulado,
      receitaMensal,
      despesaMensal,
      despesaBreakdown,
      lucroMensal,
      lucroAcumulado,
      depreciacaoMensal,
      lucroEconomicoMensal,
      fluxoLivreMensal,
      jurosInvestimentoMensal,
      jurosInvestimentoAcumulado,
      irMensal,
      irAcumulado,
      amortizacaoExtraMensal,
      amortizacaoExtraAcumulada,
      amortizacaoProgramadaMensal: amortizacaoProgramadaDoMes,
      jurosFinanciamentoMensal: jurosFinanciamentoDoMes,
      comprasNoMes: comprasPorMes.get(mes) ?? 0,
      comprasNoMesAvista: comprasAvistaPorMes.get(mes) ?? 0,
      comprasNoMesFinanciada: comprasFinanciadasPorMes.get(mes) ?? 0,
      valorDaEmpresa: caixaDisponivel + patrimonioLiquido,
      roiAcumuladoPct,
      retornoMensalSobreCapitalPropioPct,
      capitalRecuperadoAcumulado,
      capitalAindaAEmpatado,
      percentualRecuperadoPct,
      despesaSemParcelaMensal,
      amortizacaoTotalMensal,
      patrimonioSobreCapitalInvestidoPct,
      entradasAssinaturaMensal,
      veiculosTransferidosNoMes: vencendoNesteMes.length,
      irOperacionalMensal,
      jurosCaixaLiquidoMensal,
      lucroOperacionalFrotaMensal,
      lucroOperacionalFrotaAcumulado,
    });

    if (objetivoAlcancadoNoMes === null && frota >= cenario.objetivo_veiculos) {
      objetivoAlcancadoNoMes = mes;
    }
  }

  // Payback real da operação da frota (sem juros do caixa parado).
  let payback: PaybackResultado;
  if (capitalInvestidoAcumulado <= 0) {
    payback = { estado: 'sem_capital' };
  } else {
    const mesRecuperado = meses.find(
      (m) => m.mes > 0 && m.capitalInvestidoAcumulado > 0 && m.lucroOperacionalFrotaAcumulado >= m.capitalInvestidoAcumulado
    );
    payback = mesRecuperado ? { estado: 'recuperado', mes: mesRecuperado.mes } : { estado: 'nao_recuperado' };
  }

  const ultimo = meses[meses.length - 1];
  const horizonteMeses = cenario.prazo_desejado_meses;
  const anosHorizonte = horizonteMeses / 12;
  const capitalInicialTotal = Math.max(0, cenario.capital_disponivel);
  const capitalProprioEmpregado = capitalInvestidoAcumulado;
  const patrimonioFinalTotal = (ultimo?.valorDaEmpresa ?? 0) + lucroRetiradoAcumulado;
  const ganhoPatrimonialTotal = patrimonioFinalTotal - capitalInicialTotal;

  // Rentabilidade ESTRITAMENTE da operação dos carros (exclui 100% dos juros do caixa ocioso)
  // calculada sobre o capital próprio efetivamente aportado nos carros (`capitalProprioEmpregado`).
  const ganhoLiquidoOperacaoFrota = ganhoPatrimonialTotal - jurosCaixaLiquidoAcumulado;
  const patrimonioFinalOperacaoFrota = capitalProprioEmpregado + ganhoLiquidoOperacaoFrota;

  const temAporteEmCarros = veiculos.length > 0 && capitalProprioEmpregado > 0;
  let rentabilidadeAnualCompostaPct: number | null = null;
  let rentabilidadeAnualSimplesPct: number | null = null;
  if (temAporteEmCarros && anosHorizonte > 0) {
    rentabilidadeAnualSimplesPct = ((ganhoLiquidoOperacaoFrota / capitalProprioEmpregado) / anosHorizonte) * 100;
    if (patrimonioFinalOperacaoFrota <= 0) {
      rentabilidadeAnualCompostaPct = -100;
    } else {
      rentabilidadeAnualCompostaPct =
        (Math.pow(patrimonioFinalOperacaoFrota / capitalProprioEmpregado, 1 / anosHorizonte) - 1) * 100;
    }
  }
  const mes1 = meses[1];
  const retornoAnualizadoMes1Pct =
    temAporteEmCarros && mes1 && mes1.retornoMensalSobreCapitalPropioPct !== null
      ? mes1.retornoMensalSobreCapitalPropioPct * 12
      : null;
  const cdiReferenciaAaPct = Math.max(0, cenario.taxa_juros_investimento_aa_pct);
  const patrimonioFinalCdi =
    temAporteEmCarros && anosHorizonte > 0
      ? capitalProprioEmpregado * Math.pow(1 + cdiReferenciaAaPct / 100, anosHorizonte)
      : temAporteEmCarros
        ? capitalProprioEmpregado
        : 0;
  const ganhoCdiSobreAporte = temAporteEmCarros ? patrimonioFinalCdi - capitalProprioEmpregado : 0;
  const diferencaVsCdi = temAporteEmCarros ? ganhoLiquidoOperacaoFrota - ganhoCdiSobreAporte : 0;
  const pctDoCdi =
    cdiReferenciaAaPct > 0 && rentabilidadeAnualCompostaPct !== null
      ? (rentabilidadeAnualCompostaPct / cdiReferenciaAaPct) * 100
      : null;

  const rentabilidade: RentabilidadeHorizonte = {
    capitalInicialTotal,
    capitalProprioEmpregado,
    patrimonioFinalTotal,
    ganhoPatrimonialTotal,
    jurosCaixaLiquidoTotal: jurosCaixaLiquidoAcumulado,
    ganhoLiquidoOperacaoFrota,
    patrimonioFinalOperacaoFrota,
    ganhoCdiSobreAporte,
    horizonteMeses,
    rentabilidadeAnualCompostaPct,
    rentabilidadeAnualSimplesPct,
    retornoAnualizadoMes1Pct,
    cdiReferenciaAaPct,
    patrimonioFinalCdi,
    diferencaVsCdi,
    pctDoCdi,
    veiculosTransferidosTotal: veiculos.filter((v) => v.transferido).length,
    entradasExtrasAssinaturaTotal: meses.reduce((acc, m) => acc + m.entradasAssinaturaMensal, 0),
  };

  return {
    meses,
    objetivoAlcancadoNoMes,
    frotaFinal: veiculos.filter((v) => !v.transferido).length,
    aquisicaoInicial,
    payback,
    rentabilidade,
  };
}
