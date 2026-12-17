import { useMemo, useState } from 'react';
import { ArrowRight, CheckCircle2, ChevronDown, ChevronUp, HelpCircle, Landmark, Sparkles, TrendingUp, Wallet } from 'lucide-react';
import { cn } from '@/shared/lib/utils';
import { Card, CardHeader, CardTitle, CardContent } from '@/shared/components/ui/card';
import { Select } from '@/shared/components/ui/select';
import { CurrencyInput } from '@/shared/components/ui/NumericInputs';
import { formatMoeda } from '@/shared/lib/format';
import { agruparFluxoPorAno, resumirFluxoPeriodo } from '../intelligence/fluxoAnual';
import type { MesSimulado, ModeloOperacaoFrota, RentabilidadeHorizonte } from '../intelligence/simulacaoEmpresarial';
import {
  ESTRATEGIAS_AMORTIZACAO,
  LABEL_ESTRATEGIA_AMORTIZACAO,
  type CenarioSimulacaoInput,
  type EstrategiaAmortizacao,
} from '../types';

const ESTRATEGIAS_COM_VALOR: EstrategiaAmortizacao[] = ['todo_mes', 'a_cada_6_meses', 'manual'];

const RESUMO_CURTO_ESTRATEGIA: Record<EstrategiaAmortizacao, string> = {
  nunca: 'Somente a parcela normal do financiamento, sem pagamento extra.',
  sobra_do_mes: 'Todo lucro líquido mensal positivo abate o financiamento sem drenar o caixa.',
  quando_sobrar_caixa: 'Após atingir o objetivo de veículos, todo caixa acima da reserva quita a dívida.',
  todo_mes: 'Aporte fixo mensal além da parcela normal, a partir do Mês 1.',
  a_cada_6_meses: 'Aporte fixo a cada 6 meses (Mês 6, 12, 18…), além da parcela normal.',
  manual: 'Aporte extraordinário único no Mês 1.',
};

type LinhaFluxo = {
  rotulo: string;
  mesNumero?: number;
  anoIndex?: number;
  frota?: number;
  transferidos?: number;
  entradasAssinatura?: number;
  destaque: boolean;
  ehHoje?: boolean;
  entrada: number | null;
  despesas: number | null;
  custosComIr: number | null;
  parcela: number | null;
  amortProgramada: number | null;
  amortExtra: number | null;
  amortTotal: number | null;
  saldoDivida: number | null;
  jurosDivida: number | null;
  jurosCaixa: number | null;
  ir: number | null;
  lucro: number | null;
  caixa: number | null;
  veiculos: number | null;
  veiculosLabel: string;
};

function linhaMensal(m: MesSimulado): LinhaFluxo {
  return {
    rotulo: `Mês ${m.mes}`,
    mesNumero: m.mes,
    frota: m.frota,
    transferidos: m.veiculosTransferidosNoMes,
    entradasAssinatura: m.entradasAssinaturaMensal,
    destaque: m.comprasNoMes > 0 || m.veiculosTransferidosNoMes > 0,
    entrada: m.receitaMensal,
    despesas: m.despesaSemParcelaMensal,
    custosComIr: m.despesaSemParcelaMensal + m.irOperacionalMensal,
    parcela: m.despesaBreakdown.parcelas,
    amortProgramada: m.amortizacaoProgramadaMensal,
    amortExtra: m.amortizacaoExtraMensal,
    amortTotal: m.amortizacaoTotalMensal,
    saldoDivida: m.saldoDevedorTotal,
    jurosDivida: m.jurosFinanciamentoMensal,
    jurosCaixa: m.jurosInvestimentoMensal,
    ir: m.irMensal,
    lucro: m.lucroOperacionalFrotaMensal,
    caixa: m.caixaDisponivel,
    veiculos: m.comprasNoMes,
    veiculosLabel: m.comprasNoMes > 0 ? `+${m.comprasNoMes}` : '—',
  };
}

function moedaOuTraco(v: number | null): string {
  if (v === null) return '—';
  return v > 0.005 ? formatMoeda(v) : '—';
}

function moeda(v: number | null): string {
  return v === null ? '—' : formatMoeda(v);
}

type ColKey =
  | 'entrada'
  | 'despesas'
  | 'custosComIr'
  | 'parcela'
  | 'amortProgramada'
  | 'amortExtra'
  | 'amortTotal'
  | 'saldoDivida'
  | 'jurosDivida'
  | 'jurosCaixa'
  | 'ir'
  | 'lucro'
  | 'caixa';

type GrupoTabela = '' | 'Entradas & Saídas' | 'Entradas & Operação' | 'Amortização & Dívida' | 'Resultado & Caixa' | 'Resultado' | 'Caixa';

type Coluna = {
  key: ColKey | 'periodo' | 'veiculos';
  label: string;
  grupo: GrupoTabela;
  dica?: string;
  blocoAmortizacao?: boolean;
  inicioBloco?: boolean;
  fimBloco?: boolean;
};

