import { NavLink } from 'react-router-dom';
import { cn } from '@/shared/lib/utils';

export type ModuleSubNavItem = {
  to: string;
  label: string;
  end?: boolean;
};

export function ModuleSubNav({ items, className }: { items: ModuleSubNavItem[]; className?: string }) {
  return (
    <div
      className={cn(
        'rv-card-surface flex items-center gap-1 overflow-x-auto rounded-2xl border border-[#DFECFF] bg-white p-1.5 shadow-[0_1px_2px_rgba(23,91,176,0.04)]',
        className
      )}
    >
      {items.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          end={item.end}
          className={({ isActive }) =>
            cn(
              'shrink-0 whitespace-nowrap rounded-xl px-3.5 py-2 text-sm font-medium transition-colors',
              isActive
                ? 'bg-[#EAF3FF] text-brand-700 shadow-[inset_0_0_0_1px_#CFE3FF]'
                : 'text-[#526680] hover:bg-[#F5F9FF] hover:text-[#0F1D33]'
            )
          }
        >
          {item.label}
        </NavLink>
      ))}
    </div>
  );
}
