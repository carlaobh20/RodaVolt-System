import type { MeuContrato } from '@/features/motorista-app/api/meuContrato';
import type { MeuAditivo, MinhaAssinatura, MinhaVersaoContrato } from '@/features/motorista-app/api/meuContratoJuridico';
import type { MeuLancamento, MeuPagamento } from '@/features/motorista-app/api/pagamentos';
import type { DespesaRow, GanhoRow, MetaConfig, ObjetivoRow, RecargaRow, SnapshotRow } from '@/features/motorista-app/api/financasPessoais';
import type { ConfigCopilotoRow, CorridaRow } from '@/features/motorista-app/api/corridasPessoais';
import type { ItemCarrinho, ItemDoMeuPedido, MeuPedido, ProdutoCatalogo } from '@/features/motorista-app/api/lojinha';
import type { MinhaVistoria, MinhaVistoriaItem } from '@/features/motorista-app/api/vistorias';
import type { RespostaItem, ResultadoIniciarVistoria } from '@/features/motorista-app/api/vistoriaWrite';
import type { MeuDocumento } from '@/features/motorista-app/api/documentos';
import type { MeuChamado, NovoChamado } from '@/features/motorista-app/api/chamados';
import type { Notificacao } from '@/features/motorista-app/api/notificacoes';
import type { MinhaLocalizacaoRecente, ResultadoGravarLocalizacao } from '@/features/motorista-app/api/localizacaoOperacional';
import type { GrupoDespesa, PeriodicidadeDespesa } from '@/features/motorista-app/lib/metas';
import { DEV_DEMO_USUARIO } from './devDemoAuth';

const MOTORISTA_ID = DEV_DEMO_USUARIO.motorista_id!;
const CONTRATO_ID = 'demo-contrato-001';
const VEICULO_ID = 'demo-veiculo-001';
const VERSAO_ID = 'demo-versao-001';
const ASSINATURA_ID = 'demo-assinatura-001';

function isoDaysOffset(daysOffset: number): string {
  const base = new Date();
  base.setUTCDate(base.getUTCDate() + daysOffset);
  return base.toISOString().slice(0, 10);
}

function isoDateTimeDaysOffset(daysOffset: number, time = '12:00:00'): string {
  return `${isoDaysOffset(daysOffset)}T${time}.000Z`;
}

function monthKeyOffset(monthsOffset: number): string {
  const d = new Date();
  d.setUTCDate(1);
  d.setUTCMonth(d.getUTCMonth() + monthsOffset);
  return `${d.toISOString().slice(0, 7)}-01`;
}

function nextId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

type DemoState = {
  contratos: MeuContrato[];
  versoes: MinhaVersaoContrato[];
  assinaturas: MinhaAssinatura[];
  aditivos: MeuAditivo[];
  cobrancas: MeuLancamento[];
  pagamentos: MeuPagamento[];
  despesas: DespesaRow[];
  config: MetaConfig;
  objetivos: ObjetivoRow[];
  ganhos: GanhoRow[];
  recargas: RecargaRow[];
  snapshots: SnapshotRow[];
  configCopiloto: ConfigCopilotoRow;
  corridas: CorridaRow[];
  catalogo: ProdutoCatalogo[];
  pedidos: MeuPedido[];
  pedidoItens: ItemDoMeuPedido[];
  vistorias: MinhaVistoria[];
  vistoriaItens: Record<string, MinhaVistoriaItem[]>;
  documentos: MeuDocumento[];
  chamados: MeuChamado[];
  notificacoes: Notificacao[];
  ultimaLocalizacao: MinhaLocalizacaoRecente | null;
};

let state: DemoState | null = null;