const COLUNAS_RESUMO: Coluna[] = [
  { key: 'periodo', label: 'Período', grupo: '' },
  { key: 'entrada', label: 'Entradas', grupo: 'Entradas & Saídas', dica: 'Receita líquida de ocupação e inadimplência que entrou com aluguéis no período.' },
  {
    key: 'custosComIr',
    label: 'Custos + IR',
    grupo: 'Entradas & Saídas',
    dica: 'Custos operacionais (seguro, IPVA, rastreador, lavagem, manutenção, licenciamento, contador) somados aos impostos (IR). A parcela do banco está ao lado.',
  },
  {
    key: 'parcela',
    label: 'Parcela',
    grupo: 'Amortização & Dívida',
    dica: 'Parcela normal do financiamento (Tabela Price) = Juros da dívida + Amortização programada.',
    blocoAmortizacao: true,
    inicioBloco: true,
  },
  {
    key: 'amortProgramada',
    label: 'Amort. prog.',
    grupo: 'Amortização & Dívida',
    dica: 'Parte da parcela normal que abate automaticamente o principal da dívida.',
    blocoAmortizacao: true,
  },
  {
    key: 'amortExtra',
    label: 'Amort. extra',
    grupo: 'Amortização & Dívida',
    dica: 'Pagamento adicional além da parcela normal, conforme a estratégia escolhida. Reduz o saldo devedor e economiza juros futuros.',
    blocoAmortizacao: true,
  },
  {
    key: 'amortTotal',
    label: 'Amort. total',
    grupo: 'Amortização & Dívida',
    dica: 'Total que realmente reduziu o principal da dívida no período (Programada + Extra).',
    blocoAmortizacao: true,
  },
  {
    key: 'saldoDivida',
    label: 'Saldo dívida',
    grupo: 'Amortização & Dívida',
    dica: 'Quanto ainda se deve ao banco no fim do período.',
    blocoAmortizacao: true,
    fimBloco: true,
  },
  {
    key: 'lucro',
    label: 'Lucro operação',
    grupo: 'Resultado & Caixa',
    dica: 'Lucro líquido REAL da operação dos carros: Entradas − Despesas − Parcela − IR operacional. NÃO inclui juros do caixa parado.',
  },
  {
    key: 'caixa',
    label: 'Caixa',
    grupo: 'Resultado & Caixa',
    dica: 'Saldo em conta no fim do período após entradas, custos, parcelas, compras de carros e amortizações extras.',
  },
];

const COLUNAS_COMPLETAS: Coluna[] = [
  { key: 'periodo', label: 'Período', grupo: '' },
  { key: 'entrada', label: 'Entradas', grupo: 'Entradas & Operação' },
  {
    key: 'despesas',
    label: 'Despesas',
    grupo: 'Entradas & Operação',
    dica: 'Só custo operacional (seguro, IPVA, rastreador, lavagem, manutenção, licenciamento, contador). A parcela do financiamento entra ao lado.',
  },
  {
    key: 'parcela',
    label: 'Parcela',
    grupo: 'Amortização & Dívida',
    dica: 'Parcela normal do financiamento (Tabela Price) = juros da dívida + amortização programada.',
    blocoAmortizacao: true,
    inicioBloco: true,
  },
  {
    key: 'amortProgramada',
    label: 'Amort. prog.',
    grupo: 'Amortização & Dívida',
    dica: 'Parte da parcela normal que reduz o principal do financiamento.',
    blocoAmortizacao: true,
  },
  {
    key: 'amortExtra',
    label: 'Amort. extra',
    grupo: 'Amortização & Dívida',
    dica: 'Pagamento adicional ao principal da dívida. Reduz o saldo devedor e os juros futuros.',
    blocoAmortizacao: true,
  },
  {
    key: 'amortTotal',
    label: 'Amort. total',
    grupo: 'Amortização & Dívida',
    dica: 'Amortização programada + amortização extraordinária no período.',
    blocoAmortizacao: true,
  },
  {
    key: 'saldoDivida',
    label: 'Saldo dívida',
    grupo: 'Amortização & Dívida',
    dica: 'Quanto ainda se deve ao banco no fim do período.',
    blocoAmortizacao: true,
  },
  {
    key: 'jurosDivida',
    label: 'Juros dívida',
    grupo: 'Amortização & Dívida',
    dica: 'Juros financeiros embutidos na parcela normal do financiamento.',
    blocoAmortizacao: true,
    fimBloco: true,
  },
  {
    key: 'jurosCaixa',
    label: 'Juros caixa',
    grupo: 'Resultado',
    dica: 'Rendimento do dinheiro parado em caixa (CDI). Vai direto para o Caixa da empresa e NÃO entra no Lucro operação dos carros.',
  },
  { key: 'ir', label: 'IR total', grupo: 'Resultado', dica: 'Imposto total do período (operação + rendimento do caixa).' },
  {
    key: 'lucro',
    label: 'Lucro operação',
    grupo: 'Resultado',
    dica: 'Lucro líquido REAL da operação dos carros: Entradas − Despesas − Parcela − IR operacional. NÃO inclui juros do caixa parado.',
  },
  {
    key: 'caixa',
    label: 'Caixa',
    grupo: 'Caixa',
    dica: 'Saldo em conta no fim do período (não soma mês a mês).',
  },
  { key: 'veiculos', label: 'Compras', grupo: '' },
];

function gruposDoCabecalho(colunas: Coluna[]) {
  const grupos: { titulo: GrupoTabela; span: number; blocoAmortizacao: boolean }[] = [];
  for (const col of colunas) {
    const ultimo = grupos[grupos.length - 1];
    if (ultimo && ultimo.titulo === col.grupo) {
      ultimo.span += 1;
    } else {
      grupos.push({ titulo: col.grupo, span: 1, blocoAmortizacao: Boolean(col.blocoAmortizacao) });
    }
  }
  return grupos;
}

