import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Car,
  CheckCircle2,
  ChevronDown,
  Circle,
  Compass,
  FileSignature,
  Headset,
  Landmark,
  Plus,
  ShieldCheck,
  Siren,
  Users,
  Wallet,
} from 'lucide-react';
import { Button, buttonVariants } from '@/shared/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/components/ui/card';
import { KpiCard } from '@/shared/components/ui/kpi-card';
import { cn } from '@/shared/lib/utils';
import { extrairMensagemTecnicaDeErro } from '@/shared/lib/errors';
import { formatMoeda } from '@/shared/lib/format';
import { useCurrentUsuario } from '@/shared/hooks/useCurrentUsuario';
import { useEmpresaHealth } from '@/features/dashboard/hooks/useEmpresaHealth';
import { useContasBancarias } from '@/features/financeiro/hooks/useContasBancarias';
import {
  useChamadosAbertos,
  useDocumentosAguardando,
  useVistoriasAguardando,
} from '@/features/atendimento/hooks/useAtendimento';
import { useCommandCenter } from '../hooks/useCommandCenter';
import { useFilasDeTrabalho, type FilaDeTrabalho } from '../hooks/useFilasDeTrabalho';
import { FilasDeTrabalhoWidget } from '../widgets/FilasDeTrabalhoWidget';
import { PrioridadesDoDiaWidget } from '../widgets/PrioridadesDoDiaWidget';
import { AlertasWidget } from '../widgets/AlertasWidget';
import { OportunidadesWidget } from '../widgets/OportunidadesWidget';
import { RiscosWidget } from '../widgets/RiscosWidget';
import { ProximasAcoesWidget } from '../widgets/ProximasAcoesWidget';
import { InsightsWidget } from '../widgets/InsightsWidget';
import { ResumoFrotaWidget } from '../widgets/ResumoFrotaWidget';
import { VeiculosListWidget } from '../widgets/VeiculosListWidget';
import { AcoesOperacionaisWidget } from '../widgets/AcoesOperacionaisWidget';

function InicioSkeleton() {
  return (
    <div className="mx-auto max-w-7xl space-y-6 p-4 sm:p-6 lg:p-8">
      <div className="h-14 w-72 cockpit-shimmer rounded-2xl" />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-28 cockpit-shimmer rounded-2xl" />
        ))}
      </div>
      <div className="h-56 cockpit-shimmer rounded-2xl" />
    </div>
  );
}

