import { useState } from 'react';
import { Plus, Zap } from 'lucide-react';
import { Secao } from '../ui';
import { APP_LABEL, APPS_DIARIO, formatBRL } from '../../lib/metas';
import type { GanhoRow, RecargaRow } from '../../api/financasPessoais';

// FASE 23 — GANHOS E GASTOS DE HOJE (compacto, ≤3-4 toques). Reusa os MESMOS dados/mutations do
// Hero/Recargas (motorista_ganhos tem 1 linha/dia — UNIQUE(motorista_id,data) — e motorista_
// recargas é evento por evento). NÃO existe hoje coluna de valor por plataforma (Uber/99/Outro):
// "apps" é só a lista de plataformas usadas no dia, sem valor individual — por isso mostramos só
// os apps marcados, sem inventar uma divisão de R$ que o banco não guarda (ver relatório, gap
// documentado para migration futura). "Registrar ganho" faz upsert do TOTAL do dia preservando
// horas/km/corridas/observação já lançados (nunca apaga o que já existe).

const CHIPS_RECARGA = [25, 40, 60, 80] as const;

export function GanhosGastosHojeCard({
  faturamentoHoje,
  ganhoHoje,
  gastosHoje,
  recargasHoje,
  onRegistrarGanho,
  onRegistrarRecarga,
  salvandoGanho,
  salvandoRecarga,
}: {
  faturamentoHoje: number | null;
  ganhoHoje: GanhoRow | null;
  gastosHoje: number;
  recargasHoje: RecargaRow[];
  onRegistrarGanho: (dados: { valor: number; horas?: number | null; apps: string[] | null }) => void;
  onRegistrarRecarga: (r: { custo: number }) => void;
  salvandoGanho: boolean;
  salvandoRecarga: boolean;
}) {
  const [editandoGanho, setEditandoGanho] = useState(false);
  const [valor, setValor] = useState('');
  const [horas, setHoras] = useState('');
  const [apps, setApps] = useState<string[]>(ganhoHoje?.apps ?? []);
  const [editandoGasto, setEditandoGasto] = useState(false);
  const [custo, setCusto] = useState('');

  const abrirEdicaoGanho = () => {
    setValor(faturamentoHoje != null ? String(faturamentoHoje).replace('.', ',') : '');
    setHoras(ganhoHoje?.horas != null ? String(ganhoHoje.horas).replace('.', ',') : '');
    setApps(ganhoHoje?.apps ?? []);
    setEditandoGanho(true);
  };

  const salvarGanho = () => {
    const v = Number(valor.replace(',', '.'));
    if (!Number.isFinite(v) || v < 0) return;
    const hRaw = horas.trim() !== '' ? Number(horas.replace(',', '.')) : null;
    const h = hRaw != null && Number.isFinite(hRaw) && hRaw > 0 ? hRaw : undefined;
    onRegistrarGanho({ valor: v, horas: h, apps: apps.length > 0 ? apps : null });
    setEditandoGanho(false);
  };

  const salvarGasto = (valorDireto?: number) => {
    const c = valorDireto ?? Number(custo.replace(',', '.'));
    if (!Number.isFinite(c) || c <= 0) return;
    onRegistrarRecarga({ custo: c });
    setCusto('');
    setEditandoGasto(false);
  };

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      <Secao titulo="Ganhos de hoje">
        <p className="text-2xl font-extrabold tabular-nums text-neutral-900 dark:text-white">
          {faturamentoHoje != null ? formatBRL(faturamentoHoje) : '—'}
        </p>
        <p className="mt-0.5 text-[11px] text-neutral-500">
          {ganhoHoje?.horas != null && ganhoHoje.horas > 0 ? `${String(ganhoHoje.horas).replace('.', ',')}h · ` : ''}
          {ganhoHoje?.apps && ganhoHoje.apps.length > 0
            ? ganhoHoje.apps.map((a) => APP_LABEL[a] ?? a).join(' · ')
            : 'Fechamento rápido do dia'}
        </p>
        {editandoGanho ? (
          <div className="mt-2 space-y-2 rounded-xl border border-dashed border-brand-300 bg-brand-50/30 p-2.5">
            <div className="grid grid-cols-2 gap-2">
              <input
                autoFocus
                className="h-10 w-full rounded-xl border border-neutral-200 bg-white px-3 text-sm focus:border-brand-600 focus:outline-none"
                placeholder="Ganho (R$)"
                inputMode="decimal"
                value={valor}
                onChange={(e) => setValor(e.target.value)}
              />
              <input
                className="h-10 w-full rounded-xl border border-neutral-200 bg-white px-3 text-sm focus:border-brand-600 focus:outline-none"
                placeholder="Horas (opc.)"
                inputMode="decimal"
                value={horas}
                onChange={(e) => setHoras(e.target.value)}
              />
            </div>
            <div className="flex flex-wrap gap-1.5">
              {APPS_DIARIO.map((a) => (
                <button
                  key={a}
                  type="button"
                  aria-pressed={apps.includes(a)}
                  className={`rounded-full px-3 py-1.5 text-[12px] font-medium ${apps.includes(a) ? 'bg-brand-600 text-white' : 'bg-white text-neutral-600 border border-neutral-200'}`}
                  onClick={() => setApps((prev) => (prev.includes(a) ? prev.filter((x) => x !== a) : [...prev, a]))}
                >
                  {APP_LABEL[a]}
                </button>
              ))}
            </div>
            <div className="flex gap-2">
              <button type="button" className="flex-1 rounded-xl py-2 text-sm text-neutral-500" onClick={() => setEditandoGanho(false)}>Cancelar</button>
              <button type="button" disabled={salvandoGanho} className="flex-1 rounded-xl bg-brand-600 py-2 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-50" onClick={salvarGanho}>
                Salvar
              </button>
            </div>
          </div>
        ) : (
          <button type="button" className="mt-2 flex w-full items-center justify-center gap-1 rounded-xl border border-dashed border-brand-300 bg-brand-50/40 py-2 text-sm font-semibold text-brand-700 transition-colors hover:bg-brand-50" onClick={abrirEdicaoGanho}>
            <Plus className="h-4 w-4" aria-hidden /> {faturamentoHoje != null ? 'Atualizar' : 'Registrar'} ganho
          </button>
        )}
      </Secao>

      <Secao titulo="Gastos de hoje">
        <p className="text-2xl font-extrabold tabular-nums text-neutral-900 dark:text-white">{formatBRL(gastosHoje)}</p>
        <p className="mt-0.5 flex items-center gap-1 text-[11px] text-neutral-500">
          <Zap className="h-3 w-3 text-brand-600" aria-hidden /> {recargasHoje.length > 0 ? `${recargasHoje.length} recarga(s) hoje` : 'Recargas elétricas de hoje'}
        </p>
        {editandoGasto ? (
          <div className="mt-2 space-y-2 rounded-xl border border-dashed border-brand-300 bg-brand-50/30 p-2.5">
            <div className="flex flex-wrap gap-1.5">
              {CHIPS_RECARGA.map((v) => (
                <button
                  key={v}
                  type="button"
                  disabled={salvandoRecarga}
                  onClick={() => setCusto(String(v))}
                  className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                    custo === String(v)
                      ? 'border-brand-600 bg-brand-600 text-white'
                      : 'border-neutral-200 bg-white text-neutral-700 hover:border-brand-400'
                  }`}
                >
                  R$ {v}
                </button>
              ))}
            </div>
            <div className="flex gap-2">
              <input
                autoFocus
                className="h-10 flex-1 rounded-xl border border-neutral-200 bg-white px-3 text-sm focus:border-brand-600 focus:outline-none"
                placeholder="Custo da recarga (R$)"
                inputMode="decimal"
                value={custo}
                onChange={(e) => setCusto(e.target.value)}
              />
              <button type="button" disabled={salvandoRecarga} className="rounded-xl bg-brand-600 px-4 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-50" onClick={() => salvarGasto()}>
                OK
              </button>
            </div>
          </div>
        ) : (
          <button type="button" className="mt-2 flex w-full items-center justify-center gap-1 rounded-xl border border-dashed border-brand-300 bg-brand-50/40 py-2 text-sm font-semibold text-brand-700 transition-colors hover:bg-brand-50" onClick={() => setEditandoGasto(true)}>
            <Plus className="h-4 w-4" aria-hidden /> Registrar recarga
          </button>
        )}
      </Secao>
    </div>
  );
}
