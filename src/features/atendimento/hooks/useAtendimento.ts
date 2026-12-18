import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  listVistoriasAguardando, listItensVistoriaAdmin, listDocumentosAguardando, revisarDocumento,
  listChamadosAbertos, mudarStatusChamado, listAnexosDoChamado,
  type ChamadoStatus,
} from '../api/atendimento';

const K = (...p: string[]) => ['atendimento', ...p];

// Polling leve (20s) para que alertas SOS, vistorias com fotos e documentos enviados
// pelo app do motorista apareçam em tempo quase real na central administrativa.
const LIVE_REFETCH_MS = 20_000;

export function useVistoriasAguardando() {
  return useQuery({
    queryKey: K('vistorias'),
    queryFn: listVistoriasAguardando,
    refetchInterval: LIVE_REFETCH_MS,
    retry: false,
  });
}
export function useItensVistoriaAdmin(checklistId: string, enabled: boolean) {
  return useQuery({
    queryKey: K('vistoria-itens', checklistId),
    queryFn: () => listItensVistoriaAdmin(checklistId),
    enabled: enabled && !!checklistId,
  });
}
export function useDocumentosAguardando() {
  return useQuery({
    queryKey: K('documentos'),
    queryFn: listDocumentosAguardando,
    refetchInterval: LIVE_REFETCH_MS,
    retry: false,
  });
}
export function useChamadosAbertos() {
  return useQuery({
    queryKey: K('chamados'),
    queryFn: listChamadosAbertos,
    refetchInterval: LIVE_REFETCH_MS,
    retry: false,
  });
}
export function useAnexosDoChamado(chamadoId: string) {
  return useQuery({ queryKey: K('anexos', chamadoId), queryFn: () => listAnexosDoChamado(chamadoId), enabled: !!chamadoId });
}

export function useRevisarDocumento() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (a: { arquivoId: string; status: 'aprovado' | 'rejeitado'; motivo: string | null }) =>
      revisarDocumento(a.arquivoId, a.status, a.motivo),
    onSuccess: () => qc.invalidateQueries({ queryKey: K('documentos') }),
  });
}
export function useMudarStatusChamado() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (a: { chamadoId: string; status: ChamadoStatus }) => mudarStatusChamado(a.chamadoId, a.status),
    onSuccess: () => qc.invalidateQueries({ queryKey: K('chamados') }),
  });
}
