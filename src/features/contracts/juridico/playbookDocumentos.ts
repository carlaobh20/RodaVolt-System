import { BIBLIOTECA, type EntradaBiblioteca } from './biblioteca';

export type SituacaoOperacionalId =
  | 'contratacao'
  | 'entrega'
  | 'durante_locacao'
  | 'sinistro'
  | 'encerramento';

export type DecisaoUsoDocumento = 'obrigatorio' | 'quando_ocorrer' | 'nao_usar';

export interface ItemPlaybookDocumento {
  slug: string;
  situacao: SituacaoOperacionalId;
  recomendacaoPadrao: DecisaoUsoDocumento;
  quandoUsar: string;
  geraAutomaticoNaContratacao?: boolean;
}

export interface SituacaoPlaybook {
  id: SituacaoOperacionalId;
  ordem: string;
  titulo: string;
  subtitulo: string;
  dicaPratica: string;
}

export const CHAVE_PARAMETRO_PLAYBOOK = 'playbook_documentos_oficiais';

export const DECISAO_USO_LABEL: Record<DecisaoUsoDocumento, string> = {
  obrigatorio: 'Obrigatório',
  quando_ocorrer: 'Quando ocorrer',
  nao_usar: 'Não adotar',
};

export const SITUACOES_PLAYBOOK: SituacaoPlaybook[] = [
  {
    id: 'contratacao',
    ordem: '01',
    titulo: 'Na Contratação (Vínculo do Motorista)',
    subtitulo: 'Kit base assinado antes de liberar o veículo — puxa dados do motorista e carro automaticamente.',
    dicaPratica: 'Recomendação prática para iniciar sem burocracia excessiva: Contrato Master + Ciência Operacional + Telemetria/GPS + LGPD + Multas.',
  },
  {
    id: 'entrega',
    ordem: '02',
    titulo: 'Na Entrega das Chaves (Ativação do Carro)',
    subtitulo: 'Formaliza o estado do carro, km, carga da bateria e acessórios entregues.',
    dicaPratica: 'Assinado junto com a vistoria de fotos (km inicial, carregador portátil, cabo Tipo 2 e chave).',
  },
  {
    id: 'durante_locacao',
    ordem: '03',
    titulo: 'Durante a Locação (Alteração, Renovação ou Multa)',
    subtitulo: 'Usados apenas quando houver mudança de valor/carro, renovação ou notificação de infração.',
    dicaPratica: 'Evita reescrever o contrato inteiro — registra a alteração no histórico imutável do contrato.',
  },
  {
    id: 'sinistro',
    ordem: '04',
    titulo: 'Em Caso de Sinistro ou Acidente',
    subtitulo: 'Protocolo formal para proteger a RodaVolt junto à seguradora e à franquia.',
    dicaPratica: 'Emitidos somente se houver colisão, furto/roubo ou dano coberto pela apólice.',
  },
  {
    id: 'encerramento',
    ordem: '05',
    titulo: 'Na Devolução e Encerramento',
    subtitulo: 'Fecha o contrato com vistoria de devolução, apuração de saldos/caução e baixa final.',
    dicaPratica: 'Só emita a Quitação depois de conferir multas pendentes e encerrar a apuração financeira.',
  },
];

