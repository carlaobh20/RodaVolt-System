import { Fragment } from 'react';
import { Card, CardContent } from '@/shared/components/ui/card';
import { Label } from '@/shared/components/ui/label';
import { CurrencyInput, NumberInput } from '@/shared/components/ui/NumericInputs';
import { formatMoeda } from '@/shared/lib/format';
import { AmortizacaoCard } from './AmortizacaoCard';
import { FormaAquisicaoCard } from './FormaAquisicaoCard';
import type {
  ComparacaoAmortizarVsComprar,
  ModeloOperacaoFrota,
  ModoCompraFutura,
  OpcoesAvancadasSimulacao,
  RegimeTributario,
  ResumoAmortizacaoExtra,
} from '../intelligence/simulacaoEmpresarial';
import type { CenarioSimulacaoInput } from '../types';

type CampoNumerico = Exclude<keyof CenarioSimulacaoInput, 'nome' | 'reinvestir_lucro' | 'amortizacao_estrategia' | 'amortizacao_valor_manual'>;

// tipo do campo — controla o tipo de <input> renderizado (2026-08-10, pedido do Carlos: "ajuste
// os números que for valor em x.xxx,xx" + "quando for pra números inteiros, está mudando nos
// decimais"). 'moeda' = mascarado, mostra separador de milhar e 2 casas decimais no padrão BR.
// 'inteiro' = number com step 1 (não deixa a setinha do input nem o parse aceitarem fração —
// antes TODOS os campos usavam step="0.01", inclusive "Veículos iniciais"/"Prazo", que não fazem
// sentido fracionados). Sem `tipo` = comportamento antigo (number, step 0.01) — é o caso dos
// campos de percentual (juros, ocupação, inadimplência, depreciação), que continuam decimais de
// verdade e o Carlos não reclamou desses.
type TipoCampo = 'moeda' | 'inteiro';

type Grupo = { titulo: string; campos: { chave: CampoNumerico; label: string; sufixo?: string; tipo?: TipoCampo }[] };

// Extraído (2026-08-10) pra reusar nos campos "soltos" fora do loop de GRUPOS: a taxa de juros de
// investimento mora dentro do card Reinvestimento (que é hardcoded, tem o toggle Sim/Não) e os
// campos de Custos administrativos moram num card novo — duplicar a ramificação moeda/inteiro/
// decimal 3x violaria a mesma regra de "não duplicar" que já motivou extrair reamostrar/moedaInput.
function CampoInput({
  chave,
  valor,
  tipo,
  onChange,
}: {
  chave: CampoNumerico;
  valor: CenarioSimulacaoInput;
  tipo?: TipoCampo;
  onChange: (patch: Partial<CenarioSimulacaoInput>) => void;
}) {
  if (tipo === 'moeda') {
    return (
      <CurrencyInput
        id={chave}
        className="h-7 min-w-0 px-1.5 text-right text-xs tabular-nums"
        value={Number(valor[chave]) || 0}
        onChange={(v) => onChange({ [chave]: v } as Partial<CenarioSimulacaoInput>)}
      />
    );
  }
  if (tipo === 'inteiro') {
    return (
      <NumberInput
        id={chave}
        integer
        min={chave === 'prazo_desejado_meses' ? 1 : 0}
        className="h-7 min-w-0 px-1.5 text-right text-xs tabular-nums"
        value={Number(valor[chave]) || 0}
        onChange={(v) => onChange({ [chave]: v } as Partial<CenarioSimulacaoInput>)}
      />
    );
  }
  return (
    <NumberInput
      id={chave}
      min={0}
      max={100}
      className="h-7 min-w-0 px-1.5 text-right text-xs tabular-nums"
      value={Number(valor[chave]) || 0}
      onChange={(v) => onChange({ [chave]: v } as Partial<CenarioSimulacaoInput>)}
    />
  );
}

