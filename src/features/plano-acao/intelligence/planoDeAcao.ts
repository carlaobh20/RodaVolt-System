import { gerarTabelaAmortizacao } from '@/shared/lib/amortizacao';
import {
  SEMANAS_POR_MES,
  type OpcoesAvancadasSimulacao,
} from '@/features/estrategia/intelligence/simulacaoEmpresarial';
import type { CenarioSimulacaoInput } from '@/features/estrategia/types';

export type RegraCompraFutura = 'tempo_fixo' | 'gatilho_caixa' | 'automatico';
export type ModoInicioFrota = 'avista' | 'financiado' | 'misto';
export type HorizontePlanoMeses = 12 | 24 | 36 | 48;

export type AjusteRealManualMes = {
  receitaManual?: number | null;
  despesaManual?: number | null;
  caixaManual?: number | null;
  frotaManual?: number | null;
  nota?: string;
};

export type PlanoDeAcaoConfig = {
  nome: string;
  mesInicio: string; // 'YYYY-MM'
  horizonteMeses: HorizontePlanoMeses;
  capitalInicial: number;
  reservaMinima: number;

  modoInicio: ModoInicioFrota;
  veiculosIniciais: number;
  veiculosIniciaisAvista: number;
  veiculosIniciaisFinanciados: number;

  precoVeiculo: number;
  valorEntrada: number;
  taxaJurosAmPct: number;
  prazoFinanciamentoMeses: number;
  custoAtivacaoPorVeiculo: number;
  custoAberturaEmpresa: number;

  regraCompraFutura: RegraCompraFutura;
  intervaloMesesCompra: number;
  gatilhoCaixaNovaCompra: number;
  formaCompraFutura: 'avista' | 'financiado';
  metaVeiculos: number;

  aluguelSemanal: number;
  ocupacaoPct: number;
  inadimplenciaPct: number;
  seguroMensal: number;
  ipvaAnual: number;
  licenciamentoAnual: number;
  rastreadorMensal: number;
  manutencaoMensal: number;
  lavagemMensal: number;
  contadorMensal: number;
  taxaIrPct: number;
  depreciacaoAmPct: number;

  ajustesManuais: Record<string, AjusteRealManualMes>;
  atualizadoEm: string;
};

export type MesPrevistoPlano = {
  mes: number; // 0 = início, 1..horizonte
  mesCalendario: string; // 'Início' para m=0, 'YYYY-MM' para m>=1
  rotuloCurto: string; // 'Início' ou 'Dez/26'
  frotaAtiva: number;
  comprasNoMes: number;
  formaCompraNoMes: 'avista' | 'financiado' | 'misto' | null;
  desembolsoCompraNoMes: number;
  receitaPrevista: number;
  custosOperacionaisPrevistos: number;
  parcelasBancoPrevistas: number;
  despesaTotalPrevista: number;
  resultadoPrevisto: number;
  caixaPrevisto: number;
  valorFrotaPrevisto: number;
  saldoDevedorPrevisto: number;
  patrimonioPrevisto: number;
  caixaAbaixoReserva: boolean;
};

export type MarcoCompraPlano = {
  mes: number;
  mesCalendario: string;
  rotuloCurto: string;
  quantidadeComprada: number;
  frotaAposCompra: number;
  forma: 'avista' | 'financiado' | 'misto';
  desembolsoEstimado: number;
  motivo: string;
};

export type PagamentoRealResumo = {
  status: string;
  data_prevista: string;
  data_pagamento: string | null;
  valor: number;
  tipo: 'receita' | 'despesa';
};

export type ContaRealResumo = {
  ativa: boolean;
  saldo_inicial: number;
};

export type VeiculoRealResumo = {
  status: string;
  criado_em: string;
};

export type DadosReaisOperacao = {
  pagamentos: PagamentoRealResumo[];
  contas: ContaRealResumo[];
  veiculos: VeiculoRealResumo[];
};

export type StatusMesComparativo = 'acima' | 'no_trilho' | 'abaixo' | 'sem_lancamentos' | 'futuro';
export type OrigemDadoRealMes = 'financeiro' | 'manual' | 'misto' | 'sem_dados' | 'futuro';

export type MesComparativoPlano = MesPrevistoPlano & {
  ehPassadoOuAtual: boolean;
  ehMesAtual: boolean;
  receitaReal: number | null;
  despesaReal: number | null;
  resultadoReal: number | null;
  caixaReal: number | null;
  frotaReal: number | null;
  desvioReceita: number | null;
  desvioResultado: number | null;
  desvioCaixa: number | null;
  aderenciaReceitaPct: number | null;
  statusMes: StatusMesComparativo;
  origemReal: OrigemDadoRealMes;
  notaManual: string;
};

export type SaudePlanoAcao = 'no_trilho' | 'atencao' | 'fora' | 'aguardando_dados';

