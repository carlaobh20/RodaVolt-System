import { createContext, useContext } from 'react';
import type { EstadoConsentimentoLocalizacao } from '../hooks/useLocalizacaoOperacional';
import type { ResultadoGravarLocalizacao } from '../api/localizacaoOperacional';

export type LocalizacaoAppContextValue = {
  contratoId: string | null;
  estadoConsentimento: EstadoConsentimentoLocalizacao;
  ativado: boolean;
  ativar: () => void;
  desativar: () => void;
  atualizarAgora: () => void;
  carregando: boolean;
  suportado: boolean;
  ultimaGravacaoMs: number | null;
  ultimoResultado: ResultadoGravarLocalizacao | null;
  accuracy: number | null;
  latitude: number | null;
  longitude: number | null;
};

export const LocalizacaoAppContext = createContext<LocalizacaoAppContextValue | null>(null);

export function useLocalizacaoApp(): LocalizacaoAppContextValue {
  const ctx = useContext(LocalizacaoAppContext);
  if (!ctx) {
    throw new Error('useLocalizacaoApp deve ser usado dentro de LocalizacaoMotoristaProvider');
  }
  return ctx;
}
