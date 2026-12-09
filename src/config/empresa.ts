// Dados institucionais da RodaVolt exibidos no site público (rodapé, botão de WhatsApp,
// política de privacidade). Fonte ÚNICA: variáveis de ambiente VITE_EMPRESA_* configuradas
// na Vercel (Settings → Environment Variables) e no .env.local.
//
// Regra de confiança: se um dado não estiver configurado, a interface NÃO inventa nada —
// o campo simplesmente não aparece (nunca um número/CNPJ de exemplo).

const texto = (v: unknown): string => (typeof v === 'string' ? v.trim() : '');
const soDigitos = (v: unknown): string => texto(v).replace(/\D/g, '');

export const empresa = {
  nomeFantasia: 'RodaVolt',
  razaoSocial: texto(import.meta.env.VITE_EMPRESA_RAZAO_SOCIAL),
  cnpj: texto(import.meta.env.VITE_EMPRESA_CNPJ),
  endereco: texto(import.meta.env.VITE_EMPRESA_ENDERECO),
  email: texto(import.meta.env.VITE_EMPRESA_EMAIL),
  /** Número no formato internacional, só dígitos (ex.: 5544999998888). */
  whatsapp: soDigitos(import.meta.env.VITE_EMPRESA_WHATSAPP),
  /** Chave Pix oficial da locadora (opcional — quando vazia, não aparece no app). */
  pixChave: texto(import.meta.env.VITE_EMPRESA_PIX_CHAVE),
  pixFavorecido: texto(import.meta.env.VITE_EMPRESA_PIX_FAVORECIDO),
  cidade: 'Maringá/PR',
} as const;

const MENSAGEM_PADRAO = 'Olá! Gostaria de saber mais sobre o aluguel de carros elétricos da RodaVolt.';

/** Link wa.me pronto, ou null quando o número oficial ainda não foi configurado. */
export function linkWhatsApp(mensagem: string = MENSAGEM_PADRAO): string | null {
  // Número BR válido: 55 + DDD (2) + 8/9 dígitos.
  if (!/^55\d{10,11}$/.test(empresa.whatsapp)) return null;
  return `https://wa.me/${empresa.whatsapp}?text=${encodeURIComponent(mensagem)}`;
}

/** WhatsApp formatado para leitura humana: +55 (44) 99999-8888. */
export function whatsappFormatado(): string | null {
  const n = empresa.whatsapp;
  if (!/^55\d{10,11}$/.test(n)) return null;
  const ddd = n.slice(2, 4);
  const resto = n.slice(4);
  return `+55 (${ddd}) ${resto.slice(0, resto.length - 4)}-${resto.slice(-4)}`;
}