export type ResultadoPlanoDeAcao = {
  meses: MesComparativoPlano[];
  marcosCompra: MarcoCompraPlano[];
  mesAtualIdx: number; // 1..horizonte
  mesHojeYm: string;
  temDadosReaisNoPeriodo: boolean;
  caixaRealAtualContas: number;
  frotaRealHoje: number;
  mesAtualComparativo: MesComparativoPlano;
  resumoAteHoje: {
    receitaPrevistaAcum: number;
    receitaRealAcum: number;
    desvioReceitaAcum: number;
    aderenciaReceitaPct: number | null;
    resultadoPrevistoAcum: number;
    resultadoRealAcum: number;
    desvioResultadoAcum: number;
    caixaPrevistoAtual: number;
    caixaRealAtual: number;
    desvioCaixaAtual: number;
    frotaPrevistaAtual: number;
    frotaRealAtual: number;
    desvioFrotaAtual: number;
  };
  resumoFinalPrevisto: {
    frotaFinal: number;
    caixaFinal: number;
    patrimonioFinal: number;
    mesAtingiuMeta: number | null;
    menorCaixaPrevisto: number;
    exigeAporteExtra: number;
  };
  saudePlano: SaudePlanoAcao;
  tituloSaude: string;
  descricaoSaude: string;
  proximoMarcoCompra: MarcoCompraPlano | null;
};

const MESES_PT = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];

export function obterMesAtualYm(ref = new Date()): string {
  const ano = ref.getFullYear();
  const mes = String(ref.getMonth() + 1).padStart(2, '0');
  return `${ano}-${mes}`;
}

