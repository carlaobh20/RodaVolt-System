import { supabase } from '@/shared/lib/supabase';
import { isDevDemoSessionActive } from '@/shared/lib/devDemoAuth';
import { devDemoListItensDaVistoria, devDemoListMinhasVistorias } from '@/shared/lib/devDemoStore';

// Vistorias do motorista — LEITURA das próprias (RLS migration 0040). O motorista consulta a
// vistoria de entrega/devolução do próprio contrato (com fotos, via signed URL). A EXECUÇÃO de
// vistoria pelo motorista é uma fase à parte: concluir uma vistoria de entrega/devolução
// ativa/encerra o contrato (fn_propagar_status_vistoria) — alavanca que exige validação do
// staff. Ver relatório da Fase 2.

export type MinhaVistoria = {
  id: string;
  titulo: string;
  tipo: string | null;
  status: string;
  odometro_km: number | null;
  carga_pct: number | null;
  observacoes: string | null;
  assinatura_url: string | null;
  contrato_id: string | null;
  enviada_motorista_em: string | null;
  gps_lat?: number | null;
  gps_lng?: number | null;
  concluido_em: string | null;
  criado_em: string;
};

export type MinhaVistoriaItem = {
  id: string;
  descricao: string;
  ordem?: number;
  resposta?: boolean | null;
  aplicavel: boolean | string | null;
  observacao: string | null;
  foto_url: string | null;
};

export type EstadoItemVistoria = 'ok' | 'avaria' | 'nao_aplica' | 'pendente';

/**
 * Normaliza o estado de um item de checklist tanto para o schema real do Postgres
 * (`resposta: boolean | null`, `aplicavel: boolean`) quanto para o modo demonstração local
 * (`aplicavel: 'ok' | 'nao_ok' | 'nao_aplica'`).
 */
export function resolverEstadoItemVistoria(item: Pick<MinhaVistoriaItem, 'resposta' | 'aplicavel'>): EstadoItemVistoria {
  if (item.aplicavel === false || item.aplicavel === 'nao_aplica') return 'nao_aplica';
  if (item.resposta === true || item.aplicavel === 'ok') return 'ok';
  if (item.resposta === false || item.aplicavel === 'nao_ok') return 'avaria';
  return 'pendente';
}

export async function listMinhasVistorias(): Promise<MinhaVistoria[]> {
  if (import.meta.env.DEV && isDevDemoSessionActive()) return devDemoListMinhasVistorias();
  const { data, error } = await supabase
    .from('checklists')
    .select('id, titulo, tipo, status, odometro_km, carga_pct, observacoes, assinatura_url, contrato_id, enviada_motorista_em, gps_lat, gps_lng, concluido_em, criado_em')
    .order('criado_em', { ascending: false });
  if (error) throw error;
  return (data ?? []) as MinhaVistoria[];
}

export async function listItensDaVistoria(checklistId: string): Promise<MinhaVistoriaItem[]> {
  if (import.meta.env.DEV && isDevDemoSessionActive()) return devDemoListItensDaVistoria(checklistId);
  const { data, error } = await supabase
    .from('checklist_itens')
    .select('id, descricao, ordem, resposta, aplicavel, observacao, foto_url')
    .eq('checklist_id', checklistId)
    .order('ordem', { ascending: true });
  if (error) throw error;
  return (data ?? []) as MinhaVistoriaItem[];
}
