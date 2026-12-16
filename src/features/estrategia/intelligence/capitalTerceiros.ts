import { gerarTabelaAmortizacao } from '@/shared/lib/amortizacao';
import { calcularTirAnualPct } from './aluguelVsAssinatura';
import { SEMANAS_POR_MES } from './simulacaoEmpresarial';

export type ModalidadeOperacaoTerceiros = 'assinatura' | 'tradicional';
export type ModeloCobrancaGestao = 'pct_receita' | 'pct_lucro' | 'fixo_mensal';
export type PrazoTerceirosMeses = 24 | 36 | 48;

export type PremissasCapitalTerceiros = {
  // Escala e modalidade
  quantidadeCarros: number;
  modalidade: ModalidadeOperacaoTerceiros;
  horizonteMeses: PrazoTerceirosMeses;

  // Veículo e compra do investidor (amigo/terceiro)
  precoVeiculo: number;
  formaAquisicao: 'avista' | 'financiado';
  valorEntrada: number;
  taxaJurosAmPct: number;
  prazoFinanciamentoMeses: number;

  // Operação e custos diretos do veículo
  aluguelSemanal: number;
  efetividadePct: number;
  rachaDespesasMotoristaPct: number;
  taxaAdesaoMotorista: number;
  valorOpcaoCompraFinal: number;
  valorResidualVendaPct: number;
  giroSemDepreciacao: boolean;
  seguroMensal: number;
  ipvaAnual: number;
  licenciamentoAnual: number;
  rastreadorMensal: number;
  manutencaoMensal: number;
  lavagemMensal: number;
  aliquotaImpostoInvestidorPct: number;

  // Referência CDI
  cdiBrutoAaPct: number;
  descontarIrCdi: boolean;
  aliquotaIrCdiPct: number;

  // Remuneração e estrutura da RodaVolt (Gestora)
  modeloCobranca: ModeloCobrancaGestao;
  taxaPctReceita: number;
  taxaPctLucro: number;
  taxaFixaMensalPorCarro: number;
  taxaSetupInicialPorCarro: number;
  taxaComissaoSaidaPct: number;
  impostoRodaVoltPct: number;
  custoOperacionalRvPorCarroMes: number;
  custoFixoEquipeRvMes: number;
};

export type ResultadoInvestidorTerceiros = {
  capitalInvestido: number;
  valorFinanciado: number;
  parcelaBancoMes1: number;
  saldoDevedorNoFim: number;
  receitaEfetivaMensal: number;
  custoDiretoTotalMensal: number;
  custoCarroDonoMensal: number;
  taxaAdmMensal: number;
  impostoMensal: number;
  sobraLiquidaMensal: number;
  valorFinalAtivo: number;
  totalSemCdi: number;
  patrimonioComCdi: number;
  lucroTotalSemCdi: number;
  lucroTotalComCdi: number;
  lucroAnualMedioSemCdi: number;
  lucroAnualMedioComCdi: number;
  rentabAnualSemCdiPct: number | null;
  rentabAnualComCdiPct: number | null;
  rentabMensalSemCdiPct: number | null;
  rentabMensalComCdiPct: number | null;
  cashOnCashMensalPct: number | null;
  pctDoCdiSemCdi: number | null;
  pctDoCdiComCdi: number | null;
  tirAnualPct: number | null;
  tirMensalPct: number | null;
  paybackMeses: number | null;
  cdiTaxaLiquidaAaPct: number;
  cdiTaxaLiquidaAmPct: number;
  cdiLucroMesmoCapital: number;
  totalRepassesPuros: number;
  jurosCdiSobreRepasses: number;
  diferencaVsCdiSemCdi: number;
  diferencaVsCdiComCdi: number;
  premioRiscoAnualComCdiPp: number | null;
  premioRiscoAnualSemCdiPp: number | null;
  classificacaoRisco: 'forte' | 'apertado' | 'nao_compensa';
  fechaParaInvestidor: boolean;
};

