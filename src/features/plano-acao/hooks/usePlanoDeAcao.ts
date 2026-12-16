import { useEffect, useState } from 'react';
import { useCurrentUsuario } from '@/shared/hooks/useCurrentUsuario';
import { usePoliticasEstrategicas, useSalvarPoliticas } from '@/features/estrategia/hooks/usePoliticas';
import { PLANO_ACAO_PADRAO, type PlanoDeAcaoConfig } from '../intelligence/planoDeAcao';

const STORAGE_KEY = 'rodavolt_plano_de_acao_v1';

function lerPlanoLocal(): { plano: PlanoDeAcaoConfig; salvoAnteriormente: boolean } {
  if (typeof window === 'undefined') return { plano: PLANO_ACAO_PADRAO, salvoAnteriormente: false };
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { plano: PLANO_ACAO_PADRAO, salvoAnteriormente: false };
    const parsed = JSON.parse(raw) as Partial<PlanoDeAcaoConfig>;
    return {
      plano: {
        ...PLANO_ACAO_PADRAO,
        ...parsed,
        ajustesManuais: parsed.ajustesManuais ?? {},
      },
      salvoAnteriormente: true,
    };
  } catch {
    return { plano: PLANO_ACAO_PADRAO, salvoAnteriormente: false };
  }
}

function gravarPlanoLocal(plano: PlanoDeAcaoConfig) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(plano));
  } catch {
    // ignora erro de privacidade/quota
  }
}

export function usePlanoDeAcao() {
  const { data: usuario } = useCurrentUsuario();
  const { data: politicas, isLoading: carregandoPoliticas } = usePoliticasEstrategicas();
  const salvarPoliticas = useSalvarPoliticas(usuario?.empresa_id ?? undefined, usuario?.id);

  const [estadoInicial] = useState(() => lerPlanoLocal());
  const [plano, setPlano] = useState<PlanoDeAcaoConfig>(estadoInicial.plano);
  const [jaDefinido, setJaDefinido] = useState<boolean>(estadoInicial.salvoAnteriormente);
  const [hidratadoNuvem, setHidratadoNuvem] = useState(false);

  // Hidrata do Supabase (politicas_empresa.outras_politicas.plano_acao_v1) quando disponível
  useEffect(() => {
    if (hidratadoNuvem || carregandoPoliticas) return;
    const salvoNuvem = politicas?.outras_politicas?.plano_acao_v1 as Partial<PlanoDeAcaoConfig> | undefined;
    if (salvoNuvem && typeof salvoNuvem === 'object' && typeof salvoNuvem.mesInicio === 'string') {
      const mesclado: PlanoDeAcaoConfig = {
        ...PLANO_ACAO_PADRAO,
        ...salvoNuvem,
        ajustesManuais: salvoNuvem.ajustesManuais ?? {},
      };
      // Prefere a versão mais recente entre nuvem e localStorage
      const tsNuvem = Date.parse(mesclado.atualizadoEm || '') || 0;
      const tsLocal = Date.parse(plano.atualizadoEm || '') || 0;
      if (!jaDefinido || tsNuvem >= tsLocal) {
        setPlano(mesclado);
        gravarPlanoLocal(mesclado);
      }
      setJaDefinido(true);
    }
    setHidratadoNuvem(true);
  }, [hidratadoNuvem, carregandoPoliticas, politicas, plano.atualizadoEm, jaDefinido]);

  async function salvarPlano(novo: PlanoDeAcaoConfig): Promise<void> {
    const comTimestamp: PlanoDeAcaoConfig = {
      ...novo,
      atualizadoEm: new Date().toISOString(),
    };
    setPlano(comTimestamp);
    setJaDefinido(true);
    gravarPlanoLocal(comTimestamp);

    if (usuario?.empresa_id && usuario?.id) {
      const outrasAtuais =
        politicas?.outras_politicas && typeof politicas.outras_politicas === 'object'
          ? politicas.outras_politicas
          : {};
      await salvarPoliticas.mutateAsync({
        outras_politicas: {
          ...outrasAtuais,
          plano_acao_v1: comTimestamp,
        },
      });
    }
  }

  return {
    plano,
    jaDefinido,
    isLoading: carregandoPoliticas && !jaDefinido,
    isSaving: salvarPoliticas.isPending,
    salvarPlano,
  };
}
