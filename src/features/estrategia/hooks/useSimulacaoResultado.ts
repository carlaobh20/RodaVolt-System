import { useMemo } from 'react';
import {
  simularCrescimentoEmpresarial,
  type OpcoesAvancadasSimulacao,
  type SimulacaoResultado,
} from '../intelligence/simulacaoEmpresarial';
import type { CenarioSimulacaoInput } from '../types';

export function useSimulacaoResultado(
  cenario: CenarioSimulacaoInput | null,
  opcoes?: OpcoesAvancadasSimulacao
): SimulacaoResultado | null {
  return useMemo(
    () => (cenario ? simularCrescimentoEmpresarial(cenario, opcoes) : null),
    [cenario, opcoes]
  );
}