function createInitialState(): DemoState {
  const hoje = isoDaysOffset(0);

  const contratos: MeuContrato[] = [
    {
      id: CONTRATO_ID,
      status: 'ativo',
      periodicidade: 'semanal',
      valor_periodico: 1400,
      dia_vencimento: 5,
      data_inicio: isoDaysOffset(-45),
      data_fim_prevista: isoDaysOffset(45),
      data_fim_real: null,
      km_inicial: 3100,
      km_final: null,
      criado_em: isoDateTimeDaysOffset(-45, '10:00:00'),
      veiculo: {
        id: VEICULO_ID,
        placa: 'RVT-2E26',
        cor: 'Branco Pérola',
        categoria: 'suv',
        status: 'alugado',
        quilometragem: 4820,
        ano_fabricacao: 2026,
        ano_modelo: 2026,
        autonomia_km: 382,
        capacidade_bateria_kwh: 53.0,
        marca: { id: 'demo-marca-leapmotor', nome: 'Leapmotor' },
        modelo: { id: 'demo-modelo-b03x', nome: 'B03X' },
      },
    },
  ];

  const versoes: MinhaVersaoContrato[] = [
    {
      id: VERSAO_ID,
      contrato_id: CONTRATO_ID,
      numero: 1,
      rotulo: 'Contrato Padrão — Plano Trimestral Elétrico (Maringá)',
      status: 'vigente',
      corpo: [
        '# Contrato de Locação de Veículo Elétrico — RodaVolt',
        '',
        '**Locadora:** RodaVolt Mobilidade Elétrica Ltda · Maringá/PR',
        '**Locatário:** Carlos Motorista (Teste)',
        '**Veículo:** Leapmotor B03X 2026 · Placa RVT-2E26',
        '',
        '## 1. Objeto e Plano',
        'Locação semanal do veículo 100% elétrico para operação em aplicativos de mobilidade (Uber, 99 e inDrive), no valor de **R$ 1.400,00 por semana**, com vencimento às sextas-feiras.',
        '',
        '## 2. Benefícios Inclusos',
        '- Seguro completo com proteção para terceiros e assistência 24h.',
        '- Manutenção preventiva programada (revisões, pneus e freios).',
        '- Acesso completo ao App do Motorista e Copiloto RodaVolt.',
        '',
        '## 3. Vistoria e Conservação',
        'O veículo foi entregue com **3.100 km** e bateria em **94%**, devendo ser devolvido em condições compatíveis com o uso regular.',
      ].join('\n'),
      hash_sha256: 'e4f8c9a1b2d3048596a7c8e9f0123456789abcdef0123456789abcdef0123456',
      congelada_em: isoDateTimeDaysOffset(-45, '10:05:00'),
      criado_em: isoDateTimeDaysOffset(-45, '10:00:00'),
    },
  ];

  const assinaturas: MinhaAssinatura[] = [
    {
      id: ASSINATURA_ID,
      contrato_versao_id: VERSAO_ID,
      status: 'assinado',
      enviado_em: isoDateTimeDaysOffset(-45, '10:06:00'),
      visualizado_em: isoDateTimeDaysOffset(-45, '10:10:00'),
      assinado_em: isoDateTimeDaysOffset(-45, '10:12:00'),
      motivo_recusa: null,
    },
  ];

  const aditivos: MeuAditivo[] = [
    {
      id: 'demo-aditivo-001',
      tipo: 'beneficio',
      status: 'vigente',
      descricao: 'Acesso promocional ao Clube de Recarga RodaVolt Maringá com tarifa parceira.',
      criado_em: isoDateTimeDaysOffset(-15, '14:00:00'),
    },
  ];

  const cobrancas: MeuLancamento[] = [
    {
      id: 'demo-lanc-5',
      descricao: 'Locação semanal — Leapmotor B03X (Semana 5)',
      valor: 1400,
      categoria: 'Aluguel',
      status: 'prevista',
      data_prevista: isoDaysOffset(2),
      data_confirmacao: null,
      contrato_id: CONTRATO_ID,
      pedido_id: null,
    },
    {
      id: 'demo-lanc-4',
      descricao: 'Locação semanal — Leapmotor B03X (Semana 4)',
      valor: 1400,
      categoria: 'Aluguel',
      status: 'confirmada',
      data_prevista: isoDaysOffset(-5),
      data_confirmacao: isoDaysOffset(-5),
      contrato_id: CONTRATO_ID,
      pedido_id: null,
    },
    {
      id: 'demo-lanc-3',
      descricao: 'Locação semanal — Leapmotor B03X (Semana 3)',
      valor: 1400,
      categoria: 'Aluguel',
      status: 'confirmada',
      data_prevista: isoDaysOffset(-12),
      data_confirmacao: isoDaysOffset(-12),
      contrato_id: CONTRATO_ID,
      pedido_id: null,
    },
    {
      id: 'demo-lanc-2',
      descricao: 'Locação semanal — Leapmotor B03X (Semana 2)',
      valor: 1400,
      categoria: 'Aluguel',
      status: 'confirmada',
      data_prevista: isoDaysOffset(-19),
      data_confirmacao: isoDaysOffset(-19),
      contrato_id: CONTRATO_ID,
      pedido_id: null,
    },
    {
      id: 'demo-lanc-1',
      descricao: 'Locação semanal — Leapmotor B03X (Semana 1)',
      valor: 1400,
      categoria: 'Aluguel',
      status: 'confirmada',
      data_prevista: isoDaysOffset(-26),
      data_confirmacao: isoDaysOffset(-26),
      contrato_id: CONTRATO_ID,
      pedido_id: null,
    },
  ];

  const pagamentos: MeuPagamento[] = [
    { id: 'demo-pag-4', lancamento_id: 'demo-lanc-4', status: 'pago', valor: 1400, forma_pagamento: 'pix', data_prevista: isoDaysOffset(-5), data_pagamento: isoDaysOffset(-5) },
    { id: 'demo-pag-3', lancamento_id: 'demo-lanc-3', status: 'pago', valor: 1400, forma_pagamento: 'pix', data_prevista: isoDaysOffset(-12), data_pagamento: isoDaysOffset(-12) },
    { id: 'demo-pag-2', lancamento_id: 'demo-lanc-2', status: 'pago', valor: 1400, forma_pagamento: 'pix', data_prevista: isoDaysOffset(-19), data_pagamento: isoDaysOffset(-19) },
    { id: 'demo-pag-1', lancamento_id: 'demo-lanc-1', status: 'pago', valor: 1400, forma_pagamento: 'pix', data_prevista: isoDaysOffset(-26), data_pagamento: isoDaysOffset(-26) },
  ];

  const despesas: DespesaRow[] = [
    { id: 'demo-desp-1', grupo: 'vida', categoria: 'moradia', nome: 'Aluguel da casa', dependente: null, valor: 1450, periodicidade: 'mensal', vencimento_dia: 10, obrigatoria: true, ativa: true },
    { id: 'demo-desp-2', grupo: 'vida', categoria: 'alimentacao', nome: 'Mercado e alimentação', dependente: null, valor: 900, periodicidade: 'mensal', vencimento_dia: 5, obrigatoria: true, ativa: true },
    { id: 'demo-desp-3', grupo: 'vida', categoria: 'internet_celular', nome: 'Internet casa + celular', dependente: null, valor: 140, periodicidade: 'mensal', vencimento_dia: 15, obrigatoria: false, ativa: true },
    { id: 'demo-desp-4', grupo: 'familia', categoria: 'escola', nome: 'Despesas familiares', dependente: 'Família', valor: 450, periodicidade: 'mensal', vencimento_dia: 8, obrigatoria: true, ativa: true },
    { id: 'demo-desp-5', grupo: 'trabalho', categoria: 'internet_celular', nome: 'Plano 5G ilimitado', dependente: null, valor: 70, periodicidade: 'mensal', vencimento_dia: 12, obrigatoria: true, ativa: true },
    { id: 'demo-desp-6', grupo: 'trabalho', categoria: 'lavagem', nome: 'Lavagem semanal', dependente: null, valor: 50, periodicidade: 'semanal', vencimento_dia: null, obrigatoria: false, ativa: true },
  ];

  const config: MetaConfig = {
    motorista_id: MOTORISTA_ID,
    dias_trabalho: 26,
    renda_hora: 42,
    reserva_meta: 5000,
    reserva_atual: 1850,
    reserva_contribuicao_mensal: 500,
  };

  const objetivos: ObjetivoRow[] = [
    { id: 'demo-obj-1', nome: 'Reserva de emergência', categoria: 'reserva', valor_meta: 5000, valor_atual: 1850, prazo: isoDaysOffset(120), ativo: true },
    { id: 'demo-obj-2', nome: 'Quitar cartão de crédito', categoria: 'divida', valor_meta: 1800, valor_atual: 600, prazo: isoDaysOffset(60), ativo: true },
  ];

  const ganhosSeedSpec: { offset: number; valor: number; horas: number; kmStart: number; kmDist: number; corridas: number }[] = [
    { offset: -13, valor: 335, horas: 8.0, kmStart: 3100, kmDist: 162, corridas: 18 },
    { offset: -12, valor: 382, horas: 9.0, kmStart: 3262, kmDist: 185, corridas: 21 },
    { offset: -11, valor: 295, horas: 7.2, kmStart: 3447, kmDist: 148, corridas: 16 },
    { offset: -10, valor: 410, horas: 9.5, kmStart: 3595, kmDist: 204, corridas: 23 },
    { offset: -8, valor: 318, horas: 7.5, kmStart: 3799, kmDist: 156, corridas: 17 },
    { offset: -7, valor: 364, horas: 8.5, kmStart: 3955, kmDist: 172, corridas: 19 },
    { offset: -6, valor: 398, horas: 9.2, kmStart: 4127, kmDist: 194, corridas: 22 },
    { offset: -5, valor: 420, horas: 9.5, kmStart: 4321, kmDist: 198, corridas: 23 },
    { offset: -4, valor: 342, horas: 8.0, kmStart: 4519, kmDist: 164, corridas: 18 },
    { offset: -2, valor: 278, horas: 6.8, kmStart: 4545, kmDist: 140, corridas: 15 },
    { offset: -1, valor: 368, horas: 8.5, kmStart: 4545, kmDist: 180, corridas: 20 },
  ];

  const ganhos: GanhoRow[] = [
    ...ganhosSeedSpec.map((g, idx) => ({
      id: `demo-ganho-${idx + 1}`,
      data: isoDaysOffset(g.offset),
      valor: g.valor,
      horas: g.horas,
      observacao: 'dia_encerrado',
      km_inicio: g.kmStart,
      km_fim: g.kmStart + g.kmDist,
      corridas: g.corridas,
      apps: ['uber', '99'],
    })),
    {
      id: 'demo-ganho-hoje',
      data: hoje,
      valor: 218.5,
      horas: 5.0,
      observacao: null,
      km_inicio: 4725,
      km_fim: 4820,
      corridas: 12,
      apps: ['uber', '99'],
    },
  ];

  const recargas: RecargaRow[] = [
    { id: 'demo-rec-1', data: hoje, custo: 34.2, kwh: 28.5, pct_inicial: 22, pct_final: 84, local: 'Eletroposto Av. Colombo — Maringá' },
    { id: 'demo-rec-2', data: isoDaysOffset(-2), custo: 38.4, kwh: 32.0, pct_inicial: 18, pct_final: 88, local: 'Shopping Catuaí — Carregador DC' },
    { id: 'demo-rec-3', data: isoDaysOffset(-4), custo: 29.8, kwh: 25.0, pct_inicial: 26, pct_final: 82, local: 'Eletroposto Av. Brasil — Centro' },
    { id: 'demo-rec-4', data: isoDaysOffset(-6), custo: 36.0, kwh: 30.0, pct_inicial: 20, pct_final: 85, local: 'Eletroposto Av. Colombo — Maringá' },
    { id: 'demo-rec-5', data: isoDaysOffset(-9), custo: 31.5, kwh: 26.2, pct_inicial: 24, pct_final: 82, local: 'Parque do Ingá — Posto AC' },
    { id: 'demo-rec-6', data: isoDaysOffset(-11), custo: 35.1, kwh: 29.0, pct_inicial: 19, pct_final: 84, local: 'Shopping Catuaí — Carregador DC' },
    { id: 'demo-rec-7', data: isoDaysOffset(-13), custo: 28.9, kwh: 24.0, pct_inicial: 28, pct_final: 80, local: 'Eletroposto Av. Colombo — Maringá' },
  ];

  const snapshots: SnapshotRow[] = [
    {
      id: 'demo-snap-prev',
      mes: monthKeyOffset(-1),
      total: 9120,
      por_grupo: { vida: 2490, familia: 450, carro: 6067, trabalho: 287, meta_mensal: 9120, dias_trabalho: 26, renda_hora: 40 },
    },
    {
      id: 'demo-snap-curr',
      mes: monthKeyOffset(0),
      total: 9294,
      por_grupo: { vida: 2490, familia: 450, carro: 6067, trabalho: 287, meta_mensal: 9294, dias_trabalho: 26, renda_hora: 42 },
    },
  ];

  const configCopiloto: ConfigCopilotoRow = {
    motorista_id: MOTORISTA_ID,
    limiar_rpkm_bom: 2.2,
    limiar_rpkm_ruim: 1.5,
    limiar_rph_bom: 42,
    limiar_rph_ruim: 28,
    peso_rpkm: 1,
    peso_rph: 1,
    peso_rpcorrida: 1,
    ativo: true,
  };

  const corridasSeed: Array<{
    offset: number;
    hora: string;
    app: string;
    valor: number;
    km: number;
    min: number;
    cls: 'BOM' | 'ATENCAO' | 'RUIM';
  }> = [
    { offset: 0, hora: '07:40', app: 'Uber', valor: 26.5, km: 9.8, min: 22, cls: 'BOM' },
    { offset: 0, hora: '08:25', app: '99', valor: 19.8, km: 8.2, min: 20, cls: 'BOM' },
    { offset: 0, hora: '10:15', app: 'Uber', valor: 14.2, km: 7.8, min: 24, cls: 'ATENCAO' },
    { offset: 0, hora: '11:30', app: 'inDrive', valor: 31.0, km: 11.4, min: 26, cls: 'BOM' },
    { offset: -1, hora: '07:20', app: 'Uber', valor: 28.4, km: 10.2, min: 23, cls: 'BOM' },
    { offset: -1, hora: '12:30', app: '99', valor: 16.5, km: 8.5, min: 25, cls: 'ATENCAO' },
    { offset: -1, hora: '17:45', app: 'Uber', valor: 34.0, km: 12.1, min: 28, cls: 'BOM' },
    { offset: -1, hora: '19:15', app: 'Uber', valor: 29.5, km: 10.5, min: 24, cls: 'BOM' },
    { offset: -2, hora: '08:10', app: '99', valor: 22.0, km: 8.9, min: 21, cls: 'BOM' },
    { offset: -2, hora: '14:20', app: 'inDrive', valor: 11.5, km: 8.6, min: 29, cls: 'RUIM' },
    { offset: -2, hora: '18:30', app: 'Uber', valor: 36.2, km: 13.0, min: 30, cls: 'BOM' },
    { offset: -3, hora: '07:50', app: 'Uber', valor: 24.8, km: 9.1, min: 21, cls: 'BOM' },
    { offset: -3, hora: '18:10', app: '99', valor: 27.9, km: 10.8, min: 25, cls: 'BOM' },
    { offset: -4, hora: '09:15', app: 'Uber', valor: 18.0, km: 9.2, min: 26, cls: 'ATENCAO' },
    { offset: -5, hora: '18:40', app: 'Uber', valor: 41.5, km: 14.8, min: 34, cls: 'BOM' },
    { offset: -6, hora: '21:15', app: '99', valor: 33.0, km: 11.2, min: 24, cls: 'BOM' },
  ];

  const corridas: CorridaRow[] = corridasSeed.map((c, idx) => ({
    id: `demo-corrida-${idx + 1}`,
    data: isoDaysOffset(c.offset),
    hora: `${c.hora}:00`,
    app: c.app,
    valor: c.valor,
    km_estimado: c.km,
    duracao_estimada_min: c.min,
    classificacao: c.cls,
    aceita: true,
    origem_captura: 'manual',
    observacao: null,
    criado_em: isoDateTimeDaysOffset(c.offset, `${c.hora}:00`),
  }));

  const catalogo: ProdutoCatalogo[] = [
    {
      id: 'demo-prod-1',
      nome: 'Suporte magnético veicular MagSafe',
      descricao: 'Fixação firme na saída de ar, ideal para rodar em apps sem trepidação.',
      categoria: 'Acessórios',
      unidade: 'un',
      preco_venda: 69.9,
      imagem_url: null,
      quantidade_disponivel: 12,
    },
    {
      id: 'demo-prod-2',
      nome: 'Cabo USB-C Turbo 65W (1,5m)',
      descricao: 'Carregamento ultrarrápido para manter o celular em 100% no turno.',
      categoria: 'Acessórios',
      unidade: 'un',
      preco_venda: 59.9,
      imagem_url: null,
      quantidade_disponivel: 18,
    },
    {
      id: 'demo-prod-3',
      nome: 'Kit higienização interna rápida',
      descricao: 'Flanela microfibra + spray neutralizador de odor + limpador de painel.',
      categoria: 'Cuidados com o carro',
      unidade: 'kit',
      preco_venda: 49.9,
      imagem_url: null,
      quantidade_disponivel: 9,
    },
    {
      id: 'demo-prod-4',
      nome: 'Jogo de tapetes de borracha Leapmotor B03X',
      descricao: 'Sob medida para o Leapmotor B03X, fácil de lavar entre turnos.',
      categoria: 'Cuidados com o carro',
      unidade: 'jogo',
      preco_venda: 189.0,
      imagem_url: null,
      quantidade_disponivel: 4,
    },
    {
      id: 'demo-prod-5',
      nome: 'Carregador portátil Tipo 2 (7 kW)',
      descricao: 'Cabo portátil com seletor de amperagem para recarga residencial ou em viagem.',
      categoria: 'Recarga EV',
      unidade: 'un',
      preco_venda: 890.0,
      imagem_url: null,
      quantidade_disponivel: 3,
    },
  ];

  const pedidos: MeuPedido[] = [
    {
      id: 'demo-pedido-1',
      status: 'entregue',
      observacoes: 'Retirado na base RodaVolt Maringá.',
      contrato_id: CONTRATO_ID,
      criado_em: isoDateTimeDaysOffset(-18, '15:30:00'),
    },
  ];

  const pedidoItens: ItemDoMeuPedido[] = [
    {
      pedido_id: 'demo-pedido-1',
      produto_id: 'demo-prod-1',
      produto_nome: 'Suporte magnético veicular MagSafe',
      quantidade: 1,
      preco_unitario: 69.9,
      subtotal: 69.9,
    },
  ];

  const itensEntrega = [
    'Frente',
    'Traseira',
    'Lateral esquerda',
    'Lateral direita',
    'Teto',
    'Pneus',
    'Rodas',
    'Vidros',
    'Faróis e lanternas',
    'Interior',
    'Painel',
    'Bancos',
    'Carregador e cabos',
    'Documentação',
  ];

  const vistorias: MinhaVistoria[] = [
    {
      id: 'demo-vistoria-1',
      titulo: 'Vistoria de entrega — Leapmotor B03X',
      tipo: 'entrega',
      status: 'concluido',
      odometro_km: 3100,
      carga_pct: 94,
      observacoes: 'Veículo zero km conferido e entregue com cabo Tipo 2 e documentação digital.',
      assinatura_url: 'confirmada',
      contrato_id: CONTRATO_ID,
      enviada_motorista_em: isoDateTimeDaysOffset(-45, '10:25:00'),
      concluido_em: isoDateTimeDaysOffset(-45, '10:30:00'),
      criado_em: isoDateTimeDaysOffset(-45, '10:15:00'),
    },
  ];

  const vistoriaItens: Record<string, MinhaVistoriaItem[]> = {
    'demo-vistoria-1': itensEntrega.map((desc, idx) => ({
      id: `demo-vitem-${idx + 1}`,
      descricao: desc,
      aplicavel: 'ok',
      observacao: null,
      foto_url: null,
    })),
  };

  const documentos: MeuDocumento[] = [
    {
      id: 'demo-doc-1',
      entidade_tipo: 'motorista',
      categoria: 'CNH',
      nome_arquivo: 'cnh-carlos-categoria-b.pdf',
      caminho_storage: 'motoristas-documentos/demo/cnh-carlos-categoria-b.pdf',
      data_validade: isoDaysOffset(540),
      criado_em: isoDateTimeDaysOffset(-46, '09:00:00'),
      status_revisao: 'aprovado',
      motivo_rejeicao: null,
    },
    {
      id: 'demo-doc-2',
      entidade_tipo: 'motorista',
      categoria: 'Comprovante de residência',
      nome_arquivo: 'comprovante-residencia-maringa.pdf',
      caminho_storage: 'motoristas-documentos/demo/comprovante-residencia-maringa.pdf',
      data_validade: null,
      criado_em: isoDateTimeDaysOffset(-46, '09:05:00'),
      status_revisao: 'aprovado',
      motivo_rejeicao: null,
    },
  ];

  const chamados: MeuChamado[] = [
    {
      id: 'demo-chamado-1',
      categoria: 'veiculo',
      assunto: 'Dúvida sobre recarga rápida CCS2 — Maringá',
      descricao: 'Quais pontos de recarga rápida DC em Maringá têm melhor tarifa para o Leapmotor B03X?',
      status: 'em_analise',
      prioridade: 'media',
      contrato_id: CONTRATO_ID,
      veiculo_id: VEICULO_ID,
      criado_em: isoDateTimeDaysOffset(-2, '16:20:00'),
      resolvido_em: null,
    },
  ];

  const notificacoes: Notificacao[] = [
    {
      id: 'demo-notif-1',
      tipo: 'cobranca',
      titulo: 'Cobrança semanal vence em 2 dias',
      mensagem: 'Sua semana 5 do Leapmotor B03X (R$ 1.400,00) vence em breve.',
      link: '/motorista/pagamentos/demo-lanc-5',
      lida: false,
      criado_em: isoDateTimeDaysOffset(0, '09:00:00'),
    },
    {
      id: 'demo-notif-2',
      tipo: 'chamado',
      titulo: 'Chamado em análise',
      mensagem: 'A equipe RodaVolt está analisando sua dúvida sobre recarga rápida CCS2.',
      link: '/motorista/suporte',
      lida: false,
      criado_em: isoDateTimeDaysOffset(-1, '14:15:00'),
    },
    {
      id: 'demo-notif-3',
      tipo: 'vistoria',
      titulo: 'Vistoria de entrega concluída',
      mensagem: 'Sua vistoria inicial do Leapmotor B03X foi validada pela operação.',
      link: '/motorista/vistorias/demo-vistoria-1',
      lida: true,
      criado_em: isoDateTimeDaysOffset(-45, '10:35:00'),
    },
  ];

  return {
    contratos,
    versoes,
    assinaturas,
    aditivos,
    cobrancas,
    pagamentos,
    despesas,
    config,
    objetivos,
    ganhos,
    recargas,
    snapshots,
    configCopiloto,
    corridas,
    catalogo,
    pedidos,
    pedidoItens,
    vistorias,
    vistoriaItens,
    documentos,
    chamados,
    notificacoes,
    ultimaLocalizacao: null,
  };
}