const GRUPOS: Grupo[] = [
  {
    titulo: 'Capital',
    campos: [
      { chave: 'capital_disponivel', label: 'Capital disponível', sufixo: 'R$', tipo: 'moeda' },
      { chave: 'reserva_de_seguranca', label: 'Reserva de segurança', sufixo: 'R$', tipo: 'moeda' },
    ],
  },
  {
    // Auditoria 2026-08-13, Parte 2 — Entrada/Financiado/Prazo/Juros saíram daqui: agora moram no
    // FormaAquisicaoCard (renderizado logo abaixo, mesmo truque de posição já usado pro
    // AmortizacaoCard), porque quais desses campos aparecem depende da Forma de Aquisição — o
    // grid genérico de GRUPOS não sabe mostrar/esconder campo condicionalmente.
    titulo: 'Compra',
    campos: [{ chave: 'veiculos_iniciais', label: 'Veículos iniciais', sufixo: 'un.', tipo: 'inteiro' }],
  },
  {
    titulo: 'Receita',
    campos: [
      { chave: 'aluguel_esperado_semanal_por_veiculo', label: 'Aluguel semanal', sufixo: 'R$', tipo: 'moeda' },
      { chave: 'ocupacao_esperada_pct', label: 'Taxa de ocupação', sufixo: '%' },
      { chave: 'inadimplencia_esperada_pct', label: 'Inadimplência', sufixo: '%' },
    ],
  },
  {
    titulo: 'Custos (por veículo)',
    campos: [
      { chave: 'seguro_mensal_por_veiculo', label: 'Seguro', sufixo: 'R$/mês', tipo: 'moeda' },
      { chave: 'ipva_anual_por_veiculo', label: 'IPVA', sufixo: 'R$/ano', tipo: 'moeda' },
      { chave: 'rastreador_mensal_por_veiculo', label: 'Rastreador', sufixo: 'R$/mês', tipo: 'moeda' },
      { chave: 'lavagem_mensal_por_veiculo', label: 'Lavagem', sufixo: 'R$/mês', tipo: 'moeda' },
      { chave: 'manutencao_mensal_por_veiculo', label: 'Manutenção', sufixo: 'R$/mês', tipo: 'moeda' },
      { chave: 'depreciacao_am_pct', label: 'Depreciação', sufixo: '% a.m.' },
      { chave: 'licenciamento_anual_por_veiculo', label: 'Licenciamento', sufixo: 'R$/ano', tipo: 'moeda' },
    ],
  },
  {
    titulo: 'Crescimento',
    campos: [
      { chave: 'objetivo_veiculos', label: 'Objetivo', sufixo: 'veículos', tipo: 'inteiro' },
      { chave: 'prazo_desejado_meses', label: 'Prazo desejado', sufixo: 'meses', tipo: 'inteiro' },
    ],
  },
];


