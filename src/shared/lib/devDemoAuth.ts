import type { Session } from '@supabase/supabase-js';
import type { Usuario } from '@/shared/types/database';

export const DEV_DEMO_EMAIL = 'teste@teste.com.br';
export const DEV_DEMO_PASSWORD = '123456';
export const DEV_DEMO_EVENT = 'rv-dev-demo-auth';

const STORAGE_KEY = 'rv_dev_demo_session';

export const DEV_DEMO_USUARIO: Usuario = {
  id: '00000000-0000-4000-8000-000000000001',
  empresa_id: '00000000-0000-4000-8000-000000000010',
  nome_completo: 'Carlos Motorista (Teste)',
  email: DEV_DEMO_EMAIL,
  role: 'motorista',
  ativo: true,
  criado_em: '2026-08-01T12:00:00.000Z',
  motorista_id: '00000000-0000-4000-8000-000000000100',
};

export function isDevDemoSessionActive(): boolean {
  if (!import.meta.env.DEV) return false;
  if (typeof window === 'undefined') return false;
  try {
    return window.sessionStorage.getItem(STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

export function getDevDemoSession(): Session | null {
  if (!isDevDemoSessionActive()) return null;
  const nowSec = Math.floor(Date.now() / 1000);
  return {
    access_token: 'dev-demo-token',
    refresh_token: 'dev-demo-refresh',
    token_type: 'bearer',
    expires_in: 3600,
    expires_at: nowSec + 3600,
    user: {
      id: DEV_DEMO_USUARIO.id,
      email: DEV_DEMO_EMAIL,
      aud: 'authenticated',
      role: 'authenticated',
      app_metadata: {},
      user_metadata: {
        nome_completo: DEV_DEMO_USUARIO.nome_completo,
      },
      created_at: DEV_DEMO_USUARIO.criado_em,
    },
  };
}

export function tryDevDemoSignIn(email: string, password: string): boolean {
  if (!import.meta.env.DEV) return false;
  if (email.trim().toLowerCase() !== DEV_DEMO_EMAIL || password !== DEV_DEMO_PASSWORD) {
    return false;
  }
  if (typeof window !== 'undefined') {
    window.sessionStorage.setItem(STORAGE_KEY, '1');
    window.dispatchEvent(new Event(DEV_DEMO_EVENT));
  }
  return true;
}

export function clearDevDemoSession(): void {
  if (typeof window === 'undefined') return;
  window.sessionStorage.removeItem(STORAGE_KEY);
  window.dispatchEvent(new Event(DEV_DEMO_EVENT));
}
