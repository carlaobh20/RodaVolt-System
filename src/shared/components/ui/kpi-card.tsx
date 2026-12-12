import type { ComponentType } from 'react';
import { Link } from 'react-router-dom';
import { cn } from '@/shared/lib/utils';
import { SeloOrigemDado, type OrigemDado } from './selo-dado';

// Card de KPI do Cockpit — morava em features/frota/ (regra dos 3, DEC-008): "não generalizar
// pra shared/ até um segundo módulo precisar do mesmo padrão". Motoristas (Sprint 6) é esse
// segundo módulo — hoisted aqui, mesmo padrão do resto da Sprint 4/5/6 (ver DEC-025).
export function KpiCard({
  icon: Icon,
  label,
  value,
  hint,
  pending,
  origem,
  to,
}: {
  icon: ComponentType<{ className?: string }>;
  label: string;
  value: string;
  hint?: string;
  /** true = KPI ainda sem módulo de negócio por trás (Financeiro/Manutenção/Contratos) — mostrado como "Em breve". */
  pending?: boolean;
  /** Épico 9, Fase 2.1 Parte 3 — só preencher quando ESTE KPI específico precisa de um selo
   * diferente do que a seção ao redor já declara (ex.: um número "potencial"/estimado dentro de
   * uma seção que, no geral, é toda DADO REAL). Não preencher em todo KPI — isso viraria ruído; a
   * maioria já está coberta pelo selo da seção/Card em volta. */
  origem?: OrigemDado;
  /** Quando o KPI representa um subconjunto EXATO e identificável de itens (ex.: "Total de
   * veículos" → todos; um card "por status" → só aquele status), `to` linka pra lista já
   * filtrada — mesmo padrão de `href` usado pelas filas do Centro de Operações
   * (QueueCard.tsx). Não preencher em KPIs agregados (média, soma, percentual combinando mais
   * de um status) — o clique implicaria um filtro que não existe de fato. */
  to?: string;
}) {
  const classeCard = cn(
    'rv-card-surface rv-kpi-surface flex min-w-[168px] flex-1 flex-col gap-2.5 rounded-2xl border border-[#DFECFF] bg-white p-4 shadow-[0_1px_2px_rgba(23,91,176,0.04)] transition-[transform,box-shadow,border-color] duration-200 hover:-translate-y-0.5 hover:shadow-[0_6px_18px_rgba(35,137,255,0.09)]',
    pending && 'opacity-70',
    to && !pending && 'cursor-pointer hover:border-[#9EC6FF]'
  );

  const conteudo = (
    <>
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-[#526680]">
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#EDF5FF] text-[#1D7AFC]">
            <Icon className="h-3.5 w-3.5" />
          </span>
          <span className="text-xs font-medium leading-tight">{label}</span>
        </div>
        {origem && !pending && <SeloOrigemDado origem={origem} />}
      </div>
      {pending ? (
        <span className="text-xs font-medium text-[#7E95B3]">Em breve</span>
      ) : (
        <span className="tabular-nums text-2xl font-bold tracking-tight text-[#0F1D33]">{value}</span>
      )}
      {hint && !pending && <span className="text-xs text-[#647B99]">{hint}</span>}
    </>
  );

  if (to && !pending) {
    return (
      <Link to={to} className={classeCard}>
        {conteudo}
      </Link>
    );
  }

  return <div className={classeCard}>{conteudo}</div>;
}
