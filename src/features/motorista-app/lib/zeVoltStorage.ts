export const BOAS_VINDAS_STORAGE_PREFIX = 'rodavolt_zevolt_boas_vindas_v1:';

export function jaViuBoasVindas(usuarioId: string | null | undefined): boolean {
  if (!usuarioId) return true;
  try {
    return window.localStorage.getItem(`${BOAS_VINDAS_STORAGE_PREFIX}${usuarioId}`) === '1';
  } catch {
    return true;
  }
}

export function marcarBoasVindasVistas(usuarioId: string | null | undefined): void {
  if (!usuarioId) return;
  try {
    window.localStorage.setItem(`${BOAS_VINDAS_STORAGE_PREFIX}${usuarioId}`, '1');
  } catch {
    // ignore storage quota/privacy failures
  }
}

export function resetarBoasVindas(usuarioId: string | null | undefined): void {
  if (!usuarioId) return;
  try {
    window.localStorage.removeItem(`${BOAS_VINDAS_STORAGE_PREFIX}${usuarioId}`);
  } catch {
    // ignore
  }
}
