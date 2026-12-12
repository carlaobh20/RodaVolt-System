import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  Archive,
  CalendarClock,
  CheckCircle2,
  Clock,
  FileCheck2,
  FileSignature,
  FileText,
  Plus,
  Search,
  ShieldAlert,
} from 'lucide-react';
import { Badge } from '@/shared/components/ui/badge';
import { buttonVariants } from '@/shared/components/ui/button';
import { Card } from '@/shared/components/ui/card';
import { Input } from '@/shared/components/ui/input';
import { formatDataSimples, formatMoeda } from '@/shared/lib/format';
import { cn } from '@/shared/lib/utils';
import { StatusBadge } from '../components/StatusBadge';
import { ContratosNavBar } from '../components/ContratosNavBar';
import { usePanoramaJuridico } from '../juridico/hooks';
import type { ContratoComRelacoes } from '../types';
import type { AssinaturaResumo, VersaoResumo } from '../juridico/api';

type AbaContratos = 'vigentes' | 'em_aberto' | 'historico' | 'agenda';
type FiltroAgenda = 'todos' | 'urgentes' | 'proximos30';

interface LinhaContratoConsolidada {
  contrato: ContratoComRelacoes;
  versaoAtual: VersaoResumo | undefined;
  totalVersoes: number;
  assMotorista: AssinaturaResumo | undefined;
  assEmpresa: AssinaturaResumo | undefined;
  motoristaAssinou: boolean;
  empresaAssinou: boolean;
  totalmenteAssinado: boolean;
  temAlgumaAssinatura: boolean;
  diasAteFim: number | null;
  proximoPasso: string;
}

interface EventoAgenda {
  id: string;
  contratoId: string;
  tipo: 'vencimento_contrato' | 'assinatura' | 'seguro' | 'reajuste';
  titulo: string;
  detalhe: string;
  dataIso: string;
  diasRestantes: number;
  link: string;
}

const DIA_MS = 24 * 60 * 60 * 1000;

function calcDiasAte(iso: string | null | undefined, hojeMs: number): number | null {
  if (!iso) return null;
  const alvo = new Date(`${iso.slice(0, 10)}T23:59:59`).getTime();
  if (Number.isNaN(alvo)) return null;
  return Math.ceil((alvo - hojeMs) / DIA_MS);
}

function StatusAssinaturaCell({ linha }: { linha: LinhaContratoConsolidada }) {
  if (!linha.versaoAtual) {
    return <Badge variant="secondary">Sem minuta</Badge>;
  }
  if (linha.totalmenteAssinado) {
    return (
      <div className="space-y-0.5">
        <Badge variant="success" className="gap-1">
          <CheckCircle2 className="h-3 w-3" /> Assinado (2/2)
        </Badge>
        {linha.assMotorista?.assinado_em && (
          <p className="text-[11px] text-[#647B99]">Em {formatDataSimples(linha.assMotorista.assinado_em)}</p>
        )}
      </div>
    );
  }
  if (linha.assMotorista?.status === 'recusado') {
    return <Badge variant="destructive">Recusado pelo motorista</Badge>;
  }
  if (linha.motoristaAssinou && !linha.empresaAssinou) {
    return (
      <div className="space-y-0.5">
        <Badge variant="info">Falta RodaVolt (1/2)</Badge>
        <p className="text-[11px] text-[#647B99]">Motorista já assinou</p>
      </div>
    );
  }
  if (!linha.motoristaAssinou && linha.empresaAssinou) {
    return (
      <div className="space-y-0.5">
        <Badge variant="warning">Falta Motorista (1/2)</Badge>
        <p className="text-[11px] text-[#647B99]">RodaVolt já assinou</p>
      </div>
    );
  }
  if (linha.assMotorista?.status === 'enviado' || linha.assMotorista?.status === 'visualizado') {
    return (
      <div className="space-y-0.5">
        <Badge variant="warning">Aguardando motorista</Badge>
        {linha.assMotorista.enviado_em && (
          <p className="text-[11px] text-[#647B99]">Enviado {formatDataSimples(linha.assMotorista.enviado_em)}</p>
        )}
      </div>
    );
  }
  return <Badge variant="outline">Pendente envio</Badge>;
}

