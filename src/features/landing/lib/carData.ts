export interface CarroCombustao {
  id: number;
  marca: string;
  modelo: string;
  ano: number;
  valor: number;
  consumoGasolina: number; // km/l cidade (Inmetro/PBE)
  consumoEtanol: number; // km/l cidade (Inmetro/PBE)
  custoRevisao10k: number; // Custo médio da revisão a cada 10.000 km
  custoPneuUnidade: number; // Custo unitário do pneu
  vidaUtilPneuKm: number; // Vida útil do pneu em uso intensivo (app)
  seguroMensal: number; // Estimativa mensal de seguro comercial/EAR (app)
  ipvaMensal: number; // IPVA Paraná 2026 (1,9% FIPE / 12)
  categoria: 'UberX' | 'Comfort';
}

export type TipoCombustivel = 'gasolina' | 'etanol';
export type PeriodoVisualizacao = 'semanal' | 'mensal' | 'anual';
export type PerfilRecarga = 'casa' | 'misto' | 'eletroposto';
export type ModoCompraProprio = 'financiado' | 'avista';

export interface PerfilRecargaConfig {
  id: PerfilRecarga;
  label: string;
  curto: string;
  custoKwh: number;
  descricao: string;
}

export interface Plano {
  id: number;
  slug: 'assinatura-36m' | '3-meses' | '6-meses' | '12-meses';
  tipo: 'assinatura' | 'aluguel';
  nome: string;
  nomeCurtoMobile?: string;
  meses: number;
  preco: number;
  desconto: number;
  recargasGratisMes: number;
  custosDivididos50?: boolean;
  destaque?: string;
  subtitulo?: string;
  beneficios: string[];
}

// === PARÂMETROS REAIS — MARINGÁ / PARANÁ 2026 ===
export const SEMANAS_POR_MES = 52 / 12;
export const SEMANAS_36_MESES = 156; // 3 anos exatos = 36 * (52 / 12)
export const SEMANAS_60_MESES = 260; // 5 anos exatos = 60 * (52 / 12)
export const IPVA_ALIQUOTA_PR = 0.019; // Alíquota geral IPVA Paraná 2026 (1,9%)
export const LICENCIAMENTO_ANUAL_PR = 95; // Licenciamento anual PR aproximado
export const FATOR_CONSUMO_APP = 0.88; // Uso real em app (AC ligado + trânsito urbano ≈ -12% vs Inmetro)

export interface ModeloEletrico {
  id: 'b03x' | 'aion-ut';
  nome: string;
  nomeCurto: string;
  categoria: string;
  bateriaKwh: number;
  autonomiaLabel: string;
  autonomiaKm: number;
  tempoCarregamento: string;
  potencia: string;
  consumoKwhKm: number; // Consumo estimado na tomada (uso urbano app + AC + perdas de recarga)
  recargaPadraoKwh: number; // 15%→85% (70% da bateria) para valorizar recargas grátis dos planos
  valorReferencia: number;
  premissaResumo: string;
  precoBase: number;
  disponivel: boolean;
  statusDisponibilidade: 'lancamento_em_breve' | 'indisponivel_momento';
  statusCurto: string;
  statusBadge: string;
  statusDetalhe: string;
  ctaFilaLabel: string;
  ctaFilaHref: string;
}

export const B03X_CONSUMO_KWH_KM = 0.155; // 15,5 kWh/100km na tomada (Leapmotor B03X 53 kWh + perdas recarga + AC urbano)
export const B03X_RECARGA_PADRAO_KWH = 37; // 15%→85% (70% de 53 kWh) para valorizar recargas grátis dos planos
export const B03X_VALOR_REFERENCIA = 150000; // Estimativa de referência de mercado Brasil (elétrico 0 km)

export const AION_UT_CONSUMO_KWH_KM = 0.165; // 16,5 kWh/100km na tomada (GAC AION UT Elite 60 kWh + perdas recarga + AC urbano)
export const AION_UT_RECARGA_PADRAO_KWH = 42; // 15%→85% (70% de 60 kWh) para valorizar recargas grátis dos planos
export const AION_UT_VALOR_REFERENCIA = 139900;

export const FRANQUIA_COMBUSTAO_KM_MES = 5000; // Franquia padrão de locadoras a combustão (Zarp/Movida)
export const EXCEDENTE_COMBUSTAO_RS_KM = 0.5; // Taxa média por km excedente acima de 5.000 km/mês

export const PRECO_GASOLINA_PADRAO = 6.45; // Média ANP Maringá / PR 2026
export const PRECO_ETANOL_PADRAO = 4.29; // Média ANP Maringá / PR 2026

export const TAXA_CDI_LIQUIDA_MENSAL = 0.009; // ~0,9% a.m. líquido pós-IR
export const FINANCIAMENTO_ENTRADA_PCT = 0.2;
export const FINANCIAMENTO_MESES = 48;
export const FINANCIAMENTO_JUROS_AM = 0.0185; // ~1,85% a.m. taxa média financiamento auto Brasil

