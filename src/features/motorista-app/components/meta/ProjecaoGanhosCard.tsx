import { useMemo, useState } from 'react';
import { CheckCircle2, Clock, Sparkles, TrendingUp, Zap } from 'lucide-react';
import { cn } from '@/shared/lib/utils';
import { Secao, Pill } from '../ui';
import { formatBRL } from '../../lib/metas';

const HORAS_CENARIOS = [6, 8, 10, 12] as const;
const DIAS_SEMANA_OPCOES = [5, 6, 7] as const;

type ProjecaoGanhosCardProps = {
  /** Ganho real já registrado hoje (ou média diária se hoje vazio) */
  ganhoReferencia: number | null;
  /** Horas reais trabalhadas hoje (ou média diária) */
  horasReferencia: number | null;
  /** Média histórica R$/h (últimos 14 dias) ou premissa do motorista */
  rsHoraPadrao: number;
  /** Meta diária (para mostrar se cada carga horária bate a meta) */
  metaDiaria: number;
  /** Custo mensal total (aluguel + despesas) para estimar sobra no mês */
  custoMensalTotal: number;
  /** Dias trabalhados no mês configurados na meta */
  diasMesConfig?: number;
  /** Opcional: callback para salvar ganho + horas no dia de hoje */
  onSalvarHoje?: (dados: { valor: number; horas: number }) => void;
  salvando?: boolean;
  /** Versão mais enxuta para usar dentro de Meu Turno */
  compacto?: boolean;
};

function parseNumeroBR(raw: string): number {
  const n = Number(raw.replace(',', '.'));
  return Number.isFinite(n) && n > 0 ? n : 0;
}

/**
 * Simulador e projetor de ganhos baseado no ritmo real (R$/hora) do motorista.
 * Ex.: trabalhou 8h e fez R$ 380 (R$ 47,50/h) → projeta automaticamente quanto faz
 * rodando 6h, 8h, 10h ou 12h por dia (diário, semanal, mensal e sobra no bolso).
 */
