import { Moon, Sun, Zap } from 'lucide-react';
import { cn } from '@/shared/lib/utils';
import { useTheme } from '@/shared/hooks/themeContext';

/**
 * Alternador oficial Claro / Escuro Elétrico RodaVolt.
 * No modo claro, mostra o convite elétrico para o modo escuro (azul + raio);
 * no modo escuro, exibe brilho ciano com opção rápida para voltar ao claro.
 */
export function ThemeToggleButton({
  compact = false,
  className,
}: {
  compact?: boolean;
  className?: string;
}) {
  const { isDark, alternarTema } = useTheme();

  return (
    <button
      type="button"
      onClick={alternarTema}
      title={isDark ? 'Mudar para versão clara' : 'Mudar para versão escura elétrica'}
      aria-label={isDark ? 'Ativar modo claro' : 'Ativar modo escuro elétrico'}
      aria-pressed={isDark}
      className={cn(
        'group inline-flex items-center gap-1.5 rounded-full border text-xs font-semibold transition-all duration-200',
        compact ? 'h-8 px-2.5' : 'h-8 px-3',
        isDark
          ? 'border-sky-400/35 bg-[#0A1933] text-sky-200 shadow-[0_0_16px_rgba(0,212,255,0.22)] hover:border-cyan-300/60 hover:bg-[#0F2447] hover:text-white'
          : 'border-[#CFE3FF] bg-[#F5F9FF] text-[#1E3A64] hover:border-brand-400 hover:bg-[#EAF3FF] hover:text-brand-700',
        className,
      )}
    >
      {isDark ? (
        <>
          <span className="flex h-4 w-4 items-center justify-center rounded-full bg-amber-400/20 text-amber-300">
            <Sun className="h-3 w-3" />
          </span>
          {!compact && <span>Claro</span>}
        </>
      ) : (
        <>
          <span className="relative flex h-4 w-4 items-center justify-center rounded-full bg-[#091834] text-cyan-300 shadow-[0_0_8px_rgba(35,137,255,0.45)]">
            <Moon className="h-2.5 w-2.5" />
            <Zap className="absolute -right-0.5 -top-0.5 h-2 w-2 fill-cyan-300 text-cyan-300" />
          </span>
          {!compact && <span>Escuro</span>}
        </>
      )}
    </button>
  );
}