export const perfisRecarga: Record<PerfilRecarga, PerfilRecargaConfig> = {
  casa: {
    id: 'casa',
    label: 'Em casa (Copel PR)',
    curto: 'Em casa',
    custoKwh: 0.95,
    descricao: 'Tarifa residencial Copel com impostos (~R$ 0,95/kWh)',
  },
  misto: {
    id: 'misto',
    label: 'Misto (70% casa + 30% rua)',
    curto: 'Misto',
    custoKwh: 1.3,
    descricao: 'Combinação realista de recarga doméstica + rápida DC (~R$ 1,30/kWh)',
  },
  eletroposto: {
    id: 'eletroposto',
    label: 'Eletroposto DC (público)',
    curto: 'Eletroposto DC',
    custoKwh: 1.9,
    descricao: 'Rede pública rápida DC no Paraná (~R$ 1,90/kWh)',
  },
};

function ipvaPrMensal(valorFipe: number): number {
  return Math.round((valorFipe * IPVA_ALIQUOTA_PR) / 12);
}

function seguroAppMensal(valorFipe: number, categoria: 'UberX' | 'Comfort'): number {
  const taxaAnual = categoria === 'Comfort' ? 0.058 : 0.06;
  return Math.max(310, Math.round((valorFipe * taxaAnual) / 12));
}

