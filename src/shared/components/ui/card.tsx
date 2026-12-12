import type { HTMLAttributes } from 'react';
import { cn } from '@/shared/lib/utils';

export function Card({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        // min-w-0: Card é sempre item de grid/flex em algum lugar (Central de Decisão empilha
        // vários lado a lado) — sem isso, um filho largo (gráfico Recharts, linha do tempo
        // horizontal) estoura o card e empurra a página inteira pro lado (DEC: Central de
        // Decisão Empresarial, Fase 2/3, 2026-08-09).
        'rv-card-surface min-w-0 rounded-2xl border border-[#DFECFF] bg-white shadow-[0_1px_2px_rgba(23,91,176,0.04),0_4px_14px_rgba(35,137,255,0.035)] transition-colors',
        className
      )}
      {...props}
    />
  );
}

export function CardHeader({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('flex flex-col gap-1 p-5', className)} {...props} />;
}

export function CardTitle({ className, ...props }: HTMLAttributes<HTMLHeadingElement>) {
  return <h3 className={cn('text-sm font-semibold tracking-tight text-[#0F1D33]', className)} {...props} />;
}

export function CardContent({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('p-5 pt-0', className)} {...props} />;
}
