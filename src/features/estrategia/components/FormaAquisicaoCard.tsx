import { useRef, type ReactNode } from 'react';
import { Card, CardContent } from '@/shared/components/ui/card';
import { Label } from '@/shared/components/ui/label';
import { CurrencyInput, NumberInput } from '@/shared/components/ui/NumericInputs';
import { formatMoeda } from '@/shared/lib/format';
import type { OpcoesAvancadasSimulacao } from '../intelligence/simulacaoEmpresarial';
import type { CenarioSimulacaoInput } from '../types';

// Auditoria "Simulador Financeiro — Visão Executiva" (2026-08-13), Parte 2/3. Antes desta missão
// só existiam os campos "Entrada" e "Valor financiado" — pra simular compra à vista, o dono
// precisava digitar o preço cheio em "Entrada" e zerar "Financiado", sem a tela nunca explicar
// isso. "Preço do veículo" NÃO é uma coluna nova (a auditoria confirmou: preço = entrada +
// financiado sempre bateu, nos dois modos) — aqui ele é só a forma como o dono ENXERGA e EDITA o
// que já existe. Nunca guardamos "preço" separado — cada onChange recalcula
// valor_entrada_por_veiculo/valor_financiado_por_veiculo, que continuam sendo os únicos dois
// campos persistidos (mesmo padrão de sempre, sem segunda fonte de verdade).
//
// forma_aquisicao (migration 0038) só decide QUAIS campos aparecem — não entra em nenhuma fórmula
// financeira (o motor não olha pra ela; capital_investido = valor_entrada_por_veiculo nos dois
// casos, ver simulacaoEmpresarial.ts).
function precoAtual(valor: CenarioSimulacaoInput): number {
  return valor.valor_entrada_por_veiculo + valor.valor_financiado_por_veiculo;
}

function Linha({ label, children, sufixo = 'R$' }: { label: string; children: ReactNode; sufixo?: string }) {
  return (
    <div className="flex items-center justify-between gap-2">
      <Label className="text-xs font-normal text-neutral-500">{label}</Label>
      <div className="flex w-36 shrink-0 items-center gap-1">
        {children}
        <span className="w-10 shrink-0 text-[10px] text-neutral-400">{sufixo}</span>
      </div>
    </div>
  );
}

