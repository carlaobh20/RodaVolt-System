import { useState, type ReactNode } from 'react';
import { cn } from '@/shared/lib/utils';

type TabItem = {
  value: string;
  label: string;
  content: ReactNode;
};

export function Tabs({ items, defaultValue }: { items: TabItem[]; defaultValue?: string }) {
  const [active, setActive] = useState(defaultValue ?? items[0]?.value);
  const activeItem = items.find((item) => item.value === active);

  return (
    <div>
      <div className="flex gap-1 overflow-x-auto border-b border-[#DFECFF] pb-px">
        {items.map((item) => (
          <button
            key={item.value}
            type="button"
            onClick={() => setActive(item.value)}
            className={cn(
              'shrink-0 whitespace-nowrap rounded-t-lg border-b-2 px-3.5 py-2.5 text-sm font-medium transition-colors',
              active === item.value
                ? 'border-brand-600 bg-[#EDF5FF]/70 text-brand-700'
                : 'border-transparent text-[#526680] hover:bg-[#F5F9FF] hover:text-[#0F1D33]'
            )}
          >
            {item.label}
          </button>
        ))}
      </div>
      <div className="pt-5">{activeItem?.content}</div>
    </div>
  );
}