export const PLAYBOOK_PADRAO: ItemPlaybookDocumento[] = [
  // 01. Contratação
  {
    slug: 'contrato-master',
    situacao: 'contratacao',
    recomendacaoPadrao: 'obrigatorio',
    quandoUsar: 'Peça principal de toda locação semanal/mensal. Já recebe automaticamente os dados do motorista, veículo, valor e caução.',
    geraAutomaticoNaContratacao: true,
  },
  {
    slug: 'termo-ciencia-operacional',
    situacao: 'contratacao',
    recomendacaoPadrao: 'obrigatorio',
    quandoUsar: 'Regras claras de uso em aplicativos, recarga elétrica, manutenção preventiva e limite de km.',
  },
  {
    slug: 'termo-ciencia-rastreamento',
    situacao: 'contratacao',
    recomendacaoPadrao: 'obrigatorio',
    quandoUsar: 'Autorização expressa para GPS do App Motorista e telemetria/rastreador do veículo elétrico.',
  },
  {
    slug: 'termo-lgpd',
    situacao: 'contratacao',
    recomendacaoPadrao: 'obrigatorio',
    quandoUsar: 'Base legal para tratamento de CNH, CPF, comprovantes e dados operacionais do motorista.',
  },
  {
    slug: 'termo-infracoes-multas',
    situacao: 'contratacao',
    recomendacaoPadrao: 'obrigatorio',
    quandoUsar: 'Autoriza indicação de condutor no Detran/PR e cobrança das multas cometidas durante a posse.',
  },
  {
    slug: 'termo-ciencia-seguro',
    situacao: 'contratacao',
    recomendacaoPadrao: 'quando_ocorrer',
    quandoUsar: 'Emitir assim que a apólice do veículo estiver vinculada (mostra cobertura, franquia e exclusões).',
  },

  // 02. Entrega das chaves
  {
    slug: 'termo-entrega',
    situacao: 'entrega',
    recomendacaoPadrao: 'obrigatorio',
    quandoUsar: 'Registra km inicial, % de bateria, estado visual e data exata da entrega das chaves.',
  },
  {
    slug: 'termo-responsabilidade-bens',
    situacao: 'entrega',
    recomendacaoPadrao: 'obrigatorio',
    quandoUsar: 'Lista carregador portátil, cabos, chave reserva, estepe/kit reparo e acessórios entregues com o carro.',
  },

  // 03. Durante a locação
  {
    slug: 'aditivo-contratual',
    situacao: 'durante_locacao',
    recomendacaoPadrao: 'quando_ocorrer',
    quandoUsar: 'Usar quando alterar valor semanal, plano, veículo vinculado, franquia de km ou caução.',
  },
  {
    slug: 'termo-renovacao',
    situacao: 'durante_locacao',
    recomendacaoPadrao: 'quando_ocorrer',
    quandoUsar: 'Formaliza novo prazo de vigência quando o contrato vence e ambas as partes decidem continuar.',
  },

  // 04. Sinistro
  {
    slug: 'comunicacao-sinistro',
    situacao: 'sinistro',
    recomendacaoPadrao: 'quando_ocorrer',
    quandoUsar: 'Registro imediato do acidente/ocorrência para abertura do atendimento e preservação de provas.',
  },
  {
    slug: 'declaracao-sinistro',
    situacao: 'sinistro',
    recomendacaoPadrao: 'quando_ocorrer',
    quandoUsar: 'Relato assinado pelo motorista com dinâmica do ocorrido para envio à seguradora.',
  },
  {
    slug: 'termo-procedimentos-sinistro',
    situacao: 'sinistro',
    recomendacaoPadrao: 'quando_ocorrer',
    quandoUsar: 'Protocolo de entrega de BO, CNH e ciência sobre pagamento de franquia/lucros cessantes.',
  },

  // 05. Devolução e encerramento
  {
    slug: 'termo-devolucao',
    situacao: 'encerramento',
    recomendacaoPadrao: 'obrigatorio',
    quandoUsar: 'Formaliza a devolução física do veículo (km final, bateria, avarias e itens faltantes).',
  },
  {
    slug: 'termo-rescisao',
    situacao: 'encerramento',
    recomendacaoPadrao: 'quando_ocorrer',
    quandoUsar: 'Usar quando houver quebra antecipada (por acordo, pedido do motorista ou inadimplência).',
  },
  {
    slug: 'termo-encerramento',
    situacao: 'encerramento',
    recomendacaoPadrao: 'obrigatorio',
    quandoUsar: 'Fecha oficialmente o contrato após devolução, vistoria e apuração financeira da caução.',
  },
  {
    slug: 'termo-quitacao',
    situacao: 'encerramento',
    recomendacaoPadrao: 'quando_ocorrer',
    quandoUsar: 'Uso condicionado: emitir somente depois de liquidar tudo e verificar multas em aberto.',
  },
];

export type MapaDecisoesPlaybook = Record<string, DecisaoUsoDocumento>;

export interface DocumentoPlaybookResolvido extends ItemPlaybookDocumento {
  entrada: EntradaBiblioteca;
  decisaoAtual: DecisaoUsoDocumento;
}

export function resolverPlaybook(decisoesSalvas?: MapaDecisoesPlaybook | null): DocumentoPlaybookResolvido[] {
  const porSlug = new Map(BIBLIOTECA.map((e) => [e.slug, e]));
  const lista: DocumentoPlaybookResolvido[] = [];
  for (const item of PLAYBOOK_PADRAO) {
    const entrada = porSlug.get(item.slug);
    if (!entrada) continue;
    lista.push({
      ...item,
      entrada,
      decisaoAtual: decisoesSalvas?.[item.slug] ?? item.recomendacaoPadrao,
    });
  }
  return lista;
}