export function FormaAquisicaoCard({
  valor,
  onChange,
  opcoesAvancadas,
  onChangeOpcoesAvancadas,
}: {
  valor: CenarioSimulacaoInput;
  onChange: (patch: Partial<CenarioSimulacaoInput>) => void;
  opcoesAvancadas: OpcoesAvancadasSimulacao;
  onChangeOpcoesAvancadas: (patch: Partial<OpcoesAvancadasSimulacao>) => void;
}) {
  const preco = precoAtual(valor);
  const misto = Boolean(opcoesAvancadas.compraInicialMistaAtiva);
  const avistaPuro = !misto && valor.forma_aquisicao === 'avista';
  const mostraFinanciamento = !avistaPuro || opcoesAvancadas.formaCompraFutura === 'financiado';
  const entradaBaseRef = useRef(valor.valor_entrada_por_veiculo);
  const precoBaseRef = useRef(preco);

  const qtdAvista = Math.max(0, Math.round(opcoesAvancadas.veiculosIniciaisAvista ?? 1));
  const qtdFinanciados = Math.max(0, Math.round(opcoesAvancadas.veiculosIniciaisFinanciados ?? 2));
  const custoAtivacao = Math.max(0, opcoesAvancadas.custoAtivacaoPorVeiculo ?? 0);

  function garantirSplitFinanciamento(): Partial<CenarioSimulacaoInput> {
    if (valor.valor_financiado_por_veiculo <= 0 && preco > 0) {
      const entradaPadrao = Math.round(preco * 0.3);
      return {
        valor_entrada_por_veiculo: entradaPadrao,
        valor_financiado_por_veiculo: Math.max(0, preco - entradaPadrao),
      };
    }
    return {};
  }

  function mudarModo(modo: 'avista' | 'financiado' | 'misto') {
    if (modo === 'avista') {
      onChangeOpcoesAvancadas({ compraInicialMistaAtiva: false });
      onChange({ forma_aquisicao: 'avista', valor_entrada_por_veiculo: preco, valor_financiado_por_veiculo: 0 });
    } else if (modo === 'financiado') {
      onChangeOpcoesAvancadas({ compraInicialMistaAtiva: false });
      onChange({ forma_aquisicao: 'financiado', ...garantirSplitFinanciamento() });
    } else {
      const av = opcoesAvancadas.veiculosIniciaisAvista ?? 1;
      const fin = opcoesAvancadas.veiculosIniciaisFinanciados ?? 2;
      const total = av + fin;
      onChangeOpcoesAvancadas({
        compraInicialMistaAtiva: true,
        veiculosIniciaisAvista: av,
        veiculosIniciaisFinanciados: fin,
      });
      onChange({
        forma_aquisicao: 'financiado',
        ...garantirSplitFinanciamento(),
        veiculos_iniciais: total,
        ...(valor.objetivo_veiculos < total ? { objetivo_veiculos: total } : {}),
      });
    }
  }

  function aplicarComboMisto(av: number, fin: number) {
    const total = av + fin;
    onChangeOpcoesAvancadas({
      compraInicialMistaAtiva: true,
      veiculosIniciaisAvista: av,
      veiculosIniciaisFinanciados: fin,
    });
    onChange({
      forma_aquisicao: 'financiado',
      ...garantirSplitFinanciamento(),
      veiculos_iniciais: total,
      ...(valor.objetivo_veiculos < total ? { objetivo_veiculos: total } : {}),
    });
  }

  function mudarPrecoAoDigitar(novoPreco: number) {
    if (!mostraFinanciamento) {
      onChange({ valor_entrada_por_veiculo: novoPreco, valor_financiado_por_veiculo: 0 });
    } else if (novoPreco >= entradaBaseRef.current) {
      // Preserva a entrada original enquanto o usuário digita o novo preço (evita travar em 45.000 ou esmagar a entrada no meio da digitação)
      onChange({
        valor_entrada_por_veiculo: entradaBaseRef.current,
        valor_financiado_por_veiculo: novoPreco - entradaBaseRef.current,
      });
    }
  }

  function confirmarPreco(novoPreco: number) {
    if (!mostraFinanciamento) {
      onChange({ valor_entrada_por_veiculo: novoPreco, valor_financiado_por_veiculo: 0 });
    } else if (novoPreco >= entradaBaseRef.current) {
      onChange({
        valor_entrada_por_veiculo: entradaBaseRef.current,
        valor_financiado_por_veiculo: novoPreco - entradaBaseRef.current,
      });
    } else {
      // Se o usuário confirmou um preço menor que a entrada anterior, ajusta a entrada e zera o financiado
      onChange({ valor_entrada_por_veiculo: novoPreco, valor_financiado_por_veiculo: 0 });
    }
  }

  function mudarEntrada(novaEntrada: number) {
    const base = precoBaseRef.current;
    onChange({ valor_entrada_por_veiculo: novaEntrada, valor_financiado_por_veiculo: Math.max(0, base - novaEntrada) });
  }

  const entradaEfetivaFin =
    valor.valor_financiado_por_veiculo > 0 ? valor.valor_entrada_por_veiculo : Math.round(preco * 0.3);
  const desembolsoMistoDia0 =
    qtdAvista * (preco + custoAtivacao) + qtdFinanciados * (entradaEfetivaFin + custoAtivacao);
  const sobraDia0Misto =
    valor.capital_disponivel - Math.max(0, valor.custo_abertura_empresa) - desembolsoMistoDia0;

  return (
    <Card className="mb-3 break-inside-avoid">
      <CardContent className="py-2.5">
        <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-neutral-400">Compra do veículo</p>
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <Label className="text-xs font-normal text-neutral-500">Forma de aquisição</Label>
            <div className="flex gap-1">
              {(
                [
                  { id: 'avista', label: 'À vista' },
                  { id: 'financiado', label: 'Financiado' },
                  { id: 'misto', label: 'Misto' },
                ] as const
              ).map((opt) => {
                const ativo =
                  opt.id === 'misto' ? misto : !misto && valor.forma_aquisicao === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => mudarModo(opt.id)}
                    className={`rounded px-2 py-1 text-xs font-medium transition-colors ${
                      ativo
                        ? 'bg-brand-600 text-white'
                        : 'bg-neutral-100 text-neutral-500 hover:bg-neutral-200 dark:bg-neutral-800 dark:text-neutral-300 dark:hover:bg-neutral-700'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          {misto && (
            <div className="space-y-2 rounded-lg border border-cyan-400/40 bg-cyan-50/50 p-2 dark:border-cyan-400/30 dark:bg-cyan-500/10">
              <div className="flex flex-wrap items-center justify-between gap-1">
                <span className="text-[10px] font-semibold uppercase tracking-wide text-cyan-800 dark:text-cyan-300">
                  Combinação de largada
                </span>
                <div className="flex flex-wrap gap-1">
                  {[
                    { av: 1, fin: 2, label: '1 à vista + 2 fin.' },
                    { av: 2, fin: 2, label: '2 à vista + 2 fin.' },
                    { av: 1, fin: 1, label: '1 à vista + 1 fin.' },
                  ].map((c) => {
                    const sel = qtdAvista === c.av && qtdFinanciados === c.fin;
                    return (
                      <button
                        key={c.label}
                        type="button"
                        onClick={() => aplicarComboMisto(c.av, c.fin)}
                        className={`rounded px-1.5 py-0.5 text-[10px] font-semibold transition ${
                          sel
                            ? 'bg-brand-600 text-white'
                            : 'border border-cyan-300/60 bg-white text-cyan-900 hover:bg-cyan-100 dark:border-cyan-400/30 dark:bg-[#07152B] dark:text-cyan-200'
                        }`}
                      >
                        {c.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="flex items-center justify-between gap-1.5">
                  <Label htmlFor="misto_avista" className="text-[11px] font-normal text-neutral-600 dark:text-sky-200/80">
                    Carros à vista
                  </Label>
                  <NumberInput
                    id="misto_avista"
                    integer
                    min={0}
                    max={20}
                    className="h-7 w-14 px-1.5 text-right text-xs tabular-nums"
                    value={qtdAvista}
                    onChange={(v) => aplicarComboMisto(v, qtdFinanciados)}
                  />
                </div>
                <div className="flex items-center justify-between gap-1.5">
                  <Label htmlFor="misto_financiados" className="text-[11px] font-normal text-neutral-600 dark:text-sky-200/80">
                    Financiados
                  </Label>
                  <NumberInput
                    id="misto_financiados"
                    integer
                    min={0}
                    max={20}
                    className="h-7 w-14 px-1.5 text-right text-xs tabular-nums"
                    value={qtdFinanciados}
                    onChange={(v) => aplicarComboMisto(qtdAvista, v)}
                  />
                </div>
              </div>

              <div className="space-y-0.5 border-t border-cyan-300/40 pt-1.5 text-[11px] dark:border-cyan-400/20">
                <div className="flex justify-between gap-2">
                  <span className="text-neutral-500 dark:text-sky-200/70">Desembolso dia 0 (c/ ativ.)</span>
                  <strong className="tabular-nums text-neutral-800 dark:text-white">{formatMoeda(desembolsoMistoDia0)}</strong>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-neutral-500 dark:text-sky-200/70">Sobra em caixa (dia 0)</span>
                  <strong
                    className={`tabular-nums ${
                      sobraDia0Misto >= valor.reserva_de_seguranca
                        ? 'text-emerald-700 dark:text-emerald-300'
                        : 'text-amber-700 dark:text-amber-300'
                    }`}
                  >
                    {formatMoeda(sobraDia0Misto)}
                  </strong>
                </div>
              </div>
            </div>
          )}

          <Linha label="Preço do veículo">
            <CurrencyInput
              id="preco_veiculo"
              className="h-7 min-w-0 px-1.5 text-right text-xs tabular-nums"
              value={preco}
              onFocus={() => {
                entradaBaseRef.current = valor.valor_entrada_por_veiculo;
              }}
              onChange={mudarPrecoAoDigitar}
              onCommit={confirmarPreco}
            />
          </Linha>

          {!mostraFinanciamento ? (
            <Linha label="Capital próprio utilizado">
              <span className="w-full text-right text-xs text-neutral-500">{formatMoeda(preco)}</span>
            </Linha>
          ) : (
            <>
              <Linha label={misto ? 'Entrada (p/ financ.)' : 'Entrada'}>
                <CurrencyInput
                  id="valor_entrada_por_veiculo"
                  className="h-7 min-w-0 px-1.5 text-right text-xs tabular-nums"
                  value={valor.valor_entrada_por_veiculo}
                  onFocus={() => {
                    precoBaseRef.current = precoAtual(valor);
                  }}
                  onChange={mudarEntrada}
                />
              </Linha>
              <div className="flex items-center justify-end gap-1">
                {[20, 30, 40, 50].map((pct) => {
                  const entPct = Math.round((preco * pct) / 100);
                  const ativoPct = Math.abs(valor.valor_entrada_por_veiculo - entPct) < 500;
                  return (
                    <button
                      key={pct}
                      type="button"
                      onClick={() =>
                        onChange({
                          valor_entrada_por_veiculo: entPct,
                          valor_financiado_por_veiculo: Math.max(0, preco - entPct),
                        })
                      }
                      className={`rounded px-1.5 py-0.5 text-[10px] font-semibold transition ${
                        ativoPct
                          ? 'bg-brand-600 text-white'
                          : 'bg-neutral-100 text-neutral-500 hover:bg-neutral-200 dark:bg-neutral-800 dark:text-neutral-300'
                      }`}
                    >
                      {pct}%
                    </button>
                  );
                })}
              </div>
              <Linha label="Valor financiado">
                <span className="w-full text-right text-xs text-neutral-500">{formatMoeda(valor.valor_financiado_por_veiculo)}</span>
              </Linha>
              <Linha label="Prazo" sufixo="meses">
                <NumberInput
                  id="prazo_financiamento_meses"
                  integer
                  min={1}
                  max={120}
                  className="h-7 min-w-0 px-1.5 text-right text-xs tabular-nums"
                  value={valor.prazo_financiamento_meses}
                  onChange={(v) => onChange({ prazo_financiamento_meses: v })}
                />
              </Linha>
              <Linha label="Juros" sufixo="% a.m.">
                <NumberInput
                  id="taxa_juros_am_pct"
                  min={0}
                  max={20}
                  className="h-7 min-w-0 px-1.5 text-right text-xs tabular-nums"
                  value={valor.taxa_juros_am_pct}
                  onChange={(v) => onChange({ taxa_juros_am_pct: v })}
                />
              </Linha>
            </>
          )}
        </div>
        {avistaPuro && !mostraFinanciamento && (
          <p className="mt-2 border-t border-neutral-100 pt-2 text-[11px] leading-snug text-neutral-400 dark:border-white/5">
            Sem financiamento: o carro entra no patrimônio pelo preço cheio e o caixa sai integralmente na compra.
          </p>
        )}
      </CardContent>
    </Card>
  );
}