export function adicionarMesesYm(ym: string, deltaMeses: number): string {
  const [anoStr, mesStr] = ym.split('-');
  const ano = Number(anoStr) || new Date().getFullYear();
  const mes = (Number(mesStr) || 1) - 1;
  const d = new Date(ano, mes + deltaMeses, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

export function formatarYmCurto(ym: string): string {
  if (!ym || !ym.includes('-')) return ym || '—';
  const [anoStr, mesStr] = ym.split('-');
  const idx = Math.max(0, Math.min(11, (Number(mesStr) || 1) - 1));
  return `${MESES_PT[idx]}/${anoStr.slice(-2)}`;
}

export function diferencaMesesYm(inicioYm: string, alvoYm: string): number {
  const [a1, m1] = inicioYm.split('-').map(Number);
  const [a2, m2] = alvoYm.split('-').map(Number);
  if (!Number.isFinite(a1) || !Number.isFinite(m1) || !Number.isFinite(a2) || !Number.isFinite(m2)) return 0;
  return (a2 - a1) * 12 + (m2 - m1);
}

export const PLANO_ACAO_PADRAO: PlanoDeAcaoConfig = {
  nome: 'Plano Oficial RodaVolt — Escala Maringá',
  mesInicio: obterMesAtualYm(),
  horizonteMeses: 36,
  capitalInicial: 65000,
  reservaMinima: 10000,

  modoInicio: 'financiado',
  veiculosIniciais: 1,
  veiculosIniciaisAvista: 1,
  veiculosIniciaisFinanciados: 2,

  precoVeiculo: 150000,
  valorEntrada: 45000,
  taxaJurosAmPct: 1.65,
  prazoFinanciamentoMeses: 48,
  custoAtivacaoPorVeiculo: 3000,
  custoAberturaEmpresa: 1500,

  regraCompraFutura: 'tempo_fixo',
  intervaloMesesCompra: 6,
  gatilhoCaixaNovaCompra: 150000,
  formaCompraFutura: 'financiado',
  metaVeiculos: 6,

  aluguelSemanal: 1400,
  ocupacaoPct: 90,
  inadimplenciaPct: 4,
  seguroMensal: 640,
  ipvaAnual: 1450,
  licenciamentoAnual: 95,
  rastreadorMensal: 79,
  manutencaoMensal: 450,
  lavagemMensal: 100,
  contadorMensal: 400,
  taxaIrPct: 4,
  depreciacaoAmPct: 1.2,

  ajustesManuais: {},
  atualizadoEm: new Date().toISOString(),
};

export type PresetPlanoAcao = {
  id: string;
  nome: string;
  subtitulo: string;
  patch: Partial<PlanoDeAcaoConfig>;
};

export const PRESETS_PLANO_ACAO: PresetPlanoAcao[] = [
  {
    id: 'b03x-cada-6m',
    nome: '1 B03X Financiado · +1 a cada 6m',
    subtitulo: 'R$ 65k inicial · 1 financiado + 1 novo a cada 6 meses até 6 carros',
    patch: {
      nome: 'Plano B03X — 1 novo carro a cada 6 meses',
      capitalInicial: 65000,
      modoInicio: 'financiado',
      veiculosIniciais: 1,
      precoVeiculo: 150000,
      valorEntrada: 45000,
      taxaJurosAmPct: 1.65,
      prazoFinanciamentoMeses: 48,
      regraCompraFutura: 'tempo_fixo',
      intervaloMesesCompra: 6,
      formaCompraFutura: 'financiado',
      metaVeiculos: 6,
      horizonteMeses: 36,
    },
  },
  {
    id: 'aion-mais-financiado',
    nome: '1 À Vista + 1 Financiado · Gatilho R$ 80k',
    subtitulo: 'Começa com 2 carros (1 quitado + 1 financ.) · compra ao bater R$ 80k',
    patch: {
      nome: 'Plano AION + B03X — Gatilho de Caixa R$ 80k',
      capitalInicial: 205000,
      modoInicio: 'misto',
      veiculosIniciaisAvista: 1,
      veiculosIniciaisFinanciados: 1,
      precoVeiculo: 140000,
      valorEntrada: 42000,
      taxaJurosAmPct: 1.65,
      prazoFinanciamentoMeses: 48,
      regraCompraFutura: 'gatilho_caixa',
      gatilhoCaixaNovaCompra: 80000,
      formaCompraFutura: 'financiado',
      metaVeiculos: 8,
      horizonteMeses: 36,
    },
  },
  {
    id: 'misto-1av-2fin-150k',
    nome: 'Misto 1 À Vista + 2 Financ. · Gatilho R$ 150k',
    subtitulo: 'R$ 265k inicial · 3 carros no Dia 1 · +1 financiado quando caixa = R$ 150k',
    patch: {
      nome: 'Plano Misto 1+2 — Gatilho R$ 150k',
      capitalInicial: 265000,
      modoInicio: 'misto',
      veiculosIniciaisAvista: 1,
      veiculosIniciaisFinanciados: 2,
      precoVeiculo: 150000,
      valorEntrada: 45000,
      taxaJurosAmPct: 1.65,
      prazoFinanciamentoMeses: 48,
      regraCompraFutura: 'gatilho_caixa',
      gatilhoCaixaNovaCompra: 150000,
      formaCompraFutura: 'financiado',
      metaVeiculos: 10,
      horizonteMeses: 36,
    },
  },
  {
    id: 'conservador-avista',
    nome: 'Conservador À Vista · +1 a cada 12m',
    subtitulo: 'Sem dívida bancária · 1 carro à vista + 1 novo financ./à vista por ano',
    patch: {
      nome: 'Plano Conservador — 1 carro por ano',
      capitalInicial: 155000,
      modoInicio: 'avista',
      veiculosIniciais: 1,
      precoVeiculo: 140000,
      valorEntrada: 140000,
      taxaJurosAmPct: 1.65,
      prazoFinanciamentoMeses: 36,
      regraCompraFutura: 'tempo_fixo',
      intervaloMesesCompra: 12,
      formaCompraFutura: 'avista',
      metaVeiculos: 4,
      horizonteMeses: 36,
    },
  },
];

type TabelaAmortizacao = ReturnType<typeof gerarTabelaAmortizacao>;

type CoorteVeiculo = {
  mesCompra: number;
  precoOriginal: number;
  tabela: TabelaAmortizacao;
};

function clamp(v: number, min: number, max: number): number {
  if (!Number.isFinite(v)) return min;
  return Math.min(max, Math.max(min, v));
}

function round2(v: number): number {
  return Math.round(v * 100) / 100;
}

export function gerarProjecaoPlanoDeAcao(config: PlanoDeAcaoConfig): {
  mesesPrevistos: MesPrevistoPlano[];
  marcosCompra: MarcoCompraPlano[];
  resumoFinalPrevisto: ResultadoPlanoDeAcao['resumoFinalPrevisto'];
} {
  const horizonte = config.horizonteMeses;
  const preco = Math.max(0, config.precoVeiculo || 0);
  const entradaPadrao = clamp(config.valorEntrada || 0, 0, preco);
  const valorFinPadrao = Math.max(0, preco - entradaPadrao);
  const prazoFin = Math.max(1, Math.round(config.prazoFinanciamentoMeses || 48));
  const taxaFin = Math.max(0, config.taxaJurosAmPct || 0);
  const ativacao = Math.max(0, config.custoAtivacaoPorVeiculo || 0);
  const abertura = Math.max(0, config.custoAberturaEmpresa || 0);
  const reserva = Math.max(0, config.reservaMinima || 0);
  const meta = Math.max(1, Math.round(config.metaVeiculos || 1));

  const tabelaModelo = valorFinPadrao > 0 ? gerarTabelaAmortizacao(valorFinPadrao, taxaFin, prazoFin, 'price') : [];

  const coortes: CoorteVeiculo[] = [];
  const marcosCompra: MarcoCompraPlano[] = [];

  let qtdAvista0 = 0;
  let qtdFin0 = 0;
  if (config.modoInicio === 'misto') {
    qtdAvista0 = Math.max(0, Math.round(config.veiculosIniciaisAvista || 0));
    qtdFin0 = Math.max(0, Math.round(config.veiculosIniciaisFinanciados || 0));
  } else if (config.modoInicio === 'avista') {
    qtdAvista0 = Math.max(0, Math.round(config.veiculosIniciais || 0));
  } else {
    qtdFin0 = Math.max(0, Math.round(config.veiculosIniciais || 0));
  }

  for (let i = 0; i < qtdAvista0; i++) {
    coortes.push({ mesCompra: 0, precoOriginal: preco, tabela: [] });
  }
  for (let i = 0; i < qtdFin0; i++) {
    coortes.push({ mesCompra: 0, precoOriginal: preco, tabela: tabelaModelo });
  }

  const totalIniciais = qtdAvista0 + qtdFin0;
  const desembolsoM0 =
    qtdAvista0 * (preco + ativacao) + qtdFin0 * (entradaPadrao + ativacao) + abertura;
  let caixa = (config.capitalInicial || 0) - desembolsoM0;

  if (totalIniciais > 0) {
    const formaM0: 'avista' | 'financiado' | 'misto' =
      qtdAvista0 > 0 && qtdFin0 > 0 ? 'misto' : qtdAvista0 > 0 ? 'avista' : 'financiado';
    marcosCompra.push({
      mes: 0,
      mesCalendario: config.mesInicio,
      rotuloCurto: `Início (${formatarYmCurto(config.mesInicio)})`,
      quantidadeComprada: totalIniciais,
      frotaAposCompra: totalIniciais,
      forma: formaM0,
      desembolsoEstimado: round2(desembolsoM0),
      motivo:
        formaM0 === 'misto'
          ? `Frota inicial mista (${qtdAvista0} à vista + ${qtdFin0} financ.)`
          : `Frota inicial (${totalIniciais} ${formaM0 === 'avista' ? 'à vista' : 'financiado'})`,
    });
  }

  const taxaDepMes = clamp(config.depreciacaoAmPct || 0, 0, 10) / 100;
  const ocupacao = clamp(config.ocupacaoPct || 0, 0, 100) / 100;
  const inadimplencia = clamp(config.inadimplenciaPct || 0, 0, 100) / 100;
  const receitaUnitariaMes = Math.max(0, config.aluguelSemanal || 0) * SEMANAS_POR_MES * ocupacao * (1 - inadimplencia);
  const custoUnitarioMes =
    Math.max(0, config.seguroMensal || 0) +
    Math.max(0, config.ipvaAnual || 0) / 12 +
    Math.max(0, config.licenciamentoAnual || 0) / 12 +
    Math.max(0, config.rastreadorMensal || 0) +
    Math.max(0, config.manutencaoMensal || 0) +
    Math.max(0, config.lavagemMensal || 0);
  const contador = Math.max(0, config.contadorMensal || 0);
  const taxaIr = clamp(config.taxaIrPct || 0, 0, 40) / 100;

  const valorFrotaM0 = coortes.length * preco;
  const saldoDevedorM0 = qtdFin0 * valorFinPadrao;

  const mesesPrevistos: MesPrevistoPlano[] = [
    {
      mes: 0,
      mesCalendario: 'Início',
      rotuloCurto: 'Início',
      frotaAtiva: coortes.length,
      comprasNoMes: totalIniciais,
      formaCompraNoMes:
        totalIniciais === 0 ? null : qtdAvista0 > 0 && qtdFin0 > 0 ? 'misto' : qtdAvista0 > 0 ? 'avista' : 'financiado',
      desembolsoCompraNoMes: round2(desembolsoM0),
      receitaPrevista: 0,
      custosOperacionaisPrevistos: 0,
      parcelasBancoPrevistas: 0,
      despesaTotalPrevista: 0,
      resultadoPrevisto: 0,
      caixaPrevisto: round2(caixa),
      valorFrotaPrevisto: round2(valorFrotaM0),
      saldoDevedorPrevisto: round2(saldoDevedorM0),
      patrimonioPrevisto: round2(caixa + valorFrotaM0 - saldoDevedorM0),
      caixaAbaixoReserva: caixa < reserva,
    },
  ];

  const custoNovaCompra =
    config.formaCompraFutura === 'avista' ? preco + ativacao : entradaPadrao + ativacao;
  const intervalo = Math.max(1, Math.round(config.intervaloMesesCompra || 6));
  const gatilhoCaixa = Math.max(0, config.gatilhoCaixaNovaCompra || 0);

  let mesAtingiuMeta: number | null = coortes.length >= meta ? 0 : null;
  let menorCaixaPrevisto = caixa;

  for (let m = 1; m <= horizonte; m++) {
    const frotaOperando = coortes.length;
    const receitaPrevista = frotaOperando * receitaUnitariaMes;
    const imposto = receitaPrevista * taxaIr;
    const custosOperacionaisPrevistos = frotaOperando * custoUnitarioMes + contador + imposto;

    let parcelasBancoPrevistas = 0;
    for (const c of coortes) {
      const idadeParcela = m - c.mesCompra;
      if (idadeParcela >= 1 && idadeParcela <= c.tabela.length) {
        parcelasBancoPrevistas += c.tabela[idadeParcela - 1].parcela;
      }
    }

    const despesaTotalPrevista = custosOperacionaisPrevistos + parcelasBancoPrevistas;
    const resultadoPrevisto = receitaPrevista - despesaTotalPrevista;
    caixa += resultadoPrevisto;

    // Verifica regra de compra de novo carro neste mês
    let comprasNoMes = 0;
    let formaCompraNoMes: 'avista' | 'financiado' | null = null;
    let desembolsoCompraNoMes = 0;

    if (coortes.length < meta) {
      let deveComprar = false;
      let motivoCompra = '';

      if (config.regraCompraFutura === 'tempo_fixo') {
        if (m % intervalo === 0) {
          deveComprar = true;
          motivoCompra = `Compra periódica (a cada ${intervalo} meses)`;
        }
      } else if (config.regraCompraFutura === 'gatilho_caixa') {
        if (caixa >= gatilhoCaixa && caixa - custoNovaCompra >= reserva) {
          deveComprar = true;
          motivoCompra = `Caixa atingiu gatilho de R$ ${Math.round(gatilhoCaixa).toLocaleString('pt-BR')}`;
        }
      } else if (caixa - custoNovaCompra >= reserva) {
        deveComprar = true;
        motivoCompra = 'Caixa livre cobriu entrada + reserva mínima';
      }

      if (deveComprar) {
        comprasNoMes = 1;
        formaCompraNoMes = config.formaCompraFutura;
        desembolsoCompraNoMes = custoNovaCompra;
        caixa -= custoNovaCompra;
        coortes.push({
          mesCompra: m,
          precoOriginal: preco,
          tabela: config.formaCompraFutura === 'financiado' ? tabelaModelo : [],
        });

        const ymCompra = adicionarMesesYm(config.mesInicio, m - 1);
        marcosCompra.push({
          mes: m,
          mesCalendario: ymCompra,
          rotuloCurto: formatarYmCurto(ymCompra),
          quantidadeComprada: 1,
          frotaAposCompra: coortes.length,
          forma: config.formaCompraFutura,
          desembolsoEstimado: round2(custoNovaCompra),
          motivo: motivoCompra,
        });

        if (mesAtingiuMeta === null && coortes.length >= meta) {
          mesAtingiuMeta = m;
        }
      }
    }

    let valorFrota = 0;
    let saldoDevedor = 0;
    for (const c of coortes) {
      const idadeMeses = Math.max(0, m - c.mesCompra);
      valorFrota += c.precoOriginal * Math.pow(1 - taxaDepMes, idadeMeses);
      if (c.tabela.length > 0) {
        if (idadeMeses === 0) {
          saldoDevedor += valorFinPadrao;
        } else if (idadeMeses < c.tabela.length) {
          saldoDevedor += c.tabela[idadeMeses - 1].saldoDevedor;
        }
      }
    }

    if (caixa < menorCaixaPrevisto) {
      menorCaixaPrevisto = caixa;
    }

    const ym = adicionarMesesYm(config.mesInicio, m - 1);
    mesesPrevistos.push({
      mes: m,
      mesCalendario: ym,
      rotuloCurto: formatarYmCurto(ym),
      frotaAtiva: coortes.length,
      comprasNoMes,
      formaCompraNoMes,
      desembolsoCompraNoMes: round2(desembolsoCompraNoMes),
      receitaPrevista: round2(receitaPrevista),
      custosOperacionaisPrevistos: round2(custosOperacionaisPrevistos),
      parcelasBancoPrevistas: round2(parcelasBancoPrevistas),
      despesaTotalPrevista: round2(despesaTotalPrevista),
      resultadoPrevisto: round2(resultadoPrevisto),
      caixaPrevisto: round2(caixa),
      valorFrotaPrevisto: round2(valorFrota),
      saldoDevedorPrevisto: round2(saldoDevedor),
      patrimonioPrevisto: round2(caixa + valorFrota - saldoDevedor),
      caixaAbaixoReserva: caixa < reserva,
    });
  }

  const ultimo = mesesPrevistos[mesesPrevistos.length - 1];
  return {
    mesesPrevistos,
    marcosCompra,
    resumoFinalPrevisto: {
      frotaFinal: ultimo.frotaAtiva,
      caixaFinal: ultimo.caixaPrevisto,
      patrimonioFinal: ultimo.patrimonioPrevisto,
      mesAtingiuMeta,
      menorCaixaPrevisto: round2(menorCaixaPrevisto),
      exigeAporteExtra: menorCaixaPrevisto < 0 ? round2(Math.abs(menorCaixaPrevisto)) : 0,
    },
  };
}

export function cruzarPlanoComRealizado(
  config: PlanoDeAcaoConfig,
  dadosReais: DadosReaisOperacao,
  mesHojeYm = obterMesAtualYm()
): ResultadoPlanoDeAcao {
  const { mesesPrevistos, marcosCompra, resumoFinalPrevisto } = gerarProjecaoPlanoDeAcao(config);

  // Agrupa pagamentos pagos reais por YYYY-MM
  const financeiroPorMes = new Map<string, { receita: number; despesa: number; qtd: number }>();
  let totalReceitaPagaGeral = 0;
  let totalDespesaPagaGeral = 0;

  for (const pag of dadosReais.pagamentos) {
    if (pag.status !== 'pago') continue;
    const dataRef = (pag.data_pagamento || pag.data_prevista || '').slice(0, 7);
    const valor = Number(pag.valor) || 0;
    if (pag.tipo === 'receita') {
      totalReceitaPagaGeral += valor;
    } else {
      totalDespesaPagaGeral += valor;
    }
    if (!dataRef || dataRef.length !== 7) continue;
    const atual = financeiroPorMes.get(dataRef) ?? { receita: 0, despesa: 0, qtd: 0 };
    if (pag.tipo === 'receita') {
      atual.receita += valor;
    } else {
      atual.despesa += valor;
    }
    atual.qtd += 1;
    financeiroPorMes.set(dataRef, atual);
  }

  const saldoInicialContas = dadosReais.contas
    .filter((c) => c.ativa)
    .reduce((acc, c) => acc + (Number(c.saldo_inicial) || 0), 0);
  const caixaRealAtualContas = round2(saldoInicialContas + totalReceitaPagaGeral - totalDespesaPagaGeral);

  const veiculosAtivosReais = dadosReais.veiculos.filter(
    (v) => v.status !== 'encerrado' && v.status !== 'venda'
  );
  const frotaRealHoje = veiculosAtivosReais.length;

  const diffInicioHoje = diferencaMesesYm(config.mesInicio, mesHojeYm);
  const mesAtualIdx = clamp(diffInicioHoje + 1, 1, config.horizonteMeses);

  // Base de caixa inicial real: usa saldo inicial das contas se existir; senão capital inicial após compra M0
  const m0Prev = mesesPrevistos[0];
  let caixaRealCorrido = saldoInicialContas > 0 ? saldoInicialContas : m0Prev.caixaPrevisto;
  let temDadosReaisNoPeriodo = false;

  const meses: MesComparativoPlano[] = mesesPrevistos.map((mp) => {
    if (mp.mes === 0) {
      return {
        ...mp,
        ehPassadoOuAtual: true,
        ehMesAtual: false,
        receitaReal: 0,
        despesaReal: 0,
        resultadoReal: 0,
        caixaReal: round2(caixaRealCorrido),
        frotaReal: frotaRealHoje,
        desvioReceita: 0,
        desvioResultado: 0,
        desvioCaixa: round2(caixaRealCorrido - mp.caixaPrevisto),
        aderenciaReceitaPct: null,
        statusMes: 'no_trilho',
        origemReal: saldoInicialContas > 0 ? 'financeiro' : 'sem_dados',
        notaManual: '',
      };
    }

    const ehPassadoOuAtual = mp.mes <= mesAtualIdx;
    const ehMesAtual = mp.mes === mesAtualIdx;

    if (!ehPassadoOuAtual) {
      return {
        ...mp,
        ehPassadoOuAtual: false,
        ehMesAtual: false,
        receitaReal: null,
        despesaReal: null,
        resultadoReal: null,
        caixaReal: null,
        frotaReal: null,
        desvioReceita: null,
        desvioResultado: null,
        desvioCaixa: null,
        aderenciaReceitaPct: null,
        statusMes: 'futuro',
        origemReal: 'futuro',
        notaManual: config.ajustesManuais[mp.mesCalendario]?.nota ?? '',
      };
    }

    const fin = financeiroPorMes.get(mp.mesCalendario);
    const manual = config.ajustesManuais[mp.mesCalendario];
    const temFin = Boolean(fin && fin.qtd > 0);
    const temManualNum = Boolean(
      manual &&
        ((manual.receitaManual !== null && manual.receitaManual !== undefined) ||
          (manual.despesaManual !== null && manual.despesaManual !== undefined) ||
          (manual.caixaManual !== null && manual.caixaManual !== undefined) ||
          (manual.frotaManual !== null && manual.frotaManual !== undefined))
    );

    if (temFin || temManualNum) {
      temDadosReaisNoPeriodo = true;
    }

    const receitaReal =
      manual?.receitaManual !== null && manual?.receitaManual !== undefined
        ? round2(manual.receitaManual)
        : round2(fin?.receita ?? 0);
    const despesaReal =
      manual?.despesaManual !== null && manual?.despesaManual !== undefined
        ? round2(manual.despesaManual)
        : round2(fin?.despesa ?? 0);
    const resultadoReal = round2(receitaReal - despesaReal);

    caixaRealCorrido =
      manual?.caixaManual !== null && manual?.caixaManual !== undefined
        ? round2(manual.caixaManual)
        : ehMesAtual && saldoInicialContas > 0 && totalReceitaPagaGeral + totalDespesaPagaGeral > 0
          ? caixaRealAtualContas
          : round2(caixaRealCorrido + resultadoReal);

    const frotaAteMes = veiculosAtivosReais.filter(
      (v) => (v.criado_em || '').slice(0, 7) <= mp.mesCalendario
    ).length;
    const frotaReal =
      manual?.frotaManual !== null && manual?.frotaManual !== undefined
        ? Math.max(0, Math.round(manual.frotaManual))
        : ehMesAtual
          ? frotaRealHoje
          : frotaAteMes;

    const desvioReceita = round2(receitaReal - mp.receitaPrevista);
    const desvioResultado = round2(resultadoReal - mp.resultadoPrevisto);
    const desvioCaixa = round2(caixaRealCorrido - mp.caixaPrevisto);
    const aderenciaReceitaPct =
      mp.receitaPrevista > 0 ? round2((receitaReal / mp.receitaPrevista) * 100) : null;

    let origemReal: OrigemDadoRealMes = 'sem_dados';
    if (temFin && temManualNum) origemReal = 'misto';
    else if (temManualNum) origemReal = 'manual';
    else if (temFin) origemReal = 'financeiro';

    let statusMes: StatusMesComparativo = 'sem_lancamentos';
    if (temFin || temManualNum) {
      if (desvioResultado >= 0 || (aderenciaReceitaPct !== null && aderenciaReceitaPct >= 102)) {
        statusMes = 'acima';
      } else if (aderenciaReceitaPct !== null && aderenciaReceitaPct >= 90) {
        statusMes = 'no_trilho';
      } else {
        statusMes = 'abaixo';
      }
    }

    return {
      ...mp,
      ehPassadoOuAtual: true,
      ehMesAtual,
      receitaReal,
      despesaReal,
      resultadoReal,
      caixaReal: caixaRealCorrido,
      frotaReal,
      desvioReceita,
      desvioResultado,
      desvioCaixa,
      aderenciaReceitaPct,
      statusMes,
      origemReal,
      notaManual: manual?.nota ?? '',
    };
  });

  const mesesDecorridos = meses.filter((m) => m.mes >= 1 && m.mes <= mesAtualIdx);
  const mesAtualComparativo = meses[mesAtualIdx] ?? meses[meses.length - 1];

  const receitaPrevistaAcum = round2(mesesDecorridos.reduce((a, m) => a + m.receitaPrevista, 0));
  const receitaRealAcum = round2(mesesDecorridos.reduce((a, m) => a + (m.receitaReal ?? 0), 0));
  const resultadoPrevistoAcum = round2(mesesDecorridos.reduce((a, m) => a + m.resultadoPrevisto, 0));
  const resultadoRealAcum = round2(mesesDecorridos.reduce((a, m) => a + (m.resultadoReal ?? 0), 0));
  const aderenciaReceitaPct =
    receitaPrevistaAcum > 0 && temDadosReaisNoPeriodo ? round2((receitaRealAcum / receitaPrevistaAcum) * 100) : null;

  const caixaPrevistoAtual = mesAtualComparativo.caixaPrevisto;
  const caixaRealAtual = mesAtualComparativo.caixaReal ?? caixaRealAtualContas;
  const frotaPrevistaAtual = mesAtualComparativo.frotaAtiva;
  const frotaRealAtual = mesAtualComparativo.frotaReal ?? frotaRealHoje;

  let saudePlano: SaudePlanoAcao = 'aguardando_dados';
  let tituloSaude = 'Plano de Ação ativo — aguardando os primeiros lançamentos pagos no Financeiro';
  let descricaoSaude =
    'Assim que os pagamentos dos motoristas e despesas forem baixados como pagos no Financeiro (ou lançados via ajuste mensal na tabela abaixo), o painel compara automaticamente cada real previsto com o realizado.';

  if (temDadosReaisNoPeriodo && aderenciaReceitaPct !== null) {
    if (aderenciaReceitaPct >= 95 && caixaRealAtual >= caixaPrevistoAtual * 0.95) {
      saudePlano = 'no_trilho';
      tituloSaude = `Operação no trilho (${aderenciaReceitaPct.toFixed(0)}% da receita prevista)`;
      descricaoSaude = `O caixa real está em R$ ${caixaRealAtual.toLocaleString('pt-BR', { minimumFractionDigits: 2 })} contra R$ ${caixaPrevistoAtual.toLocaleString('pt-BR', { minimumFractionDigits: 2 })} previsto no Mês ${mesAtualIdx}. Continue executando o cronograma de compras.`;
    } else if (aderenciaReceitaPct >= 80) {
      saudePlano = 'atencao';
      tituloSaude = `Atenção — aderência de ${aderenciaReceitaPct.toFixed(0)}% ao plano`;
      descricaoSaude = `Há um desvio moderado entre o simulado e o realizado até o Mês ${mesAtualIdx}. Revise ocupação, custos operacionais ou inadimplência antes da próxima compra.`;
    } else {
      saudePlano = 'fora';
      tituloSaude = `Fora do plano (${aderenciaReceitaPct.toFixed(0)}% da receita prevista)`;
      descricaoSaude = `O realizado acumulado está abaixo do simulado no Mês ${mesAtualIdx}. Ajuste as premissas do plano ou adie a próxima aquisição até normalizar o caixa.`;
    }
  }

  const proximoMarcoCompra =
    marcosCompra.find((mc) => mc.mes >= mesAtualIdx && mc.frotaAposCompra > frotaRealHoje) ??
    marcosCompra.find((mc) => mc.mes > mesAtualIdx) ??
    null;

  return {
    meses,
    marcosCompra,
    mesAtualIdx,
    mesHojeYm,
    temDadosReaisNoPeriodo,
    caixaRealAtualContas,
    frotaRealHoje,
    mesAtualComparativo,
    resumoAteHoje: {
      receitaPrevistaAcum,
      receitaRealAcum,
      desvioReceitaAcum: round2(receitaRealAcum - receitaPrevistaAcum),
      aderenciaReceitaPct,
      resultadoPrevistoAcum,
      resultadoRealAcum,
      desvioResultadoAcum: round2(resultadoRealAcum - resultadoPrevistoAcum),
      caixaPrevistoAtual,
      caixaRealAtual,
      desvioCaixaAtual: round2(caixaRealAtual - caixaPrevistoAtual),
      frotaPrevistaAtual,
      frotaRealAtual,
      desvioFrotaAtual: frotaRealAtual - frotaPrevistaAtual,
    },
    resumoFinalPrevisto,
    saudePlano,
    tituloSaude,
    descricaoSaude,
    proximoMarcoCompra,
  };
}

export function converterSimulacaoParaPlanoDeAcao(
  input: CenarioSimulacaoInput,
  opcoes: OpcoesAvancadasSimulacao,
  ajustesExistentes: Record<string, AjusteRealManualMes> = {}
): PlanoDeAcaoConfig {
  const preco = (input.valor_entrada_por_veiculo || 0) + (input.valor_financiado_por_veiculo || 0);
  const modoInicio: ModoInicioFrota = opcoes.compraInicialMistaAtiva
    ? 'misto'
    : input.forma_aquisicao === 'avista'
      ? 'avista'
      : 'financiado';

  const regraCompraFutura: RegraCompraFutura = opcoes.usarGatilhoCaixaNovaCompra
    ? 'gatilho_caixa'
    : 'automatico';

  const formaCompraFutura: 'avista' | 'financiado' =
    opcoes.formaCompraFutura === 'avista'
      ? 'avista'
      : opcoes.formaCompraFutura === 'financiado'
        ? 'financiado'
        : input.forma_aquisicao === 'avista'
          ? 'avista'
          : 'financiado';

  const prazo = input.prazo_desejado_meses <= 12 ? 12 : input.prazo_desejado_meses <= 24 ? 24 : input.prazo_desejado_meses <= 36 ? 36 : 48;

  return {
    nome: input.nome?.trim() ? `Plano: ${input.nome.trim()}` : 'Plano Oficial RodaVolt',
    mesInicio: obterMesAtualYm(),
    horizonteMeses: prazo,
    capitalInicial: input.capital_disponivel || 0,
    reservaMinima: input.reserva_de_seguranca || 0,

    modoInicio,
    veiculosIniciais: input.veiculos_iniciais || 1,
    veiculosIniciaisAvista: opcoes.veiculosIniciaisAvista ?? 1,
    veiculosIniciaisFinanciados: opcoes.veiculosIniciaisFinanciados ?? 2,

    precoVeiculo: preco > 0 ? preco : 150000,
    valorEntrada: input.valor_entrada_por_veiculo || 45000,
    taxaJurosAmPct: input.taxa_juros_am_pct || 1.65,
    prazoFinanciamentoMeses: input.prazo_financiamento_meses || 48,
    custoAtivacaoPorVeiculo: opcoes.custoAtivacaoPorVeiculo ?? 3000,
    custoAberturaEmpresa: input.custo_abertura_empresa || 0,

    regraCompraFutura,
    intervaloMesesCompra: 6,
    gatilhoCaixaNovaCompra: opcoes.gatilhoCaixaNovaCompra ?? 150000,
    formaCompraFutura,
    metaVeiculos: Math.max(1, input.objetivo_veiculos || 6),

    aluguelSemanal: input.aluguel_esperado_semanal_por_veiculo || 1400,
    ocupacaoPct: input.ocupacao_esperada_pct || 90,
    inadimplenciaPct: input.inadimplencia_esperada_pct || 4,
    seguroMensal: input.seguro_mensal_por_veiculo || 640,
    ipvaAnual: input.ipva_anual_por_veiculo || 1400,
    licenciamentoAnual: input.licenciamento_anual_por_veiculo || 95,
    rastreadorMensal: input.rastreador_mensal_por_veiculo || 79,
    manutencaoMensal: input.manutencao_mensal_por_veiculo || 450,
    lavagemMensal: input.lavagem_mensal_por_veiculo || 100,
    contadorMensal: input.contador_mensal || 400,
    taxaIrPct: input.taxa_ir_pct || 4,
    depreciacaoAmPct: input.depreciacao_am_pct || 1.2,

    ajustesManuais: ajustesExistentes,
    atualizadoEm: new Date().toISOString(),
  };
}
