/**
 * Simulador financeiro e operacional de Eletroposto RodaVolt (Maringá/PR · Copel).
 *
 * Premissas transparentes e ajustáveis para estudo de viabilidade antes da obra:
 * - Considera receita separada de Frota RodaVolt (tarifa subsidiada de retenção) e Público externo.
 * - Deduz custo de energia Copel, taxa de gateway/OCPP, Simples Nacional estimado e custos fixos.
 * - Compara o retorno mensal/anual direto contra o mesmo capital aplicado em CDI líquido (15% IR).
 */

export type PresetEletropostoId = 'hub_compacto' | 'estacao_rapida' | 'hub_bandeira';

export interface PremissasEletroposto {
  qtdAc22: number;
  qtdDc60: number;
  qtdDc120: number;
  custoUnitAc22: number;
  custoUnitDc60: number;
  custoUnitDc120: number;
  custoInfraObra: number;
  sessoesDiaFrota: number;
  sessoesDiaPublico: number;
  kwhMedioPorSessao: number;
  diasOperacaoMes: number;
  custoKwhCopel: number;
  tarifaKwhFrota: number;
  tarifaKwhPublico: number;
  tarifaConcorrenciaReferencia: number;
  custoFixoMensal: number;
  taxaGatewayOcppPct: number;
  aliquotaImpostoPct: number;
  cdiAnualBrutoPct: number;
}

export interface PresetEletroposto {
  id: PresetEletropostoId;
  nome: string;
  subtitulo: string;
  destaque: string;
  premissas: PremissasEletroposto;
}

export const PRESETS_ELETROPOSTO: PresetEletroposto[] = [
  {
    id: 'hub_compacto',
    nome: 'Hub Compacto Frota',
    subtitulo: '2× AC 22 kW · Base operacional',
    destaque: 'Entrada enxuta',
    premissas: {
      qtdAc22: 2,
      qtdDc60: 0,
      qtdDc120: 0,
      custoUnitAc22: 14_000,
      custoUnitDc60: 115_000,
      custoUnitDc120: 195_000,
      custoInfraObra: 32_000,
      sessoesDiaFrota: 4,
      sessoesDiaPublico: 4,
      kwhMedioPorSessao: 30,
      diasOperacaoMes: 30,
      custoKwhCopel: 0.88,
      tarifaKwhFrota: 1.45,
      tarifaKwhPublico: 2.15,
      tarifaConcorrenciaReferencia: 2.4,
      custoFixoMensal: 2_200,
      taxaGatewayOcppPct: 3.5,
      aliquotaImpostoPct: 6.0,
      cdiAnualBrutoPct: 13.5,
    },
  },
  {
    id: 'estacao_rapida',
    nome: 'Estação Rápida Maringá',
    subtitulo: '1× DC 60 kW + 2× AC 22 kW',
    destaque: 'Recomendado',
    premissas: {
      qtdAc22: 2,
      qtdDc60: 1,
      qtdDc120: 0,
      custoUnitAc22: 14_000,
      custoUnitDc60: 115_000,
      custoUnitDc120: 195_000,
      custoInfraObra: 87_000,
      sessoesDiaFrota: 6,
      sessoesDiaPublico: 12,
      kwhMedioPorSessao: 32,
      diasOperacaoMes: 30,
      custoKwhCopel: 0.82,
      tarifaKwhFrota: 1.45,
      tarifaKwhPublico: 2.29,
      tarifaConcorrenciaReferencia: 2.4,
      custoFixoMensal: 5_800,
      taxaGatewayOcppPct: 3.5,
      aliquotaImpostoPct: 6.0,
      cdiAnualBrutoPct: 13.5,
    },
  },
  {
    id: 'hub_bandeira',
    nome: 'Eletroposto Bandeira',
    subtitulo: '2× DC 120 kW + 2× AC 22 kW',
    destaque: 'Escala regional',
    premissas: {
      qtdAc22: 2,
      qtdDc60: 0,
      qtdDc120: 2,
      custoUnitAc22: 14_000,
      custoUnitDc60: 115_000,
      custoUnitDc120: 195_000,
      custoInfraObra: 182_000,
      sessoesDiaFrota: 10,
      sessoesDiaPublico: 28,
      kwhMedioPorSessao: 35,
      diasOperacaoMes: 30,
      custoKwhCopel: 0.74,
      tarifaKwhFrota: 1.39,
      tarifaKwhPublico: 2.39,
      tarifaConcorrenciaReferencia: 2.4,
      custoFixoMensal: 11_500,
      taxaGatewayOcppPct: 3.5,
      aliquotaImpostoPct: 6.0,
      cdiAnualBrutoPct: 13.5,
    },
  },
];

export interface ResultadoEletroposto {
  potenciaInstaladaKw: number;
  totalVagas: number;
  capexEquipamentos: number;
  capexInfra: number;
  capexTotal: number;
  sessoesMesFrota: number;
  sessoesMesPublico: number;
  sessoesMesTotal: number;
  kwhMesFrota: number;
  kwhMesPublico: number;
  kwhMesTotal: number;
  receitaMensalFrota: number;
  receitaMensalPublico: number;
  receitaMensalBruta: number;
  custoEnergiaMensal: number;
  taxaGatewayMensal: number;
  impostoMensal: number;
  custoFixoMensal: number;
  custoTotalMensal: number;
  lucroLiquidoMensal: number;
  lucroLiquidoAnual: number;
  margemLiquidaPct: number;
  margemContribuicaoPorKwh: number;
  pontoEquilibrioSessoesDia: number;
  paybackMeses: number | null;
  roiAnualPct: number;
  cdiLiquidoMensal: number;
  cdiLiquidoAnualPct: number;
  vantagemSobreCdiMensal: number;
  economiaMensalMotoristasFrota: number;
}