// === DADOS DE REFERÊNCIA — FIPE 2026 + INMETRO PBE + IPVA PR 1,9% + SEGURO EAR ===
export const carrosCombustao: CarroCombustao[] = [
  // === UBER X ===
  { id: 1, marca: 'Chevrolet', modelo: 'Onix 1.0 Turbo', ano: 2026, valor: 99776, consumoGasolina: 13.2, consumoEtanol: 9.2, custoRevisao10k: 540, custoPneuUnidade: 400, vidaUtilPneuKm: 40000, seguroMensal: seguroAppMensal(99776, 'UberX'), ipvaMensal: ipvaPrMensal(99776), categoria: 'UberX' },
  { id: 2, marca: 'Hyundai', modelo: 'HB20 1.0 Turbo', ano: 2026, valor: 110005, consumoGasolina: 12.8, consumoEtanol: 8.9, custoRevisao10k: 600, custoPneuUnidade: 420, vidaUtilPneuKm: 40000, seguroMensal: seguroAppMensal(110005, 'UberX'), ipvaMensal: ipvaPrMensal(110005), categoria: 'UberX' },
  { id: 3, marca: 'Fiat', modelo: 'Argo 1.0 Drive', ano: 2026, valor: 77212, consumoGasolina: 13.5, consumoEtanol: 9.4, custoRevisao10k: 450, custoPneuUnidade: 360, vidaUtilPneuKm: 40000, seguroMensal: seguroAppMensal(77212, 'UberX'), ipvaMensal: ipvaPrMensal(77212), categoria: 'UberX' },
  { id: 4, marca: 'Volkswagen', modelo: 'Polo 1.0 TSI', ano: 2026, valor: 103365, consumoGasolina: 12.5, consumoEtanol: 8.7, custoRevisao10k: 640, custoPneuUnidade: 450, vidaUtilPneuKm: 40000, seguroMensal: seguroAppMensal(103365, 'UberX'), ipvaMensal: ipvaPrMensal(103365), categoria: 'UberX' },
  { id: 5, marca: 'Renault', modelo: 'Sandero 1.0', ano: 2026, valor: 85000, consumoGasolina: 12.9, consumoEtanol: 9.0, custoRevisao10k: 420, custoPneuUnidade: 350, vidaUtilPneuKm: 40000, seguroMensal: seguroAppMensal(85000, 'UberX'), ipvaMensal: ipvaPrMensal(85000), categoria: 'UberX' },
  { id: 6, marca: 'Peugeot', modelo: '208 1.0', ano: 2026, valor: 100582, consumoGasolina: 13.0, consumoEtanol: 9.1, custoRevisao10k: 560, custoPneuUnidade: 420, vidaUtilPneuKm: 40000, seguroMensal: seguroAppMensal(100582, 'UberX'), ipvaMensal: ipvaPrMensal(100582), categoria: 'UberX' },
  { id: 15, marca: 'Hyundai', modelo: 'HB20 Sense 1.0', ano: 2026, valor: 81722, consumoGasolina: 13.3, consumoEtanol: 9.4, custoRevisao10k: 520, custoPneuUnidade: 380, vidaUtilPneuKm: 40000, seguroMensal: seguroAppMensal(81722, 'UberX'), ipvaMensal: ipvaPrMensal(81722), categoria: 'UberX' },
  { id: 16, marca: 'Volkswagen', modelo: 'Polo Track 1.0 MPI', ano: 2026, valor: 81080, consumoGasolina: 13.5, consumoEtanol: 9.4, custoRevisao10k: 560, custoPneuUnidade: 410, vidaUtilPneuKm: 40000, seguroMensal: seguroAppMensal(81080, 'UberX'), ipvaMensal: ipvaPrMensal(81080), categoria: 'UberX' },
  { id: 17, marca: 'Fiat', modelo: 'Mobi Like 1.0', ano: 2026, valor: 79060, consumoGasolina: 14.0, consumoEtanol: 9.7, custoRevisao10k: 390, custoPneuUnidade: 330, vidaUtilPneuKm: 40000, seguroMensal: seguroAppMensal(79060, 'UberX'), ipvaMensal: ipvaPrMensal(79060), categoria: 'UberX' },
  { id: 18, marca: 'Renault', modelo: 'Kwid Zen 1.0', ano: 2026, valor: 62249, consumoGasolina: 13.7, consumoEtanol: 9.5, custoRevisao10k: 390, custoPneuUnidade: 320, vidaUtilPneuKm: 40000, seguroMensal: seguroAppMensal(62249, 'UberX'), ipvaMensal: ipvaPrMensal(62249), categoria: 'UberX' },

  // === UBER COMFORT ===
  { id: 7, marca: 'Toyota', modelo: 'Corolla GLi 2.0', ano: 2026, valor: 152896, consumoGasolina: 11.8, consumoEtanol: 8.2, custoRevisao10k: 890, custoPneuUnidade: 580, vidaUtilPneuKm: 45000, seguroMensal: seguroAppMensal(152896, 'Comfort'), ipvaMensal: ipvaPrMensal(152896), categoria: 'Comfort' },
  { id: 8, marca: 'Honda', modelo: 'Civic 2.0', ano: 2026, valor: 165000, consumoGasolina: 11.2, consumoEtanol: 7.8, custoRevisao10k: 940, custoPneuUnidade: 640, vidaUtilPneuKm: 45000, seguroMensal: seguroAppMensal(165000, 'Comfort'), ipvaMensal: ipvaPrMensal(165000), categoria: 'Comfort' },
  { id: 9, marca: 'Chevrolet', modelo: 'Cruze Turbo', ano: 2026, valor: 145000, consumoGasolina: 10.8, consumoEtanol: 7.5, custoRevisao10k: 780, custoPneuUnidade: 500, vidaUtilPneuKm: 45000, seguroMensal: seguroAppMensal(145000, 'Comfort'), ipvaMensal: ipvaPrMensal(145000), categoria: 'Comfort' },
  { id: 10, marca: 'Volkswagen', modelo: 'Virtus TSI', ano: 2026, valor: 125000, consumoGasolina: 12.0, consumoEtanol: 8.4, custoRevisao10k: 650, custoPneuUnidade: 460, vidaUtilPneuKm: 42000, seguroMensal: seguroAppMensal(125000, 'Comfort'), ipvaMensal: ipvaPrMensal(125000), categoria: 'Comfort' },
  { id: 11, marca: 'Toyota', modelo: 'Yaris Sedan 1.5', ano: 2026, valor: 110000, consumoGasolina: 12.4, consumoEtanol: 8.6, custoRevisao10k: 700, custoPneuUnidade: 440, vidaUtilPneuKm: 42000, seguroMensal: seguroAppMensal(110000, 'Comfort'), ipvaMensal: ipvaPrMensal(110000), categoria: 'Comfort' },
  { id: 12, marca: 'Fiat', modelo: 'Cronos 1.3', ano: 2026, valor: 98990, consumoGasolina: 12.6, consumoEtanol: 8.8, custoRevisao10k: 490, custoPneuUnidade: 380, vidaUtilPneuKm: 40000, seguroMensal: seguroAppMensal(98990, 'Comfort'), ipvaMensal: ipvaPrMensal(98990), categoria: 'Comfort' },
  { id: 13, marca: 'Nissan', modelo: 'Versa 1.6', ano: 2026, valor: 122000, consumoGasolina: 11.5, consumoEtanol: 8.0, custoRevisao10k: 660, custoPneuUnidade: 420, vidaUtilPneuKm: 42000, seguroMensal: seguroAppMensal(122000, 'Comfort'), ipvaMensal: ipvaPrMensal(122000), categoria: 'Comfort' },
  { id: 14, marca: 'Caoa Chery', modelo: 'Arrizo 6 Pro', ano: 2026, valor: 128000, consumoGasolina: 11.0, consumoEtanol: 7.7, custoRevisao10k: 620, custoPneuUnidade: 490, vidaUtilPneuKm: 42000, seguroMensal: seguroAppMensal(128000, 'Comfort'), ipvaMensal: ipvaPrMensal(128000), categoria: 'Comfort' },
  { id: 19, marca: 'Hyundai', modelo: 'HB20S Sense 1.0', ano: 2026, valor: 95000, consumoGasolina: 12.8, consumoEtanol: 8.9, custoRevisao10k: 580, custoPneuUnidade: 400, vidaUtilPneuKm: 40000, seguroMensal: seguroAppMensal(95000, 'Comfort'), ipvaMensal: ipvaPrMensal(95000), categoria: 'Comfort' },
  { id: 20, marca: 'Chevrolet', modelo: 'Onix Plus 1.0', ano: 2026, valor: 89143, consumoGasolina: 13.9, consumoEtanol: 9.7, custoRevisao10k: 540, custoPneuUnidade: 390, vidaUtilPneuKm: 40000, seguroMensal: seguroAppMensal(89143, 'Comfort'), ipvaMensal: ipvaPrMensal(89143), categoria: 'Comfort' },

  // === USADOS / SEMINOVOS ===
  { id: 21, marca: 'Toyota', modelo: 'Etios Sedan 1.5 (2020)', ano: 2020, valor: 64000, consumoGasolina: 12.5, consumoEtanol: 8.7, custoRevisao10k: 490, custoPneuUnidade: 370, vidaUtilPneuKm: 45000, seguroMensal: seguroAppMensal(64000, 'Comfort'), ipvaMensal: ipvaPrMensal(64000), categoria: 'Comfort' },
  { id: 22, marca: 'Volkswagen', modelo: 'Voyage 1.6 (2020)', ano: 2020, valor: 53000, consumoGasolina: 11.5, consumoEtanol: 8.0, custoRevisao10k: 450, custoPneuUnidade: 350, vidaUtilPneuKm: 40000, seguroMensal: seguroAppMensal(53000, 'UberX'), ipvaMensal: ipvaPrMensal(53000), categoria: 'UberX' },
  { id: 23, marca: 'Renault', modelo: 'Logan 1.6 (2020)', ano: 2020, valor: 50000, consumoGasolina: 11.8, consumoEtanol: 8.2, custoRevisao10k: 430, custoPneuUnidade: 340, vidaUtilPneuKm: 40000, seguroMensal: seguroAppMensal(50000, 'UberX'), ipvaMensal: ipvaPrMensal(50000), categoria: 'UberX' },
];

