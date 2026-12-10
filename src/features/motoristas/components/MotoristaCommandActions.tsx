import { forwardRef } from 'react';
import { COMMAND_ACTIONS, type ActionKey } from '../lib/actions';

export const MotoristaCommandActions = forwardRef<HTMLDivElement, { onAction: (key: ActionKey) => void }>(
  function MotoristaCommandActions({ onAction }, ref) {
    return (
      <div ref={ref} className="rounded-2xl border border-[#DFECFF] bg-white p-4 shadow-[0_1px_2px_rgba(23,91,176,0.04)]">
        <h3 className="text-xs font-semibold text-[#526680]">Ações rápidas</h3>
        <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
          {COMMAND_ACTIONS.map(({ key, label, icon: Icon, real }) => (
            <button
              key={key}
              type="button"
              onClick={() => onAction(key)}
              className="group flex items-center gap-2.5 rounded-xl border border-[#DCEBFF] bg-[#FAFCFF] px-3 py-2.5 text-left text-sm transition-[transform,border-color,background-color] duration-150 hover:-translate-y-0.5 hover:border-brand-300 hover:bg-[#EAF3FF]"
            >
              <Icon className="h-4 w-4 shrink-0 text-[#647B99] transition-colors group-hover:text-brand-600" />
              <span className="truncate text-[#1E3354]">{label}</span>
              {!real && <span className="ml-auto shrink-0 text-[10px] text-[#7E95B3]">em breve</span>}
            </button>
          ))}
        </div>
      </div>
    );
  }
);