export type ResultadoGestoraRodaVolt = {
  quantidadeCarros: number;
  taxaBrutaMensalPorCarro: number;
  impostoMensalPorCarro: number;
  custoOpMensalPorCarro: number;
  lucroLiquidoMensalPorCarro: number;
  receitaBrutaMensalTotal: number;
  lucroLiquidoMensalTotal: number;
  lucroLiquidoAnualRecorrente: number;
  receitaSetupTotal: number;
  comissaoSaidaTotal: number;
  lucroTotalNoHorizonte: number;
  margemLiquidaPct: number;
  capitalTerceirosGeridoAum: number;
  valuationConservador4x: number;
  valuationAlvo6x: number;
};

export type PontoEscalaGestora = {
  carros: number;
  rotulo: string;
  aumTerceiros: number;
  receitaMensalRv: number;
  lucroMensalRv: number;
  lucroAnualRv: number;
};

export type LinhaSensibilidadeTaxa = {
  taxaPct: number;
  taxaMensalPorCarro: number;
  lucroRvMensalTotal: number;
  lucroRvAnualTotal: number;
  sobraInvestidorMensal: number;
  rentabInvestidorComCdiPct: number | null;
  pctDoCdiInvestidor: number | null;
  tirInvestidorPct: number | null;
  ganhaGanha: boolean;
};

export type PontoSerieInvestidor = {
  mes: number;
  rotulo: string;
  patrimonioRodaVoltComCdi: number;
  patrimonioRodaVoltSemCdi: number;
  patrimonioCdi: number;
  caixaRecebidoComCdi: number;
  caixaRecebidoSemCdi: number;
  rentabRodaVoltComCdiPct: number;
  rentabRodaVoltSemCdiPct: number;
  rentabCdiPct: number;
};

export type ResultadoCapitalTerceiros = {
  investidor: ResultadoInvestidorTerceiros;
  rodavolt: ResultadoGestoraRodaVolt;
  serieMensalInvestidor: PontoSerieInvestidor[];
  projecaoEscala: PontoEscalaGestora[];
  comparativoTaxas: LinhaSensibilidadeTaxa[];
  veredito: {
    status: 'ganha_ganha' | 'atencao_investidor' | 'atencao_rodavolt';
    titulo: string;
    resumo: string;
    alertas: string[];
  };
};

export const PREMISSAS_PADRAO_TERCEIROS: PremissasCapitalTerceiros = {
  quantidadeCarros: 1,
  modalidade: 'assinatura',
  horizonteMeses: 36,

  precoVeiculo: 135000,
  formaAquisicao: 'avista',
  valorEntrada: 135000,
  taxaJurosAmPct: 1.65,
  prazoFinanciamentoMeses: 36,

  aluguelSemanal: 1700,
  efetividadePct: 97,
  rachaDespesasMotoristaPct: 50,
  taxaAdesaoMotorista: 0,
  valorOpcaoCompraFinal: 0,
  valorResidualVendaPct: 50,
  giroSemDepreciacao: false,
  seguroMensal: 680,
  ipvaAnual: 1350,
  licenciamentoAnual: 95,
  rastreadorMensal: 79,
  manutencaoMensal: 500,
  lavagemMensal: 100,
  aliquotaImpostoInvestidorPct: 4,

  cdiBrutoAaPct: 13.75,
  descontarIrCdi: true,
  aliquotaIrCdiPct: 15,

  modeloCobranca: 'pct_receita',
  taxaPctReceita: 15,
  taxaPctLucro: 25,
  taxaFixaMensalPorCarro: 800,
  taxaSetupInicialPorCarro: 1000,
  taxaComissaoSaidaPct: 0,
  impostoRodaVoltPct: 6,
  custoOperacionalRvPorCarroMes: 120,
  custoFixoEquipeRvMes: 0,
};

export type PresetCapitalTerceiros = {
  id: string;
  nome: string;
  subtitulo: string;
  premissas: PremissasCapitalTerceiros;
};