function getState(): DemoState {
  if (!state) state = createInitialState();
  return state;
}

// ---------------- CONTRATO & JURÍDICO ----------------

export async function devDemoListMeusContratos(): Promise<MeuContrato[]> {
  return structuredClone(getState().contratos);
}

export async function devDemoListMinhasVersoesContrato(): Promise<MinhaVersaoContrato[]> {
  return structuredClone(getState().versoes);
}

export async function devDemoListMinhasAssinaturas(): Promise<MinhaAssinatura[]> {
  return structuredClone(getState().assinaturas);
}

export async function devDemoListMeusAditivos(): Promise<MeuAditivo[]> {
  return structuredClone(getState().aditivos);
}

export async function devDemoMarcarVersaoVisualizada(assinaturaId: string): Promise<MinhaAssinatura | null> {
  const s = getState();
  const alvo = s.assinaturas.find((a) => a.id === assinaturaId);
  if (!alvo) return null;
  if (alvo.status === 'enviado') {
    alvo.status = 'visualizado';
    alvo.visualizado_em = new Date().toISOString();
  }
  return structuredClone(alvo);
}

export async function devDemoAssinarMeuContrato(assinaturaId: string): Promise<MinhaAssinatura> {
  const s = getState();
  const alvo = s.assinaturas.find((a) => a.id === assinaturaId);
  if (!alvo) throw new Error('Assinatura não encontrada no modo teste.');
  alvo.status = 'assinado';
  alvo.assinado_em = new Date().toISOString();
  return structuredClone(alvo);
}