export function ProjecaoGanhosCard({
  ganhoReferencia,
  horasReferencia,
  rsHoraPadrao,
  metaDiaria,
  custoMensalTotal,
  diasMesConfig = 26,
  onSalvarHoje,
  salvando = false,
  compacto = false,
}: ProjecaoGanhosCardProps) {
  const ganhoInicial =
    ganhoReferencia != null && ganhoReferencia > 0
      ? ganhoReferencia
      : Math.round(rsHoraPadrao * 8);
  const horasInicial =
    horasReferencia != null && horasReferencia > 0 ? horasReferencia : 8;

  const [ganhoInput, setGanhoInput] = useState(() => String(Math.round(ganhoInicial * 100) / 100).replace('.', ','));
  const [horasInput, setHorasInput] = useState(() => String(Math.round(horasInicial * 10) / 10).replace('.', ','));
  const [horasProjetadas, setHorasProjetadas] = useState<number>(10);
  const [diasSemana, setDiasSemana] = useState<number>(() => (diasMesConfig >= 28 ? 7 : diasMesConfig <= 22 ? 5 : 6));
  const [editouBase, setEditouBase] = useState(false);

  const ganhoBase = parseNumeroBR(ganhoInput);
  const horasBase = parseNumeroBR(horasInput);

  // Ritmo efetivo (R$/hora): usa os números informados; se vazios, cai para o padrão real/premissa.
  const rsHora = ganhoBase > 0 && horasBase > 0 ? ganhoBase / horasBase : rsHoraPadrao;
  const diasMesProjecao = Math.round((diasSemana * 52) / 12);

  const projecaoSelecionada = useMemo(() => {
    const ganhoDia = rsHora * horasProjetadas;
    const ganhoSemana = ganhoDia * diasSemana;
    const ganhoMes = ganhoDia * diasMesProjecao;
    const diferencaDia = ganhoBase > 0 ? ganhoDia - ganhoBase : 0;
    const sobraMes = custoMensalTotal > 0 ? ganhoMes - custoMensalTotal : null;
    const horasParaMeta = metaDiaria > 0 && rsHora > 0 ? metaDiaria / rsHora : null;
    return { ganhoDia, ganhoSemana, ganhoMes, diferencaDia, sobraMes, horasParaMeta };
  }, [rsHora, horasProjetadas, diasSemana, diasMesProjecao, ganhoBase, custoMensalTotal, metaDiaria]);

  const cenarios = useMemo(() => {
    return HORAS_CENARIOS.map((h) => {
      const dia = rsHora * h;
      const semana = dia * diasSemana;
      const mes = dia * diasMesProjecao;
      const deltaMeta = metaDiaria > 0 ? dia - metaDiaria : null;
      return { horas: h, dia, semana, mes, deltaMeta };
    });
  }, [rsHora, diasSemana, diasMesProjecao, metaDiaria]);

  const origemTexto =
    !editouBase && ganhoReferencia != null && ganhoReferencia > 0 && horasReferencia != null && horasReferencia > 0
      ? 'Baseado no seu turno de hoje'
      : !editouBase
        ? 'Baseado na sua média real'
        : 'Simulação personalizada';

  return (
    <Secao
      titulo="Projeção de ganhos por hora"
      acao={
        <Pill tom="azul">
          <Zap className="mr-1 h-3 w-3" aria-hidden />
          {formatBRL(rsHora)}/h
        </Pill>
      }
    >
      <p className="text-xs leading-relaxed text-[#5B7290]">
        {origemTexto}. Ajuste quanto você fez e quantas horas trabalhou para projetar seus ganhos rodando mais ou menos horas.
      </p>

      {/* Passo 1: Base real (Quanto fez × Quanto trabalhou) */}
      <div className="mt-3 grid grid-cols-2 gap-2.5">
        <label className="block">
          <span className="text-[11px] font-bold text-[#5B7290]">Ganho feito (R$)</span>
          <input
            type="text"
            inputMode="decimal"
            value={ganhoInput}
            onChange={(e) => {
              setGanhoInput(e.target.value);
              setEditouBase(true);
            }}
            placeholder="Ex.: 380"
            className="mt-1 h-10 w-full rounded-xl border border-[#CFE3FF] bg-[#F7FAFF] px-3 text-sm font-extrabold tabular-nums text-[#0F1D33] focus:border-brand-600 focus:outline-none dark:border-sky-400/25 dark:bg-[#07152C] dark:text-white"
          />
        </label>

        <label className="block">
          <span className="text-[11px] font-bold text-[#5B7290]">Horas trabalhadas</span>
          <input
            type="text"
            inputMode="decimal"
            value={horasInput}
            onChange={(e) => {
              setHorasInput(e.target.value);
              setEditouBase(true);
            }}
            placeholder="Ex.: 8"
            className="mt-1 h-10 w-full rounded-xl border border-[#CFE3FF] bg-[#F7FAFF] px-3 text-sm font-extrabold tabular-nums text-[#0F1D33] focus:border-brand-600 focus:outline-none dark:border-sky-400/25 dark:bg-[#07152C] dark:text-white"
          />
        </label>
      </div>

      {onSalvarHoje && editouBase && ganhoBase > 0 && horasBase > 0 && (
        <button
          type="button"
          disabled={salvando}
          onClick={() => {
            onSalvarHoje({ valor: ganhoBase, horas: horasBase });
            setEditouBase(false);
          }}
          className="mt-2 inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-xl border border-brand-300 bg-[#EAF3FF] text-xs font-extrabold text-brand-700 transition-colors hover:bg-[#DCEBFF] disabled:opacity-50 dark:border-cyan-400/35 dark:bg-sky-500/20 dark:text-cyan-200"
        >
          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden />
          {salvando ? 'Salvando…' : `Salvar ${formatBRL(ganhoBase)} (${String(horasBase).replace('.', ',')}h) no meu dia`}
        </button>
      )}

      {/* Passo 2: Controle interativo de horas/dia + dias/semana (padrão claro/escuro) */}
      <div className="mt-4 rounded-2xl border border-[#C5DFFF] bg-gradient-to-br from-white via-[#F4F9FF] to-[#E4F1FF] p-3.5 text-[#0F1D33] dark:border-sky-400/30 dark:from-[#061328] dark:via-[#0B2246] dark:to-[#11428A] dark:text-white">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-brand-700 dark:text-cyan-200">
            <Clock className="h-3.5 w-3.5 text-brand-600 dark:text-[#00D4FF]" aria-hidden />
            E se eu trabalhar
          </span>
          <span className="rounded-full bg-brand-600 px-2.5 py-0.5 text-xs font-black tabular-nums text-white dark:bg-[#00D4FF] dark:text-[#041226]">
            {horasProjetadas}h / dia
          </span>
        </div>

        {/* Presets rápidos de horas */}
        <div className="mt-2.5 grid grid-cols-4 gap-1.5">
          {HORAS_CENARIOS.map((h) => {
            const ativo = horasProjetadas === h;
            return (
              <button
                key={h}
                type="button"
                onClick={() => setHorasProjetadas(h)}
                className={cn(
                  'h-9 rounded-xl text-xs font-extrabold tabular-nums transition-colors',
                  ativo
                    ? 'bg-brand-600 text-white shadow-[0_4px_12px_rgba(35,137,255,0.28)] dark:bg-[#00D4FF] dark:text-[#041226] dark:shadow-[0_4px_14px_rgba(0,212,255,0.35)]'
                    : 'border border-[#CFE3FF] bg-white/90 text-[#1E3354] hover:bg-[#EAF3FF] dark:border-white/15 dark:bg-white/10 dark:text-sky-100 dark:hover:bg-white/20',
                )}
              >
                {h}h
              </button>
            );
          })}
        </div>

        <input
          type="range"
          min={4}
          max={14}
          step={0.5}
          value={horasProjetadas}
          onChange={(e) => setHorasProjetadas(Number(e.target.value))}
          aria-label="Horas trabalhadas por dia na projeção"
          className="mt-2.5 w-full accent-brand-600 dark:accent-[#00D4FF]"
        />

        {/* Frequência semanal */}
        {!compacto && (
          <div className="mt-2 flex items-center justify-between gap-2 text-[11px]">
            <span className="text-[#5B7290] dark:text-sky-200/85">Ritmo na semana:</span>
            <div className="flex gap-1">
              {DIAS_SEMANA_OPCOES.map((dSem) => (
                <button
                  key={dSem}
                  type="button"
                  onClick={() => setDiasSemana(dSem)}
                  className={cn(
                    'rounded-lg px-2 py-1 text-[11px] font-bold transition-colors',
                    diasSemana === dSem
                      ? 'bg-brand-600 text-white dark:bg-[#00D4FF] dark:text-[#041226] dark:shadow-[0_2px_10px_rgba(0,212,255,0.3)]'
                      : 'border border-[#CFE3FF] bg-white/90 text-[#4A6282] hover:bg-[#EAF3FF] dark:border-transparent dark:bg-white/10 dark:text-sky-100 dark:hover:bg-white/20',
                  )}
                >
                  {dSem}d/sem
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Resultado projetado em destaque */}
        <div className="mt-3 grid grid-cols-3 gap-2 rounded-xl border border-[#CFE3FF] bg-white/85 p-2.5 text-center dark:border-white/12 dark:bg-[#040C1C]/60">
          <div>
            <p className="text-[9px] font-bold uppercase tracking-wide text-[#5B7290] dark:text-sky-200/80">Por dia</p>
            <p className="mt-0.5 text-sm font-black tabular-nums text-brand-600 dark:text-[#00E5FF]">
              {formatBRL(projecaoSelecionada.ganhoDia)}
            </p>
          </div>
          <div className="border-x border-[#DFECFF] px-1 dark:border-white/10">
            <p className="text-[9px] font-bold uppercase tracking-wide text-[#5B7290] dark:text-sky-200/80">Por semana</p>
            <p className="mt-0.5 text-sm font-black tabular-nums text-[#0F1D33] dark:text-white">
              {formatBRL(projecaoSelecionada.ganhoSemana)}
            </p>
          </div>
          <div>
            <p className="text-[9px] font-bold uppercase tracking-wide text-[#5B7290] dark:text-sky-200/80">Por mês</p>
            <p className="mt-0.5 text-sm font-black tabular-nums text-emerald-700 dark:text-emerald-300">
              {formatBRL(projecaoSelecionada.ganhoMes)}
            </p>
          </div>
        </div>

        {/* Frase direta de comparação vs o que trabalhou */}
        <div className="mt-2.5 flex items-start gap-2 text-[11px] leading-snug text-[#23395B] dark:text-sky-100/95">
          <TrendingUp className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand-600 dark:text-[#00D4FF]" aria-hidden />
          <p>
            {Math.abs(projecaoSelecionada.diferencaDia) >= 1 ? (
              <>
                Trabalhando <strong>{horasProjetadas}h</strong> você faz{' '}
                <strong className={projecaoSelecionada.diferencaDia > 0 ? 'text-emerald-700 dark:text-emerald-300' : 'text-amber-700 dark:text-amber-300'}>
                  {projecaoSelecionada.diferencaDia > 0 ? '+' : '−'}
                  {formatBRL(Math.abs(projecaoSelecionada.diferencaDia))}/dia
                </strong>{' '}
                em relação às {String(horasBase || 8).replace('.', ',')}h ({formatBRL(ganhoBase || rsHora * 8)}).
              </>
            ) : (
              <>
                Esse é exatamente o seu ritmo atual de <strong>{formatBRL(rsHora)}/h</strong>.
              </>
            )}
            {projecaoSelecionada.horasParaMeta != null && (
              <>
                {' '}
                Para bater sua meta diária ({formatBRL(metaDiaria)}), bastam{' '}
                <strong className="text-brand-700 dark:text-[#00E5FF]">
                  {projecaoSelecionada.horasParaMeta.toFixed(1).replace('.', ',')}h/dia
                </strong>
                .
              </>
            )}
          </p>
        </div>

        {!compacto && projecaoSelecionada.sobraMes != null && (
          <div className="mt-2 flex items-center justify-between rounded-xl border border-[#CFE3FF] bg-white/85 px-3 py-1.5 text-[11px] dark:border-transparent dark:bg-white/10">
            <span className="inline-flex items-center gap-1 text-[#4A6282] dark:text-sky-100">
              <Sparkles className="h-3 w-3 text-brand-600 dark:text-[#00D4FF]" aria-hidden />
              Sobra estimada no mês (após custos)
            </span>
            <strong
              className={cn(
                'tabular-nums font-extrabold',
                projecaoSelecionada.sobraMes >= 0 ? 'text-emerald-700 dark:text-emerald-300' : 'text-amber-700 dark:text-amber-300',
              )}
            >
              {projecaoSelecionada.sobraMes >= 0 ? '+' : '−'}
              {formatBRL(Math.abs(projecaoSelecionada.sobraMes))}
            </strong>
          </div>
        )}
      </div>

      {/* Passo 3: Comparativo direto 6h / 8h / 10h / 12h */}
      <div className="mt-3 overflow-hidden rounded-xl border border-[#E1EEFF] dark:border-sky-400/20">
        <div className="grid grid-cols-[54px_1fr_1fr_1fr] bg-[#F2F7FF] px-3 py-2 text-[10px] font-bold uppercase tracking-wide text-[#5B7290] dark:bg-[#0A1A36] dark:text-sky-200/80">
          <span>Jornada</span>
          <span className="text-right">Por dia</span>
          <span className="text-right">Semana</span>
          <span className="text-right">Mês</span>
        </div>
        <div className="divide-y divide-[#EDF4FF] dark:divide-sky-400/15">
          {cenarios.map((c) => {
            const selecionada = Math.abs(c.horas - horasProjetadas) < 0.1;
            const bateu = c.deltaMeta != null && c.deltaMeta >= 0;
            return (
              <button
                key={c.horas}
                type="button"
                onClick={() => setHorasProjetadas(c.horas)}
                className={cn(
                  'grid w-full grid-cols-[54px_1fr_1fr_1fr] items-center px-3 py-2.5 text-left text-xs transition-colors',
                  selecionada
                    ? 'bg-[#EAF3FF] font-extrabold text-brand-700 dark:bg-sky-500/20 dark:text-cyan-200'
                    : 'hover:bg-[#F7FAFF] dark:hover:bg-white/[0.03]',
                )}
              >
                <span className="inline-flex items-center gap-1 font-extrabold tabular-nums">
                  {c.horas}h
                  {bateu && <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" title="Bate a meta diária" />}
                </span>
                <span className="text-right tabular-nums font-bold">{formatBRL(c.dia)}</span>
                <span className="text-right tabular-nums text-[#5B7290] dark:text-sky-100/80">{formatBRL(c.semana)}</span>
                <span className="text-right tabular-nums font-bold text-emerald-700 dark:text-emerald-300">
                  {formatBRL(c.mes)}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </Secao>
  );
}