export const PRESETS_CAPITAL_TERCEIROS: PresetCapitalTerceiros[] = [
  {
    id: 'amigo-assinatura-135k',
    nome: 'Amigo · Assinatura (R$ 135k · 15%)',
    subtitulo: '1 carro · R$ 1.700/sem · 50/50 · 36m · Taxa 15%',
    premissas: PREMISSAS_PADRAO_TERCEIROS,
  },
  {
    id: 'b03x-assinatura-150k',
    nome: 'B03X 0 km · Assinatura (R$ 150k · 12%)',
    subtitulo: '1 carro · B03X R$ 150k · Taxa 12% · Ganha-ganha',
    premissas: {
      ...PREMISSAS_PADRAO_TERCEIROS,
      precoVeiculo: 150000,
      valorEntrada: 150000,
      ipvaAnual: 1500,
      taxaPctReceita: 12,
    },
  },
  {
    id: 'amigo-financiado-30',
    nome: 'Amigo Financiado 30% (R$ 40,5k · 12%)',
    subtitulo: 'Amigo dá R$ 40,5k + 36× 1,65% · RodaVolt cobra 12%',
    premissas: {
      ...PREMISSAS_PADRAO_TERCEIROS,
      formaAquisicao: 'financiado',
      valorEntrada: 40500,
      taxaJurosAmPct: 1.65,
      prazoFinanciamentoMeses: 36,
      taxaPctReceita: 12,
    },
  },
  {
    id: 'tradicional-giro-125k',
    nome: 'Tradicional + Giro 0% (R$ 125k · 15%)',
    subtitulo: 'Aluguel R$ 1.400/sem · troca sem deprec. · Taxa 15%',
    premissas: {
      ...PREMISSAS_PADRAO_TERCEIROS,
      modalidade: 'tradicional',
      precoVeiculo: 125000,
      valorEntrada: 125000,
      ipvaAnual: 1250,
      aluguelSemanal: 1400,
      efetividadePct: 86.4,
      rachaDespesasMotoristaPct: 0,
      giroSemDepreciacao: true,
      taxaPctReceita: 15,
    },
  },
  {
    id: 'escala-20-carros',
    nome: 'Escala Gestora: 20 Carros (R$ 2,7M)',
    subtitulo: '20 carros de terceiros · Taxa 15% · Equipe R$ 3,5k',
    premissas: {
      ...PREMISSAS_PADRAO_TERCEIROS,
      quantidadeCarros: 20,
      custoFixoEquipeRvMes: 3500,
    },
  },
];

function clamp(v: number, min: number, max: number): number {
  if (!Number.isFinite(v)) return min;
  return Math.min(max, Math.max(min, v));
}

function calcRentabAnualComposta(capital: number, final: number, lucro: number, anos: number): number | null {
  if (capital <= 0 || anos <= 0) return null;
  if (final > 0) return (Math.pow(final / capital, 1 / anos) - 1) * 100;
  return (lucro / capital / anos) * 100;
}

function toTaxaMensalPct(taxaAaPct: number | null): number | null {
  if (taxaAaPct === null || !Number.isFinite(taxaAaPct)) return null;
  const base = 1 + taxaAaPct / 100;
  if (base <= 0) return taxaAaPct / 12;
  return (Math.pow(base, 1 / 12) - 1) * 100;
}