function classeCorCelula(col: Coluna, l: LinhaFluxo, reservaMinima: number): string {
  switch (col.key) {
    case 'entrada':
      return 'font-semibold text-emerald-600 dark:text-emerald-400';
    case 'despesas':
    case 'custosComIr':
    case 'jurosDivida':
    case 'ir':
      return 'text-rose-600 dark:text-rose-400';
    case 'parcela':
      return 'text-amber-700 dark:text-amber-300';
    case 'amortProgramada':
      return (l.amortProgramada ?? 0) > 0.005 ? 'font-medium text-sky-700 dark:text-sky-300' : 'text-neutral-400 dark:text-slate-500';
    case 'amortExtra':
      return (l.amortExtra ?? 0) > 0.005 ? 'font-semibold text-emerald-700 dark:text-emerald-300' : 'text-neutral-400 dark:text-slate-500';
    case 'amortTotal':
      return (l.amortTotal ?? 0) > 0.005 ? 'font-bold text-cyan-800 dark:text-cyan-200' : 'text-neutral-400 dark:text-slate-500';
    case 'jurosCaixa':
      return 'text-emerald-600 dark:text-emerald-400';
    case 'lucro':
      return cn('font-semibold', (l.lucro ?? 0) >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400');
    case 'caixa':
      return l.caixa !== null && l.caixa < reservaMinima - 0.005
        ? 'font-semibold text-rose-600 dark:text-rose-400'
        : 'font-medium text-neutral-800 dark:text-slate-200';
    case 'veiculos':
      return (l.veiculos ?? 0) > 0 ? 'font-semibold text-sky-600 dark:text-sky-300' : 'text-neutral-400 dark:text-slate-500';
    default:
      return 'text-neutral-700 dark:text-slate-300';
  }
}

function classeCabecalhoGrupo(titulo: GrupoTabela, blocoAmortizacao: boolean): string {
  if (blocoAmortizacao) {
    return 'border-x border-b border-cyan-500/25 bg-cyan-500/10 text-cyan-800 dark:text-cyan-300';
  }
  if (titulo === 'Entradas & Saídas' || titulo === 'Entradas & Operação') {
    return 'border-b border-emerald-500/20 text-emerald-700 dark:text-emerald-300/90';
  }
  if (titulo === 'Resultado & Caixa' || titulo === 'Resultado' || titulo === 'Caixa') {
    return 'border-b border-neutral-200 text-neutral-600 dark:border-sky-400/15 dark:text-sky-200/80';
  }
  return 'text-neutral-400 dark:text-slate-500';
}

function classeColunaBloco(col: Coluna): string {
  if (!col.blocoAmortizacao) return '';
  return cn(
    'bg-cyan-50/40 dark:bg-cyan-500/[0.04]',
    col.inicioBloco && 'border-l border-cyan-500/20',
    col.fimBloco && 'border-r border-cyan-500/20'
  );
}

export function FluxoDetalhadoTable({
  meses,
  reservaMinima,
  amortizacaoEstrategia,
  amortizacaoValorManual,
  onChangeAmortizacao,
  temFinanciamento,
  rentabilidade,
  modeloOperacao,
}: {
  meses: MesSimulado[];
  reservaMinima: number;
  amortizacaoEstrategia?: EstrategiaAmortizacao;
  amortizacaoValorManual?: number | null;
  onChangeAmortizacao?: (
    patch: Partial<Pick<CenarioSimulacaoInput, 'amortizacao_estrategia' | 'amortizacao_valor_manual'>>
  ) => void;
  temFinanciamento?: boolean;
  rentabilidade?: RentabilidadeHorizonte;
  modeloOperacao?: ModeloOperacaoFrota;
}) {
  const [visao, setVisao] = useState<'ano' | 'mes'>('ano');
  const [densidade, setDensidade] = useState<'resumo' | 'completo'>('resumo');
  const [anoFiltro, setAnoFiltro] = useState<number | 'todos'>('todos');
  const [mostrarGuiaAmortizacao, setMostrarGuiaAmortizacao] = useState(false);

  const anos = useMemo(() => agruparFluxoPorAno(meses), [meses]);
  const resumo = useMemo(() => resumirFluxoPeriodo(meses), [meses]);
  const hoje = useMemo(() => meses.find((m) => m.mes === 0), [meses]);
  const mensal = useMemo(() => meses.filter((m) => m.mes > 0).map(linhaMensal), [meses]);

  const anoFiltroEfetivo =
    anoFiltro !== 'todos' && anoFiltro > anos.length ? 'todos' : anoFiltro;

  const linhaHoje: LinhaFluxo | null = hoje
    ? {
        rotulo: 'Hoje',
        ehHoje: true,
        frota: hoje.frota,
        transferidos: 0,
        entradasAssinatura: hoje.entradasAssinaturaMensal,
        destaque: false,
        entrada: hoje.entradasAssinaturaMensal > 0.005 ? hoje.entradasAssinaturaMensal : null,
        despesas: null,
        custosComIr: null,
        parcela: null,
        amortProgramada: null,
        amortExtra: null,
        amortTotal: null,
        saldoDivida: hoje.saldoDevedorTotal,
        jurosDivida: null,
        jurosCaixa: null,
        ir: null,
        lucro: null,
        caixa: hoje.caixaDisponivel,
        veiculos: hoje.comprasNoMes,
        veiculosLabel: hoje.comprasNoMes > 0 ? `${hoje.comprasNoMes} inicial` : '—',
      }
    : null;

  const anuais: LinhaFluxo[] = useMemo(
    () =>
      anos.map((a, idx) => ({
        rotulo: a.rotulo,
        anoIndex: idx + 1,
        frota: a.frotaFinal,
        transferidos: a.veiculosTransferidos,
        entradasAssinatura: a.entradasAssinatura,
        destaque: false,
        entrada: a.entrada,
        despesas: a.despesas,
        custosComIr: a.despesas + a.irOperacional,
        parcela: a.parcela,
        amortProgramada: a.amortizacaoProgramada,
        amortExtra: a.amortizacaoExtra,
        amortTotal: a.amortizacaoDaDivida,
        saldoDivida: a.saldoDaDivida,
        jurosDivida: a.jurosFinanciamento,
        jurosCaixa: a.jurosInvestimento,
        ir: a.ir,
        lucro: a.lucroOperacionalFrota,
        caixa: a.caixaFinal,
        veiculos: a.veiculosComprados,
        veiculosLabel: a.veiculosComprados > 0 ? `+${a.veiculosComprados}` : '—',
      })),
    [anos]
  );

  const mensalFiltrado = useMemo(() => {
    if (anoFiltroEfetivo === 'todos') return mensal;
    const mesInicio = (anoFiltroEfetivo - 1) * 12 + 1;
    const mesFim = anoFiltroEfetivo * 12;
    return mensal.filter((m) => (m.mesNumero ?? 0) >= mesInicio && (m.mesNumero ?? 0) <= mesFim);
  }, [mensal, anoFiltroEfetivo]);

  const linhas = visao === 'ano' ? anuais : mensalFiltrado;
  const mostrarLinhaHoje = linhaHoje !== null && (visao === 'ano' || anoFiltroEfetivo === 'todos' || anoFiltroEfetivo === 1);
  const colunas = densidade === 'resumo' ? COLUNAS_RESUMO : COLUNAS_COMPLETAS;
  const grupos = useMemo(() => gruposDoCabecalho(colunas), [colunas]);

  const linhaTotal = useMemo<LinhaFluxo | null>(() => {
    if (linhas.length === 0) return null;
    const ultima = linhas[linhas.length - 1];
    const somar = (campo: ColKey) => linhas.reduce((acc, l) => acc + (l[campo] ?? 0), 0);
    const totalVeiculos = linhas.reduce((acc, l) => acc + (l.veiculos ?? 0), 0);
    return {
      rotulo:
        visao === 'mes' && anoFiltroEfetivo !== 'todos'
          ? `Total Ano ${anoFiltroEfetivo}`
          : 'Total no período',
      frota: ultima.frota,
      destaque: false,
      entrada: somar('entrada'),
      despesas: somar('despesas'),
      custosComIr: somar('custosComIr'),
      parcela: somar('parcela'),
      amortProgramada: somar('amortProgramada'),
      amortExtra: somar('amortExtra'),
      amortTotal: somar('amortTotal'),
      saldoDivida: ultima.saldoDivida,
      jurosDivida: somar('jurosDivida'),
      jurosCaixa: somar('jurosCaixa'),
      ir: somar('ir'),
      lucro: somar('lucro'),
      caixa: ultima.caixa,
      veiculos: totalVeiculos,
      veiculosLabel: totalVeiculos > 0 ? `+${totalVeiculos}` : '—',
    };
  }, [linhas, visao, anoFiltroEfetivo]);

  const pctProgramada =
    resumo.totalAmortTotal > 0 ? Math.min(100, Math.round((resumo.totalAmortProgramada / resumo.totalAmortTotal) * 100)) : 0;
  const pctExtra = resumo.totalAmortTotal > 0 ? Math.max(0, 100 - pctProgramada) : 0;

  const mostrarControleAmortizacao = Boolean(temFinanciamento && amortizacaoEstrategia && onChangeAmortizacao);
  const mostrarCampoValor = amortizacaoEstrategia ? ESTRATEGIAS_COM_VALOR.includes(amortizacaoEstrategia) : false;

  function renderConteudoCelula(col: Coluna, l: LinhaFluxo, ehTotal = false) {
    if (col.key === 'periodo') {
      const temCompraNoResumo = densidade === 'resumo' && !ehTotal && !l.ehHoje && (l.veiculos ?? 0) > 0;
      return (
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className={cn('whitespace-nowrap', ehTotal ? 'font-bold text-neutral-900 dark:text-white' : 'font-semibold text-neutral-800 dark:text-slate-100')}>
                {l.rotulo}
              </span>
              {temCompraNoResumo && (
                <span className="rounded bg-sky-500/15 px-1.5 py-0.5 text-[10px] font-bold text-sky-700 dark:text-sky-300">
                  +{l.veiculos} {l.veiculos === 1 ? 'carro' : 'carros'}
                </span>
              )}
              {!ehTotal && !l.ehHoje && (l.transferidos ?? 0) > 0 && (
                <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                  {l.transferidos} {l.transferidos === 1 ? 'entregue' : 'entregues'}
                </span>
              )}
              {l.ehHoje && (l.veiculos ?? 0) > 0 && (
                <span className="rounded bg-slate-500/15 px-1.5 py-0.5 text-[10px] font-medium text-neutral-600 dark:text-slate-300">
                  {l.veiculos} inicial
                </span>
              )}
            </div>
            {l.frota !== undefined && !ehTotal && !l.ehHoje && (
              <span className="text-[10px] font-normal text-neutral-400 dark:text-slate-400">
                {l.frota} {l.frota === 1 ? 'carro ativo' : 'carros ativos'}
              </span>
            )}
          </div>
          {visao === 'ano' && l.anoIndex !== undefined && !ehTotal && (
            <button
              type="button"
              onClick={() => {
                setAnoFiltro(l.anoIndex!);
                setVisao('mes');
              }}
              className="inline-flex shrink-0 items-center gap-0.5 rounded-md border border-sky-500/25 bg-sky-500/10 px-1.5 py-0.5 text-[10px] font-semibold text-sky-700 transition hover:bg-sky-500/20 dark:text-sky-300"
              title={`Abrir visão mês a mês do Ano ${l.anoIndex}`}
            >
              Meses <ArrowRight className="h-2.5 w-2.5" />
            </button>
          )}
        </div>
      );
    }

    if (col.key === 'veiculos') {
      return l.veiculosLabel;
    }

    if (col.key === 'amortExtra') {
      if (l.amortExtra === null || l.amortExtra <= 0.005) return '—';
      return (
        <span className="inline-block rounded-md bg-emerald-500/15 px-1.5 py-0.5 font-semibold text-emerald-700 dark:text-emerald-300">
          {formatMoeda(l.amortExtra)}
        </span>
      );
    }

    if (col.key === 'saldoDivida') {
      if (l.saldoDivida === null) return '—';
      if (resumo.houveDivida && l.saldoDivida <= 0.005 && !l.ehHoje) {
        return (
          <span className="inline-flex items-center gap-1 rounded-md bg-emerald-500/15 px-1.5 py-0.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
            <CheckCircle2 className="h-3 w-3" /> Quitada
          </span>
        );
      }
      return formatMoeda(l.saldoDivida);
    }

    if (col.key === 'caixa') {
      const base = moeda(l.caixa);
      return l.caixa !== null && l.caixa < reservaMinima - 0.005 ? `${base} ⚠️` : base;
    }

    if (
      col.key === 'parcela' ||
      col.key === 'amortProgramada' ||
      col.key === 'amortTotal' ||
      col.key === 'jurosDivida' ||
      col.key === 'jurosCaixa' ||
      col.key === 'ir'
    ) {
      return moedaOuTraco(l[col.key]);
    }

    return moeda(l[col.key]);
  }

  return (
    <Card className="overflow-hidden">
      <CardHeader className="flex flex-col gap-3 border-b border-neutral-100 pb-3 dark:border-sky-400/10 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <CardTitle className="text-base">Fluxo detalhado</CardTitle>
            {modeloOperacao === 'assinatura' && (
              <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-emerald-700 dark:text-emerald-300">
                Plano Assinatura
              </span>
            )}
          </div>
          <p className="mt-0.5 text-xs text-neutral-500 dark:text-slate-400">
            Enxergue exatamente o que entra de aluguel e quanto está amortizando da dívida.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-lg border border-neutral-200 bg-neutral-100 p-0.5 dark:border-sky-400/20 dark:bg-[#07152B]">
            <button
              type="button"
              onClick={() => setVisao('ano')}
              className={cn(
                'rounded-md px-2.5 py-1 text-xs font-semibold transition-colors',
                visao === 'ano'
                  ? 'bg-brand-600 text-white shadow-sm'
                  : 'text-neutral-600 hover:text-neutral-900 dark:text-slate-300 dark:hover:text-white'
              )}
            >
              Ano a ano
            </button>
            <button
              type="button"
              onClick={() => setVisao('mes')}
              className={cn(
                'rounded-md px-2.5 py-1 text-xs font-semibold transition-colors',
                visao === 'mes'
                  ? 'bg-brand-600 text-white shadow-sm'
                  : 'text-neutral-600 hover:text-neutral-900 dark:text-slate-300 dark:hover:text-white'
              )}
            >
              Mês a mês
            </button>
          </div>

          <div className="flex rounded-lg border border-neutral-200 bg-neutral-100 p-0.5 dark:border-sky-400/20 dark:bg-[#07152B]">
            <button
              type="button"
              onClick={() => setDensidade('resumo')}
              className={cn(
                'rounded-md px-2.5 py-1 text-xs font-semibold transition-colors',
                densidade === 'resumo'
                  ? 'bg-white text-neutral-900 shadow-sm dark:bg-sky-500/20 dark:text-sky-100'
                  : 'text-neutral-600 hover:text-neutral-900 dark:text-slate-400 dark:hover:text-slate-200'
              )}
            >
              Foco: Entradas & Amort.
            </button>
            <button
              type="button"
              onClick={() => setDensidade('completo')}
              className={cn(
                'rounded-md px-2.5 py-1 text-xs font-semibold transition-colors',
                densidade === 'completo'
                  ? 'bg-white text-neutral-900 shadow-sm dark:bg-sky-500/20 dark:text-sky-100'
                  : 'text-neutral-600 hover:text-neutral-900 dark:text-slate-400 dark:hover:text-slate-200'
              )}
            >
              Completa (14 col.)
            </button>
          </div>

          <button
            type="button"
            onClick={() => setMostrarGuiaAmortizacao((v) => !v)}
            className={cn(
              'inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition',
              mostrarGuiaAmortizacao
                ? 'border-cyan-500/40 bg-cyan-500/15 text-cyan-800 dark:text-cyan-200'
                : 'border-neutral-200 bg-white text-neutral-700 hover:bg-neutral-50 dark:border-sky-400/20 dark:bg-[#08152C] dark:text-sky-200 dark:hover:bg-sky-500/10'
            )}
          >
            <HelpCircle className="h-3.5 w-3.5" />
            Programada × Extra
            {mostrarGuiaAmortizacao ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
          </button>
        </div>
      </CardHeader>

      <CardContent className="space-y-4 pt-4">
        {/* Barra rápida de controle de Amortização sincronizada com as premissas */}
        {mostrarControleAmortizacao && amortizacaoEstrategia && onChangeAmortizacao && (
          <div className="flex flex-col gap-2.5 rounded-xl border border-cyan-500/25 bg-cyan-50/50 px-3.5 py-2.5 dark:border-cyan-400/25 dark:bg-cyan-500/[0.06] lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-cyan-900 dark:text-cyan-200">
                <Sparkles className="h-3.5 w-3.5 text-cyan-600 dark:text-cyan-300" />
                Amortização extra:
              </span>
              <div className="w-52">
                <Select
                  value={amortizacaoEstrategia}
                  onChange={(e) => onChangeAmortizacao({ amortizacao_estrategia: e.target.value as EstrategiaAmortizacao })}
                  className="h-8 px-2 text-xs font-medium"
                >
                  {ESTRATEGIAS_AMORTIZACAO.map((e) => (
                    <option key={e} value={e}>
                      {LABEL_ESTRATEGIA_AMORTIZACAO[e]}
                    </option>
                  ))}
                </Select>
              </div>
              {mostrarCampoValor && (
                <div className="flex w-36 items-center gap-1">
                  <CurrencyInput
                    className="h-8 min-w-0 px-2 text-right text-xs font-semibold tabular-nums"
                    value={amortizacaoValorManual ?? 0}
                    onChange={(v) => onChangeAmortizacao({ amortizacao_valor_manual: v })}
                  />
                  <span className="text-[11px] font-medium text-neutral-500 dark:text-slate-400">R$</span>
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-cyan-900/80 dark:text-cyan-100/80">
              <span>{RESUMO_CURTO_ESTRATEGIA[amortizacaoEstrategia]}</span>
              <button
                type="button"
                onClick={() => setMostrarGuiaAmortizacao((v) => !v)}
                className="shrink-0 font-semibold text-cyan-700 underline underline-offset-2 hover:text-cyan-900 dark:text-cyan-300 dark:hover:text-cyan-100"
              >
                {mostrarGuiaAmortizacao ? 'Ocultar guia' : 'Como funciona?'}
              </button>
            </div>
          </div>
        )}

        {/* Guia didático Programada x Extra */}
        {mostrarGuiaAmortizacao && (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <div className="rounded-xl border border-sky-500/25 bg-sky-50/50 p-3.5 dark:border-sky-400/25 dark:bg-sky-500/[0.06]">
              <p className="text-xs font-bold text-sky-900 dark:text-sky-200">
                1. Amortização Programada (automática, dentro da parcela)
              </p>
              <p className="mt-1.5 text-xs leading-relaxed text-neutral-700 dark:text-slate-300">
                Toda parcela normal do financiamento (Tabela Price) se divide em duas partes:{' '}
                <strong>Juros da dívida</strong> (o que vai para o banco) + <strong>Amortização programada</strong> (o que realmente
                derruba o saldo devedor).
              </p>
              <p className="mt-2 text-[11px] text-sky-800 dark:text-sky-300">
                <strong>Como configurar:</strong> ela nasce automaticamente dos campos <em>Valor financiado</em>, <em>Prazo</em> e{' '}
                <em>Juros (% a.m.)</em> no card <strong>Compra do Veículo</strong> acima — não precisa configurar separado.
              </p>
            </div>

            <div className="rounded-xl border border-emerald-500/25 bg-emerald-50/50 p-3.5 dark:border-emerald-400/25 dark:bg-emerald-500/[0.06]">
              <p className="text-xs font-bold text-emerald-900 dark:text-emerald-200">
                2. Amortização Extra (sua decisão para quitar antes)
              </p>
              <p className="mt-1.5 text-xs leading-relaxed text-neutral-700 dark:text-slate-300">
                É o dinheiro <strong>adicional</strong> que você decide mandar para o banco além da parcela normal. 100% dele abate
                direto o principal da dívida, reduzindo o saldo devedor e cortando juros dos meses seguintes.
              </p>
              <p className="mt-2 text-[11px] text-emerald-800 dark:text-emerald-300">
                <strong>Como configurar:</strong> escolha a estratégia na barra <em>Amortização extra</em> acima (ou no card{' '}
                <strong>Amortização</strong> nas premissas): <em>Sobra do mês</em>, <em>Caixa (pós-meta)</em>, <em>Valor fixo mensal</em>,{' '}
                <em>A cada 6 meses</em> ou <em>Manual</em>.
              </p>
            </div>
          </div>
        )}

        {/* Faixa de 4 KPIs Executivos */}
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 xl:grid-cols-4">
          <div className="rounded-xl border border-emerald-500/20 bg-emerald-50/40 p-3 dark:border-emerald-400/20 dark:bg-emerald-500/[0.06]">
            <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wide text-emerald-800 dark:text-emerald-300">
              <span>Total de Entradas</span>
              <TrendingUp className="h-3.5 w-3.5" />
            </div>
            <p className="mt-1 text-lg font-bold tabular-nums text-emerald-700 dark:text-emerald-300">
              {formatMoeda(resumo.totalEntradas)}
            </p>
            <p className="mt-0.5 text-[11px] text-neutral-600 dark:text-slate-400">
              Média {formatMoeda(resumo.mediaMensalEntradas)}/mês · {resumo.mesesCount} meses
            </p>
          </div>

          <div className="rounded-xl border border-cyan-500/25 bg-cyan-50/45 p-3 dark:border-cyan-400/25 dark:bg-cyan-500/[0.06]">
            <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wide text-cyan-800 dark:text-cyan-300">
              <span>Total Amortizado</span>
              <Landmark className="h-3.5 w-3.5" />
            </div>
            <p className="mt-1 text-lg font-bold tabular-nums text-cyan-800 dark:text-cyan-200">
              {formatMoeda(resumo.totalAmortTotal)}
            </p>
            {resumo.totalAmortTotal > 0.01 && (
              <div className="mt-1.5 flex h-1.5 w-full overflow-hidden rounded-full bg-neutral-200 dark:bg-slate-800">
                <div className="bg-sky-500" style={{ width: `${pctProgramada}%` }} title={`Programada: ${pctProgramada}%`} />
                <div className="bg-emerald-500" style={{ width: `${pctExtra}%` }} title={`Extra: ${pctExtra}%`} />
              </div>
            )}
            <p className="mt-1 text-[11px] text-neutral-600 dark:text-slate-400">
              <span className="font-medium text-sky-700 dark:text-sky-300">Prog.: {formatMoeda(resumo.totalAmortProgramada)}</span>
              {' · '}
              <span className="font-medium text-emerald-700 dark:text-emerald-300">Extra: {formatMoeda(resumo.totalAmortExtra)}</span>
            </p>
          </div>

          <div className="rounded-xl border border-neutral-200 bg-neutral-50/70 p-3 dark:border-sky-400/15 dark:bg-[#081730]">
            <div className="flex items-center justify-between gap-2 text-[11px] font-semibold uppercase tracking-wide text-neutral-600 dark:text-slate-300">
              <span>Lucro da Operação (sem CDI)</span>
              {rentabilidade?.rentabilidadeAnualCompostaPct !== null && rentabilidade?.rentabilidadeAnualCompostaPct !== undefined && (
                <span className="rounded-full bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-bold tabular-nums text-emerald-700 dark:text-emerald-300">
                  {rentabilidade.rentabilidadeAnualCompostaPct >= 0 ? '+' : ''}
                  {rentabilidade.rentabilidadeAnualCompostaPct.toFixed(1).replace('.', ',')}% a.a.
                </span>
              )}
            </div>
            <p
              className={cn(
                'mt-1 text-lg font-bold tabular-nums',
                resumo.totalLucroOperacionalFrota >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'
              )}
            >
              {formatMoeda(resumo.totalLucroOperacionalFrota)}
            </p>
            <p className="mt-0.5 text-[11px] text-neutral-600 dark:text-slate-400">
              Juros banco:{' '}
              <span className="font-medium text-rose-600 dark:text-rose-400">{formatMoeda(resumo.totalJurosDivida)}</span>
              {' · '}Juros caixa (à parte):{' '}
              <span className="font-medium text-sky-700 dark:text-sky-300">{formatMoeda(resumo.totalJurosCaixaLiquido)}</span>
            </p>
          </div>

          <div className="rounded-xl border border-neutral-200 bg-neutral-50/70 p-3 dark:border-sky-400/15 dark:bg-[#081730]">
            <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wide text-neutral-600 dark:text-slate-300">
              <span>Fim do Período</span>
              <Wallet className="h-3.5 w-3.5" />
            </div>
            <p className="mt-1 text-lg font-bold tabular-nums text-neutral-900 dark:text-white">
              {formatMoeda(resumo.caixaFinal)}
            </p>
            <div className="mt-0.5 flex items-center gap-1.5 text-[11px]">
              {resumo.mesQuitacaoTotal !== null ? (
                <span className="inline-flex items-center gap-1 rounded bg-emerald-500/15 px-1.5 py-0.5 font-semibold text-emerald-700 dark:text-emerald-300">
                  <CheckCircle2 className="h-3 w-3" /> Dívida quitada no Mês {resumo.mesQuitacaoTotal}
                </span>
              ) : (
                <span className="text-neutral-600 dark:text-slate-400">
                  Saldo dívida:{' '}
                  <strong className="text-neutral-800 dark:text-slate-200">{formatMoeda(resumo.saldoDividaFinal)}</strong>
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Filtro rápido por Ano na visão Mês a mês */}
        {visao === 'mes' && anos.length > 1 && (
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="mr-1 text-[11px] font-semibold uppercase tracking-wide text-neutral-500 dark:text-slate-400">
              Filtrar período:
            </span>
            <button
              type="button"
              onClick={() => setAnoFiltro('todos')}
              className={cn(
                'rounded-full px-2.5 py-1 text-xs font-semibold transition',
                anoFiltroEfetivo === 'todos'
                  ? 'bg-brand-600 text-white shadow-sm'
                  : 'border border-neutral-200 bg-white text-neutral-600 hover:bg-neutral-50 dark:border-sky-400/20 dark:bg-[#07152B] dark:text-slate-300 dark:hover:bg-sky-500/10'
              )}
            >
              Todos ({mensal.length}m)
            </button>
            {anos.map((a, idx) => {
              const numAno = idx + 1;
              return (
                <button
                  key={a.rotulo}
                  type="button"
                  onClick={() => setAnoFiltro(numAno)}
                  className={cn(
                    'rounded-full px-2.5 py-1 text-xs font-semibold transition',
                    anoFiltroEfetivo === numAno
                      ? 'bg-brand-600 text-white shadow-sm'
                      : 'border border-neutral-200 bg-white text-neutral-600 hover:bg-neutral-50 dark:border-sky-400/20 dark:bg-[#07152B] dark:text-slate-300 dark:hover:bg-sky-500/10'
                  )}
                >
                  Ano {numAno}
                </button>
              );
            })}
          </div>
        )}

        {/* Tabela com alto contraste, bloco de amortização destacado e rodapé de totais */}
        <div
          className={cn(
            'overflow-x-auto rounded-xl border border-neutral-200 dark:border-sky-400/15',
            visao === 'mes' && 'max-h-[540px] overflow-y-auto'
          )}
        >
          <table className={cn('w-full border-collapse text-xs sm:text-sm', densidade === 'resumo' ? 'min-w-[920px]' : 'min-w-[1260px]')}>
            <thead className="sticky top-0 z-20 bg-white dark:bg-[#091832]">
              <tr className="text-left text-[10px] font-bold uppercase tracking-wider">
                {grupos.map((g, i) => (
                  <th
                    key={`${g.titulo}-${i}`}
                    colSpan={g.span}
                    className={cn(
                      'px-3 py-1.5',
                      i === 0 && 'sticky left-0 z-30 bg-white dark:bg-[#091832]',
                      i > 0 && 'text-right',
                      classeCabecalhoGrupo(g.titulo, g.blocoAmortizacao)
                    )}
                  >
                    {g.titulo}
                  </th>
                ))}
              </tr>
              <tr className="border-b border-neutral-200 text-left text-[11px] font-semibold uppercase tracking-wide text-neutral-500 dark:border-sky-400/20 dark:text-slate-300">
                {colunas.map((col, i) => (
                  <th
                    key={col.key}
                    title={col.dica}
                    className={cn(
                      'whitespace-nowrap px-3 py-2',
                      i === 0 && 'sticky left-0 z-30 bg-white dark:bg-[#091832]',
                      i > 0 && 'text-right',
                      classeColunaBloco(col),
                      col.dica && 'cursor-help underline decoration-dotted decoration-neutral-400 underline-offset-4 dark:decoration-slate-500'
                    )}
                  >
                    {col.label}
                  </th>
                ))}
              </tr>
            </thead>

            <tbody className="divide-y divide-neutral-100 dark:divide-sky-400/10">
              {mostrarLinhaHoje && linhaHoje && (
                <tr className="bg-neutral-50/70 text-neutral-500 dark:bg-white/[0.02] dark:text-slate-400">
                  {colunas.map((col, i) => (
                    <td
                      key={col.key}
                      className={cn(
                        'whitespace-nowrap px-3 py-2 tabular-nums',
                        i === 0 && 'sticky left-0 z-10 bg-neutral-50 dark:bg-[#0B1B36]',
                        i > 0 && 'text-right',
                        classeColunaBloco(col)
                      )}
                    >
                      {renderConteudoCelula(col, linhaHoje)}
                    </td>
                  ))}
                </tr>
              )}

              {linhas.map((l) => (
                <tr
                  key={l.rotulo}
                  className={cn(
                    'transition-colors hover:bg-sky-50/60 dark:hover:bg-sky-400/[0.07]',
                    l.destaque && 'bg-sky-50/50 dark:bg-sky-500/[0.07]'
                  )}
                >
                  {colunas.map((col, i) => (
                    <td
                      key={col.key}
                      className={cn(
                        'whitespace-nowrap px-3 py-2.5 tabular-nums',
                        i === 0 &&
                          cn(
                            'sticky left-0 z-10',
                            l.destaque ? 'bg-sky-50 dark:bg-[#0C2142]' : 'bg-white dark:bg-[#07152B]'
                          ),
                        i > 0 && 'text-right',
                        classeColunaBloco(col),
                        col.key !== 'periodo' && classeCorCelula(col, l, reservaMinima)
                      )}
                    >
                      {renderConteudoCelula(col, l)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>

            {linhaTotal && (
              <tfoot className="sticky bottom-0 z-20 border-t-2 border-neutral-300 bg-neutral-100 font-bold dark:border-sky-400/30 dark:bg-[#0B1E3D]">
                <tr>
                  {colunas.map((col, i) => (
                    <td
                      key={col.key}
                      className={cn(
                        'whitespace-nowrap px-3 py-2.5 tabular-nums',
                        i === 0 && 'sticky left-0 z-30 bg-neutral-100 dark:bg-[#0B1E3D]',
                        i > 0 && 'text-right',
                        classeColunaBloco(col),
                        col.key !== 'periodo' && classeCorCelula(col, linhaTotal, reservaMinima)
                      )}
                    >
                      {renderConteudoCelula(col, linhaTotal, true)}
                    </td>
                  ))}
                </tr>
              </tfoot>
            )}
          </table>
        </div>

        <p className="text-[11px] leading-relaxed text-neutral-500 dark:text-slate-400">
          <strong>Leitura rápida:</strong> <strong>Lucro operação</strong> mostra apenas o resultado real dos carros (sem juros do caixa
          parado); <strong>Juros caixa</strong> entra separado no saldo de <strong>Caixa</strong>. A <strong>Parcela</strong> normal já
          contém Juros + <strong>Amort. prog.</strong>; <strong>Amort. total</strong> = Programada + Extra. Linhas destacadas em azul
          indicam compra ou entrega de veículo; caixa em vermelho com ⚠️ indica que ficou abaixo da reserva de segurança.
        </p>
      </CardContent>
    </Card>
  );
}