export const planos: Plano[] = [
  {
    id: 1,
    slug: 'assinatura-36m',
    tipo: 'assinatura',
    nome: 'Assinatura 36m',
    nomeCurtoMobile: '36m Seu',
    meses: 36,
    preco: 1700,
    desconto: 0,
    recargasGratisMes: 0,
    custosDivididos50: true,
    destaque: 'CARRO 0 KM SEU EM 36 MESES',
    subtitulo: 'Tire um 0 km · Custos 50/50 · Fica com você',
    beneficios: [
      'Tire um carro elétrico 0 km e fique com ele em 36 meses',
      'Ao final do contrato, o carro 0 km passa para o seu nome',
      'Todos os custos divididos ao meio (50/50) até o fim',
      'Seguro, IPVA, revisões e pneus rachados 50/50',
      'App Motorista + Zé Volt inclusos no contrato',
    ],
  },
  {
    id: 2,
    slug: '3-meses',
    tipo: 'aluguel',
    nome: '3 Meses',
    meses: 3,
    preco: 1500,
    desconto: 0,
    recargasGratisMes: 0,
    subtitulo: 'Aluguel tradicional',
    beneficios: [
      'Fidelidade de 3 meses',
      'Carro revisado e segurado (100% incluso)',
      'Manutenção preventiva inclusa',
      'Caução de garantia no contrato',
    ],
  },
  {
    id: 3,
    slug: '6-meses',
    tipo: 'aluguel',
    nome: '6 Meses',
    meses: 6,
    preco: 1400,
    desconto: 7,
    recargasGratisMes: 1,
    destaque: 'RECOMENDADO',
    subtitulo: 'Aluguel tradicional',
    beneficios: [
      'Fidelidade de 6 meses',
      'Carro revisado e segurado (100% incluso)',
      'Manutenção preventiva inclusa',
      'Bônus ref.: 1 recarga/mês (regras no contrato)',
    ],
  },
  {
    id: 4,
    slug: '12-meses',
    tipo: 'aluguel',
    nome: '12 Meses',
    meses: 12,
    preco: 1300,
    desconto: 13,
    recargasGratisMes: 2,
    destaque: 'MENOR SEMANAL',
    subtitulo: 'Aluguel tradicional',
    beneficios: [
      'Fidelidade de 12 meses',
      'Carro revisado e segurado (100% incluso)',
      'Manutenção preventiva inclusa',
      'Bônus ref.: 2 recargas/mês (regras no contrato)',
    ],
  },
];

export const PLANO_ASSINATURA = planos[0];
export const PRECO_BASE_ALUGUEL = 1500;
export const MENOR_PRECO_SEMANAL = Math.min(...planos.map((p) => p.preco));
export const DATA_REFERENCIA_PREMISSAS = 'Abr/2026';


export const modelos: ModeloEletrico[] = [
  {
    id: 'b03x',
    nome: 'Leapmotor B03X',
    nomeCurto: 'Leapmotor B03X',
    categoria: '100% Elétrico',
    bateriaKwh: 53,
    autonomiaLabel: 'até 382 km WLTP',
    autonomiaKm: 382,
    tempoCarregamento: '30→80% em ~16 min (carga rápida DC)',
    potencia: '197 cv',
    consumoKwhKm: B03X_CONSUMO_KWH_KM,
    recargaPadraoKwh: B03X_RECARGA_PADRAO_KWH,
    valorReferencia: B03X_VALOR_REFERENCIA,
    premissaResumo: '15,5 kWh/100 km na tomada (estimativa; bateria LFP 53 kWh / até 382 km WLTP)',
    precoBase: MENOR_PRECO_SEMANAL,
    disponivel: false,
    statusDisponibilidade: 'lancamento_em_breve',
    statusCurto: 'Lançamento em breve',
    statusBadge: 'Lançamento em breve · Carro 0 km',
    statusDetalhe:
      'O Leapmotor B03X será lançado em breve e teremos este carro 0 km na frota RodaVolt. Você pode tirar o B03X 0 km no aluguel ou na Assinatura 36 meses — onde esse carro 0 km passa a ser seu no final.',
    ctaFilaLabel: 'Entrar na fila do B03X (0 km)',
    ctaFilaHref: '/quero-alugar?fila=b03x',
  },
  {
    id: 'aion-ut',
    nome: 'GAC AION UT Elite',
    nomeCurto: 'AION UT Elite',
    categoria: '100% Elétrico',
    bateriaKwh: 60,
    autonomiaLabel: '310 km Inmetro',
    autonomiaKm: 310,
    tempoCarregamento: '30→80% em 24 min (carga rápida DC)',
    potencia: '204 cv',
    consumoKwhKm: AION_UT_CONSUMO_KWH_KM,
    recargaPadraoKwh: AION_UT_RECARGA_PADRAO_KWH,
    valorReferencia: AION_UT_VALOR_REFERENCIA,
    premissaResumo: '16,5 kWh/100 km na tomada (estimativa; Inmetro 60 kWh / 310 km)',
    precoBase: MENOR_PRECO_SEMANAL,
    disponivel: false,
    statusDisponibilidade: 'indisponivel_momento',
    statusCurto: 'Indisponível no momento',
    statusBadge: 'Indisponível no momento · Fila aberta',
    statusDetalhe:
      'Nosso GAC AION UT Elite está locado no momento. Entre na fila de espera para ser avisado em primeira mão assim que ficar disponível.',
    ctaFilaLabel: 'Entrar na fila do AION UT',
    ctaFilaHref: '/quero-alugar?fila=aion-ut',
  },
];