function calcularCore(
  p: PremissasCapitalTerceiros,
  incluirSerie = false
): {
  investidor: ResultadoInvestidorTerceiros;
  rodavolt: ResultadoGestoraRodaVolt;
  serieMensalInvestidor: PontoSerieInvestidor[];
} {
  const horizonte = p.horizonteMeses;
  const anos = horizonte / 12;
  const preco = Math.max(0, p.precoVeiculo || 0);
  const entrada = p.formaAquisicao === 'avista' ? preco : clamp(p.valorEntrada || 0, 0, preco);
  const valorFinanciado = p.formaAquisicao === 'avista' ? 0 : Math.max(0, preco - entrada);
  const prazoFin = Math.max(1, Math.round(p.prazoFinanciamentoMeses || horizonte));
  const taxaFin = Math.max(0, p.taxaJurosAmPct || 0);
  const tabelaFin = valorFinanciado > 0 ? gerarTabelaAmortizacao(valorFinanciado, taxaFin, prazoFin, 'price') : [];
  const parcelaNoMes = (m: number) => (m >= 1 && m <= tabelaFin.length ? tabelaFin[m - 1].parcela : 0);
  const saldoDevedorNoFim =
    tabelaFin.length === 0 ? 0 : horizonte >= tabelaFin.length ? 0 : tabelaFin[horizonte - 1].saldoDevedor;
  const parcelas = Array.from({ length: horizonte }, (_, i) => parcelaNoMes(i + 1));
  const parcelaBancoMes1 = parcelas[0] ?? 0;

  const taxaSetup = Math.max(0, p.taxaSetupInicialPorCarro || 0);
  const adesao = Math.max(0, p.taxaAdesaoMotorista || 0);
  const capitalInvestido = entrada + taxaSetup;
  const capitalDoBolso = Math.max(1, capitalInvestido - adesao);

  const efetividade = clamp(p.efetividadePct || 0, 0, 100) / 100;
  const receitaEfetivaMensal = Math.max(0, p.aluguelSemanal || 0) * SEMANAS_POR_MES * efetividade;

  const custoDiretoTotal =
    Math.max(0, p.seguroMensal || 0) +
    Math.max(0, p.ipvaAnual || 0) / 12 +
    Math.max(0, p.licenciamentoAnual || 0) / 12 +
    Math.max(0, p.rastreadorMensal || 0) +
    Math.max(0, p.manutencaoMensal || 0) +
    Math.max(0, p.lavagemMensal || 0);

  const racha = p.modalidade === 'assinatura' ? clamp(p.rachaDespesasMotoristaPct || 0, 0, 100) / 100 : 0;
  const custoCarroDonoMensal = custoDiretoTotal * (1 - racha);
  const sobraAntesTaxa = receitaEfetivaMensal - custoCarroDonoMensal;

  let taxaAdmMensal = 0;
  if (p.modeloCobranca === 'pct_receita') {
    taxaAdmMensal = receitaEfetivaMensal * (clamp(p.taxaPctReceita || 0, 0, 60) / 100);
  } else if (p.modeloCobranca === 'pct_lucro') {
    taxaAdmMensal = Math.max(0, sobraAntesTaxa) * (clamp(p.taxaPctLucro || 0, 0, 80) / 100);
  } else {
    taxaAdmMensal = Math.max(0, p.taxaFixaMensalPorCarro || 0);
  }

  const aliquotaInv = clamp(p.aliquotaImpostoInvestidorPct || 0, 0, 40) / 100;
  const impostoMensal = Math.max(0, receitaEfetivaMensal - taxaAdmMensal) * aliquotaInv;

  const fluxosInvestidor = parcelas.map(
    (parc) => receitaEfetivaMensal - custoCarroDonoMensal - taxaAdmMensal - impostoMensal - parc
  );
  const caixaAcumuladoInv = fluxosInvestidor.reduce((a, b) => a + b, 0);
  const sobraLiquidaMensal = caixaAcumuladoInv / horizonte;

  const valorFinalBruto =
    p.modalidade === 'assinatura'
      ? Math.max(0, p.valorOpcaoCompraFinal || 0)
      : p.giroSemDepreciacao
        ? preco
        : preco * (clamp(p.valorResidualVendaPct || 0, 0, 100) / 100) * 0.97;
  const comissaoSaidaPorCarro = valorFinalBruto * (clamp(p.taxaComissaoSaidaPct || 0, 0, 20) / 100);
  const valorFinalAtivo = valorFinalBruto - comissaoSaidaPorCarro - saldoDevedorNoFim;

  const irCdi = p.descontarIrCdi ? clamp(p.aliquotaIrCdiPct ?? 15, 0, 27.5) / 100 : 0;
  const cdiTaxaLiquidaAaPct = Math.max(0, p.cdiBrutoAaPct || 0) * (1 - irCdi);
  const rCdiMes = Math.pow(1 + cdiTaxaLiquidaAaPct / 100, 1 / 12) - 1;
  const cdiPatrimonioFinal = capitalInvestido * Math.pow(1 + rCdiMes, horizonte);
  const cdiLucroMesmoCapital = cdiPatrimonioFinal - capitalInvestido;

  let caixaInvComCdi = adesao;
  for (const fx of fluxosInvestidor) {
    caixaInvComCdi = caixaInvComCdi * (1 + rCdiMes) + fx;
  }

  const totalSemCdi = adesao + caixaAcumuladoInv + valorFinalAtivo;
  const patrimonioComCdi = caixaInvComCdi + valorFinalAtivo;
  const lucroTotalSemCdi = totalSemCdi - capitalInvestido;
  const lucroTotalComCdi = patrimonioComCdi - capitalInvestido;
  const lucroAnualMedioSemCdi = lucroTotalSemCdi / anos;
  const lucroAnualMedioComCdi = lucroTotalComCdi / anos;
  const rentabAnualSemCdiPct = calcRentabAnualComposta(capitalInvestido, totalSemCdi, lucroTotalSemCdi, anos);
  const rentabAnualComCdiPct = calcRentabAnualComposta(capitalInvestido, patrimonioComCdi, lucroTotalComCdi, anos);
  const rentabMensalSemCdiPct = toTaxaMensalPct(rentabAnualSemCdiPct);
  const rentabMensalComCdiPct = toTaxaMensalPct(rentabAnualComCdiPct);
  const cashOnCashMensalPct = capitalInvestido > 0 ? (sobraLiquidaMensal / capitalInvestido) * 100 : null;
  const cdiTaxaLiquidaAmPct = rCdiMes * 100;
  const totalRepassesPuros = adesao + caixaAcumuladoInv;
  const jurosCdiSobreRepasses = caixaInvComCdi - totalRepassesPuros;
  const pctDoCdiSemCdi =
    cdiTaxaLiquidaAaPct > 0.01 && rentabAnualSemCdiPct !== null
      ? (rentabAnualSemCdiPct / cdiTaxaLiquidaAaPct) * 100
      : null;
  const pctDoCdiComCdi =
    cdiTaxaLiquidaAaPct > 0.01 && rentabAnualComCdiPct !== null
      ? (rentabAnualComCdiPct / cdiTaxaLiquidaAaPct) * 100
      : null;

  const cfs = [-capitalDoBolso, ...fluxosInvestidor];
  cfs[cfs.length - 1] += valorFinalAtivo;
  const tirAnualPct = calcularTirAnualPct(cfs);
  const tirMensalPct = toTaxaMensalPct(tirAnualPct);

  let paybackMeses: number | null = null;
  let acumPb = adesao;
  if (acumPb >= capitalInvestido && capitalInvestido > 0) {
    paybackMeses = 0;
  } else {
    for (let i = 0; i < fluxosInvestidor.length; i++) {
      acumPb += fluxosInvestidor[i];
      if (acumPb >= capitalInvestido) {
        paybackMeses = i + 1;
        break;
      }
    }
  }

  const diferencaVsCdiSemCdi = totalSemCdi - cdiPatrimonioFinal;
  const diferencaVsCdiComCdi = patrimonioComCdi - cdiPatrimonioFinal;
  const premioRiscoAnualComCdiPp =
    rentabAnualComCdiPct !== null ? rentabAnualComCdiPct - cdiTaxaLiquidaAaPct : null;
  const premioRiscoAnualSemCdiPp =
    rentabAnualSemCdiPct !== null ? rentabAnualSemCdiPct - cdiTaxaLiquidaAaPct : null;
  const classificacaoRisco: 'forte' | 'apertado' | 'nao_compensa' =
    sobraLiquidaMensal >= 0 && saldoDevedorNoFim <= 100 && premioRiscoAnualComCdiPp !== null
      ? premioRiscoAnualComCdiPp >= 8
        ? 'forte'
        : premioRiscoAnualComCdiPp >= 2
          ? 'apertado'
          : 'nao_compensa'
      : 'nao_compensa';
  const fechaParaInvestidor = Boolean(
    rentabAnualComCdiPct !== null &&
      rentabAnualComCdiPct > cdiTaxaLiquidaAaPct &&
      sobraLiquidaMensal >= 0 &&
      saldoDevedorNoFim <= 100
  );

  const round2 = (v: number) => Math.round(v * 100) / 100;
  const serieMensalInvestidor: PontoSerieInvestidor[] = [];
  if (incluirSerie) {
    const valorFinalLiquidoSemDivida = valorFinalBruto - comissaoSaidaPorCarro;
    let caixaComCdiMes = adesao;
    let caixaSemCdiMes = adesao;

    for (let m = 0; m <= horizonte; m++) {
      if (m === 0) {
        serieMensalInvestidor.push({
          mes: 0,
          rotulo: 'M0',
          patrimonioRodaVoltComCdi: round2(capitalInvestido),
          patrimonioRodaVoltSemCdi: round2(capitalInvestido),
          patrimonioCdi: round2(capitalInvestido),
          caixaRecebidoComCdi: round2(adesao),
          caixaRecebidoSemCdi: round2(adesao),
          rentabRodaVoltComCdiPct: 0,
          rentabRodaVoltSemCdiPct: 0,
          rentabCdiPct: 0,
        });
        continue;
      }

      const fx = fluxosInvestidor[m - 1] ?? 0;
      caixaComCdiMes = caixaComCdiMes * (1 + rCdiMes) + fx;
      caixaSemCdiMes = caixaSemCdiMes + fx;
      const cdiPat = capitalInvestido * Math.pow(1 + rCdiMes, m);
      const saldoDev =
        tabelaFin.length === 0 ? 0 : m >= tabelaFin.length ? 0 : tabelaFin[m - 1].saldoDevedor;
      const ativoBruto =
        p.modalidade === 'tradicional' && p.giroSemDepreciacao
          ? m === horizonte
            ? valorFinalLiquidoSemDivida
            : preco
          : preco * (1 - m / horizonte) + valorFinalLiquidoSemDivida * (m / horizonte);
      const equityAtivo = m === horizonte ? valorFinalAtivo : Math.max(0, ativoBruto - saldoDev);
      const patComCdi = caixaComCdiMes + equityAtivo;
      const patSemCdi = caixaSemCdiMes + equityAtivo;
      const rentCom = capitalInvestido > 0 ? ((patComCdi - capitalInvestido) / capitalInvestido) * 100 : 0;
      const rentSem = capitalInvestido > 0 ? ((patSemCdi - capitalInvestido) / capitalInvestido) * 100 : 0;
      const rentCdi = capitalInvestido > 0 ? ((cdiPat - capitalInvestido) / capitalInvestido) * 100 : 0;

      serieMensalInvestidor.push({
        mes: m,
        rotulo: `M${m}`,
        patrimonioRodaVoltComCdi: round2(patComCdi),
        patrimonioRodaVoltSemCdi: round2(patSemCdi),
        patrimonioCdi: round2(cdiPat),
        caixaRecebidoComCdi: round2(caixaComCdiMes),
        caixaRecebidoSemCdi: round2(caixaSemCdiMes),
        rentabRodaVoltComCdiPct: round2(rentCom),
        rentabRodaVoltSemCdiPct: round2(rentSem),
        rentabCdiPct: round2(rentCdi),
      });
    }
  }

  // --- Lado da RodaVolt (Gestora — CAPEX R$ 0) ---
  const qtd = Math.max(1, Math.round(p.quantidadeCarros || 1));
  const impRv = clamp(p.impostoRodaVoltPct || 0, 0, 40) / 100;
  const taxaBrutaMensalPorCarro = taxaAdmMensal;
  const impostoMensalPorCarro = taxaBrutaMensalPorCarro * impRv;
  const custoOpMensalPorCarro = Math.max(0, p.custoOperacionalRvPorCarroMes || 0);
  const lucroLiquidoMensalPorCarro = taxaBrutaMensalPorCarro - impostoMensalPorCarro - custoOpMensalPorCarro;

  const receitaBrutaMensalTotal = taxaBrutaMensalPorCarro * qtd;
  const custoFixoEquipe = Math.max(0, p.custoFixoEquipeRvMes || 0);
  const lucroLiquidoMensalTotal = lucroLiquidoMensalPorCarro * qtd - custoFixoEquipe;
  const lucroLiquidoAnualRecorrente = lucroLiquidoMensalTotal * 12;
  const receitaSetupTotal = taxaSetup * qtd;
  const comissaoSaidaTotal = comissaoSaidaPorCarro * qtd;
  const lucroTotalNoHorizonte =
    lucroLiquidoMensalTotal * horizonte + (receitaSetupTotal + comissaoSaidaTotal) * (1 - impRv);
  const margemLiquidaPct =
    receitaBrutaMensalTotal > 0 ? (lucroLiquidoMensalTotal / receitaBrutaMensalTotal) * 100 : 0;
  const capitalTerceirosGeridoAum = preco * qtd;
  const valuationConservador4x = Math.max(0, lucroLiquidoAnualRecorrente) * 4;
  const valuationAlvo6x = Math.max(0, lucroLiquidoAnualRecorrente) * 6;

  return {
    investidor: {
      capitalInvestido,
      valorFinanciado,
      parcelaBancoMes1,
      saldoDevedorNoFim,
      receitaEfetivaMensal,
      custoDiretoTotalMensal: custoDiretoTotal,
      custoCarroDonoMensal,
      taxaAdmMensal,
      impostoMensal,
      sobraLiquidaMensal,
      valorFinalAtivo,
      totalSemCdi,
      patrimonioComCdi,
      lucroTotalSemCdi,
      lucroTotalComCdi,
      lucroAnualMedioSemCdi,
      lucroAnualMedioComCdi,
      rentabAnualSemCdiPct,
      rentabAnualComCdiPct,
      rentabMensalSemCdiPct,
      rentabMensalComCdiPct,
      cashOnCashMensalPct,
      pctDoCdiSemCdi,
      pctDoCdiComCdi,
      tirAnualPct,
      tirMensalPct,
      paybackMeses,
      cdiTaxaLiquidaAaPct,
      cdiTaxaLiquidaAmPct,
      cdiLucroMesmoCapital,
      totalRepassesPuros,
      jurosCdiSobreRepasses,
      diferencaVsCdiSemCdi,
      diferencaVsCdiComCdi,
      premioRiscoAnualComCdiPp,
      premioRiscoAnualSemCdiPp,
      classificacaoRisco,
      fechaParaInvestidor,
    },
    rodavolt: {
      quantidadeCarros: qtd,
      taxaBrutaMensalPorCarro,
      impostoMensalPorCarro,
      custoOpMensalPorCarro,
      lucroLiquidoMensalPorCarro,
      receitaBrutaMensalTotal,
      lucroLiquidoMensalTotal,
      lucroLiquidoAnualRecorrente,
      receitaSetupTotal,
      comissaoSaidaTotal,
      lucroTotalNoHorizonte,
      margemLiquidaPct,
      capitalTerceirosGeridoAum,
      valuationConservador4x,
      valuationAlvo6x,
    },
    serieMensalInvestidor,
  };
}

