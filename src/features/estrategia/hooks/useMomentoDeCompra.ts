import { useMemo } from 'react';
import { compararMomentoDeCompra, type ComparacaoMomentoCompra } from '../intelligence/momentoDeCompra';
import type { OpcoesAvancadasSimulacao } from '../intelligence/simulacaoEmpresarial';
import type { CenarioSimulacaoInput } from '../types';

export function useMomentoDeCompra(
  cenario: CenarioSimulacaoInput | null,
  opcoes?: OpcoesAvancadasSimulacao
): ComparacaoMomentoCompra | null {
  return useMemo(
    () => (cenario ? compararMomentoDeCompra(cenario, opcoes) : null),
    [cenario, opcoes]
  );
}
