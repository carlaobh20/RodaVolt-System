import { supabase } from '@/shared/lib/supabase';
import { isDevDemoSessionActive } from '@/shared/lib/devDemoAuth';
import {
  devDemoAdicionarItens,
  devDemoEnviarVistoria,
  devDemoIniciarOuRetomarVistoria,
  devDemoIniciarVistoria,
  devDemoResponderItem,
} from '@/shared/lib/devDemoStore';
import { listItensDaVistoria, resolverEstadoItemVistoria } from './vistorias';

// Vistoria iniciada pelo motorista (migration 0041). O motorista CRIA, preenche os itens, tira
// fotos e ENVIA pra análise. NÃO conclui — concluir ativa/encerra o contrato, e isso é do staff.
// A vistoria fica 'aberto' com enviada_motorista_em preenchido; o staff a vê na fila e conclui.

// Itens padrão de uma vistoria de carro (mesma espinha da vistoriaItensPadrao do admin, mas o
// motorista monta a própria — o schema é o mesmo checklist_itens).
export type ZonaVistoria = 'Exterior 360º' | 'Rodas & Vidros' | 'Interior & Painel' | 'Kit Elétrico & Docs';

export type ItemVistoriaGuia = {
  descricao: string;
  zona: ZonaVistoria;
  dicaZeVolt: string;
  fotoRecomendada: boolean;
};

export const ITENS_VISTORIA_GUIADOS: readonly ItemVistoriaGuia[] = [
  {
    descricao: 'Frente',
    zona: 'Exterior 360º',
    dicaZeVolt: 'Dê 2 passos para trás e enquadre capô, para-choque dianteiro, grade e a placa completa.',
    fotoRecomendada: true,
  },
  {
    descricao: 'Traseira',
    zona: 'Exterior 360º',
    dicaZeVolt: 'Fotografe toda a traseira pegando tampa do porta-malas, para-choque e placa legível.',
    fotoRecomendada: true,
  },
  {
    descricao: 'Lateral esquerda',
    zona: 'Exterior 360º',
    dicaZeVolt: 'Enquadre o lado do motorista inteiro — portas, retrovisor, para-lamas e porta de recarga.',
    fotoRecomendada: true,
  },
  {
    descricao: 'Lateral direita',
    zona: 'Exterior 360º',
    dicaZeVolt: 'Enquadre todo o lado do passageiro procurando riscos, amassados ou marcas de estacionamento.',
    fotoRecomendada: true,
  },
  {
    descricao: 'Teto',
    zona: 'Exterior 360º',
    dicaZeVolt: 'Confira o teto contra amassados ou arranhões; faça uma foto em diagonal se notar algo.',
    fotoRecomendada: false,
  },
  {
    descricao: 'Pneus',
    zona: 'Rodas & Vidros',
    dicaZeVolt: 'Olhe a banda de rodagem e a lateral dos 4 pneus (sem bolhas, cortes ou desgaste excessivo).',
    fotoRecomendada: true,
  },
  {
    descricao: 'Rodas',
    zona: 'Rodas & Vidros',
    dicaZeVolt: 'Verifique se há ralados de guia nas rodas de liga leve ou calotas.',
    fotoRecomendada: false,
  },
  {
    descricao: 'Vidros',
    zona: 'Rodas & Vidros',
    dicaZeVolt: 'Cheque para-brisa, vidros laterais e vigia traseiro contra trincas ou picotes de pedra.',
    fotoRecomendada: true,
  },
  {
    descricao: 'Faróis e lanternas',
    zona: 'Rodas & Vidros',
    dicaZeVolt: 'Confira lentes de faróis, lanternas traseiras e setas — sem trincas ou infiltração.',
    fotoRecomendada: false,
  },
  {
    descricao: 'Interior',
    zona: 'Interior & Painel',
    dicaZeVolt: 'Fotografe o console, tapetes e acabamento interno mostrando conservação e limpeza.',
    fotoRecomendada: true,
  },
  {
    descricao: 'Painel',
    zona: 'Interior & Painel',
    dicaZeVolt: 'Com o carro ligado, tire uma foto nítida do painel mostrando a quilometragem (km) e a bateria (%).',
    fotoRecomendada: true,
  },
  {
    descricao: 'Bancos',
    zona: 'Interior & Painel',
    dicaZeVolt: 'Confira bancos dianteiros e traseiros (sem rasgos, manchas ou queimaduras).',
    fotoRecomendada: false,
  },
  {
    descricao: 'Carregador e cabos',
    zona: 'Kit Elétrico & Docs',
    dicaZeVolt: 'Abra o porta-malas e fotografe o cabo Tipo 2, carregador portátil e bocal de carga em ordem.',
    fotoRecomendada: true,
  },
  {
    descricao: 'Documentação',
    zona: 'Kit Elétrico & Docs',
    dicaZeVolt: 'Confirme CRLV digital/físico, manual do veículo, chave reserva (se aplicável) e kit de segurança.',
    fotoRecomendada: false,
  },
] as const;

