import { Moon } from 'lucide-react';
import { cn } from '@/shared/lib/utils';
import { useTheme } from '@/shared/hooks/themeContext';

/**
 * Botão minimalista de lua ao lado da logo RodaVolt para alternar entre
 * tema claro e tema escuro elétrico, sem texto extra.
 */
export function ThemeToggleButton({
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
      title={isDark ? 'Alternar para tema claro' : 'Alternar para tema escuro'}
      aria-label={isDark ? 'Alternar para tema claro' : 'Alternar para tema escuro'}
      aria-pressed={isDark}
      className={cn(
        'inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border transition-all duration-200',
        isDark
          ? 'border-sky-400/30 bg-[#0A1933] text-[#38BDF8] shadow-[0_0_12px_rgba(0,212,255,0.2)] hover:border-cyan-300/60 hover:bg-[#10254A] hover:text-cyan-200'
          : 'border-[#DCEBFF] bg-[#F5F9FF] text-[#4B617E] hover:border-brand-300 hover:bg-[#EAF3FF] hover:text-brand-600',
        className,
      )}
    >
      <Moon className={cn('h-4 w-4 transition-transform duration-200', isDark && 'fill-[#38BDF8]/25')} />
    </button>
  );
}
