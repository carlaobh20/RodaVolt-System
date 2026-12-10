import type { ComponentType, ReactNode } from 'react';
import { cn } from '@/shared/lib/utils';

// Empty state elegante, padrão único reutilizado por toda aba/seção do Cockpit do Ativo
// que ainda não tem dado real por trás (Sprint 2, DEC-021) — nunca uma tela em branco.
export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  className,
}: {
  icon: ComponentType<{ className?: string }>;
  title: string;
  description: string;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        'animate-cockpit-fade-in flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-[#C7DFFF] bg-[#F8FBFF] px-6 py-12 text-center',
        className
      )}
    >
      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#E7F2FF] text-brand-600">
        <Icon className="h-5 w-5" />
      </div>
      <div className="space-y-1">
        <p className="text-sm font-semibold text-[#0F1D33]">{title}</p>
        <p className="max-w-sm text-xs leading-relaxed text-[#5B7290]">{description}</p>
      </div>
      {action}
    </div>
  );
}