// Épico 3 — Central de Decisão Empresarial. Premissas em cards compactos (pedido explícito:
// "não em formulário vertical"). Cada alteração dispara onChange imediatamente — quem chama
// decide o que fazer com isso (recalcular na hora + autosave debounced), não existe conceito de
// "submit" aqui.
//
// Layout mudou de coluna estreita (30% à esquerda) pra faixa larga no topo (pedido do Carlos,
// 2026-08-09: "premissas primeiro pra preencher, gráficos abaixo") — por isso os grupos viraram
// vários cards lado a lado em vez de empilhados verticalmente, senão a faixa larga ficaria com
// bastante espaço vazio à direita de cada card.
//
// grid-cols-3 + items-start (tentativa anterior, mesmo dia) resolvia o card esticar, mas criava
// um problema novo que o Carlos chamou de "buracos": em CSS Grid a ALTURA DA LINHA é sempre a do
// maior card daquela linha, então um card curto ("Capital", 1 campo) ficava numa célula alta
// (porque "Compra", vizinho de linha, tem 5 campos) e, mesmo sem esticar, deixava um vão vazio
// embaixo dele até o fim da célula — não tem como resolver isso com grid comum, é inerente ao
// jeito que grid distribui altura por linha.
// Troquei pra CSS multi-column (`columns-*`, o mesmo mecanismo de "jornal em colunas") — aqui
// cada card ocupa só a própria altura e o PRÓXIMO card da mesma coluna começa logo em seguida,
// sem esperar a linha toda "fechar". `break-inside-avoid` evita que o conteúdo de um card seja
// cortado ao meio entre duas colunas.
//
export function PainelDePremissas({
  valor,
  onChange,
  opcoesAvancadas,
  onChangeOpcoesAvancadas,
  onAplicarPresetPr2026,
  onAplicarPresetAionQuitado,
  onAplicarPresetB03xFinanciado,
  onAplicarPresetMisto1Av2Fin,
  onAplicarPresetMisto2Av2Fin,
  onAplicarPresetAssinatura36m,
  resumoAmortizacao,
  comparacaoAmortizar,
  veiculosDisponiveisAgora,
}: {
  valor: CenarioSimulacaoInput;
  onChange: (patch: Partial<CenarioSimulacaoInput>) => void;
  opcoesAvancadas: OpcoesAvancadasSimulacao;
  onChangeOpcoesAvancadas: (patch: Partial<OpcoesAvancadasSimulacao>) => void;
  onAplicarPresetPr2026: () => void;
  onAplicarPresetAionQuitado: () => void;
  onAplicarPresetB03xFinanciado: () => void;
  onAplicarPresetMisto1Av2Fin: () => void;
  onAplicarPresetMisto2Av2Fin: () => void;
  onAplicarPresetAssinatura36m: () => void;
  resumoAmortizacao?: ResumoAmortizacaoExtra;
  comparacaoAmortizar: ComparacaoAmortizarVsComprar;
  veiculosDisponiveisAgora: number;
}) {
  const regime: RegimeTributario = opcoesAvancadas.regimeTributario ?? 'faturamento';
  const custoAtivacao = opcoesAvancadas.custoAtivacaoPorVeiculo ?? 0;
  const modeloOperacao: ModeloOperacaoFrota = opcoesAvancadas.modeloOperacao === 'assinatura' ? 'assinatura' : 'aluguel';
  const rachaMotoristaPct = Math.min(100, Math.max(0, opcoesAvancadas.rachaCustosAssinaturaPct ?? 50));
  const parteLocadoraPct = Math.max(0, 100 - rachaMotoristaPct);
  const entradaAdesao = Math.max(0, opcoesAvancadas.entradaAdesaoAssinatura ?? 0);
  const prazoAssinaturaMeses = Math.max(1, Math.round(opcoesAvancadas.prazoContratoAssinaturaMeses ?? 36));
  const valorFinalAssinatura = Math.max(0, opcoesAvancadas.valorFinalAssinatura ?? 0);
  const mistoAtivo = Boolean(opcoesAvancadas.compraInicialMistaAtiva);
  const qtdAvistaMisto = Math.max(0, Math.round(opcoesAvancadas.veiculosIniciaisAvista ?? 1));
  const qtdFinMisto = Math.max(0, Math.round(opcoesAvancadas.veiculosIniciaisFinanciados ?? 2));
  const formaCompraFutura: ModoCompraFutura = opcoesAvancadas.formaCompraFutura ?? 'mesmo_inicial';
  const usarGatilho = Boolean(opcoesAvancadas.usarGatilhoCaixaNovaCompra);
  const gatilhoCaixa = opcoesAvancadas.gatilhoCaixaNovaCompra ?? 150000;

  const precoVeiculo = valor.valor_entrada_por_veiculo + valor.valor_financiado_por_veiculo;
  const entradaFinFuturo =
    valor.valor_financiado_por_veiculo > 0 ? valor.valor_entrada_por_veiculo : Math.round(precoVeiculo * 0.3);
  const modalidadeFuturaEfetiva: 'avista' | 'financiado' =
    formaCompraFutura === 'financiado'
      ? 'financiado'
      : formaCompraFutura === 'avista'
        ? 'avista'
        : mistoAtivo
          ? 'financiado'
          : valor.forma_aquisicao === 'avista' || valor.valor_financiado_por_veiculo <= 0
            ? 'avista'
            : 'financiado';
  const desembolsoProximoCarro =
    (modalidadeFuturaEfetiva === 'avista' ? precoVeiculo : entradaFinFuturo) + custoAtivacao;
  const colchaoAposGatilho = Math.max(
    valor.reserva_de_seguranca,
    gatilhoCaixa - desembolsoProximoCarro
  );
  const temAlgumFinanciamento =
    valor.forma_aquisicao !== 'avista' || mistoAtivo || formaCompraFutura === 'financiado';

  function mudarFormaCompraFutura(modo: ModoCompraFutura) {
    onChangeOpcoesAvancadas({ formaCompraFutura: modo });
    if (modo === 'financiado' && valor.valor_financiado_por_veiculo <= 0 && precoVeiculo > 0) {
      const ent = Math.round(precoVeiculo * 0.3);
      onChange({
        valor_entrada_por_veiculo: ent,
        valor_financiado_por_veiculo: Math.max(0, precoVeiculo - ent),
      });
    }
  }
  return (
    <div className="min-w-0 columns-1 gap-3 sm:columns-2 lg:columns-3">
      {GRUPOS.map((grupo) => (
        <Fragment key={grupo.titulo}>
          {grupo.titulo === 'Receita' && (
            <Card className="mb-3 break-inside-avoid">
              <CardContent className="py-2.5">
                <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-neutral-400">Modelo de Operação</p>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => onChangeOpcoesAvancadas({ modeloOperacao: 'aluguel' })}
                    className={`rounded-md px-2 py-1.5 text-xs font-semibold transition-colors ${
                      modeloOperacao === 'aluguel'
                        ? 'bg-brand-600 text-white shadow-sm'
                        : 'bg-neutral-100 text-neutral-500 hover:bg-neutral-200 dark:bg-neutral-800 dark:text-neutral-300'
                    }`}
                  >
                    Aluguel tradicional
                  </button>
                  <button
                    type="button"
                    onClick={() => onChangeOpcoesAvancadas({ modeloOperacao: 'assinatura' })}
                    className={`rounded-md px-2 py-1.5 text-xs font-semibold transition-colors ${
                      modeloOperacao === 'assinatura'
                        ? 'bg-emerald-600 text-white shadow-sm'
                        : 'bg-neutral-100 text-neutral-500 hover:bg-neutral-200 dark:bg-neutral-800 dark:text-neutral-300'
                    }`}
                  >
                    Plano Assinatura
                  </button>
                </div>

                {modeloOperacao === 'aluguel' ? (
                  <p className="mt-2 text-[11px] leading-snug text-neutral-400">
                    Locadora arca com 100% dos custos do carro e mantém a propriedade do veículo ao longo do horizonte.
                  </p>
                ) : (
                  <div className="mt-2.5 space-y-2 rounded-lg border border-emerald-500/30 bg-emerald-50/45 p-2.5 dark:border-emerald-400/25 dark:bg-emerald-500/[0.08]">
                    <div className="space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <Label htmlFor="racha_custos_assinatura" className="text-xs font-normal text-neutral-600 dark:text-emerald-100/90">
                          Divisão custos (motorista)
                        </Label>
                        <div className="flex w-32 shrink-0 items-center gap-1">
                          <NumberInput
                            id="racha_custos_assinatura"
                            min={0}
                            max={100}
                            className="h-7 min-w-0 px-1.5 text-right text-xs font-semibold tabular-nums"
                            value={rachaMotoristaPct}
                            onChange={(v) => onChangeOpcoesAvancadas({ rachaCustosAssinaturaPct: Math.min(100, Math.max(0, v)) })}
                          />
                          <span className="w-9 shrink-0 text-[10px] text-neutral-400">%</span>
                        </div>
                      </div>
                      <div className="flex items-center justify-end gap-1">
                        {[0, 50, 100].map((pct) => (
                          <button
                            key={pct}
                            type="button"
                            onClick={() => onChangeOpcoesAvancadas({ rachaCustosAssinaturaPct: pct })}
                            className={`rounded px-1.5 py-0.5 text-[10px] font-semibold transition ${
                              rachaMotoristaPct === pct
                                ? 'bg-emerald-600 text-white'
                                : 'border border-emerald-400/35 bg-white text-emerald-900 hover:bg-emerald-100 dark:bg-[#07152B] dark:text-emerald-200'
                            }`}
                          >
                            {pct}%
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <Label htmlFor="entrada_adesao_assinatura" className="text-xs font-normal text-neutral-600 dark:text-emerald-100/90">
                          Entrada / adesão
                        </Label>
                        <div className="flex w-32 shrink-0 items-center gap-1">
                          <CurrencyInput
                            id="entrada_adesao_assinatura"
                            className="h-7 min-w-0 px-1.5 text-right text-xs font-semibold tabular-nums"
                            value={entradaAdesao}
                            onChange={(v) => onChangeOpcoesAvancadas({ entradaAdesaoAssinatura: Math.max(0, v) })}
                          />
                          <span className="w-9 shrink-0 text-[10px] text-neutral-400">R$</span>
                        </div>
                      </div>
                      <div className="flex items-center justify-end gap-1">
                        {[0, 5000, 10000].map((v) => (
                          <button
                            key={v}
                            type="button"
                            onClick={() => onChangeOpcoesAvancadas({ entradaAdesaoAssinatura: v })}
                            className={`rounded px-1.5 py-0.5 text-[10px] font-semibold transition ${
                              entradaAdesao === v
                                ? 'bg-emerald-600 text-white'
                                : 'border border-emerald-400/35 bg-white text-emerald-900 hover:bg-emerald-100 dark:bg-[#07152B] dark:text-emerald-200'
                            }`}
                          >
                            {v === 0 ? 'R$ 0' : `${v / 1000}k`}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <Label htmlFor="prazo_assinatura_meses" className="text-xs font-normal text-neutral-600 dark:text-emerald-100/90">
                          Prazo p/ transferir
                        </Label>
                        <div className="flex w-32 shrink-0 items-center gap-1">
                          <NumberInput
                            id="prazo_assinatura_meses"
                            integer
                            min={1}
                            max={120}
                            className="h-7 min-w-0 px-1.5 text-right text-xs font-semibold tabular-nums"
                            value={prazoAssinaturaMeses}
                            onChange={(v) => onChangeOpcoesAvancadas({ prazoContratoAssinaturaMeses: Math.max(1, Math.round(v)) })}
                          />
                          <span className="w-9 shrink-0 text-[10px] text-neutral-400">meses</span>
                        </div>
                      </div>
                      <div className="flex items-center justify-end gap-1">
                        {[24, 36, 48].map((m) => (
                          <button
                            key={m}
                            type="button"
                            onClick={() => onChangeOpcoesAvancadas({ prazoContratoAssinaturaMeses: m })}
                            className={`rounded px-1.5 py-0.5 text-[10px] font-semibold transition ${
                              prazoAssinaturaMeses === m
                                ? 'bg-emerald-600 text-white'
                                : 'border border-emerald-400/35 bg-white text-emerald-900 hover:bg-emerald-100 dark:bg-[#07152B] dark:text-emerald-200'
                            }`}
                          >
                            {m}m
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <Label htmlFor="valor_final_assinatura" className="text-xs font-normal text-neutral-600 dark:text-emerald-100/90">
                          Venda / opção final
                        </Label>
                        <div className="flex w-32 shrink-0 items-center gap-1">
                          <CurrencyInput
                            id="valor_final_assinatura"
                            className="h-7 min-w-0 px-1.5 text-right text-xs font-semibold tabular-nums"
                            value={valorFinalAssinatura}
                            onChange={(v) => onChangeOpcoesAvancadas({ valorFinalAssinatura: Math.max(0, v) })}
                          />
                          <span className="w-9 shrink-0 text-[10px] text-neutral-400">R$</span>
                        </div>
                      </div>
                      <div className="flex items-center justify-end gap-1">
                        {[0, 5000, 15000].map((v) => (
                          <button
                            key={v}
                            type="button"
                            onClick={() => onChangeOpcoesAvancadas({ valorFinalAssinatura: v })}
                            className={`rounded px-1.5 py-0.5 text-[10px] font-semibold transition ${
                              valorFinalAssinatura === v
                                ? 'bg-emerald-600 text-white'
                                : 'border border-emerald-400/35 bg-white text-emerald-900 hover:bg-emerald-100 dark:bg-[#07152B] dark:text-emerald-200'
                            }`}
                          >
                            {v === 0 ? 'R$ 0' : `${v / 1000}k`}
                          </button>
                        ))}
                      </div>
                    </div>

                    {valor.aluguel_esperado_semanal_por_veiculo < 1600 && (
                      <button
                        type="button"
                        onClick={() => onChange({ aluguel_esperado_semanal_por_veiculo: 1700 })}
                        className="w-full rounded-md border border-emerald-500/40 bg-emerald-600/15 px-2 py-1 text-[11px] font-semibold text-emerald-800 transition hover:bg-emerald-600/25 dark:text-emerald-200"
                      >
                        Aplicar aluguel semanal de R$ 1.700 (Assinatura)
                      </button>
                    )}

                    <p className="text-[10px] leading-snug text-emerald-900/85 dark:text-emerald-200/85">
                      Locadora paga <strong>{parteLocadoraPct}%</strong> dos custos do carro. Ao fechar{' '}
                      <strong>{prazoAssinaturaMeses} meses</strong>, recebe{' '}
                      <strong>{formatMoeda(valorFinalAssinatura)}</strong> e transfere o carro ao motorista.
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>
          )}
          <Card className="mb-3 break-inside-avoid">
            <CardContent className="py-2.5">
              <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-neutral-400">{grupo.titulo}</p>
              <div className="space-y-1.5">
                {grupo.campos.map(({ chave, label, sufixo, tipo }) => (
                  <div key={chave} className="flex items-center justify-between gap-2">
                    <Label htmlFor={chave} className="text-xs font-normal text-neutral-500">
                      {label}
                    </Label>
                    <div className="flex w-36 shrink-0 items-center gap-1">
                      {chave === 'veiculos_iniciais' && mistoAtivo ? (
                        <span className="w-full text-right text-xs font-semibold text-cyan-700 dark:text-cyan-300">
                          {qtdAvistaMisto + qtdFinMisto} ({qtdAvistaMisto} à v. + {qtdFinMisto} fin.)
                        </span>
                      ) : (
                        <>
                          <CampoInput chave={chave} valor={valor} tipo={tipo} onChange={onChange} />
                          {sufixo && <span className="w-10 shrink-0 text-[10px] text-neutral-400">{sufixo}</span>}
                        </>
                      )}
                    </div>
                  </div>
                ))}
              </div>
              {grupo.titulo === 'Capital' && (
                <p className="mt-2 border-t border-neutral-100 pt-2 text-[11px] text-neutral-500 dark:border-white/5">
                  {valor.capital_disponivel < valor.reserva_de_seguranca ? (
                    <span className="text-amber-600 dark:text-amber-400">Capital abaixo da reserva de segurança — nenhum veículo pode ser comprado agora.</span>
                  ) : (
                    <>
                      Dá pra comprar{' '}
                      <span className="font-semibold text-neutral-700 dark:text-neutral-300">{veiculosDisponiveisAgora} veículo(s)</span>{' '}
                      agora, mantendo a reserva de {formatMoeda(valor.reserva_de_seguranca)}.
                    </>
                  )}
                </p>
              )}
              {grupo.titulo === 'Custos (por veículo)' && modeloOperacao === 'assinatura' && (
                <p className="mt-2 border-t border-emerald-500/20 pt-2 text-[11px] font-medium text-emerald-700 dark:text-emerald-300">
                  Racha ativo: motorista paga {rachaMotoristaPct}% · locadora arca com {parteLocadoraPct}% destes custos.
                </p>
              )}
              {grupo.titulo === 'Crescimento' && (
                <div className="mt-2.5 space-y-2 border-t border-neutral-100 pt-2.5 dark:border-white/5">
                  <p className="text-[10px] font-semibold uppercase tracking-wide text-cyan-700 dark:text-cyan-300">
                    Regra dos próximos carros (expansão)
                  </p>

                  <div className="flex items-center justify-between gap-2">
                    <Label className="text-xs font-normal text-neutral-500">Próximo carro</Label>
                    <div className="flex gap-1">
                      {(
                        [
                          { id: 'financiado', label: 'Financiado' },
                          { id: 'avista', label: 'À vista' },
                          { id: 'mesmo_inicial', label: 'Igual largada' },
                        ] as const
                      ).map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => mudarFormaCompraFutura(opt.id)}
                          className={`rounded px-1.5 py-0.5 text-[10px] font-semibold transition ${
                            formaCompraFutura === opt.id
                              ? 'bg-brand-600 text-white'
                              : 'bg-neutral-100 text-neutral-500 hover:bg-neutral-200 dark:bg-neutral-800 dark:text-neutral-300'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <Label className="text-xs font-normal text-neutral-500">Quando comprar</Label>
                    <div className="flex gap-1">
                      <button
                        type="button"
                        onClick={() => onChangeOpcoesAvancadas({ usarGatilhoCaixaNovaCompra: false })}
                        className={`rounded px-1.5 py-0.5 text-[10px] font-semibold transition ${
                          !usarGatilho
                            ? 'bg-brand-600 text-white'
                            : 'bg-neutral-100 text-neutral-500 hover:bg-neutral-200 dark:bg-neutral-800 dark:text-neutral-300'
                        }`}
                      >
                        Assim que der
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onChangeOpcoesAvancadas({
                            usarGatilhoCaixaNovaCompra: true,
                            gatilhoCaixaNovaCompra: gatilhoCaixa > 0 ? gatilhoCaixa : 150000,
                          })
                        }
                        className={`rounded px-1.5 py-0.5 text-[10px] font-semibold transition ${
                          usarGatilho
                            ? 'bg-brand-600 text-white'
                            : 'bg-neutral-100 text-neutral-500 hover:bg-neutral-200 dark:bg-neutral-800 dark:text-neutral-300'
                        }`}
                      >
                        Caixa atingir
                      </button>
                    </div>
                  </div>

                  {usarGatilho && (
                    <div className="space-y-1.5 rounded-lg border border-cyan-400/35 bg-cyan-50/50 p-2 dark:border-cyan-400/25 dark:bg-cyan-500/10">
                      <div className="flex items-center justify-between gap-2">
                        <Label htmlFor="gatilho_caixa_nova_compra" className="text-xs font-medium text-cyan-900 dark:text-cyan-200">
                          Gatilho de caixa
                        </Label>
                        <div className="flex w-36 shrink-0 items-center gap-1">
                          <CurrencyInput
                            id="gatilho_caixa_nova_compra"
                            className="h-7 min-w-0 px-1.5 text-right text-xs font-semibold tabular-nums"
                            value={gatilhoCaixa}
                            onChange={(v) => onChangeOpcoesAvancadas({ gatilhoCaixaNovaCompra: v })}
                          />
                          <span className="w-10 shrink-0 text-[10px] text-neutral-400">R$</span>
                        </div>
                      </div>

                      <div className="flex items-center justify-end gap-1">
                        {[100000, 150000, 200000, 250000].map((v) => (
                          <button
                            key={v}
                            type="button"
                            onClick={() => onChangeOpcoesAvancadas({ gatilhoCaixaNovaCompra: v })}
                            className={`rounded px-1.5 py-0.5 text-[10px] font-semibold transition ${
                              gatilhoCaixa === v
                                ? 'bg-brand-600 text-white'
                                : 'border border-cyan-300/60 bg-white text-cyan-900 hover:bg-cyan-100 dark:border-cyan-400/30 dark:bg-[#07152B] dark:text-cyan-200'
                            }`}
                          >
                            {v / 1000}k
                          </button>
                        ))}
                      </div>

                      <p className="text-[10px] leading-snug text-cyan-900/90 dark:text-cyan-200/90">
                        Ao bater <strong>{formatMoeda(gatilhoCaixa)}</strong> em caixa, compra{' '}
                        <strong>+1 carro {modalidadeFuturaEfetiva === 'avista' ? 'à vista' : 'financiado'}</strong> (sai{' '}
                        {formatMoeda(desembolsoProximoCarro)} e mantém ~{formatMoeda(colchaoAposGatilho)} de colchão).
                      </p>
                    </div>
                  )}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Auditoria 2026-08-13 — Forma de Aquisição entra logo abaixo do card "Compra"
              (Veículos iniciais), mesma posição que Entrada/Financiado/Prazo/Juros ocupavam antes
              de virarem condicionais. Amortização continua na sequência, mas só faz sentido
              existir quando há dívida — escondida por completo na compra à vista (nada pra
              amortizar quando o financiamento já nasce zerado). */}
          {grupo.titulo === 'Compra' && (
            <FormaAquisicaoCard
              valor={valor}
              onChange={onChange}
              opcoesAvancadas={opcoesAvancadas}
              onChangeOpcoesAvancadas={onChangeOpcoesAvancadas}
            />
          )}
          {grupo.titulo === 'Compra' && temAlgumFinanciamento && (
            <AmortizacaoCard valor={valor} onChange={onChange} resumo={resumoAmortizacao} comparacao={comparacaoAmortizar} />
          )}
        </Fragment>
      ))}

      <Card className="mb-3 break-inside-avoid">
        <CardContent className="py-2.5">
          <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-neutral-400">Reinvestimento</p>
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <Label className="text-xs font-normal text-neutral-500">Mesclar sobra no caixa?</Label>
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={() => onChange({ reinvestir_lucro: true })}
                  className={`rounded px-2 py-1 text-xs font-medium transition-colors ${valor.reinvestir_lucro ? 'bg-brand-600 text-white' : 'bg-neutral-100 text-neutral-500 dark:bg-neutral-800'}`}
                >
                  Sim (acumula)
                </button>
                <button
                  type="button"
                  onClick={() => onChange({ reinvestir_lucro: false })}
                  className={`rounded px-2 py-1 text-xs font-medium transition-colors ${!valor.reinvestir_lucro ? 'bg-brand-600 text-white' : 'bg-neutral-100 text-neutral-500 dark:bg-neutral-800'}`}
                >
                  Não (retira)
                </button>
              </div>
            </div>
            {/* 2026-08-10 — clarifica o que o toggle passou a controlar depois da correção do
                motor (auditoria "copiloto financeiro"): só o destino do LUCRO positivo. Prejuízo
                nunca foi opcional e agora o motor reflete isso sempre, com o toggle em qualquer
                posição. */}
            <p className="text-[10px] leading-snug text-neutral-400">
              Não: o lucro (quando positivo) sai da empresa todo mês, como se você retirasse — prejuízo sempre desconta do caixa, isso não muda.
            </p>
            {/* taxa_juros_investimento_aa_pct (2026-08-10, pedido do Carlos: "em reinvestimento,
                precisamos colocar a taxa de juros anual, dai vc calcula por mes o juros do
                dinheiro aplicado"). Fica aqui e não no card Capital porque é sobre o que
                ACONTECE com o caixa parado, mesmo assunto do toggle Sim/Não acima — os dois
                controlam "o que fazer com o dinheiro que sobra". Rende independente do toggle: o
                caixa que já está na conta ganha juros de qualquer forma, reinvestir_lucro só
                decide se o LUCRO NOVO do mês entra nessa conta ou não. */}
            <div className="flex items-center justify-between gap-2">
              <Label htmlFor="taxa_juros_investimento_aa_pct" className="text-xs font-normal text-neutral-500">
                Juros do caixa aplicado
              </Label>
              <div className="flex w-36 shrink-0 items-center gap-1">
                <CampoInput chave="taxa_juros_investimento_aa_pct" valor={valor} onChange={onChange} />
                <span className="w-10 shrink-0 text-[10px] text-neutral-400">% a.a.</span>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Custos administrativos (2026-08-10, pedido do Carlos: "abaixo do reinvestimento...
          abertura de empresa, contador, IR da operação"). Card novo, logo depois do
          Reinvestimento no HTML — em CSS multi-column isso normalmente cai na mesma coluna,
          logo abaixo (masonry preenche coluna por coluna, na ordem do documento). */}
      <Card className="mb-3 break-inside-avoid">
        <CardContent className="py-2.5">
          <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-neutral-400">Custos administrativos</p>
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <Label htmlFor="custo_abertura_empresa" className="text-xs font-normal text-neutral-500">
                Abertura de empresa
              </Label>
              <div className="flex w-36 shrink-0 items-center gap-1">
                <CampoInput chave="custo_abertura_empresa" valor={valor} tipo="moeda" onChange={onChange} />
                <span className="w-10 shrink-0 text-[10px] text-neutral-400">R$</span>
              </div>
            </div>
            <div className="flex items-center justify-between gap-2">
              <Label htmlFor="contador_mensal" className="text-xs font-normal text-neutral-500">
                Contador
              </Label>
              <div className="flex w-36 shrink-0 items-center gap-1">
                <CampoInput chave="contador_mensal" valor={valor} tipo="moeda" onChange={onChange} />
                <span className="w-10 shrink-0 text-[10px] text-neutral-400">R$/mês</span>
              </div>
            </div>
            <div className="flex items-center justify-between gap-2">
              <Label htmlFor="custo_ativacao_veiculo" className="text-xs font-normal text-neutral-500">
                Ativação por carro
              </Label>
              <div className="flex w-36 shrink-0 items-center gap-1">
                <CurrencyInput
                  id="custo_ativacao_veiculo"
                  className="h-7 min-w-0 px-1.5 text-right text-xs tabular-nums"
                  value={custoAtivacao}
                  onChange={(v) => onChangeOpcoesAvancadas({ custoAtivacaoPorVeiculo: v })}
                />
                <span className="w-10 shrink-0 text-[10px] text-neutral-400">R$/car</span>
              </div>
            </div>
            <div className="flex items-center justify-between gap-2">
              <Label htmlFor="taxa_ir_pct" className="text-xs font-normal text-neutral-500">
                Impostos / IR
              </Label>
              <div className="flex w-36 shrink-0 items-center gap-1">
                <CampoInput chave="taxa_ir_pct" valor={valor} onChange={onChange} />
                <span className="w-10 shrink-0 text-[10px] text-neutral-400">%</span>
              </div>
            </div>
            <div className="pt-1">
              <Label className="mb-1 block text-[11px] font-normal text-neutral-500">Regime tributário</Label>
              <div className="grid grid-cols-2 gap-1">
                <button
                  type="button"
                  onClick={() => onChangeOpcoesAvancadas({ regimeTributario: 'faturamento' })}
                  className={`rounded px-2 py-1 text-[11px] font-medium transition-colors ${
                    regime === 'faturamento'
                      ? 'bg-brand-600 text-white'
                      : 'bg-neutral-100 text-neutral-500 dark:bg-neutral-800'
                  }`}
                >
                  Faturamento (Simples/Pres.)
                </button>
                <button
                  type="button"
                  onClick={() => onChangeOpcoesAvancadas({ regimeTributario: 'lucro_real' })}
                  className={`rounded px-2 py-1 text-[11px] font-medium transition-colors ${
                    regime === 'lucro_real'
                      ? 'bg-brand-600 text-white'
                      : 'bg-neutral-100 text-neutral-500 dark:bg-neutral-800'
                  }`}
                >
                  Lucro Real (contábil)
                </button>
              </div>
            </div>
          </div>
          <p className="mt-2 border-t border-neutral-100 pt-2 text-[11px] text-neutral-500 dark:border-white/5">
            {regime === 'faturamento'
              ? 'Alíquota sobre receita bruta + rendimento financeiro (Simples Anexo III sem ISS ~4% p/ 1–2 carros ou Lucro Presumido sem ISS 11,33%). Ativação cobre emplacamento, insulfilm e rastreador.'
              : 'Lucro Real: deduz despesas operacionais, juros do financiamento e depreciação contábil (20%/ano) — nunca deduz amortização do principal.'}
          </p>
          <div className="mt-2 grid grid-cols-1 gap-1.5">
            <button
              type="button"
              onClick={onAplicarPresetAssinatura36m}
              className="w-full rounded-lg border border-emerald-500/45 bg-emerald-50 px-2.5 py-1.5 text-[11px] font-semibold text-emerald-900 transition-colors hover:bg-emerald-100 dark:border-emerald-400/40 dark:bg-emerald-500/15 dark:text-emerald-200 dark:hover:bg-emerald-500/25"
            >
              Preset Assinatura 36m (R$ 1.700/sem · Racha 50% · +5k/+5k)
            </button>
            <button
              type="button"
              onClick={onAplicarPresetMisto1Av2Fin}
              className="w-full rounded-lg border border-cyan-500/45 bg-cyan-50 px-2.5 py-1.5 text-[11px] font-semibold text-cyan-900 transition-colors hover:bg-cyan-100 dark:border-cyan-400/40 dark:bg-cyan-500/15 dark:text-cyan-200 dark:hover:bg-cyan-500/25"
            >
              Preset Misto: 1 à vista + 2 financ. (Gatilho R$ 150k → +1 fin.)
            </button>
            <button
              type="button"
              onClick={onAplicarPresetMisto2Av2Fin}
              className="w-full rounded-lg border border-cyan-500/45 bg-cyan-50 px-2.5 py-1.5 text-[11px] font-semibold text-cyan-900 transition-colors hover:bg-cyan-100 dark:border-cyan-400/40 dark:bg-cyan-500/15 dark:text-cyan-200 dark:hover:bg-cyan-500/25"
            >
              Preset Misto: 2 à vista + 2 financ. (Gatilho R$ 150k → +1 fin.)
            </button>
            <button
              type="button"
              onClick={onAplicarPresetAionQuitado}
              className="w-full rounded-lg border border-brand-600/30 bg-brand-50 px-2.5 py-1.5 text-[11px] font-semibold text-brand-700 transition-colors hover:bg-brand-100 dark:bg-brand-950/30 dark:text-brand-300"
            >
              Preset AION UT Quitado (PR · Simples 4% · IPVA 1%)
            </button>
            <button
              type="button"
              onClick={onAplicarPresetB03xFinanciado}
              className="w-full rounded-lg border border-brand-600/30 bg-brand-50 px-2.5 py-1.5 text-[11px] font-semibold text-brand-700 transition-colors hover:bg-brand-100 dark:bg-brand-950/30 dark:text-brand-300"
            >
              Preset B03X Financiado (48× 1,85% · Simples 4%)
            </button>
            <button
              type="button"
              onClick={onAplicarPresetPr2026}
              className="w-full rounded-lg border border-neutral-200 bg-neutral-50 px-2.5 py-1.5 text-[11px] font-semibold text-neutral-700 transition-colors hover:bg-neutral-100 dark:border-white/10 dark:bg-white/5 dark:text-neutral-300"
            >
              Preset Lucro Presumido PR (11,33% sem ISS)
            </button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