export async function devDemoRecusarMeuContrato(assinaturaId: string, motivo: string): Promise<MinhaAssinatura> {
  const s = getState();
  const alvo = s.assinaturas.find((a) => a.id === assinaturaId);
  if (!alvo) throw new Error('Assinatura não encontrada no modo teste.');
  alvo.status = 'recusado';
  alvo.motivo_recusa = motivo;
  return structuredClone(alvo);
}

// ---------------- PAGAMENTOS ----------------

export async function devDemoListMinhasCobrancas(): Promise<MeuLancamento[]> {
  return structuredClone(getState().cobrancas);
}

export async function devDemoListMeusPagamentos(): Promise<MeuPagamento[]> {
  return structuredClone(getState().pagamentos);
}

// ---------------- FINANÇAS PESSOAIS / META ----------------

export async function devDemoListDespesas(): Promise<DespesaRow[]> {
  return structuredClone(getState().despesas);
}

export async function devDemoCriarDespesa(d: {
  grupo: GrupoDespesa;
  categoria: string;
  nome: string;
  dependente?: string | null;
  valor: number;
  periodicidade: PeriodicidadeDespesa;
  vencimento_dia?: number | null;
  obrigatoria?: boolean;
}): Promise<DespesaRow> {
  const nova: DespesaRow = {
    id: nextId('demo-desp'),
    grupo: d.grupo,
    categoria: d.categoria,
    nome: d.nome,
    dependente: d.dependente ?? null,
    valor: d.valor,
    periodicidade: d.periodicidade,
    vencimento_dia: d.vencimento_dia ?? null,
    obrigatoria: d.obrigatoria ?? false,
    ativa: true,
  };
  getState().despesas.push(nova);
  return structuredClone(nova);
}

