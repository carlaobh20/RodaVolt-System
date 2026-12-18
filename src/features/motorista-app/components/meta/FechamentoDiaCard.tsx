import { useState } from 'react';
import { CheckCircle2, ChevronDown, ChevronUp, Edit3, Flag, TrendingDown, TrendingUp } from 'lucide-react';
import { Secao, Pill } from '../ui';
import { APP_LABEL, APPS_DIARIO, formatBRL } from '../../lib/metas';
import type { GanhoRow } from '../../api/financasPessoais';

type DadosFechamento = {
  valor: number;
  horas: number | null;
  km_inicio: number | null;
  km_fim: number | null;
  corridas: number | null;
  apps: string[] | null;
  observacao: string;
};

export function FechamentoDiaCard({
  ganhoHoje,
  faturamentoHoje,
  gastosHoje,
  metaLiquidaHoje,
  salvando,
  onEncerrarDia,
}: {
  ganhoHoje: GanhoRow | null;
  faturamentoHoje: number | null;
  gastosHoje: number;
  metaLiquidaHoje: number;
  salvando: boolean;
  onEncerrarDia: (dados: DadosFechamento) => void;
}) {
  const diaEncerrado = ganhoHoje?.observacao === 'dia_encerrado';
  const [aberto, setAberto] = useState(false);
  const [mostrarDetalhes, setMostrarDetalhes] = useState(false);

  const kmInicialExistente =
    ganhoHoje?.km_fim != null && ganhoHoje?.km_inicio != null
      ? Math.max(0, Math.round((ganhoHoje.km_fim - ganhoHoje.km_inicio) * 10) / 10)
      : null;

  const [valorStr, setValorStr] = useState('');
  const [horasStr, setHorasStr] = useState('');
  const [kmRodadosStr, setKmRodadosStr] = useState('');
  const [corridasStr, setCorridasStr] = useState('');
  const [apps, setApps] = useState<string[]>(ganhoHoje?.apps ?? []);

  const abrirFormulario = () => {
    setValorStr(faturamentoHoje != null ? String(faturamentoHoje).replace('.', ',') : '');
    setHorasStr(ganhoHoje?.horas != null ? String(ganhoHoje.horas).replace('.', ',') : '');
    setKmRodadosStr(kmInicialExistente != null ? String(kmInicialExistente).replace('.', ',') : '');
    setCorridasStr(ganhoHoje?.corridas != null ? String(ganhoHoje.corridas) : '');
    setApps(ganhoHoje?.apps ?? []);
    setAberto(true);
  };

  const parseNum = (raw: string): number | null => {
    const t = raw.trim();
    if (!t) return null;
    const n = Number(t.replace(',', '.'));
    return Number.isFinite(n) && n >= 0 ? n : null;
  };

  const brutoForm = parseNum(valorStr);
  const horasForm = parseNum(horasStr);
  const kmForm = parseNum(kmRodadosStr);
  const corridasForm = parseNum(corridasStr);

  const brutoAtivo = aberto ? (brutoForm ?? 0) : (faturamentoHoje ?? 0);
  const liquidoAtivo = Math.round((brutoAtivo - gastosHoje) * 100) / 100;
  const diferencaMeta = Math.round((liquidoAtivo - metaLiquidaHoje) * 100) / 100;
  const bateuMeta = diferencaMeta >= 0;
  const faltouMeta = Math.max(0, Math.round((metaLiquidaHoje - liquidoAtivo) * 100) / 100);
  const passouMeta = Math.max(0, diferencaMeta);
  const horasAtivas = aberto ? horasForm : (ganhoHoje?.horas ?? null);
  const ritmoHora =
    horasAtivas != null && horasAtivas > 0 && brutoAtivo > 0
      ? Math.round((brutoAtivo / horasAtivas) * 100) / 100
      : null;
  const ganhoPorKm =
    kmForm != null && kmForm > 0 && brutoAtivo > 0
      ? Math.round((brutoAtivo / kmForm) * 100) / 100
      : kmInicialExistente != null && kmInicialExistente > 0 && brutoAtivo > 0
        ? Math.round((brutoAtivo / kmInicialExistente) * 100) / 100
        : null;

  const confirmarFechamento = () => {
    const valorFinal = brutoForm ?? 0;
    let kmInicio: number | null = ganhoHoje?.km_inicio ?? null;
    let kmFim: number | null = ganhoHoje?.km_fim ?? null;
    if (kmForm != null && kmForm > 0) {
      if (kmInicio != null) {
        kmFim = Math.round((kmInicio + kmForm) * 10) / 10;
      } else {
        kmInicio = 0;
        kmFim = Math.round(kmForm * 10) / 10;
      }
    }
    onEncerrarDia({
      valor: valorFinal,
      horas: horasForm != null && horasForm > 0 ? horasForm : null,
      km_inicio: kmInicio,
      km_fim: kmFim,
      corridas: corridasForm != null && corridasForm > 0 ? Math.round(corridasForm) : null,
      apps: apps.length > 0 ? apps : null,
      observacao: 'dia_encerrado',
    });
    setAberto(false);
  };

  return (
    <Secao
      titulo="Fechamento do dia"
      acao={
        diaEncerrado ? (
          <Pill tom={bateuMeta ? 'verde' : 'ambar'}>
            {bateuMeta ? 'Meta batida' : 'Dia fechado'}
          </Pill>
        ) : (
          <Pill tom="neutro">Fim do turno</Pill>
        )
      }
    >
      {/* ESTADO 1: DIA JÁ ENCERRADO (e não editando) */}
      {diaEncerrado && !aberto && (
        <div className="space-y-3">
          <div
            className={`rounded-2xl border p-3.5 ${
              bateuMeta
                ? 'border-emerald-300 bg-emerald-50/75 dark:border-emerald-400/35 dark:bg-emerald-500/12'
                : 'border-amber-300 bg-amber-50/75 dark:border-amber-400/35 dark:bg-amber-500/12'
            }`}
          >
            <div className="flex items-center gap-2">
              {bateuMeta ? (
                <TrendingUp className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-300" aria-hidden />
              ) : (
                <TrendingDown className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-300" aria-hidden />
              )}
              <p className="text-xs font-extrabold text-[#0F1D33] dark:text-white">
                {bateuMeta
                  ? `Parabéns! Você ganhou ${formatBRL(liquidoAtivo)} líq. e passou +${formatBRL(passouMeta)} da meta.`
                  : `Você ganhou ${formatBRL(liquidoAtivo)} líq. · Faltaram ${formatBRL(faltouMeta)} (não atingido hoje).`}
              </p>
            </div>

            <div className="mt-3 grid grid-cols-3 gap-2 text-center">
              <div className="rounded-xl border border-black/5 bg-white/85 p-2 dark:border-white/10 dark:bg-[#07152B]">
                <p className="text-[10px] font-bold uppercase text-[#5B7290] dark:text-sky-200/75">Ganhou (líq.)</p>
                <p className="mt-0.5 text-sm font-black tabular-nums text-[#0F1D33] dark:text-white">
                  {formatBRL(liquidoAtivo)}
                </p>
              </div>
              <div className="rounded-xl border border-black/5 bg-white/85 p-2 dark:border-white/10 dark:bg-[#07152B]">
                <p className="text-[10px] font-bold uppercase text-[#5B7290] dark:text-sky-200/75">Meta do dia</p>
                <p className="mt-0.5 text-sm font-black tabular-nums text-[#0F1D33] dark:text-white">
                  {formatBRL(metaLiquidaHoje)}
                </p>
              </div>
              <div className="rounded-xl border border-black/5 bg-white/85 p-2 dark:border-white/10 dark:bg-[#07152B]">
                <p className="text-[10px] font-bold uppercase text-[#5B7290] dark:text-sky-200/75">
                  {bateuMeta ? 'Passou (+)' : 'Faltou (-)'}
                </p>
                <p
                  className={`mt-0.5 text-sm font-black tabular-nums ${
                    bateuMeta
                      ? 'text-emerald-600 dark:text-emerald-300'
                      : 'text-amber-600 dark:text-amber-300'
                  }`}
                >
                  {bateuMeta ? `+${formatBRL(passouMeta)}` : `-${formatBRL(faltouMeta)}`}
                </p>
              </div>
            </div>

            <p className="mt-2.5 text-[11px] text-[#4A6282] dark:text-sky-100/80">
              Bruto: <strong>{formatBRL(brutoAtivo)}</strong>
              {gastosHoje > 0 ? ` · Recargas: ${formatBRL(gastosHoje)}` : ''}
              {horasAtivas != null && horasAtivas > 0 ? ` · ${String(horasAtivas).replace('.', ',')}h` : ''}
              {ritmoHora != null ? ` (${formatBRL(ritmoHora)}/h)` : ''}
              {ganhoPorKm != null ? ` · ${formatBRL(ganhoPorKm)}/km` : ''}
            </p>
          </div>

          <button
            type="button"
            onClick={abrirFormulario}
            className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-[#CFE3FF] bg-[#F5F9FF] py-2 text-xs font-bold text-brand-700 transition-colors hover:bg-[#EAF3FF] dark:border-sky-400/25 dark:bg-[#0B1C38] dark:text-cyan-200"
          >
            <Edit3 className="h-3.5 w-3.5" aria-hidden />
            Ajustar fechamento do dia
          </button>
        </div>
      )}

      {/* ESTADO 2: AINDA NÃO FECHOU O DIA (resumo compacto + botão) */}
      {!diaEncerrado && !aberto && (
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-2 text-center">
            <div className="rounded-xl border border-[#DFECFF] bg-[#F5F9FF] p-2.5 dark:border-sky-400/20 dark:bg-[#081730]">
              <p className="text-[10px] font-bold uppercase text-[#5B7290] dark:text-sky-200/75">Ganho até agora</p>
              <p className="mt-0.5 text-base font-black tabular-nums text-[#0F1D33] dark:text-white">
                {faturamentoHoje != null ? formatBRL(liquidoAtivo) : 'R$ 0,00'}
              </p>
              <p className="text-[10px] text-[#5B7290] dark:text-sky-200/70">
                {gastosHoje > 0 ? `líq. (recargas ${formatBRL(gastosHoje)})` : 'líquido do dia'}
              </p>
            </div>
            <div className="rounded-xl border border-[#DFECFF] bg-[#F5F9FF] p-2.5 dark:border-sky-400/20 dark:bg-[#081730]">
              <p className="text-[10px] font-bold uppercase text-[#5B7290] dark:text-sky-200/75">
                {bateuMeta ? 'Acima da meta' : 'Falta / não ganho'}
              </p>
              <p
                className={`mt-0.5 text-base font-black tabular-nums ${
                  bateuMeta
                    ? 'text-emerald-600 dark:text-emerald-300'
                    : 'text-amber-600 dark:text-amber-300'
                }`}
              >
                {bateuMeta ? `+${formatBRL(passouMeta)}` : formatBRL(faltouMeta)}
              </p>
              <p className="text-[10px] text-[#5B7290] dark:text-sky-200/70">
                meta {formatBRL(metaLiquidaHoje)}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={abrirFormulario}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#0E4FA8] to-[#0099FF] py-2.5 text-sm font-bold text-white shadow-sm transition-opacity hover:opacity-95"
          >
            <Flag className="h-4 w-4" aria-hidden />
            Fechar meu dia agora
          </button>
          <p className="text-[11px] text-[#5B7290] dark:text-sky-200/70">
            No fim do expediente, lance o total que entrou (mesmo se for R$ 0) para registrar quanto ganhou e quanto faltou ou sobrou.
          </p>
        </div>
      )}

      {/* ESTADO 3: FORMULÁRIO DE FECHAMENTO DO DIA */}
      {aberto && (
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-2">
            <label className="block">
              <span className="text-[11px] font-semibold text-[#5B7290] dark:text-sky-200/80">
                Ganho total hoje (R$)
              </span>
              <input
                autoFocus
                className="mt-1 h-11 w-full rounded-xl border border-neutral-200 bg-white px-3 text-sm font-semibold focus:border-brand-600 focus:outline-none dark:border-sky-400/25 dark:bg-[#07152B] dark:text-white"
                placeholder="Ex: 380,00"
                inputMode="decimal"
                value={valorStr}
                onChange={(e) => setValorStr(e.target.value)}
              />
            </label>
            <label className="block">
              <span className="text-[11px] font-semibold text-[#5B7290] dark:text-sky-200/80">
                Horas trabalhadas
              </span>
              <input
                className="mt-1 h-11 w-full rounded-xl border border-neutral-200 bg-white px-3 text-sm font-semibold focus:border-brand-600 focus:outline-none dark:border-sky-400/25 dark:bg-[#07152B] dark:text-white"
                placeholder="Ex: 8,5"
                inputMode="decimal"
                value={horasStr}
                onChange={(e) => setHorasStr(e.target.value)}
              />
            </label>
          </div>

          {/* Apps utilizados */}
          <div className="flex flex-wrap gap-1.5">
            {APPS_DIARIO.map((a) => {
              const ativo = apps.includes(a);
              return (
                <button
                  key={a}
                  type="button"
                  aria-pressed={ativo}
                  onClick={() => setApps((prev) => (prev.includes(a) ? prev.filter((x) => x !== a) : [...prev, a]))}
                  className={`rounded-full px-3 py-1 text-[11px] font-semibold transition-colors ${
                    ativo
                      ? 'bg-brand-600 text-white'
                      : 'border border-neutral-200 bg-white text-neutral-600 dark:border-sky-400/25 dark:bg-[#081730] dark:text-sky-200'
                  }`}
                >
                  {APP_LABEL[a]}
                </button>
              );
            })}
          </div>

          {/* Detalhes opcionais (km e corridas) */}
          <button
            type="button"
            onClick={() => setMostrarDetalhes((v) => !v)}
            className="flex w-full items-center justify-between rounded-xl border border-[#DFECFF] px-3 py-2 text-[11px] font-semibold text-[#5B7290] dark:border-sky-400/20 dark:text-sky-200"
          >
            <span>Opcional: km rodados e nº de corridas</span>
            {mostrarDetalhes ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
          </button>

          {mostrarDetalhes && (
            <div className="grid grid-cols-2 gap-2">
              <input
                className="h-10 rounded-xl border border-neutral-200 bg-white px-3 text-sm focus:border-brand-600 focus:outline-none dark:border-sky-400/25 dark:bg-[#07152B] dark:text-white"
                placeholder="Km rodados (ex: 185)"
                inputMode="decimal"
                value={kmRodadosStr}
                onChange={(e) => setKmRodadosStr(e.target.value)}
              />
              <input
                className="h-10 rounded-xl border border-neutral-200 bg-white px-3 text-sm focus:border-brand-600 focus:outline-none dark:border-sky-400/25 dark:bg-[#07152B] dark:text-white"
                placeholder="Nº corridas (ex: 18)"
                inputMode="numeric"
                value={corridasStr}
                onChange={(e) => setCorridasStr(e.target.value)}
              />
            </div>
          )}

          {/* Prévia em tempo real: Quanto ganhou × Quanto faltou/passou */}
          <div
            className={`rounded-2xl border p-3 ${
              bateuMeta
                ? 'border-emerald-300 bg-emerald-50/70 dark:border-emerald-400/35 dark:bg-emerald-500/12'
                : 'border-amber-300 bg-amber-50/70 dark:border-amber-400/35 dark:bg-amber-500/12'
            }`}
          >
            <p className="text-[10px] font-extrabold uppercase tracking-wide text-[#4A6282] dark:text-sky-200/80">
              Prévia do seu fechamento
            </p>
            <div className="mt-1.5 flex items-baseline justify-between gap-2">
              <span className="text-xs text-[#4A6282] dark:text-sky-100/80">Ganho líquido (após recargas):</span>
              <strong className="text-sm font-black tabular-nums text-[#0F1D33] dark:text-white">
                {formatBRL(liquidoAtivo)}
              </strong>
            </div>
            <div className="mt-1 flex items-baseline justify-between gap-2">
              <span className="text-xs text-[#4A6282] dark:text-sky-100/80">
                {bateuMeta ? 'Passou da meta hoje:' : 'Faltou (deixou de ganhar):'}
              </span>
              <strong
                className={`text-sm font-black tabular-nums ${
                  bateuMeta
                    ? 'text-emerald-700 dark:text-emerald-300'
                    : 'text-amber-700 dark:text-amber-300'
                }`}
              >
                {bateuMeta ? `+${formatBRL(passouMeta)}` : `-${formatBRL(faltouMeta)}`}
              </strong>
            </div>
            {ritmoHora != null && (
              <p className="mt-1 text-[11px] text-[#5B7290] dark:text-sky-200/80">
                Ritmo do dia: <strong>{formatBRL(ritmoHora)}/hora</strong>
                {ganhoPorKm != null ? ` · ${formatBRL(ganhoPorKm)}/km` : ''}
              </p>
            )}
          </div>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setAberto(false)}
              className="flex-1 rounded-xl border border-neutral-200 py-2.5 text-sm font-semibold text-neutral-600 dark:border-sky-400/20 dark:text-sky-200"
            >
              Cancelar
            </button>
            <button
              type="button"
              disabled={salvando}
              onClick={confirmarFechamento}
              className="flex flex-[2] items-center justify-center gap-1.5 rounded-xl bg-brand-600 py-2.5 text-sm font-bold text-white hover:bg-brand-700 disabled:opacity-50"
            >
              <CheckCircle2 className="h-4 w-4" aria-hidden />
              {salvando ? 'Salvando…' : 'Confirmar fechamento'}
            </button>
          </div>
        </div>
      )}
    </Secao>
  );
}