// Aluguel semanal de referência para carros a combustão (franquia 5.000 km/mês — Zarp/Movida 2026)
export const aluguelCombustaoSemanal: Record<CarroCombustao['categoria'], number> = {
  UberX: 790,
  Comfort: 1050,
};

/** Depreciação anual realista para uso em app: 12%/ano até 1.500 km/mês, escalando até 28%/ano em 8.000 km/mês. */
export function calcularDepreciacaoAnualPct(kmMensal: number): number {
  const extraKm = Math.max(0, kmMensal - 1500);
  const taxa = 0.12 + (extraKm / 6500) * 0.16;
  return Math.min(0.28, Math.max(0.12, taxa));
}

export interface OpcoesCalculoEconomia {
  perfilRecarga?: PerfilRecarga;
  modoProprio?: ModoCompraProprio;
  custoKwhCustom?: number;
  modeloEletrico?: ModeloEletrico;
}

function calcularCustosCompartilhadosEletrico50Mensal(kmMensal: number, modeloEletrico: ModeloEletrico) {
  const revisao = 280 * (kmMensal / 10000) * 0.5;
  const pneus = (kmMensal / 45000) * 4 * 520 * 0.5;
  const manutencaoGeral = kmMensal * 0.04 * 0.5;
  const seguro = seguroAppMensal(modeloEletrico.valorReferencia, 'Comfort') * 0.5;
  const ipva = (ipvaPrMensal(modeloEletrico.valorReferencia) + LICENCIAMENTO_ANUAL_PR / 12) * 0.5;
  return {
    revisao,
    pneus,
    manutencaoGeral,
    seguro,
    ipva,
    totalMensal: revisao + pneus + manutencaoGeral + seguro + ipva,
  };
}