export async function devDemoAtualizarDespesa(
  id: string,
  patch: Partial<Pick<DespesaRow, 'nome' | 'categoria' | 'valor' | 'periodicidade' | 'vencimento_dia' | 'obrigatoria' | 'ativa' | 'dependente'>>,
): Promise<void> {
  const s = getState();
  const alvo = s.despesas.find((x) => x.id === id);
  if (alvo) Object.assign(alvo, patch);
}

export async function devDemoRemoverDespesa(id: string): Promise<void> {
  const s = getState();
  s.despesas = s.despesas.filter((x) => x.id !== id);
}

export async function devDemoGetConfig(): Promise<MetaConfig | null> {
  return structuredClone(getState().config);
}

export async function devDemoSalvarConfig(patch: Partial<Omit<MetaConfig, 'motorista_id'>>): Promise<void> {
  Object.assign(getState().config, patch);
}

export async function devDemoListObjetivos(): Promise<ObjetivoRow[]> {
  return structuredClone(getState().objetivos.filter((o) => o.ativo));
}

export async function devDemoSalvarObjetivo(o: {
  id?: string;
  nome: string;
  categoria: string;
  valor_meta: number;
  valor_atual: number;
  prazo: string | null;
}): Promise<void> {
  const s = getState();
  if (o.id) {
    const alvo = s.objetivos.find((x) => x.id === o.id);
    if (alvo) Object.assign(alvo, o);
  } else {
    s.objetivos.push({
      id: nextId('demo-obj'),
      nome: o.nome,
      categoria: o.categoria,
      valor_meta: o.valor_meta,
      valor_atual: o.valor_atual,
      prazo: o.prazo,
      ativo: true,
    });
  }
}