export const ITENS_VISTORIA_PADRAO = ITENS_VISTORIA_GUIADOS.map((it) => it.descricao);

export type RespostaItem = 'ok' | 'avaria' | 'nao_aplica';

export type ItemVistoriaLocal = {
  descricao: string;
  resposta: RespostaItem | null;
  observacao: string;
  fotoStoragePath: string | null; // preenchido após upload
};

export type ItemVistoriaCarregado = {
  id: string;
  descricao: string;
  resposta: RespostaItem | null;
  observacao: string;
  fotoPath: string | null;
};

export type ResultadoIniciarVistoria =
  | { status: 'ja_enviada'; checklistId: string }
  | { status: 'pronta'; checklistId: string; retomada: boolean; itens: ItemVistoriaCarregado[] };

// Cria a vistoria (aberto) do próprio contrato/veículo — inclui motorista_id exigido pela
// policy "checklists: motorista cria a propria vistoria" (migration 0041).
export async function iniciarVistoria(
  tipo: 'entrega' | 'devolucao',
  contratoId: string,
  veiculoId: string,
): Promise<string> {
  if (import.meta.env.DEV && isDevDemoSessionActive()) return devDemoIniciarVistoria(tipo, contratoId);
  const { data: auth } = await supabase.auth.getUser();
  const uid = auth.user?.id;
  if (!uid) throw new Error('Sessão expirada.');

  const { data: u, error: erroUsuario } = await supabase
    .from('usuarios')
    .select('empresa_id, motorista_id')
    .eq('id', uid)
    .single();
  if (erroUsuario || !u?.motorista_id) throw new Error('Conta sem vínculo de motorista.');

  const { data, error } = await supabase
    .from('checklists')
    .insert({
      empresa_id: u.empresa_id,
      motorista_id: u.motorista_id,
      titulo: `Vistoria de ${tipo === 'entrega' ? 'entrega' : 'devolução'} (app)`,
      tipo,
      entidade_tipo: 'veiculo',
      entidade_id: veiculoId,
      contrato_id: contratoId,
      status: 'aberto',
    })
    .select('id')
    .single();
  if (error) throw error;
  return data.id as string;
}

/**
 * Respeita o índice único `uq_checklists_contrato_tipo_aberto` (migration 0030):
 * - Se já houver vistoria aberta e ENVIADA para este contrato/tipo, avisa amigavelmente.
 * - Se houver rascunho aberto (não enviado), retoma carregando seus itens salvos.
 * - Caso contrário, cria nova vistoria e insere os 14 itens padrão.
 */
