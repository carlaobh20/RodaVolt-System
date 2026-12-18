import b03xHeroImg from '@/features/landing/assets/b03x-hero.jpg';
import aionUtHeroImg from '@/features/landing/assets/aion-ut-hero.jpg';
import b03xBlackLightImg from '../assets/b03x-black-whitebg.jpg';
import aionUtBlackLightImg from '../assets/aion-ut-black-whitebg.jpg';

/**
 * Seleciona a foto oficial da frota RodaVolt para o veículo do motorista
 * com base no nome da marca/modelo e no tema ativo:
 * - Modo claro (isDark = false): carro preto metálico em fundo branco de estúdio
 * - Modo escuro (isDark = true): carro branco em fundo escuro de estúdio
 */
export function fotoOficialDoVeiculo(
  marca?: string | null,
  modelo?: string | null,
  isDark = true,
): string | null {
  const texto = `${marca ?? ''} ${modelo ?? ''}`.toLowerCase();
  if (texto.includes('b03') || texto.includes('leapmotor')) {
    return isDark ? b03xHeroImg : b03xBlackLightImg;
  }
  if (texto.includes('aion') || texto.includes('gac')) {
    return isDark ? aionUtHeroImg : aionUtBlackLightImg;
  }
  return null;
}

/**
 * Calcula o progresso do ciclo de revisão preventiva (a cada 10.000 km).
 */
export function calcularRevisaoPreventiva(kmAtual: number) {
  const kmSeguro = Math.max(0, kmAtual || 0);
  const proximaRevisaoKm = Math.ceil((kmSeguro + 1) / 10000) * 10000;
  const faltaRevisaoKm = Math.max(0, proximaRevisaoKm - kmSeguro);
  const kmNoCiclo = kmSeguro % 10000;
  const pctRevisao = Math.min(100, Math.round((kmNoCiclo / 10000) * 100));
  return {
    kmAtual: kmSeguro,
    proximaRevisaoKm,
    faltaRevisaoKm,
    pctRevisao,
    urgente: kmSeguro > 0 && faltaRevisaoKm <= 1200,
  };
}

/**
 * Monta link do Google Maps para encontrar eletropostos próximos ao motorista
 * usando GPS ao vivo (ou Maringá/PR como fallback operacional).
 */
export function urlEletropostosProximos(latitude?: number | null, longitude?: number | null): string {
  if (latitude != null && longitude != null) {
    return `https://www.google.com/maps/search/eletroposto+recarga+carro+eletrico/@${latitude.toFixed(5)},${longitude.toFixed(5)},14z`;
  }
  return 'https://www.google.com/maps/search/eletroposto+recarga+carro+eletrico+Maringa+PR';
}

/**
 * Gera link direto de pin no Google Maps para latitude/longitude exatas.
 */
export function urlPinMapa(latitude: number, longitude: number): string {
  return `https://www.google.com/maps?q=${latitude.toFixed(6)},${longitude.toFixed(6)}`;
}
