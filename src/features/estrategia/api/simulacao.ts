import { supabase, assertLinhaAfetada } from '@/shared/lib/supabase';
import type { CenarioSimulacao, CenarioSimulacaoInput, MarcoCrescimento, MarcoCrescimentoInput } from '../types';

// A constraint chk_cenario_simulacao_amortizacao no banco (migration 0017) aceita os 5 valores
// originais ('nunca','quando_sobrar_caixa','todo_mes','a_cada_6_meses','manual'). Para persistir
// 'sobra_do_mes' na nuvem sem exigir migration remota, gravamos o par sentinela
// ('todo_mes', amortizacao_valor_manual = -1) — impossível para entrada manual (>= 0) — e
// reidratamos para ('sobra_do_mes', null) na leitura.
const SENTINELA_SOBRA_DO_MES = -1;

function hidratarCenario(row: Record<string, unknown>): CenarioSimulacao {
  const cenario = row as CenarioSimulacao;
  if (cenario.amortizacao_estrategia === 'todo_mes' && Number(cenario.amortizacao_valor_manual) === SENTINELA_SOBRA_DO_MES) {
    return {
      ...cenario,
      amortizacao_estrategia: 'sobra_do_mes',
      amortizacao_valor_manual: null,
    };
  }
  return cenario;
}

function serializarPayloadCenario<T extends Partial<CenarioSimulacaoInput>>(payload: T): Record<string, unknown> {
  const copia: Record<string, unknown> = { ...payload };
  if (payload.amortizacao_estrategia === 'sobra_do_mes') {
    copia.amortizacao_estrategia = 'todo_mes';
    copia.amortizacao_valor_manual = SENTINELA_SOBRA_DO_MES;
  } else if (
    payload.amortizacao_estrategia !== undefined &&
    Number(payload.amortizacao_valor_manual) === SENTINELA_SOBRA_DO_MES
  ) {
    copia.amortizacao_valor_manual = null;
  }
  return copia;
}

// Central de Decisão v2 — cenário deixou de ser singleton (Comparador de Cenários precisa de
// N por empresa, ver migration 0017). `listCenarios` ordena pelo mais recentemente editado
// primeiro — a Central de Decisão abre sempre no último cenário que o dono estava mexendo.
export async function listCenarios(): Promise<CenarioSimulacao[]> {
  const { data, error } = await supabase.from('cenario_simulacao').select('*').order('atualizado_em', { ascending: false });
  if (error) throw error;
  return (data ?? []).map((row) => hidratarCenario(row as Record<string, unknown>));
}

export async function criarCenario(
  empresaId: string,
  criadoPor: string | undefined,
  payload: CenarioSimulacaoInput
): Promise<CenarioSimulacao> {
  const { data, error } = await supabase
    .from('cenario_simulacao')
    .insert({ empresa_id: empresaId, criado_por: criadoPor ?? null, ...serializarPayloadCenario(payload) })
    .select()
    .single();
  if (error) throw error;
  return hidratarCenario(data as Record<string, unknown>);
}

export async function atualizarCenario(id: string, payload: Partial<CenarioSimulacaoInput>): Promise<CenarioSimulacao> {
  const { data, error } = await supabase
    .from('cenario_simulacao')
    .update(serializarPayloadCenario(payload))
    .eq('id', id)
    .select()
    .single();
  if (error) throw error;
  return hidratarCenario(data as Record<string, unknown>);
}

export async function excluirCenario(id: string): Promise<void> {
  const { data, error } = await supabase.from('cenario_simulacao').delete().eq('id', id).select('id');
  if (error) throw error;
  assertLinhaAfetada(data);
}

// Marcos — N por empresa. "Excluir" é soft-delete (ativo=false), não deleta a linha — mantém
// histórico de auditoria (mesmo racional de outras tabelas do projeto que usam `ativo`).
export async function listMarcosCrescimento(): Promise<MarcoCrescimento[]> {
  const { data, error } = await supabase.from('marcos_crescimento').select('*').eq('ativo', true).order('ordem', { ascending: true });
  if (error) throw error;
  return data as MarcoCrescimento[];
}

export async function createMarcoCrescimento(
  empresaId: string,
  criadoPor: string | undefined,
  payload: MarcoCrescimentoInput
): Promise<MarcoCrescimento> {
  const { data, error } = await supabase
    .from('marcos_crescimento')
    .insert({ empresa_id: empresaId, criado_por: criadoPor ?? null, ...payload })
    .select()
    .single();
  if (error) throw error;
  return data as MarcoCrescimento;
}

export async function updateMarcoCrescimento(
  id: string,
  payload: Partial<MarcoCrescimentoInput> & { concluido_manualmente?: boolean }
): Promise<MarcoCrescimento> {
  const { data, error } = await supabase.from('marcos_crescimento').update(payload).eq('id', id).select().single();
  if (error) throw error;
  return data as MarcoCrescimento;
}

export async function excluirMarcoCrescimento(id: string): Promise<void> {
  const { data, error } = await supabase.from('marcos_crescimento').update({ ativo: false }).eq('id', id).select('id');
  if (error) throw error;
  assertLinhaAfetada(data);
}