export async function devDemoArquivarObjetivo(id: string): Promise<void> {
  const alvo = getState().objetivos.find((x) => x.id === id);
  if (alvo) alvo.ativo = false;
}

export async function devDemoListGanhosPeriodo(inicioIso: string, fimIso: string): Promise<GanhoRow[]> {
  return structuredClone(
    getState()
      .ganhos.filter((g) => g.data >= inicioIso && g.data <= fimIso)
      .sort((a, b) => a.data.localeCompare(b.data)),
  );
}

export async function devDemoLancarGanho(g: {
  data: string;
  valor: number;
  horas?: number | null;
  observacao?: string | null;
  km_inicio?: number | null;
  km_fim?: number | null;
  corridas?: number | null;
  apps?: string[] | null;
}): Promise<void> {
  const s = getState();
  const existente = s.ganhos.find((x) => x.data === g.data);
  if (existente) {
    existente.valor = g.valor;
    if (g.horas !== undefined) existente.horas = g.horas;
    if (g.observacao !== undefined) existente.observacao = g.observacao;
    if (g.km_inicio !== undefined) existente.km_inicio = g.km_inicio;
    if (g.km_fim !== undefined) existente.km_fim = g.km_fim;
    if (g.corridas !== undefined) existente.corridas = g.corridas;
    if (g.apps !== undefined) existente.apps = g.apps;
  } else {
    s.ganhos.push({
      id: nextId('demo-ganho'),
      data: g.data,
      valor: g.valor,
      horas: g.horas ?? null,
      observacao: g.observacao ?? null,
      km_inicio: g.km_inicio ?? null,
      km_fim: g.km_fim ?? null,
      corridas: g.corridas ?? null,
      apps: g.apps ?? null,
    });
  }
}

export async function devDemoListRecargasPeriodo(inicioIso: string, fimIso: string): Promise<RecargaRow[]> {
  return structuredClone(
    getState()
      .recargas.filter((r) => r.data >= inicioIso && r.data <= fimIso)
      .sort((a, b) => b.data.localeCompare(a.data)),
  );
}

export async function devDemoCriarRecarga(r: {
  data: string;
  custo: number;
  kwh?: number | null;
  pct_inicial?: number | null;
  pct_final?: number | null;
  local?: string | null;
}): Promise<void> {
  getState().recargas.unshift({
    id: nextId('demo-rec'),
    data: r.data,
    custo: r.custo,
    kwh: r.kwh ?? null,
    pct_inicial: r.pct_inicial ?? null,
    pct_final: r.pct_final ?? null,
    local: r.local ?? null,
  });
}

export async function devDemoRemoverRecarga(id: string): Promise<void> {
  const s = getState();
  s.recargas = s.recargas.filter((r) => r.id !== id);
}

export async function devDemoListSnapshots(): Promise<SnapshotRow[]> {
  return structuredClone(getState().snapshots);
}

export async function devDemoGravarSnapshotDoMes(mesIso: string, total: number, porGrupo: Record<string, number>): Promise<void> {
  const s = getState();
  const alvo = s.snapshots.find((x) => x.mes === mesIso);
  if (alvo) {
    alvo.total = total;
    alvo.por_grupo = porGrupo;
  } else {
    s.snapshots.unshift({ id: nextId('demo-snap'), mes: mesIso, total, por_grupo: porGrupo });
  }
}

// ---------------- COPILOTO / CORRIDAS ----------------