export const calcularEconomia = (
  carro: CarroCombustao,
  kmMensal: number,
  precoCombustivel: number,
  planoSelecionado: Plano,
  tipoCombustivel: TipoCombustivel = 'gasolina',
  opcoes: OpcoesCalculoEconomia = {}
) => {
  const perfilRecarga: PerfilRecarga = opcoes.perfilRecarga ?? 'misto';
  const modoProprio: ModoCompraProprio = opcoes.modoProprio ?? 'financiado';

  const consumoInmetro = tipoCombustivel === 'gasolina' ? carro.consumoGasolina : carro.consumoEtanol;
  const consumoReal = Math.round(consumoInmetro * FATOR_CONSUMO_APP * 10) / 10;

  // === 1. CARRO PRÓPRIO A COMBUSTÃO ===
  const litrosMensal = kmMensal / consumoReal;
  const gastoCombustivel = litrosMensal * precoCombustivel;

  const taxaDepreciacaoAnual = calcularDepreciacaoAnualPct(kmMensal);
  const depreciacaoMensal = (carro.valor * taxaDepreciacaoAnual) / 12;

  const custoRevisaoMensal = carro.custoRevisao10k * (kmMensal / 10000);
  const custoPneusMensal = (kmMensal / carro.vidaUtilPneuKm) * 4 * carro.custoPneuUnidade;
  const manutencaoGeralMensal = kmMensal * 0.1; // Uso severo: freios, suspensão, embreagem/fluido, bateria 12V, alinhamento
  const ipvaELicenciamentoMensal = carro.ipvaMensal + LICENCIAMENTO_ANUAL_PR / 12;

  // Custo financeiro/capital na coluna do carro próprio (sem descontar "dinheiro imaginário" das colunas alugadas):
  // - Financiado: juros médios mensais de financiamento 48x (80% financiado a 1,85% a.m.) + custo de oportunidade da entrada (20%).
  //   Não soma amortização do principal porque a depreciação já mede o consumo do ativo.
  // - Quitado à vista: custo de oportunidade líquido pós-IR (0,9% a.m. CDI) do capital imobilizado.
  let custoCapitalMensal: number;
  if (modoProprio === 'financiado') {
    const entrada = carro.valor * FINANCIAMENTO_ENTRADA_PCT;
    const financiado = carro.valor - entrada;
    const i = FINANCIAMENTO_JUROS_AM;
    const n = FINANCIAMENTO_MESES;
    const parcela = (financiado * i) / (1 - Math.pow(1 + i, -n));
    const jurosMedioMensal = (parcela * n - financiado) / n;
    custoCapitalMensal = jurosMedioMensal + entrada * TAXA_CDI_LIQUIDA_MENSAL;
  } else {
    custoCapitalMensal = carro.valor * TAXA_CDI_LIQUIDA_MENSAL;
  }

  const totalCarroProprio =
    gastoCombustivel +
    depreciacaoMensal +
    custoRevisaoMensal +
    custoPneusMensal +
    manutencaoGeralMensal +
    carro.seguroMensal +
    ipvaELicenciamentoMensal +
    custoCapitalMensal;

  // === 2. CARRO ALUGADO A COMBUSTÃO (100% desembolso real) ===
  const aluguelCombustaoBase = aluguelCombustaoSemanal[carro.categoria] * SEMANAS_POR_MES;
  const excedenteKmMensal = Math.max(0, kmMensal - FRANQUIA_COMBUSTAO_KM_MES) * EXCEDENTE_COMBUSTAO_RS_KM;
  const aluguelCombustaoMensal = aluguelCombustaoBase + excedenteKmMensal;
  const totalAlugadoCombustao = aluguelCombustaoMensal + gastoCombustivel;

  // === 3. ELÉTRICO RODAVOLT (100% desembolso real, já aplicando recargas grátis do plano e regra 50/50 na Assinatura 36m) ===
  const modeloEletrico = opcoes.modeloEletrico ?? modelos[0];
  const custoKwhUsado = opcoes.custoKwhCustom ?? perfisRecarga[perfilRecarga].custoKwh;
  const aluguelMensal = planoSelecionado.preco * SEMANAS_POR_MES;
  const energiaBruta = kmMensal * modeloEletrico.consumoKwhKm * custoKwhUsado;
  const descontoRecargasGratis = planoSelecionado.recargasGratisMes * modeloEletrico.recargaPadraoKwh * custoKwhUsado;
  const gastoEletricidade = Math.max(0, energiaBruta - descontoRecargasGratis);

  const ehAssinatura50 = Boolean(planoSelecionado.custosDivididos50);
  const custos50 = ehAssinatura50
    ? calcularCustosCompartilhadosEletrico50Mensal(kmMensal, modeloEletrico)
    : { revisao: 0, pneus: 0, manutencaoGeral: 0, seguro: 0, ipva: 0, totalMensal: 0 };
  const revisaoEletrico = custos50.revisao;
  const pneusEletrico = custos50.pneus;
  const manutencaoGeralEletrico = custos50.manutencaoGeral;
  const seguroEletrico = custos50.seguro;
  const ipvaEletrico = custos50.ipva;
  const custosCompartilhadosEletrico = custos50.totalMensal;

  const totalAluguel = aluguelMensal + gastoEletricidade + custosCompartilhadosEletrico;

  // Diferenças reais
  const economiaMensalVsProprio = totalCarroProprio - totalAluguel;
  const economiaAnualVsProprio = economiaMensalVsProprio * 12;
  const economiaSemanalVsProprio = economiaMensalVsProprio / SEMANAS_POR_MES;

  const economiaMensalVsAlugado = totalAlugadoCombustao - totalAluguel;
  const economiaAnualVsAlugado = economiaMensalVsAlugado * 12;
  const economiaSemanalVsAlugado = economiaMensalVsAlugado / SEMANAS_POR_MES;

  return {
    combustao: {
      combustivel: gastoCombustivel,
      depreciacao: depreciacaoMensal,
      taxaDepreciacaoAnualPct: Math.round(taxaDepreciacaoAnual * 100),
      revisao: custoRevisaoMensal,
      pneus: custoPneusMensal,
      manutencaoGeral: manutencaoGeralMensal,
      seguro: carro.seguroMensal,
      ipva: ipvaELicenciamentoMensal,
      custoCapital: custoCapitalMensal,
      total: totalCarroProprio,
      consumoInmetro,
      consumoUsado: consumoReal,
    },
    combustaoAlugado: {
      aluguelBase: aluguelCombustaoBase,
      excedenteKm: excedenteKmMensal,
      aluguel: aluguelCombustaoMensal,
      combustivel: gastoCombustivel,
      total: totalAlugadoCombustao,
    },
    eletrico: {
      aluguel: aluguelMensal,
      energiaBruta,
      descontoRecargasGratis,
      energia: gastoEletricidade,
      custoKwhUsado,
      revisao: revisaoEletrico,
      pneus: pneusEletrico,
      manutencaoGeral: manutencaoGeralEletrico,
      seguro: seguroEletrico,
      ipva: ipvaEletrico,
      custosCompartilhados: custosCompartilhadosEletrico,
      ehAssinatura50,
      total: totalAluguel,
    },
    economiaMensal: economiaMensalVsProprio,
    economiaSemanal: economiaSemanalVsProprio,
    economiaAnual: economiaAnualVsProprio,
    percentualEconomia: totalCarroProprio > 0 ? ((economiaMensalVsProprio / totalCarroProprio) * 100).toFixed(0) : '0',
    economiaMensalVsAlugado,
    economiaSemanalVsAlugado,
    economiaAnualVsAlugado,
    percentualEconomiaVsAlugado:
      totalAlugadoCombustao > 0 ? ((economiaMensalVsAlugado / totalAlugadoCombustao) * 100).toFixed(0) : '0',
    aluguelCombustaoSemanal: aluguelCombustaoSemanal[carro.categoria],
  };
};

