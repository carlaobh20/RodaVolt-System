import { useEffect, useState } from 'react';
import { Secao, Linha } from '../ui';
import { formatBRL, formatHoras, horasParaValor, simular, type Cenario } from '../../lib/metas';

// SIMULADOR "E SE?" — agora com lucro livre desejado/mês, desconto de custo variável de energia
// por hora (quando registrado nos últimos 30d), sincronização automática com alterações da meta
// e slider granular de renda/hora sem corte de médias reais.

export function SimuladorESe({
  base,
  cenarios = [],
  mediaRegistrada = null,
  faltaMeta = null,
  custoVariavelHora = null,
}: {
  base: { custoTotal: number; diasTrabalho: number; rendaHora: number };
  cenarios?: Cenario[];
  mediaRegistrada?: number | null;
  faltaMeta?: number | null;
  custoVariavelHora?: number | null;
}) {
  const [dias, setDias] = useState(base.diasTrabalho);
  const [renda, setRenda] = useState(base.rendaHora);
  const [custo, setCusto] = useState(base.custoTotal);
  const [lucroDesejado, setLucroDesejado] = useState(0);

  useEffect(() => {
    setDias(base.diasTrabalho);
    setRenda(base.rendaHora);
    setCusto(base.custoTotal);
  }, [base.diasTrabalho, base.rendaHora, base.custoTotal]);

  const r = simular(base, {
    custoTotal: custo,
    diasTrabalho: dias,
    rendaHora: renda,
    lucroDesejadoMensal: lucroDesejado,
    custoVariavelHora,
  });

  const mudou =
    dias !== base.diasTrabalho ||
    Math.abs(renda - base.rendaHora) > 0.01 ||
    Math.abs(custo - base.custoTotal) > 0.01 ||
    lucroDesejado > 0;

  const horasPelaPremissa = faltaMeta != null && faltaMeta > 0 ? horasParaValor(faltaMeta, base.rendaHora) : null;
  const horasPelaMedia = faltaMeta != null && faltaMeta > 0 ? horasParaValor(faltaMeta, mediaRegistrada) : null;

  const sliderRendaMin = Math.min(15, Math.floor(Math.min(renda, mediaRegistrada ?? renda)));
  const sliderRendaMax = Math.max(120, Math.ceil(Math.max(renda, mediaRegistrada ?? renda)));
  const custoMin = Math.max(0, Math.round(base.custoTotal * 0.5));
  const custoMax = Math.max(1000, Math.round(base.custoTotal * 1.5));

  return (
    <Secao titulo='Simulador "E se?"'>
      <p className="mb-2 text-[11px] text-neutral-400">
        Ajuste os valores abaixo para simular suas contas, lucro desejado e horas reais. Nada aqui altera seus dados gravados.
      </p>

      {/* Quanto falta, em horas: PREMISSA × DADO REGISTRADO */}
      {faltaMeta != null && faltaMeta > 0 && (
        <div className="mb-3 rounded-xl border border-neutral-100 p-3 dark:border-white/10">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-neutral-400">Quanto falta no mês, em horas?</p>
          <Linha label="Falta para fechar a meta" value={formatBRL(faltaMeta)} />
          <Linha
            label={`Pela premissa (${formatBRL(base.rendaHora)}/h)`}
            value={horasPelaPremissa != null ? formatHoras(horasPelaPremissa) : 'SEM DADO'}
          />
          {mediaRegistrada != null && mediaRegistrada > 0 ? (
            <>
              <Linha
                label={`Pela sua média registrada (${formatBRL(mediaRegistrada)}/h)`}
                value={horasPelaMedia != null ? formatHoras(horasPelaMedia) : 'SEM DADO'}
              />
              <p className="mt-1 text-[10px] text-neutral-400">
                Cálculo matemático com sua média observada (simulação, não é garantia de resultado).
              </p>
            </>
          ) : (
            <p className="mt-1 text-[10px] text-neutral-400">Não há registros suficientes para usar sua média.</p>
          )}
        </div>
      )}

      <div className="space-y-3">
        <label className="block text-sm">
          <span className="text-neutral-500">
            Dias de trabalho no mês: <strong className="text-neutral-800 dark:text-neutral-100">{dias}</strong>
          </span>
          <input
            type="range"
            min={10}
            max={31}
            value={dias}
            onChange={(e) => setDias(Number(e.target.value))}
            className="mt-1 w-full accent-brand-600"
          />
        </label>

        <label className="block text-sm">
          <span className="text-neutral-500">
            Renda bruta por hora: <strong className="text-neutral-800 dark:text-neutral-100">{formatBRL(renda)}</strong>
          </span>
          <input
            type="range"
            min={sliderRendaMin}
            max={sliderRendaMax}
            step={0.5}
            value={renda}
            onChange={(e) => setRenda(Number(e.target.value))}
            className="mt-1 w-full accent-brand-600"
          />
          {mediaRegistrada != null && mediaRegistrada > 0 && Math.abs(mediaRegistrada - renda) > 0.5 && (
            <button
              type="button"
              className="mt-1 rounded-full border border-brand-600 px-3 py-1 text-[11px] font-medium text-brand-600 dark:text-brand-400"
              onClick={() => setRenda(mediaRegistrada)}
            >
              Usar minha média registrada ({formatBRL(mediaRegistrada)}/h)
            </button>
          )}
        </label>

        <label className="block text-sm">
          <span className="text-neutral-500">
            Custo mensal fixo: <strong className="text-neutral-800 dark:text-neutral-100">{formatBRL(custo)}</strong>
          </span>
          <input
            type="range"
            min={custoMin}
            max={custoMax}
            step={50}
            value={custo}
            onChange={(e) => setCusto(Number(e.target.value))}
            className="mt-1 w-full accent-brand-600"
          />
        </label>

        <label className="block text-sm">
          <span className="text-neutral-500">
            Lucro livre desejado no mês:{' '}
            <strong className="text-brand-600 dark:text-brand-400">{formatBRL(lucroDesejado)}</strong>
          </span>
          <input
            type="range"
            min={0}
            max={6000}
            step={100}
            value={lucroDesejado}
            onChange={(e) => setLucroDesejado(Number(e.target.value))}
            className="mt-1 w-full accent-brand-600"
          />
          <span className="block text-[10px] text-neutral-400">
            {lucroDesejado === 0
              ? 'R$ 0 = apenas ponto de equilíbrio (pagar as contas).'
              : `Meta mensal total (contas + lucro livre): ${formatBRL(custo + lucroDesejado)}`}
          </span>
        </label>
      </div>

      {r.custoVariavelHora != null && r.custoVariavelHora > 0 && (
        <div className="mt-3 rounded-xl bg-sky-50 px-3 py-2 text-[11px] text-sky-900 dark:bg-sky-500/10 dark:text-sky-200">
          Energia média registrada (30d): <strong>{formatBRL(r.custoVariavelHora)}/h</strong> → rendimento líquido estimado:{' '}
          <strong>{formatBRL(r.rendaLiquidaHora)}/h</strong>.
        </div>
      )}

      <div className="mt-3 grid grid-cols-2 gap-2 text-center">
        <div className="rounded-xl bg-neutral-50 p-3 dark:bg-white/5">
          <p className="text-[10px] uppercase tracking-wide text-neutral-400">Atual (equilíbrio)</p>
          <p className="text-lg font-bold text-neutral-900 dark:text-white">
            {formatBRL(r.atual.metaDiaria)}
            <span className="text-xs font-normal">/dia</span>
          </p>
          {r.atual.horasPorDia != null && (
            <p className="text-[11px] text-neutral-500">{formatHoras(r.atual.horasPorDia)}/dia (bruto)</p>
          )}
        </div>
        <div className="rounded-xl bg-brand-50 p-3 dark:bg-brand-500/10">
          <p className="text-[10px] uppercase tracking-wide text-brand-700 dark:text-brand-300">
            {lucroDesejado > 0 ? 'Simulado (c/ lucro)' : 'Simulado'}
          </p>
          <p className="text-lg font-bold text-brand-700 dark:text-brand-400">
            {formatBRL(r.simulado.metaDiaria)}
            <span className="text-xs font-normal">/dia</span>
          </p>
          {r.horasLiquidasPorDia != null ? (
            <p className="text-[11px] text-neutral-600 dark:text-neutral-300">
              {formatHoras(r.horasLiquidasPorDia)}/dia{r.custoVariavelHora != null ? ' (líq. energia)' : ''}
            </p>
          ) : (
            r.simulado.horasPorDia != null && <p className="text-[11px] text-neutral-500">{formatHoras(r.simulado.horasPorDia)}/dia</p>
          )}
        </div>
      </div>

      {mudou && (
        <p className="mt-2 text-center text-sm text-neutral-600 dark:text-neutral-300">
          {r.diferencaDiaria <= 0
            ? `Diferença: ${formatBRL(Math.abs(r.diferencaDiaria))} a MENOS por dia.`
            : `Diferença: ${formatBRL(r.diferencaDiaria)} a MAIS por dia.`}
        </p>
      )}

      {cenarios.length > 0 && (
        <div className="mt-3 border-t border-neutral-100 pt-2 dark:border-white/10">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-neutral-400">Cenários prontos</p>
          <ul className="mt-1 space-y-1.5">
            {cenarios.map((c) => (
              <li key={c.rotulo} className="rounded-xl bg-neutral-50 px-3 py-2 dark:bg-white/5">
                <p className="text-sm font-semibold text-neutral-800 dark:text-neutral-100">{c.rotulo}</p>
                <p className="text-[11px] text-neutral-500">{c.impacto}</p>
              </li>
            ))}
          </ul>
          <p className="mt-1 text-[10px] text-neutral-400">
            Simulações matemáticas com suas premissas e energia registrada — não são recomendações.
          </p>
        </div>
      )}
    </Secao>
  );
}