export function CentroDeOperacoesPage() {
  const [mostrarPainelCompleto, setMostrarPainelCompleto] = useState(false);
  const { data: usuario } = useCurrentUsuario();
  const health = useEmpresaHealth();
  const { data: contas } = useContasBancarias();
  const resultado = useCommandCenter();
  const filasResultado = useFilasDeTrabalho();
  const vistoriasApp = useVistoriasAguardando();
  const docsApp = useDocumentosAguardando();
  const chamadosApp = useChamadosAbertos();

  if (resultado.isLoading || filasResultado.isLoading || health.isLoading) {
    return <InicioSkeleton />;
  }

  if (filasResultado.isError || resultado.isError) {
    const erro = filasResultado.isError ? filasResultado.error : resultado.isError ? resultado.error : null;
    return (
      <div className="mx-auto max-w-7xl p-4 sm:p-6 lg:p-8">
        <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          Não foi possível carregar o painel inicial.
          <br />
          Detalhe técnico: {extrairMensagemTecnicaDeErro(erro)}
        </div>
      </div>
    );
  }

  const { alertas, insights, acoes, oportunidades, riscos, resumoFrota, prioridadesDoDia } = resultado;

  const prioridadeAlertas: FilaDeTrabalho['prioridade'] =
    alertas.length === 0 ? null : alertas.some((a) => a.severidade === 'critico') ? 'critica' : 'media';

  const filas = filasResultado.filas.map((fila) =>
    fila.chave === 'alertas' ? { ...fila, quantidade: alertas.length, prioridade: prioridadeAlertas } : fila
  );

  const filasAtivas = filas.filter((f) => f.quantidade > 0);
  const totalPendencias = filasAtivas.reduce((acc, f) => acc + f.quantidade, 0);

  const primeiroNome = (usuario?.nome_completo || 'Gestor').trim().split(/\s+/)[0];
  const isOwner = usuario?.role === 'owner' || usuario?.role === 'super_admin';
  const saldoConfirmado = health.financeiro.receitaConfirmada - health.financeiro.despesaConfirmada;

  const passosIniciais = [
    {
      titulo: 'Cadastre seu primeiro carro',
      detalhe: 'Adicione o GAC AION UT ou Leapmotor B03X com placa, valor e documentação.',
      concluido: health.frota.total > 0,
      to: '/veiculos/novo',
      cta: 'Cadastrar veículo',
    },
    {
      titulo: 'Cadastre o motorista',
      detalhe: 'Registre dados pessoais, CNH e libere o acesso ao App do Motorista.',
      concluido: health.motoristas.total > 0,
      to: '/motoristas/novo',
      cta: 'Cadastrar motorista',
    },
    {
      titulo: 'Crie o contrato e a minuta jurídica',
      detalhe: 'Defina o valor semanal, vincule carro + motorista e gere o documento.',
      concluido: health.contratos.total > 0,
      to: '/contratos/novo',
      cta: 'Novo contrato',
    },
    {
      titulo: 'Configure conta bancária e custos',
      detalhe: 'Cadastre sua conta principal e acompanhe custo fixo, estimado e caixa.',
      concluido: (contas?.length ?? 0) > 0,
      to: '/financeiro',
      cta: 'Abrir Financeiro',
    },
  ];

  const passosConcluidos = passosIniciais.filter((p) => p.concluido).length;
  const mostrarGuiaInicial = passosConcluidos < passosIniciais.length;

  return (
    <div className="mx-auto max-w-7xl space-y-6 p-4 sm:p-6 lg:p-8">
      {/* Cabeçalho calmo e direto */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#0F1D33]">Olá, {primeiroNome}</h1>
          <p className="mt-1 text-sm text-[#5B7290]">
            {health.frota.total === 0
              ? 'Tudo pronto para começar sua operação com calma. Siga os 4 passos abaixo para alugar o primeiro carro.'
              : 'Visão simples e organizada da sua frota, contratos, financeiro e prioridades do dia.'}
          </p>
        </div>

        <Link
          to={health.frota.total === 0 ? '/veiculos/novo' : '/contratos/novo'}
          className={buttonVariants({})}
        >
          <Plus className="h-4 w-4" />
          {health.frota.total === 0 ? 'Cadastrar primeiro carro' : 'Novo contrato'}
        </Link>
      </div>

      {/* 4 Indicadores Essenciais */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          icon={Car}
          label="Frota cadastrada"
          value={String(health.frota.total)}
          hint={health.frota.total === 0 ? 'Adicione seu 1º elétrico' : `${health.frota.criticos} em atenção`}
          to="/veiculos"
        />
        <KpiCard
          icon={FileSignature}
          label="Contratos ativos"
          value={String(health.contratos.ativos)}
          hint={`${health.motoristas.total} motorista(s) cadastrado(s)`}
          to="/contratos"
        />
        <KpiCard
          icon={Wallet}
          label="Resultado confirmado"
          value={formatMoeda(saldoConfirmado)}
          hint={`Receita ${formatMoeda(health.financeiro.receitaConfirmada)} · Despesa ${formatMoeda(health.financeiro.despesaConfirmada)}`}
          to="/financeiro"
        />
        <KpiCard
          icon={ShieldCheck}
          label="Pendências agora"
          value={String(totalPendencias)}
          hint={totalPendencias === 0 ? 'Nenhuma pendência em aberto' : `${filasAtivas.length} fila(s) com itens`}
          to="/operacoes/acoes"
        />
      </div>

      {/* Canal ao Vivo · App do Motorista (SOS, Vistorias 360º, Documentos e Chamados) */}
      {(() => {
        const qtdVistorias = vistoriasApp.data?.length ?? 0;
        const qtdDocs = docsApp.data?.length ?? 0;
        const qtdChamados = chamadosApp.data?.length ?? 0;
        const qtdSos = (chamadosApp.data ?? []).filter(
          (c) => c.prioridade?.toLowerCase() === 'critica' || c.assunto.toUpperCase().includes('[SOS]'),
        ).length;
        const totalApp = qtdVistorias + qtdDocs + qtdChamados;
        if (totalApp === 0) return null;

        return (
          <div
            className={cn(
              'flex flex-wrap items-center justify-between gap-4 rounded-2xl border p-4 shadow-xs',
              qtdSos > 0
                ? 'border-red-400/60 bg-gradient-to-r from-[#4B0B17] via-[#6D1122] to-[#3B0813] text-white'
                : 'rv-card-surface border-[#CFE3FF] bg-white',
            )}
          >
            <div className="flex items-center gap-3">
              <span
                className={cn(
                  'inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl',
                  qtdSos > 0 ? 'bg-red-500/30 text-red-100' : 'bg-[#EAF3FF] text-brand-600',
                )}
              >
                {qtdSos > 0 ? <Siren className="h-5 w-5 animate-pulse" aria-hidden /> : <Headset className="h-5 w-5" aria-hidden />}
              </span>
              <div>
                <p className={cn('text-sm font-bold', qtdSos > 0 ? 'text-white' : 'text-[#0F1D33]')}>
                  {qtdSos > 0
                    ? `Alerta SOS ativo (${qtdSos}) enviado pelo App do Motorista`
                    : `Canal ao Vivo · App do Motorista (${totalApp} item(ns) aguardando)`}
                </p>
                <p className={cn('text-xs', qtdSos > 0 ? 'text-red-100/90' : 'text-[#5B7290]')}>
                  {qtdVistorias} vistoria(s) 360º · {qtdDocs} documento(s) · {qtdChamados} chamado(s) aberto(s)
                </p>
              </div>
            </div>
            <Link
              to={qtdSos > 0 ? '/atendimento?aba=chamados' : qtdVistorias > 0 ? '/atendimento?aba=vistorias' : '/atendimento'}
              className={cn(
                buttonVariants({ variant: qtdSos > 0 ? 'outline' : 'default', size: 'sm' }),
                qtdSos > 0 && 'border-white/30 bg-white/15 text-white hover:bg-white/25',
              )}
            >
              Abrir Atendimento <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
            </Link>
          </div>
        );
      })()}

      {/* Guia passo a passo para começar com o 1º carro */}
      {mostrarGuiaInicial && (
        <Card className="overflow-hidden border-[#CFE3FF] bg-gradient-to-br from-white via-white to-[#EEF5FF]">
          <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3 border-b border-[#E5F0FF]">
            <div>
              <CardTitle className="text-base text-[#0F1D33]">Primeiros passos para começar a alugar</CardTitle>
              <p className="mt-0.5 text-xs text-[#5B7290]">
                {passosConcluidos} de {passosIniciais.length} etapas concluídas para deixar a RodaVolt rodando.
              </p>
            </div>
            <div className="flex items-center gap-2.5">
              <div className="h-2 w-28 overflow-hidden rounded-full bg-[#DCEBFF]">
                <div
                  className="h-full rounded-full bg-brand-600 transition-[width] duration-300"
                  style={{ width: `${Math.round((passosConcluidos / passosIniciais.length) * 100)}%` }}
                />
              </div>
              <span className="tabular-nums text-xs font-semibold text-brand-700">
                {Math.round((passosConcluidos / passosIniciais.length) * 100)}%
              </span>
            </div>
          </CardHeader>
          <CardContent className="pt-5">
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {passosIniciais.map((passo, index) => (
                <Link
                  key={passo.titulo}
                  to={passo.to}
                  className={cn(
                    'group flex items-start gap-3.5 rounded-2xl border p-4 transition-[border-color,background-color,box-shadow] duration-200',
                    passo.concluido
                      ? 'border-emerald-200/80 bg-emerald-50/40'
                      : 'border-[#DCEBFF] bg-white hover:border-brand-400 hover:bg-[#F8FBFF] hover:shadow-[0_4px_14px_rgba(35,137,255,0.08)]'
                  )}
                >
                  <span className="mt-0.5 shrink-0">
                    {passo.concluido ? (
                      <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                    ) : (
                      <span className="flex h-5 w-5 items-center justify-center rounded-full border border-[#B8D5FF] bg-[#EDF5FF] text-[11px] font-bold text-brand-700">
                        {index + 1}
                      </span>
                    )}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p
                      className={cn(
                        'text-sm font-semibold',
                        passo.concluido ? 'text-emerald-800 line-through' : 'text-[#0F1D33]'
                      )}
                    >
                      {passo.titulo}
                    </p>
                    <p className="mt-0.5 text-xs leading-relaxed text-[#5B7290]">{passo.detalhe}</p>
                    {!passo.concluido && (
                      <span className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-brand-600 group-hover:text-brand-700">
                        {passo.cta}
                        <ArrowRight className="h-3.5 w-3.5" />
                      </span>
                    )}
                  </div>
                </Link>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* O que precisa da sua atenção agora */}
      <Card>
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3 border-b border-[#EDF4FF]">
          <div>
            <CardTitle className="text-base">Atenção do dia</CardTitle>
            <p className="mt-0.5 text-xs text-[#5B7290]">
              Exibimos apenas o que realmente precisa da sua ação agora — sem poluir sua tela com filas vazias.
            </p>
          </div>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => setMostrarPainelCompleto((prev) => !prev)}
          >
            {mostrarPainelCompleto ? 'Ocultar painel completo' : 'Ver todas as 12 filas'}
            <ChevronDown className={cn('h-3.5 w-3.5 transition-transform', mostrarPainelCompleto && 'rotate-180')} />
          </Button>
        </CardHeader>
        <CardContent className="pt-5">
          {filasAtivas.length > 0 ? (
            <div className="space-y-4">
              <FilasDeTrabalhoWidget filas={filasAtivas} />
              {prioridadesDoDia.length > 0 && <PrioridadesDoDiaWidget itens={prioridadesDoDia} />}
            </div>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#DCEBFF] bg-[#F7FAFF] px-5 py-4">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#E6F1FF] text-brand-600">
                  <ShieldCheck className="h-5 w-5" />
                </span>
                <div>
                  <p className="text-sm font-semibold text-[#0F1D33]">Operação tranquila e em dia</p>
                  <p className="text-xs text-[#5B7290]">
                    Nenhuma cobrança atrasada, documento vencido, multa ou manutenção pendente no momento.
                  </p>
                </div>
              </div>
              <Link to="/operacoes/acoes" className="text-xs font-semibold text-brand-600 hover:underline">
                Abrir fila de ações →
              </Link>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Atalhos diretos para os 4 pilares da gestão */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Link
          to="/veiculos"
          className="group rounded-2xl border border-[#DFECFF] bg-white p-5 shadow-[0_1px_2px_rgba(23,91,176,0.04)] transition-[border-color,transform,box-shadow] duration-200 hover:-translate-y-0.5 hover:border-[#9EC6FF] hover:shadow-[0_6px_18px_rgba(35,137,255,0.09)]"
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EAF3FF] text-brand-600">
            <Car className="h-5 w-5" />
          </span>
          <h2 className="mt-3 text-sm font-semibold text-[#0F1D33]">Frota elétrica</h2>
          <p className="mt-1 text-xs text-[#5B7290]">Cadastro, status, manutenções, multas e mapa dos carros.</p>
          <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-brand-600">
            Gerenciar frota <ArrowRight className="h-3.5 w-3.5" />
          </span>
        </Link>

        <Link
          to="/contratos"
          className="group rounded-2xl border border-[#DFECFF] bg-white p-5 shadow-[0_1px_2px_rgba(23,91,176,0.04)] transition-[border-color,transform,box-shadow] duration-200 hover:-translate-y-0.5 hover:border-[#9EC6FF] hover:shadow-[0_6px_18px_rgba(35,137,255,0.09)]"
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EAF3FF] text-brand-600">
            <FileSignature className="h-5 w-5" />
          </span>
          <h2 className="mt-3 text-sm font-semibold text-[#0F1D33]">Contratos e Jurídico</h2>
          <p className="mt-1 text-xs text-[#5B7290]">Locações, minutas, assinaturas, templates e Sala do Advogado.</p>
          <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-brand-600">
            Abrir contratos <ArrowRight className="h-3.5 w-3.5" />
          </span>
        </Link>

        <Link
          to="/financeiro"
          className="group rounded-2xl border border-[#DFECFF] bg-white p-5 shadow-[0_1px_2px_rgba(23,91,176,0.04)] transition-[border-color,transform,box-shadow] duration-200 hover:-translate-y-0.5 hover:border-[#9EC6FF] hover:shadow-[0_6px_18px_rgba(35,137,255,0.09)]"
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EAF3FF] text-brand-600">
            <Landmark className="h-5 w-5" />
          </span>
          <h2 className="mt-3 text-sm font-semibold text-[#0F1D33]">Financeiro e Custos</h2>
          <p className="mt-1 text-xs text-[#5B7290]">Caixa real, gastos, custo fixo, custo estimado e contas bancárias.</p>
          <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-brand-600">
            Ver financeiro <ArrowRight className="h-3.5 w-3.5" />
          </span>
        </Link>

        {isOwner ? (
          <Link
            to="/estrategia"
            className="group rounded-2xl border border-[#DFECFF] bg-white p-5 shadow-[0_1px_2px_rgba(23,91,176,0.04)] transition-[border-color,transform,box-shadow] duration-200 hover:-translate-y-0.5 hover:border-[#9EC6FF] hover:shadow-[0_6px_18px_rgba(35,137,255,0.09)]"
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EAF3FF] text-brand-600">
              <Compass className="h-5 w-5" />
            </span>
            <h2 className="mt-3 text-sm font-semibold text-[#0F1D33]">Estratégia e Simulações</h2>
            <p className="mt-1 text-xs text-[#5B7290]">Simule compra, fluxo de caixa, amortização e crescimento da frota.</p>
            <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-brand-600">
              Abrir simulador <ArrowRight className="h-3.5 w-3.5" />
            </span>
          </Link>
        ) : (
          <Link
            to="/motoristas"
            className="group rounded-2xl border border-[#DFECFF] bg-white p-5 shadow-[0_1px_2px_rgba(23,91,176,0.04)] transition-[border-color,transform,box-shadow] duration-200 hover:-translate-y-0.5 hover:border-[#9EC6FF] hover:shadow-[0_6px_18px_rgba(35,137,255,0.09)]"
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EAF3FF] text-brand-600">
              <Users className="h-5 w-5" />
            </span>
            <h2 className="mt-3 text-sm font-semibold text-[#0F1D33]">Motoristas</h2>
            <p className="mt-1 text-xs text-[#5B7290]">Cadastro, triagem RodaScore, documentos e funil CRM.</p>
            <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-brand-600">
              Ver motoristas <ArrowRight className="h-3.5 w-3.5" />
            </span>
          </Link>
        )}
      </div>

      {/* Painel completo sob demanda (todas as 12 filas + motores de inteligência) */}
      {mostrarPainelCompleto && (
        <div className="space-y-6 pt-2">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#5B7290]">
            <Circle className="h-2.5 w-2.5 fill-brand-500 text-brand-500" />
            Painel completo de monitoramento operacional
          </div>

          <FilasDeTrabalhoWidget filas={filas} />

          <PrioridadesDoDiaWidget itens={prioridadesDoDia} />

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <AcoesOperacionaisWidget />
            <div id="alertas-secao">
              <AlertasWidget alertas={alertas} />
            </div>
            <OportunidadesWidget oportunidades={oportunidades} />
            <RiscosWidget riscos={riscos} />
            <ProximasAcoesWidget acoes={acoes} />
            <InsightsWidget insights={insights} />
            <ResumoFrotaWidget resumo={resumoFrota} />
            <VeiculosListWidget tom="critico" itens={resumoFrota.veiculosCriticos} />
            <VeiculosListWidget tom="destaque" itens={resumoFrota.veiculosDestaque} />
          </div>
        </div>
      )}
    </div>
  );
}