export function calcularCapitalTerceiros(p: PremissasCapitalTerceiros): ResultadoCapitalTerceiros {
  const { investidor, rodavolt, serieMensalInvestidor } = calcularCore(p, true);

  const escalas = [1, 5, 10, 20, 30, 50];
  const projecaoEscala: PontoEscalaGestora[] = escalas.map((carros) => {
    const sub = calcularCore({ ...p, quantidadeCarros: carros });
    return {
      carros,
      rotulo: carros === 1 ? '1 carro' : `${carros} car.`,
      aumTerceiros: sub.rodavolt.capitalTerceirosGeridoAum,
      receitaMensalRv: Math.round(sub.rodavolt.receitaBrutaMensalTotal),
      lucroMensalRv: Math.round(sub.rodavolt.lucroLiquidoMensalTotal),
      lucroAnualRv: Math.round(sub.rodavolt.lucroLiquidoAnualRecorrente),
    };
  });

  const faixasTaxa = [8, 10, 12, 15, 18, 20];
  const comparativoTaxas: LinhaSensibilidadeTaxa[] = faixasTaxa.map((taxaPct) => {
    const sub = calcularCore({ ...p, modeloCobranca: 'pct_receita', taxaPctReceita: taxaPct });
    return {
      taxaPct,
      taxaMensalPorCarro: sub.rodavolt.taxaBrutaMensalPorCarro,
      lucroRvMensalTotal: sub.rodavolt.lucroLiquidoMensalTotal,
      lucroRvAnualTotal: sub.rodavolt.lucroLiquidoAnualRecorrente,
      sobraInvestidorMensal: sub.investidor.sobraLiquidaMensal,
      rentabInvestidorComCdiPct: sub.investidor.rentabAnualComCdiPct,
      pctDoCdiInvestidor: sub.investidor.pctDoCdiComCdi,
      tirInvestidorPct: sub.investidor.tirAnualPct,
      ganhaGanha: sub.investidor.fechaParaInvestidor && sub.rodavolt.lucroLiquidoMensalTotal > 0,
    };
  });

  const alertas: string[] = [];
  if (!investidor.fechaParaInvestidor) {
    alertas.push(
      `Atenção ao lado do investidor: com os parâmetros atuais, o amigo rende ${investidor.rentabAnualComCdiPct !== null ? `${investidor.rentabAnualComCdiPct.toFixed(1).replace('.', ',')}% a.a.` : 'negativo'} (${investidor.pctDoCdiComCdi !== null ? `${Math.round(investidor.pctDoCdiComCdi)}% do CDI` : 'abaixo do CDI'}). Para o negócio escalar e ele indicar novos amigos, reduza a taxa de administração ou use Assinatura / Giro sem depreciação.`
    );
  } else if (investidor.classificacaoRisco === 'apertado' && investidor.premioRiscoAnualComCdiPp !== null) {
    alertas.push(
      `Prêmio de risco apertado para o investidor (+${investidor.premioRiscoAnualComCdiPp.toFixed(1).replace('.', ',')} p.p./ano acima do CDI líquido): embora bata o CDI, muitos investidores exigem pelo menos +8 p.p./ano para sair da renda fixa. Reduza a taxa ADM para 10%–12%, negocie juros menores ou inclua Opção de Compra final para tornar a oferta irresistível.`
    );
  }
  if (investidor.sobraLiquidaMensal < 0) {
    alertas.push(
      `Caixa mensal negativo para o investidor (${investidor.sobraLiquidaMensal.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}/mês): a parcela do financiamento + taxa de administração superam a receita líquida do carro.`
    );
  }
  if (investidor.saldoDevedorNoFim > 100) {
    alertas.push(
      `Saldo devedor aberto no fim de ${p.horizonteMeses}m (R$ ${Math.round(investidor.saldoDevedorNoFim).toLocaleString('pt-BR')}): alinhe o prazo do financiamento do investidor (${p.prazoFinanciamentoMeses}m) ao prazo do contrato (${p.horizonteMeses}m).`
    );
  }
  if (rodavolt.lucroLiquidoMensalTotal <= 0) {
    alertas.push(
      `Margem da RodaVolt zerada ou negativa: a taxa cobrada por carro não está cobrindo impostos + custo operacional + equipe fixa. Ajuste a taxa ou aumente a quantidade de carros geridos.`
    );
  }
  if (p.modalidade === 'assinatura' && p.valorOpcaoCompraFinal === 0) {
    alertas.push(
      `Blindagem jurídica na Assinatura de Terceiros: formalize um Contrato de Administração (Mandato Mercantil) entre o amigo e a RodaVolt + Contrato de Locação com Opção de Compra residual definida ao motorista (evita bitributação e enquadramento como leasing irregular).`
    );
  }

  let status: 'ganha_ganha' | 'atencao_investidor' | 'atencao_rodavolt' = 'ganha_ganha';
  let titulo = 'Modelo Ganha-Ganha: excelente para o investidor e lucrativo para a RodaVolt (CAPEX R$ 0)';
  let resumo = `Seu amigo coloca ${investidor.capitalInvestido.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })} e recebe ${(investidor.rentabAnualComCdiPct ?? 0).toFixed(1).replace('.', ',')}% a.a. (${investidor.pctDoCdiComCdi !== null ? `${Math.round(investidor.pctDoCdiComCdi)}% do CDI` : '—'}), enquanto a RodaVolt lucra ${rodavolt.lucroLiquidoMensalTotal.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}/mês (${rodavolt.lucroLiquidoAnualRecorrente.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}/ano) gerindo ${rodavolt.quantidadeCarros} ${rodavolt.quantidadeCarros === 1 ? 'carro' : 'carros'} sem imobilizar capital próprio.`;

  if (rodavolt.lucroLiquidoMensalTotal <= 0) {
    status = 'atencao_rodavolt';
    titulo = 'Atenção: a taxa atual não fecha a conta da RodaVolt';
    resumo = 'Aumente a taxa de gestão, reduza o custo fixo/por carro ou ganhe escala com mais veículos de terceiros.';
  } else if (!investidor.fechaParaInvestidor) {
    status = 'atencao_investidor';
    titulo = 'Atenção: neste formato o investidor rende menos que o CDI';
    resumo = 'Para atrair amigos e investidores de forma recorrente, ajuste a taxa na tabela de "Ponto doce" abaixo ou migre para Assinatura / Giro 0%.';
  }

  return {
    investidor,
    rodavolt,
    serieMensalInvestidor,
    projecaoEscala,
    comparativoTaxas,
    veredito: { status, titulo, resumo, alertas },
  };
}