/** Mesma engine energética da Landing para a Calculadora Rápida — 100% coerente com o Comparador. */
export function calcularComparativoRapidoEnergia(
  gastoCombustivelMensal: number,
  perfilRecarga: PerfilRecarga = 'misto',
  tipoCombustivel: TipoCombustivel = 'gasolina'
) {
  // Referência urbana real de app com AC ligado (11,0 km/L gasolina | 7,7 km/L etanol)
  const consumoUrbanoRef = tipoCombustivel === 'gasolina' ? 11.0 : 7.7;
  const precoRef = tipoCombustivel === 'gasolina' ? PRECO_GASOLINA_PADRAO : PRECO_ETANOL_PADRAO;
  const custoKmCombustao = precoRef / consumoUrbanoRef;

  const custoKwh = perfisRecarga[perfilRecarga].custoKwh;
  const custoKmEletrico = B03X_CONSUMO_KWH_KM * custoKwh;

  const kmEstimadoMes = Math.round(gastoCombustivelMensal / custoKmCombustao);
  const ratio = custoKmEletrico / custoKmCombustao;
  const gastoEletrico = Math.round(gastoCombustivelMensal * ratio);
  const economia = Math.max(0, gastoCombustivelMensal - gastoEletrico);
  const percentual = gastoCombustivelMensal > 0 ? Math.round((economia / gastoCombustivelMensal) * 100) : 0;

  return {
    kmEstimadoMes,
    custoKmCombustao,
    custoKmEletrico,
    custoKwh,
    gastoEletrico,
    economia,
    percentual,
    ratio,
  };
}

export function calcularComparativoPatrimonio36m(
  planoAluguel: Plano,
  valorPatrimonioMes36: number,
  kmMensalRef = 6000,
  modeloEletrico: ModeloEletrico = modelos[0]
) {
  const totalAluguel36m = planoAluguel.preco * SEMANAS_36_MESES;
  const custoMensalAluguelMes37 = planoAluguel.preco * SEMANAS_POR_MES;

  const custos50 = calcularCustosCompartilhadosEletrico50Mensal(kmMensalRef, modeloEletrico);
  const totalParcelasAssinatura36m = PLANO_ASSINATURA.preco * SEMANAS_36_MESES;
  const custosCompartilhadosMensal = custos50.totalMensal;
  const custosCompartilhados36m = custosCompartilhadosMensal * 36;
  const totalDesembolsoAssinatura36m = totalParcelasAssinatura36m + custosCompartilhados36m;
  const custoLiquidoAssinatura36m = totalDesembolsoAssinatura36m - valorPatrimonioMes36;

  const economiaLiquidaVsAluguel = totalAluguel36m - custoLiquidoAssinatura36m;
  const diferencaSemanalAprox = (totalDesembolsoAssinatura36m - totalAluguel36m) / SEMANAS_36_MESES;

  return {
    aluguel: {
      plano: planoAluguel,
      totalAluguel36m,
      custosExtras36m: 0,
      patrimonioMes36: 0,
      custoLiquido36m: totalAluguel36m,
      custoSemanalMes37: planoAluguel.preco,
      custoMensalMes37: custoMensalAluguelMes37,
    },
    assinatura: {
      plano: PLANO_ASSINATURA,
      totalParcelas36m: totalParcelasAssinatura36m,
      custosCompartilhadosMensal,
      custosCompartilhados36m,
      totalDesembolso36m: totalDesembolsoAssinatura36m,
      patrimonioMes36: valorPatrimonioMes36,
      custoLiquido36m: custoLiquidoAssinatura36m,
      custoSemanalMes37: 0,
      custoMensalMes37: 0,
    },
    economiaLiquidaVsAluguel,
    diferencaSemanalAprox,
    kmMensalRef,
    modeloEletrico,
  };
}

export interface PontoAnual5Anos {
  ano: number;
  label: string;
  fase: string;
  aluguelAno: number;
  assinaturaAno: number;
  economiaAno: number;
}

export interface PontoAcumulado5Anos {
  ano: number;
  label: string;
  aluguelAcumulado: number;
  assinaturaDesembolso: number;
  assinaturaLiquido: number;
  patrimonioEstimado: number;
}