export async function iniciarOuRetomarVistoria(
  tipo: 'entrega' | 'devolucao',
  contratoId: string,
  veiculoId: string,
): Promise<ResultadoIniciarVistoria> {
  if (import.meta.env.DEV && isDevDemoSessionActive()) {
    return devDemoIniciarOuRetomarVistoria(tipo, contratoId, ITENS_VISTORIA_PADRAO);
  }

  const { data: existentes, error: erroBusca } = await supabase
    .from('checklists')
    .select('id, enviada_motorista_em')
    .eq('contrato_id', contratoId)
    .eq('tipo', tipo)
    .eq('status', 'aberto')
    .limit(1);
  if (erroBusca) throw erroBusca;

  const existente = existentes?.[0] as { id: string; enviada_motorista_em: string | null } | undefined;
  if (existente) {
    if (existente.enviada_motorista_em) {
      return { status: 'ja_enviada', checklistId: existente.id };
    }
    const itensExistentes = await listItensDaVistoria(existente.id);
    if (itensExistentes.length > 0) {
      return {
        status: 'pronta',
        checklistId: existente.id,
        retomada: true,
        itens: itensExistentes.map((it) => {
          const estado = resolverEstadoItemVistoria(it);
          return {
            id: it.id,
            descricao: it.descricao,
            resposta: estado === 'pendente' ? null : estado,
            observacao: it.observacao ?? '',
            fotoPath: it.foto_url ?? null,
          };
        }),
      };
    }
    const criados = await adicionarItens(existente.id, ITENS_VISTORIA_PADRAO);
    return {
      status: 'pronta',
      checklistId: existente.id,
      retomada: true,
      itens: criados.map((it) => ({
        id: it.id,
        descricao: it.descricao,
        resposta: null,
        observacao: '',
        fotoPath: null,
      })),
    };
  }

  const checklistId = await iniciarVistoria(tipo, contratoId, veiculoId);
  const criados = await adicionarItens(checklistId, ITENS_VISTORIA_PADRAO);
  return {
    status: 'pronta',
    checklistId,
    retomada: false,
    itens: criados.map((it) => ({
      id: it.id,
      descricao: it.descricao,
      resposta: null,
      observacao: '',
      fotoPath: null,
    })),
  };
}

export async function adicionarItens(checklistId: string, descricoes: readonly string[]): Promise<{ id: string; descricao: string }[]> {
  if (import.meta.env.DEV && isDevDemoSessionActive()) return devDemoAdicionarItens(checklistId, descricoes);
  const linhas = descricoes.map((d, i) => ({ checklist_id: checklistId, descricao: d, ordem: i, obrigatorio: false }));
  const { data, error } = await supabase.from('checklist_itens').insert(linhas).select('id, descricao');
  if (error) throw error;
  return (data ?? []) as { id: string; descricao: string }[];
}

const RESP_TO_DB: Record<RespostaItem, { resposta: boolean | null; aplicavel: boolean }> = {
  ok: { resposta: true, aplicavel: true },
  avaria: { resposta: false, aplicavel: true },
  nao_aplica: { resposta: null, aplicavel: false },
};

export async function responderItem(
  itemId: string,
  resposta: RespostaItem,
  observacao: string,
  fotoStoragePath: string | null,
): Promise<void> {
  if (import.meta.env.DEV && isDevDemoSessionActive()) return devDemoResponderItem(itemId, resposta, observacao, fotoStoragePath);
  const { resposta: r, aplicavel } = RESP_TO_DB[resposta];
  const { error } = await supabase
    .from('checklist_itens')
    .update({ resposta: r, aplicavel, observacao: observacao || null, foto_url: fotoStoragePath })
    .eq('id', itemId);
  if (error) throw error;
}

// Envia a vistoria pra análise: grava odômetro/carga/observações/confirmação e marca
// enviada_motorista_em. Status continua 'aberto' (não conclui, não propaga contrato).
export async function enviarVistoria(
  checklistId: string,
  dados: {
    odometroKm: number | null;
    cargaPct: number | null;
    observacoes: string | null;
    gpsLat?: number | null;
    gpsLng?: number | null;
  },
): Promise<void> {
  if (import.meta.env.DEV && isDevDemoSessionActive()) return devDemoEnviarVistoria(checklistId, dados);
  const payload: Record<string, unknown> = {
    odometro_km: dados.odometroKm,
    carga_pct: dados.cargaPct,
    observacoes: dados.observacoes,
    confirmacao_motorista: true,
    enviada_motorista_em: new Date().toISOString(),
  };
  if (dados.gpsLat != null && dados.gpsLng != null) {
    payload.gps_lat = dados.gpsLat;
    payload.gps_lng = dados.gpsLng;
  }
  const { error } = await supabase
    .from('checklists')
    .update(payload)
    .eq('id', checklistId);
  if (error) throw error;
}