export function calcularEletroposto(p: PremissasEletroposto): ResultadoEletroposto {
  const potenciaInstaladaKw = p.qtdAc22 * 22 + p.qtdDc60 * 60 + p.qtdDc120 * 120;
  const totalVagas = p.qtdAc22 + p.qtdDc60 + p.qtdDc120;

  const capexEquipamentos =
    p.qtdAc22 * p.custoUnitAc22 +
    p.qtdDc60 * p.custoUnitDc60 +
    p.qtdDc120 * p.custoUnitDc120;
  const capexInfra = Math.max(0, p.custoInfraObra);
  const capexTotal = capexEquipamentos + capexInfra;

  const dias = Math.max(1, p.diasOperacaoMes);
  const sessoesMesFrota = Math.max(0, p.sessoesDiaFrota) * dias;
  const sessoesMesPublico = Math.max(0, p.sessoesDiaPublico) * dias;
  const sessoesMesTotal = sessoesMesFrota + sessoesMesPublico;

  const kwhSessao = Math.max(1, p.kwhMedioPorSessao);
  const kwhMesFrota = sessoesMesFrota * kwhSessao;
  const kwhMesPublico = sessoesMesPublico * kwhSessao;
  const kwhMesTotal = kwhMesFrota + kwhMesPublico;

  const receitaMensalFrota = kwhMesFrota * Math.max(0, p.tarifaKwhFrota);
  const receitaMensalPublico = kwhMesPublico * Math.max(0, p.tarifaKwhPublico);
  const receitaMensalBruta = receitaMensalFrota + receitaMensalPublico;

  const custoEnergiaMensal = kwhMesTotal * Math.max(0, p.custoKwhCopel);
  const taxaGatewayMensal = receitaMensalBruta * (Math.max(0, p.taxaGatewayOcppPct) / 100);
  const impostoMensal = receitaMensalBruta * (Math.max(0, p.aliquotaImpostoPct) / 100);
  const custoFixoMensal = Math.max(0, p.custoFixoMensal);
  const custoTotalMensal = custoEnergiaMensal + taxaGatewayMensal + impostoMensal + custoFixoMensal;

  const lucroLiquidoMensal = receitaMensalBruta - custoTotalMensal;
  const lucroLiquidoAnual = lucroLiquidoMensal * 12;
  const margemLiquidaPct = receitaMensalBruta > 0 ? (lucroLiquidoMensal / receitaMensalBruta) * 100 : 0;

  const margemBrutaVariavel = receitaMensalBruta - custoEnergiaMensal - taxaGatewayMensal - impostoMensal;
  const margemContribuicaoPorKwh = kwhMesTotal > 0 ? margemBrutaVariavel / kwhMesTotal : 0;
  const margemPorSessao = margemContribuicaoPorKwh * kwhSessao;
  const pontoEquilibrioSessoesDia =
    margemPorSessao > 0 ? Math.ceil(custoFixoMensal / (margemPorSessao * dias)) : 0;

  const paybackMeses = lucroLiquidoMensal > 0 && capexTotal > 0 ? capexTotal / lucroLiquidoMensal : null;
  const roiAnualPct = capexTotal > 0 ? (lucroLiquidoAnual / capexTotal) * 100 : 0;

  // CDI líquido após alíquota padrão de 15% de IR para aplicações > 720 dias
  const cdiLiquidoAnualPct = Math.max(0, p.cdiAnualBrutoPct) * 0.85;
  const taxaMensalCdiLiquido = Math.pow(1 + cdiLiquidoAnualPct / 100, 1 / 12) - 1;
  const cdiLiquidoMensal = capexTotal * taxaMensalCdiLiquido;
  const vantagemSobreCdiMensal = lucroLiquidoMensal - cdiLiquidoMensal;

  const economiaPorKwhFrota = Math.max(0, p.tarifaConcorrenciaReferencia - p.tarifaKwhFrota);
  const economiaMensalMotoristasFrota = kwhMesFrota * economiaPorKwhFrota;

  return {
    potenciaInstaladaKw,
    totalVagas,
    capexEquipamentos,
    capexInfra,
    capexTotal,
    sessoesMesFrota,
    sessoesMesPublico,
    sessoesMesTotal,
    kwhMesFrota,
    kwhMesPublico,
    kwhMesTotal,
    receitaMensalFrota,
    receitaMensalPublico,
    receitaMensalBruta,
    custoEnergiaMensal,
    taxaGatewayMensal,
    impostoMensal,
    custoFixoMensal,
    custoTotalMensal,
    lucroLiquidoMensal,
    lucroLiquidoAnual,
    margemLiquidaPct,
    margemContribuicaoPorKwh,
    pontoEquilibrioSessoesDia,
    paybackMeses,
    roiAnualPct,
    cdiLiquidoMensal,
    cdiLiquidoAnualPct,
    vantagemSobreCdiMensal,
    economiaMensalMotoristasFrota,
  };
}