export function calcularComparativo5Anos(
  planoAluguel: Plano,
  valorPatrimonioAno3: number,
  kmMensalRef = 6000,
  modeloEletrico: ModeloEletrico = modelos[0]
) {
  const gastoAnualAluguel = planoAluguel.preco * 52;
  const aluguelTotal3Anos = gastoAnualAluguel * 3;
  const aluguelTotalAnos4e5 = gastoAnualAluguel * 2;
  const aluguelTotal5Anos = gastoAnualAluguel * 5;

  const custos50 = calcularCustosCompartilhadosEletrico50Mensal(kmMensalRef, modeloEletrico);
  const custos50Mensal = custos50.totalMensal;
  const custos100Mensal = custos50Mensal * 2;

  const parcelasAssinaturaAno = PLANO_ASSINATURA.preco * 52;
  const custos50Ano = custos50Mensal * 12;
  const gastoAnualAssinaturaAnos1a3 = parcelasAssinaturaAno + custos50Ano;
  const assinaturaTotal3Anos = gastoAnualAssinaturaAnos1a3 * 3;

  // Anos 4 e 5: carro quitado no nome do motorista — R$ 0 de aluguel semanal, pagando 100% dos custos próprios
  const gastoAnualAssinaturaAnos4e5 = custos100Mensal * 12;
  const assinaturaTotalAnos4e5 = gastoAnualAssinaturaAnos4e5 * 2;
  const assinaturaTotal5Anos = assinaturaTotal3Anos + assinaturaTotalAnos4e5;

  // Patrimônio estimado: transferido no final do Ano 3; depreciação adicional realista (~10%/ano) nos Anos 4 e 5
  const patrimonioAno3 = valorPatrimonioAno3;
  const patrimonioAno4 = Math.round((valorPatrimonioAno3 * 0.9) / 1000) * 1000;
  const patrimonioAno5 = Math.round((valorPatrimonioAno3 * 0.8) / 1000) * 1000;

  const economiaCaixaAnos4e5 = aluguelTotalAnos4e5 - assinaturaTotalAnos4e5;
  const economiaMensalAnos4e5 = economiaCaixaAnos4e5 / 24;
  const economiaCaixa5Anos = aluguelTotal5Anos - assinaturaTotal5Anos;
  const custoLiquidoAssinatura5Anos = assinaturaTotal5Anos - patrimonioAno5;
  const vantagemTotal5Anos = aluguelTotal5Anos - custoLiquidoAssinatura5Anos;
  const reducaoAnualAnos4e5Pct = Math.round(
    ((gastoAnualAssinaturaAnos1a3 - gastoAnualAssinaturaAnos4e5) / gastoAnualAssinaturaAnos1a3) * 100
  );

  const serieAnual: PontoAnual5Anos[] = [1, 2, 3, 4, 5].map((ano) => {
    const semAluguel = ano >= 4;
    const assinaturaAno = Math.round(semAluguel ? gastoAnualAssinaturaAnos4e5 : gastoAnualAssinaturaAnos1a3);
    const aluguelAno = Math.round(gastoAnualAluguel);
    return {
      ano,
      label: `Ano ${ano}`,
      fase: ano === 3 ? 'Carro 0 km seu!' : semAluguel ? 'Sem aluguel' : 'Assinatura 50/50',
      aluguelAno,
      assinaturaAno,
      economiaAno: aluguelAno - assinaturaAno,
    };
  });

  const serieAcumulada: PontoAcumulado5Anos[] = [0, 1, 2, 3, 4, 5].map((ano) => {
    const aluguelAcumulado = Math.round(gastoAnualAluguel * ano);
    const assinaturaDesembolso = Math.round(
      ano <= 3
        ? gastoAnualAssinaturaAnos1a3 * ano
        : assinaturaTotal3Anos + gastoAnualAssinaturaAnos4e5 * (ano - 3)
    );
    const patrimonioEstimado =
      ano < 3 ? 0 : ano === 3 ? patrimonioAno3 : ano === 4 ? patrimonioAno4 : patrimonioAno5;
    return {
      ano,
      label: ano === 0 ? 'Início' : `Ano ${ano}`,
      aluguelAcumulado,
      assinaturaDesembolso,
      assinaturaLiquido: Math.round(assinaturaDesembolso - patrimonioEstimado),
      patrimonioEstimado,
    };
  });

  return {
    aluguel: {
      plano: planoAluguel,
      gastoAnual: gastoAnualAluguel,
      total3Anos: aluguelTotal3Anos,
      totalAnos4e5: aluguelTotalAnos4e5,
      total5Anos: aluguelTotal5Anos,
      patrimonioAno3: 0,
      patrimonioAno5: 0,
      custoLiquido5Anos: aluguelTotal5Anos,
      custoSemanalAno6: planoAluguel.preco,
    },
    assinatura: {
      plano: PLANO_ASSINATURA,
      custos50Mensal,
      custos100Mensal,
      parcelas3Anos: PLANO_ASSINATURA.preco * SEMANAS_36_MESES,
      custos50Em3Anos: custos50Ano * 3,
      gastoAnualAnos1a3: gastoAnualAssinaturaAnos1a3,
      total3Anos: assinaturaTotal3Anos,
      gastoAnualAnos4e5: gastoAnualAssinaturaAnos4e5,
      totalAnos4e5: assinaturaTotalAnos4e5,
      total5Anos: assinaturaTotal5Anos,
      patrimonioAno3,
      patrimonioAno5,
      custoLiquido5Anos: custoLiquidoAssinatura5Anos,
      custoSemanalAno6: 0,
    },
    economiaCaixaAnos4e5,
    economiaMensalAnos4e5,
    economiaCaixa5Anos,
    vantagemTotal5Anos,
    reducaoAnualAnos4e5Pct,
    serieAnual,
    serieAcumulada,
    kmMensalRef,
    modeloEletrico,
  };
}

export const formatarMoeda = (valor: number): string => {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(valor);
};