export function ContratosListPage() {
  const { panorama, isLoading, isError } = usePanoramaJuridico();
  const [aba, setAba] = useState<AbaContratos>('vigentes');
  const [busca, setBusca] = useState('');
  const [filtroAgenda, setFiltroAgenda] = useState<FiltroAgenda>('todos');

  const { linhas, vigentes, emAberto, historico, agenda, vencimentos30d } = useMemo(() => {
    const hojeMs = Date.now();
    const todasLinhas: LinhaContratoConsolidada[] = panorama.contratos.map((contrato) => {
      const versoes = panorama.versoesPorContrato.get(contrato.id) ?? [];
      const versaoAtual = versoes[0];
      const assinaturas = versaoAtual ? (panorama.assinaturasPorVersao.get(versaoAtual.id) ?? []) : [];
      const assMotorista = assinaturas.find((a) => a.parte === 'motorista');
      const assEmpresa = assinaturas.find((a) => a.parte === 'primecharge');
      const motoristaAssinou = !!assMotorista && ['assinado', 'aceito'].includes(assMotorista.status);
      const empresaAssinou = !!assEmpresa && ['assinado', 'aceito'].includes(assEmpresa.status);
      const totalmenteAssinado =
        (motoristaAssinou && empresaAssinou) ||
        (!!versaoAtual && ['assinada', 'vigente'].includes(versaoAtual.status));
      const temAlgumaAssinatura = motoristaAssinou || empresaAssinou || totalmenteAssinado;
      const diasAteFim = calcDiasAte(contrato.data_fim_prevista, hojeMs);

      let proximoPasso = 'Em dia';
      if (!versaoAtual) proximoPasso = 'Gerar minuta com dados do motorista';
      else if (assMotorista?.status === 'recusado') proximoPasso = 'Revisar recusa do motorista';
      else if (!motoristaAssinou && (!assMotorista || assMotorista.status === 'nao_enviado'))
        proximoPasso = 'Enviar contrato p/ assinatura';
      else if (!motoristaAssinou) proximoPasso = 'Aguardar assinatura do motorista';
      else if (!empresaAssinou) proximoPasso = 'Registrar assinatura RodaVolt';
      else if (contrato.status !== 'ativo' && contrato.status !== 'encerrado' && contrato.status !== 'cancelado')
        proximoPasso = 'Fazer vistoria de entrega para ativar';
      else if (diasAteFim !== null && diasAteFim < 0) proximoPasso = 'Renovar ou encerrar (vencido)';
      else if (diasAteFim !== null && diasAteFim <= 30) proximoPasso = `Renovação em ${diasAteFim}d`;

      return {
        contrato,
        versaoAtual,
        totalVersoes: versoes.length,
        assMotorista,
        assEmpresa,
        motoristaAssinou,
        empresaAssinou,
        totalmenteAssinado,
        temAlgumaAssinatura,
        diasAteFim,
        proximoPasso,
      };
    });

    const termo = busca.trim().toLowerCase();
    const filtradas = termo
      ? todasLinhas.filter((l) => {
          const alvo = `${l.contrato.motorista?.nome_completo ?? ''} ${l.contrato.motorista?.cpf ?? ''} ${l.contrato.veiculo?.placa ?? ''}`.toLowerCase();
          return alvo.includes(termo);
        })
      : todasLinhas;

    const listaVigentes = filtradas.filter((l) => l.contrato.status === 'ativo');
    const listaEmAberto = filtradas.filter(
      (l) =>
        ['rascunho', 'em_analise', 'aprovado', 'assinado', 'renovacao'].includes(l.contrato.status) ||
        (l.contrato.status === 'ativo' && !l.totalmenteAssinado)
    );
    const listaHistorico = filtradas.filter(
      (l) =>
        l.totalmenteAssinado ||
        l.temAlgumaAssinatura ||
        ['encerrado', 'cancelado'].includes(l.contrato.status)
    );

    // Agenda consolidada de vencimentos, assinaturas, reajustes e seguros
    const eventos: EventoAgenda[] = [];
    const contratoPorId = new Map(panorama.contratos.map((c) => [c.id, c]));

    for (const l of todasLinhas) {
      const nome = l.contrato.motorista?.nome_completo ?? 'Motorista';
      const placa = l.contrato.veiculo?.placa ?? 'Sem placa';

      if (l.contrato.status === 'ativo' && l.contrato.data_fim_prevista && l.diasAteFim !== null && l.diasAteFim <= 90) {
        eventos.push({
          id: `venc-${l.contrato.id}`,
          contratoId: l.contrato.id,
          tipo: 'vencimento_contrato',
          titulo:
            l.diasAteFim < 0
              ? `Contrato vencido — ${nome} (${placa})`
              : `Término previsto do contrato — ${nome} (${placa})`,
          detalhe: `Fim em ${formatDataSimples(l.contrato.data_fim_prevista)} · ${formatMoeda(l.contrato.valor_periodico)}/${l.contrato.periodicidade}`,
          dataIso: l.contrato.data_fim_prevista,
          diasRestantes: l.diasAteFim,
          link: `/contratos/${l.contrato.id}`,
        });
      }

      if (l.contrato.status === 'ativo' && l.contrato.data_reajuste) {
        const diasReajuste = calcDiasAte(l.contrato.data_reajuste, hojeMs);
        if (diasReajuste !== null && diasReajuste <= 90) {
          eventos.push({
            id: `reaj-${l.contrato.id}`,
            contratoId: l.contrato.id,
            tipo: 'reajuste',
            titulo: `Reajuste contratual — ${nome} (${placa})`,
            detalhe: `Data programada: ${formatDataSimples(l.contrato.data_reajuste)}${l.contrato.indice_reajuste ? ` · Índice ${l.contrato.indice_reajuste}` : ''}`,
            dataIso: l.contrato.data_reajuste,
            diasRestantes: diasReajuste,
            link: `/contratos/${l.contrato.id}`,
          });
        }
      }

      if (!l.totalmenteAssinado && !['encerrado', 'cancelado'].includes(l.contrato.status)) {
        const dataRef = l.assMotorista?.expira_em ?? l.contrato.data_inicio;
        const diasAss = l.assMotorista?.expira_em ? calcDiasAte(l.assMotorista.expira_em, hojeMs) ?? 0 : 0;
        eventos.push({
          id: `ass-${l.contrato.id}`,
          contratoId: l.contrato.id,
          tipo: 'assinatura',
          titulo: `Assinatura pendente — ${nome} (${placa})`,
          detalhe: l.proximoPasso,
          dataIso: dataRef,
          diasRestantes: diasAss,
          link: `/juridico/contratos/${l.contrato.id}`,
        });
      }
    }

    for (const s of panorama.seguros) {
      if (!s.vigencia_fim) continue;
      const diasSeg = calcDiasAte(s.vigencia_fim, hojeMs);
      if (diasSeg === null || diasSeg > 60) continue;
      const c = contratoPorId.get(s.contrato_id);
      const nome = c?.motorista?.nome_completo ?? 'Contrato';
      const placa = c?.veiculo?.placa ?? '—';
      eventos.push({
        id: `seg-${s.contrato_id}-${s.apolice ?? 'sem'}`,
        contratoId: s.contrato_id,
        tipo: 'seguro',
        titulo: `Vigência de seguro — ${nome} (${placa})`,
        detalhe: `Apólice ${s.apolice ?? 'não informada'} vence em ${formatDataSimples(s.vigencia_fim)}`,
        dataIso: s.vigencia_fim,
        diasRestantes: diasSeg,
        link: `/juridico/contratos/${s.contrato_id}`,
      });
    }

    eventos.sort((a, b) => a.diasRestantes - b.diasRestantes);
    const totalVencimentos30 = eventos.filter((e) => e.diasRestantes <= 30).length;

    return {
      linhas: todasLinhas,
      vigentes: listaVigentes,
      emAberto: listaEmAberto,
      historico: listaHistorico,
      agenda: eventos,
      vencimentos30d: totalVencimentos30,
    };
  }, [panorama, busca]);

  const agendaFiltrada = useMemo(() => {
    if (filtroAgenda === 'urgentes') return agenda.filter((e) => e.diasRestantes <= 7);
    if (filtroAgenda === 'proximos30') return agenda.filter((e) => e.diasRestantes <= 30);
    return agenda;
  }, [agenda, filtroAgenda]);

  const linhasTabelaAtual =
    aba === 'vigentes' ? vigentes : aba === 'em_aberto' ? emAberto : historico;

  return (
    <div className="mx-auto max-w-7xl space-y-6 p-4 sm:p-6 lg:p-8">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#0F1D33]">Contratos e Jurídico</h1>
          <p className="mt-1 text-sm text-[#5B7290]">
            Controle de contratos vigentes, em aberto, assinaturas (Motorista + RodaVolt), histórico assinado e agenda
            de vencimentos.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link to="/juridico/sala-do-advogado" className={buttonVariants({ variant: 'outline', size: 'sm' })}>
            <FileCheck2 className="h-4 w-4" />
            Playbook de Documentos
          </Link>
          <Link to="/contratos/novo" className={buttonVariants({})}>
            <Plus className="h-4 w-4" />
            Novo contrato
          </Link>
        </div>
      </div>

      <ContratosNavBar />

      {/* 4 KPIs Executivos */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <button type="button" onClick={() => setAba('vigentes')} className="text-left">
          <Card className={cn('p-4 transition-all', aba === 'vigentes' && 'border-brand-500 ring-1 ring-brand-500/25')}>
            <div className="flex items-center justify-between text-xs font-medium text-[#5B7290]">
              <span>Contratos vigentes</span>
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
            </div>
            <p className="mt-2 text-2xl font-bold text-[#0F1D33] tabular-nums">
              {linhas.filter((l) => l.contrato.status === 'ativo').length}
            </p>
            <p className="mt-0.5 text-[11px] text-[#647B99]">Locações rodando ativas agora</p>
          </Card>
        </button>

        <button type="button" onClick={() => setAba('em_aberto')} className="text-left">
          <Card className={cn('p-4 transition-all', aba === 'em_aberto' && 'border-brand-500 ring-1 ring-brand-500/25')}>
            <div className="flex items-center justify-between text-xs font-medium text-[#5B7290]">
              <span>Em aberto / Assinaturas</span>
              <FileSignature className="h-4 w-4 text-amber-500" />
            </div>
            <p className="mt-2 text-2xl font-bold text-[#0F1D33] tabular-nums">{emAberto.length}</p>
            <p className="mt-0.5 text-[11px] text-[#647B99]">Pendentes de minuta, assinatura ou entrega</p>
          </Card>
        </button>

        <button type="button" onClick={() => setAba('historico')} className="text-left">
          <Card className={cn('p-4 transition-all', aba === 'historico' && 'border-brand-500 ring-1 ring-brand-500/25')}>
            <div className="flex items-center justify-between text-xs font-medium text-[#5B7290]">
              <span>Histórico & Assinados</span>
              <Archive className="h-4 w-4 text-brand-600" />
            </div>
            <p className="mt-2 text-2xl font-bold text-[#0F1D33] tabular-nums">{historico.length}</p>
            <p className="mt-0.5 text-[11px] text-[#647B99]">Arquivo com trilha de assinaturas e versões</p>
          </Card>
        </button>

        <button type="button" onClick={() => setAba('agenda')} className="text-left">
          <Card className={cn('p-4 transition-all', aba === 'agenda' && 'border-brand-500 ring-1 ring-brand-500/25')}>
            <div className="flex items-center justify-between text-xs font-medium text-[#5B7290]">
              <span>Agenda & Vencimentos (30d)</span>
              <CalendarClock className="h-4 w-4 text-sky-500" />
            </div>
            <p className="mt-2 text-2xl font-bold text-[#0F1D33] tabular-nums">{vencimentos30d}</p>
            <p className="mt-0.5 text-[11px] text-[#647B99]">Prazos, renovações, reajustes e seguros</p>
          </Card>
        </button>
      </div>

      {/* Barra de Abas + Busca */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div
          role="tablist"
          aria-label="Visões de contratos"
          className="inline-flex flex-wrap rounded-xl border border-[#D4E6FF] bg-white p-1 shadow-xs"
        >
          {(
            [
              { id: 'vigentes', label: `Vigentes (${vigentes.length})` },
              { id: 'em_aberto', label: `Em Aberto (${emAberto.length})` },
              { id: 'historico', label: `Histórico Assinados (${historico.length})` },
              { id: 'agenda', label: `Agenda (${agenda.length})` },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={aba === item.id}
              onClick={() => setAba(item.id)}
              className={cn(
                'rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors',
                aba === item.id
                  ? 'bg-brand-600 text-white shadow-xs'
                  : 'text-[#526987] hover:bg-[#F3F8FF] hover:text-[#0F1D33]'
              )}
            >
              {item.label}
            </button>
          ))}
        </div>

        {aba !== 'agenda' ? (
          <div className="relative w-full sm:max-w-xs">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#647B99]" />
            <Input
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              placeholder="Buscar placa, motorista ou CPF…"
              className="pl-9"
            />
          </div>
        ) : (
          <div className="inline-flex items-center gap-1.5">
            {(
              [
                ['todos', 'Todos os prazos'],
                ['urgentes', 'Urgentes (≤7d / vencidos)'],
                ['proximos30', 'Próximos 30 dias'],
              ] as const
            ).map(([valor, label]) => (
              <button
                key={valor}
                type="button"
                onClick={() => setFiltroAgenda(valor)}
                className={cn(
                  'rounded-full border px-3 py-1 text-xs font-semibold transition-colors',
                  filtroAgenda === valor
                    ? 'border-brand-500 bg-brand-600 text-white'
                    : 'border-[#DCEBFF] bg-white text-[#526987] hover:border-brand-400'
                )}
              >
                {label}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Conteúdo da Aba */}
      {aba === 'agenda' ? (
        <Card className="p-5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-[#0F1D33]">Agenda de Vencimentos & Pendências Contratuais</h2>
              <p className="mt-0.5 text-xs text-[#5B7290]">
                Acompanhe términos de contrato, assinaturas pendentes, reajustes e apólices de seguro por ordem de
                urgência.
              </p>
            </div>
            <Badge variant="info">{agendaFiltrada.length} compromisso(s)</Badge>
          </div>

          {isLoading ? (
            <p className="py-8 text-center text-sm text-[#5B7290]">Carregando agenda…</p>
          ) : agendaFiltrada.length === 0 ? (
            <div className="mt-4 rounded-xl border border-[#E4EEFF] bg-[#F8FBFF] px-6 py-10 text-center">
              <CalendarClock className="mx-auto h-8 w-8 text-brand-600" />
              <p className="mt-2 text-sm font-semibold text-[#0F1D33]">Agenda limpa por enquanto</p>
              <p className="mt-1 text-xs text-[#5B7290]">
                Assim que houver contratos com data de vencimento, reajuste, seguro ou assinatura em andamento, todos os
                prazos aparecerão organizados aqui automaticamente.
              </p>
            </div>
          ) : (
            <div className="mt-4 space-y-2.5">
              {agendaFiltrada.map((ev) => {
                const vencido = ev.diasRestantes < 0;
                const urgente = ev.diasRestantes >= 0 && ev.diasRestantes <= 7;
                const Icon =
                  ev.tipo === 'seguro'
                    ? ShieldAlert
                    : ev.tipo === 'assinatura'
                      ? FileSignature
                      : vencido
                        ? AlertTriangle
                        : Clock;
                return (
                  <Link
                    key={ev.id}
                    to={ev.link}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E2EEFF] bg-[#F8FBFF] px-4 py-3.5 transition-colors hover:border-brand-400"
                  >
                    <div className="flex min-w-0 items-start gap-3">
                      <span
                        className={cn(
                          'mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg',
                          vencido
                            ? 'bg-red-50 text-red-600'
                            : urgente
                              ? 'bg-amber-50 text-amber-600'
                              : 'bg-[#EAF3FF] text-brand-600'
                        )}
                      >
                        <Icon className="h-4 w-4" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-[#0F1D33]">{ev.titulo}</p>
                        <p className="mt-0.5 text-xs text-[#5B7290]">{ev.detalhe}</p>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      <Badge variant={vencido ? 'destructive' : urgente ? 'warning' : 'info'}>
                        {ev.tipo === 'assinatura' && ev.diasRestantes === 0
                          ? 'Ação pendente'
                          : vencido
                            ? `Vencido há ${Math.abs(ev.diasRestantes)}d`
                            : ev.diasRestantes === 0
                              ? 'Hoje'
                              : `Em ${ev.diasRestantes} dia(s)`}
                      </Badge>
                      <span className="text-xs font-semibold text-brand-600">Abrir →</span>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </Card>
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#E4EEFF] bg-[#F5F9FF] text-xs font-semibold text-[#4A6282]">
                <tr>
                  <th className="px-4 py-3">Veículo / Motorista</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Assinatura</th>
                  <th className="px-4 py-3">Vigência</th>
                  <th className="px-4 py-3">Valor</th>
                  <th className="px-4 py-3">Próximo passo / Versão</th>
                  <th className="px-4 py-3 text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEF4FF]">
                {isLoading && (
                  <tr>
                    <td colSpan={7} className="px-4 py-8 text-center text-[#5B7290]">
                      Carregando contratos…
                    </td>
                  </tr>
                )}
                {isError && (
                  <tr>
                    <td colSpan={7} className="px-4 py-8 text-center text-red-600">
                      Erro ao carregar contratos.
                    </td>
                  </tr>
                )}
                {!isLoading && !isError && linhasTabelaAtual.length === 0 && (
                  <tr>
                    <td colSpan={7} className="px-6 py-10 text-center">
                      <FileText className="mx-auto h-8 w-8 text-brand-600" />
                      <p className="mt-2 text-sm font-semibold text-[#0F1D33]">
                        {aba === 'vigentes'
                          ? 'Nenhum contrato vigente no momento'
                          : aba === 'em_aberto'
                            ? 'Nenhum contrato em aberto ou aguardando assinatura'
                            : 'Nenhum contrato assinado ou encerrado no histórico ainda'}
                      </p>
                      <p className="mt-1 text-xs text-[#5B7290]">
                        Ao criar um novo contrato, o sistema puxa os dados do motorista e do carro automaticamente para
                        gerar a minuta oficial RodaVolt.
                      </p>
                      <Link to="/contratos/novo" className={buttonVariants({ size: 'sm', className: 'mt-4' })}>
                        <Plus className="h-3.5 w-3.5" />
                        Criar novo contrato
                      </Link>
                    </td>
                  </tr>
                )}
                {linhasTabelaAtual.map((linha) => {
                  const { contrato, versaoAtual, diasAteFim } = linha;
                  return (
                    <tr key={contrato.id} className="transition-colors hover:bg-[#F7FAFF]">
                      <td className="px-4 py-3">
                        <Link
                          to={`/contratos/${contrato.id}`}
                          className="font-bold text-brand-700 hover:underline"
                        >
                          {contrato.veiculo?.placa ?? 'Sem placa'}
                        </Link>
                        <p className="text-xs font-medium text-[#0F1D33]">
                          {contrato.motorista?.nome_completo ?? '—'}
                        </p>
                        {contrato.motorista?.cpf && (
                          <p className="text-[11px] text-[#647B99]">CPF {contrato.motorista.cpf}</p>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge status={contrato.status} />
                      </td>
                      <td className="px-4 py-3">
                        <StatusAssinaturaCell linha={linha} />
                      </td>
                      <td className="px-4 py-3 text-xs text-[#4B617E]">
                        <p>Início: {formatDataSimples(contrato.data_inicio)}</p>
                        <p className="mt-0.5">
                          Fim:{' '}
                          {contrato.data_fim_prevista ? (
                            <span
                              className={cn(
                                'font-semibold',
                                diasAteFim !== null && diasAteFim < 0
                                  ? 'text-red-600'
                                  : diasAteFim !== null && diasAteFim <= 30
                                    ? 'text-amber-600'
                                    : 'text-[#0F1D33]'
                              )}
                            >
                              {formatDataSimples(contrato.data_fim_prevista)}
                              {diasAteFim !== null &&
                                contrato.status === 'ativo' &&
                                (diasAteFim < 0 ? ` (vencido)` : diasAteFim <= 30 ? ` (${diasAteFim}d)` : '')}
                            </span>
                          ) : (
                            'Indeterminado'
                          )}
                        </p>
                      </td>
                      <td className="px-4 py-3 font-semibold text-[#0F1D33] tabular-nums">
                        {formatMoeda(contrato.valor_periodico)}
                        <span className="block text-[11px] font-normal text-[#647B99]">/{contrato.periodicidade}</span>
                      </td>
                      <td className="px-4 py-3 text-xs">
                        <p className="font-medium text-[#0F1D33]">{linha.proximoPasso}</p>
                        {versaoAtual && (
                          <p className="mt-0.5 text-[11px] text-[#647B99]">
                            Minuta {versaoAtual.rotulo ?? `v${versaoAtual.numero}`}
                            {linha.totalVersoes > 1 ? ` · ${linha.totalVersoes} versões` : ''}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <Link
                            to={`/juridico/contratos/${contrato.id}`}
                            className={buttonVariants({ variant: 'outline', size: 'sm' })}
                          >
                            <FileSignature className="h-3.5 w-3.5" />
                            Documento
                          </Link>
                          <Link
                            to={`/contratos/${contrato.id}`}
                            className={buttonVariants({ variant: 'ghost', size: 'sm' })}
                          >
                            Gerenciar
                          </Link>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
}