export async function devDemoListCorridasPeriodo(inicioIso: string, fimIso: string): Promise<CorridaRow[]> {
  return structuredClone(
    getState()
      .corridas.filter((c) => c.data >= inicioIso && c.data <= fimIso)
      .sort((a, b) => b.criado_em.localeCompare(a.criado_em)),
  );
}

export async function devDemoRegistrarCorrida(c: {
  data: string;
  hora?: string | null;
  app?: string | null;
  valor: number;
  km_estimado?: number | null;
  duracao_estimada_min?: number | null;
  classificacao?: 'BOM' | 'ATENCAO' | 'RUIM' | null;
  aceita?: boolean | null;
  origem_captura?: string;
  observacao?: string | null;
}): Promise<void> {
  const now = new Date();
  const horaPadrao = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:00`;
  getState().corridas.unshift({
    id: nextId('demo-corrida'),
    data: c.data,
    hora: c.hora ?? horaPadrao,
    app: c.app ?? null,
    valor: c.valor,
    km_estimado: c.km_estimado ?? null,
    duracao_estimada_min: c.duracao_estimada_min ?? null,
    classificacao: c.classificacao ?? null,
    aceita: c.aceita ?? true,
    origem_captura: c.origem_captura ?? 'manual',
    observacao: c.observacao ?? null,
    criado_em: now.toISOString(),
  });
}

export async function devDemoRemoverCorrida(id: string): Promise<void> {
  const s = getState();
  s.corridas = s.corridas.filter((c) => c.id !== id);
}

export async function devDemoGetConfigCopiloto(): Promise<ConfigCopilotoRow | null> {
  return structuredClone(getState().configCopiloto);
}

export async function devDemoSalvarConfigCopiloto(patch: Partial<Omit<ConfigCopilotoRow, 'motorista_id'>>): Promise<void> {
  Object.assign(getState().configCopiloto, patch);
}

// ---------------- LOJINHA ----------------

export async function devDemoListCatalogo(): Promise<ProdutoCatalogo[]> {
  return structuredClone(getState().catalogo);
}

export async function devDemoListMeusPedidos(): Promise<MeuPedido[]> {
  return structuredClone(getState().pedidos);
}

export async function devDemoListItensDosMeusPedidos(): Promise<ItemDoMeuPedido[]> {
  return structuredClone(getState().pedidoItens);
}

export async function devDemoCriarPedido(
  itens: ItemCarrinho[],
  contratoId: string | null,
  observacoes: string | null,
): Promise<string> {
  if (itens.length === 0) throw new Error('Carrinho vazio.');
  const s = getState();
  const pedidoId = nextId('demo-pedido');
  s.pedidos.unshift({
    id: pedidoId,
    status: 'solicitado',
    observacoes,
    contrato_id: contratoId ?? CONTRATO_ID,
    criado_em: new Date().toISOString(),
  });
  for (const item of itens) {
    s.pedidoItens.push({
      pedido_id: pedidoId,
      produto_id: item.produto.id,
      produto_nome: item.produto.nome,
      quantidade: item.quantidade,
      preco_unitario: item.produto.preco_venda,
      subtotal: item.produto.preco_venda * item.quantidade,
    });
  }
  return pedidoId;
}

export async function devDemoCancelarPedido(pedidoId: string): Promise<void> {
  const alvo = getState().pedidos.find((p) => p.id === pedidoId);
  if (alvo) alvo.status = 'cancelado';
}

// ---------------- VISTORIAS ----------------

export async function devDemoListMinhasVistorias(): Promise<MinhaVistoria[]> {
  return structuredClone(getState().vistorias);
}

export async function devDemoListItensDaVistoria(checklistId: string): Promise<MinhaVistoriaItem[]> {
  return structuredClone(getState().vistoriaItens[checklistId] ?? []);
}

const demoPhotoUrls = new Map<string, string>();

export async function devDemoIniciarVistoria(tipo: 'entrega' | 'devolucao', contratoId: string): Promise<string> {
  const s = getState();
  const id = nextId('demo-vistoria');
  s.vistorias.unshift({
    id,
    titulo: `Vistoria de ${tipo === 'entrega' ? 'entrega' : 'devolução'} (app)`,
    tipo,
    status: 'aberto',
    odometro_km: null,
    carga_pct: null,
    observacoes: null,
    assinatura_url: null,
    contrato_id: contratoId,
    enviada_motorista_em: null,
    concluido_em: null,
    criado_em: new Date().toISOString(),
  });
  s.vistoriaItens[id] = [];
  return id;
}

export async function devDemoIniciarOuRetomarVistoria(
  tipo: 'entrega' | 'devolucao',
  contratoId: string,
  descricoesPadrao: readonly string[],
): Promise<ResultadoIniciarVistoria> {
  const s = getState();
  const existente = s.vistorias.find(
    (v) => v.contrato_id === contratoId && v.tipo === tipo && v.status === 'aberto',
  );
  if (existente) {
    if (existente.enviada_motorista_em) {
      return { status: 'ja_enviada', checklistId: existente.id };
    }
    const itensExist = s.vistoriaItens[existente.id] ?? [];
    if (itensExist.length > 0) {
      return {
        status: 'pronta',
        checklistId: existente.id,
        retomada: true,
        itens: itensExist.map((it) => ({
          id: it.id,
          descricao: it.descricao,
          resposta: it.aplicavel === 'ok' ? 'ok' : it.aplicavel === 'nao_ok' ? 'avaria' : it.aplicavel === 'nao_aplica' ? 'nao_aplica' : null,
          observacao: it.observacao ?? '',
          fotoPath: it.foto_url ?? null,
        })),
      };
    }
    const criados = await devDemoAdicionarItens(existente.id, descricoesPadrao);
    return {
      status: 'pronta',
      checklistId: existente.id,
      retomada: true,
      itens: criados.map((it) => ({ id: it.id, descricao: it.descricao, resposta: null, observacao: '', fotoPath: null })),
    };
  }

  const id = await devDemoIniciarVistoria(tipo, contratoId);
  const criados = await devDemoAdicionarItens(id, descricoesPadrao);
  return {
    status: 'pronta',
    checklistId: id,
    retomada: false,
    itens: criados.map((it) => ({ id: it.id, descricao: it.descricao, resposta: null, observacao: '', fotoPath: null })),
  };
}

export async function devDemoAdicionarItens(
  checklistId: string,
  descricoes: readonly string[],
): Promise<{ id: string; descricao: string }[]> {
  const s = getState();
  const criados = descricoes.map((descricao, idx) => ({
    id: `${checklistId}-item-${idx + 1}`,
    descricao,
    aplicavel: null as string | null,
    observacao: null as string | null,
    foto_url: null as string | null,
  }));
  s.vistoriaItens[checklistId] = criados;
  return criados.map((i) => ({ id: i.id, descricao: i.descricao }));
}

export async function devDemoResponderItem(
  itemId: string,
  resposta: RespostaItem,
  observacao: string,
  fotoStoragePath: string | null,
): Promise<void> {
  const s = getState();
  const mapped = resposta === 'avaria' ? 'nao_ok' : resposta;
  for (const lista of Object.values(s.vistoriaItens)) {
    const alvo = lista.find((i) => i.id === itemId);
    if (alvo) {
      alvo.aplicavel = mapped;
      alvo.observacao = observacao || null;
      alvo.foto_url = fotoStoragePath;
      return;
    }
  }
}

export async function devDemoEnviarVistoria(
  checklistId: string,
  dados: { odometroKm: number | null; cargaPct: number | null; observacoes: string | null },
): Promise<void> {
  const alvo = getState().vistorias.find((v) => v.id === checklistId);
  if (alvo) {
    alvo.odometro_km = dados.odometroKm;
    alvo.carga_pct = dados.cargaPct;
    alvo.observacoes = dados.observacoes;
    alvo.assinatura_url = 'confirmada';
    alvo.enviada_motorista_em = new Date().toISOString();
  }
}

// ---------------- DOCUMENTOS & UPLOADS ----------------

export async function devDemoListMeusDocumentos(): Promise<MeuDocumento[]> {
  return structuredClone(getState().documentos);
}

export async function devDemoAssinarUrlDocumento(caminhoStorage: string): Promise<string | null> {
  const cached = demoPhotoUrls.get(caminhoStorage);
  if (cached) return cached;
  const label = encodeURIComponent(caminhoStorage.split('/').pop() ?? 'Documento RodaVolt');
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="500"><rect width="100%" height="100%" fill="#0b1324"/><text x="50%" y="46%" fill="#38bdf8" font-family="sans-serif" font-size="24" text-anchor="middle">RodaVolt · Modo Demonstração Local</text><text x="50%" y="56%" fill="#e2e8f0" font-family="sans-serif" font-size="18" text-anchor="middle">${decodeURIComponent(label)}</text></svg>`,
  )}`;
}

export async function devDemoEnviarDocumento(file: File, categoria: string): Promise<void> {
  getState().documentos.unshift({
    id: nextId('demo-doc'),
    entidade_tipo: 'motorista',
    categoria,
    nome_arquivo: file.name,
    caminho_storage: `motoristas-documentos/demo/${file.name}`,
    data_validade: null,
    criado_em: new Date().toISOString(),
    status_revisao: 'aguardando',
    motivo_rejeicao: null,
  });
}

export async function devDemoAnexarAoChamado(_file: File, _chamadoId: string): Promise<void> {
  // No-op local no modo teste — retorna sucesso imediato.
}

export async function devDemoEnviarFotoVistoria(file: File, checklistId: string, itemId: string): Promise<string> {
  const path = `checklists-fotos/demo/${checklistId}/${itemId}-${file.name}`;
  if (typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function') {
    demoPhotoUrls.set(path, URL.createObjectURL(file));
  }
  return path;
}

// ---------------- CHAMADOS ----------------

export async function devDemoListMeusChamados(): Promise<MeuChamado[]> {
  return structuredClone(getState().chamados);
}

export async function devDemoAbrirChamado(dados: NovoChamado): Promise<string> {
  const id = nextId('demo-chamado');
  getState().chamados.unshift({
    id,
    categoria: dados.categoria,
    assunto: dados.assunto,
    descricao: dados.descricao,
    status: 'aberto',
    prioridade: dados.prioridade ?? 'media',
    contrato_id: dados.contratoId ?? CONTRATO_ID,
    veiculo_id: dados.veiculoId ?? VEICULO_ID,
    criado_em: new Date().toISOString(),
    resolvido_em: null,
  });
  return id;
}

export async function devDemoCancelarChamado(chamadoId: string): Promise<void> {
  const alvo = getState().chamados.find((c) => c.id === chamadoId);
  if (alvo) alvo.status = 'cancelado';
}

// ---------------- NOTIFICAÇÕES ----------------

export async function devDemoListMinhasNotificacoes(): Promise<Notificacao[]> {
  return structuredClone(getState().notificacoes);
}

export async function devDemoMarcarNotificacaoLida(id: string): Promise<void> {
  const alvo = getState().notificacoes.find((n) => n.id === id);
  if (alvo) alvo.lida = true;
}

export async function devDemoMarcarTodasLidas(): Promise<void> {
  for (const n of getState().notificacoes) n.lida = true;
}

// ---------------- LOCALIZAÇÃO OPERACIONAL ----------------

export async function devDemoGravarLocalizacaoOperacional(input: {
  latitude: number;
  longitude: number;
  accuracyM: number | null;
  timestampLocalizacaoMs: number;
}): Promise<ResultadoGravarLocalizacao> {
  getState().ultimaLocalizacao = {
    latitude: input.latitude,
    longitude: input.longitude,
    accuracy_m: input.accuracyM,
    timestamp_localizacao: new Date(input.timestampLocalizacaoMs).toISOString(),
  };
  return { ok: true };
}

export async function devDemoGetMinhaLocalizacaoRecente(): Promise<MinhaLocalizacaoRecente | null> {
  return structuredClone(getState().ultimaLocalizacao);
}
