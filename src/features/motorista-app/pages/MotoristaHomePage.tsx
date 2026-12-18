import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  AlertTriangle,
  Bell,
  Camera,
  Car,
  CheckCircle2,
  ChevronRight,
  Circle,
  FileSignature,
  FileText,
  Gauge,
  LifeBuoy,
  MapPin,
  PlugZap,
  Radio,
  RefreshCw,
  ShoppingBag,
  Siren,
  Target,
  Wallet,
  Wrench,
  type LucideIcon,
} from 'lucide-react';
import { useCurrentUsuario } from '@/shared/hooks/useCurrentUsuario';
import { useTheme } from '@/shared/hooks/themeContext';
import { formatMoeda, formatDataSimples, formatKm } from '@/shared/lib/format';
import { VEICULO_STATUS_LABEL } from '@/features/frota/types';
import { cn } from '@/shared/lib/utils';
import { Secao, Pill, SkeletonPortal, ErroPortal } from '../components/ui';
import { ZeVoltBoasVindasModal, ZeVoltGuiaHero } from '../components/ZeVoltGuia';
import { jaViuBoasVindas, marcarBoasVindasVistas } from '../lib/zeVoltStorage';
import { useMeuContrato } from '../hooks/useMeuContrato';
import {
  useMinhasCobrancas,
  useMinhasVistorias,
  useMeusChamados,
  useMeusDocumentos,
  useMinhasNotificacoes,
} from '../hooks/useMotoristaApp';
import { listMinhasAssinaturas, listMinhasVersoesContrato } from '../api/meuContratoJuridico';
import { useMinhaMeta } from '../hooks/useMinhaMeta';
import { useLocalizacaoApp } from '../lib/localizacaoContext';
import { useCarrinho } from '../lib/carrinho';
import { situacaoFinanceira } from '../lib/statusCobranca';
import {
  calcularRevisaoPreventiva,
  fotoOficialDoVeiculo,
  urlEletropostosProximos,
} from '../lib/veiculoVisual';

type AvisoUrgente = {
  id: string;
  tom: 'vermelho' | 'ambar' | 'azul';
  titulo: string;
  detalhe: string;
  to: string;
  acao: string;
  icon: LucideIcon;
};

function AcaoRapida({
  to,
  icon: Icon,
  label,
  sublabel,
  variante = 'padrao',
  badgeTexto,
}: {
  to: string;
  icon: LucideIcon;
  label: string;
  sublabel: string;
  variante?: 'destaque' | 'sos' | 'padrao';
  badgeTexto?: string | null;
}) {
  return (
    <Link
      to={to}
      className={cn(
        'relative flex min-h-[96px] flex-col items-start justify-between rounded-2xl border p-3.5 transition-transform duration-150 active:scale-[0.98]',
        variante === 'sos'
          ? 'border-red-200 bg-red-50/80 hover:border-red-400 dark:border-red-500/45 dark:bg-red-950/40'
          : 'rv-card-surface rv-kpi-surface border-[#DFECFF] bg-white hover:border-brand-300',
      )}
    >
      <div className="flex w-full items-start justify-between gap-2">
        <span
          className={cn(
            'inline-flex h-9 w-9 items-center justify-center rounded-xl shadow-xs',
            variante === 'destaque'
              ? 'bg-brand-600 text-white dark:bg-[#00D4FF] dark:text-[#041226]'
              : variante === 'sos'
                ? 'bg-red-600 text-white dark:bg-red-600 dark:text-white'
                : 'bg-[#EAF3FF] text-brand-600',
          )}
        >
          <Icon className="h-4.5 w-4.5" aria-hidden />
        </span>
        {badgeTexto && (
          <span
            className={cn(
              'rounded-full px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wide',
              variante === 'sos'
                ? 'bg-red-600 text-white'
                : 'bg-amber-500/20 text-amber-700 dark:bg-amber-400/20 dark:text-amber-300',
            )}
          >
            {badgeTexto}
          </span>
        )}
      </div>
      <div className="mt-2.5">
        <p
          className={cn(
            'text-sm font-extrabold leading-tight',
            variante === 'sos' ? 'text-red-700 dark:text-red-300' : 'text-[#0F1D33]',
          )}
        >
          {label}
        </p>
        <p className="mt-0.5 text-[11px] leading-snug text-[#5B7290]">{sublabel}</p>
      </div>
    </Link>
  );
}

function AtalhoCompacto({
  to,
  icon: Icon,
  label,
  badge,
}: {
  to: string;
  icon: LucideIcon;
  label: string;
  badge?: number;
}) {
  return (
    <Link
      to={to}
      className="rv-card-surface flex min-h-12 items-center gap-2.5 rounded-2xl border border-[#DFECFF] bg-white px-3.5 py-3 transition-colors hover:border-brand-300"
    >
      <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#EAF3FF] text-brand-600">
        <Icon className="h-4 w-4" aria-hidden />
      </span>
      <span className="min-w-0 flex-1 truncate text-xs font-bold text-[#0F1D33]">{label}</span>
      {badge != null && badge > 0 ? (
        <span className="rounded-full bg-brand-600 px-1.5 py-0.5 text-[10px] font-bold text-white">{badge}</span>
      ) : (
        <ChevronRight className="h-4 w-4 shrink-0 text-[#7A92B0]" aria-hidden />
      )}
    </Link>
  );
}

export function MotoristaHomePage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { isDark } = useTheme();
  const { data: usuario } = useCurrentUsuario();
  const contratoResult = useMeuContrato();
  const cobrancas = useMinhasCobrancas();
  const vistorias = useMinhasVistorias();
  const chamados = useMeusChamados();
  const documentos = useMeusDocumentos();
  const notificacoes = useMinhasNotificacoes();
  const versoesContrato = useQuery({
    queryKey: ['motorista-app', 'contrato-versoes'],
    queryFn: listMinhasVersoesContrato,
  });
  const assinaturasContrato = useQuery({
    queryKey: ['motorista-app', 'contrato-assinaturas'],
    queryFn: listMinhasAssinaturas,
  });
  const meta = useMinhaMeta();
  const loc = useLocalizacaoApp();
  const carrinho = useCarrinho();

  const [tourAberto, setTourAberto] = useState(false);

  const primeiroNome = usuario?.nome_completo?.split(' ')[0];
  const tourParam = searchParams.get('tour') === '1';

  useEffect(() => {
    if (!usuario?.id) return;
    if (tourParam || !jaViuBoasVindas(usuario.id)) {
      setTourAberto(true);
    }
  }, [usuario?.id, tourParam]);

  const fecharTour = () => {
    marcarBoasVindasVistas(usuario?.id);
    setTourAberto(false);
    if (tourParam) {
      const next = new URLSearchParams(searchParams);
      next.delete('tour');
      setSearchParams(next, { replace: true });
    }
  };

  const contrato = !contratoResult.isLoading && !contratoResult.isError ? contratoResult.contratoAtivo : null;
  const lancamentos = useMemo(() => cobrancas.data ?? [], [cobrancas.data]);
  const situacao = useMemo(() => situacaoFinanceira(lancamentos), [lancamentos]);

  const versaoAtual = versoesContrato.data?.[0];
  const assinaturaAtual = useMemo(
    () => assinaturasContrato.data?.find((a) => a.contrato_versao_id === versaoAtual?.id),
    [assinaturasContrato.data, versaoAtual],
  );
  const contratoPendenteAssinatura = Boolean(
    versaoAtual?.status === 'aguardando_assinatura' &&
      assinaturaAtual &&
      ['enviado', 'visualizado'].includes(assinaturaAtual.status),
  );

  const docsRejeitados = useMemo(
    () => (documentos.data ?? []).filter((d) => d.status_revisao === 'rejeitado'),
    [documentos.data],
  );
  const naoLidasCount = useMemo(
    () => (notificacoes.data ?? []).filter((n) => !n.lida).length,
    [notificacoes.data],
  );

  const dMeta = meta.derivado;
  const temDadosMeta = !meta.carregando && !meta.erro && dMeta != null && !dMeta.indisponivel;
  const precisaOnboardingMeta = Boolean(temDadosMeta && dMeta?.precisaOnboarding);

  const diasSemVistoria = useMemo(() => {
    const listaVist = vistorias.data ?? [];
    const ultimaVist = listaVist[0];
    if (!ultimaVist) return null;
    return Math.floor((Date.now() - new Date(ultimaVist.criado_em).getTime()) / (1000 * 60 * 60 * 24));
  }, [vistorias.data]);

  const vistoriaEmDia = !contrato || (diasSemVistoria !== null && diasSemVistoria < 30);
  const docsEmDia = documentos.isLoading || ((documentos.data ?? []).length > 0 && docsRejeitados.length === 0);
  const gpsAtivo = loc.estadoConsentimento === 'COMPARTILHADA';

  // Checklist sincronizado com os dados reais do Supabase / Admin
  const itensChecklist = useMemo(() => {
    const lista: {
      id: string;
      concluido: boolean;
      titulo: string;
      subtitulo: string;
      to?: string;
      tipoGps?: boolean;
    }[] = [
      {
        id: 'meta',
        concluido: temDadosMeta && !precisaOnboardingMeta,
        titulo: 'Meta diária configurada',
        subtitulo:
          temDadosMeta && !precisaOnboardingMeta
            ? 'Seu alvo líquido e custos do mês já estão ativos.'
            : 'Configure em 2 minutos para saber quanto faturar hoje.',
        to: '/motorista/meta',
      },
    ];

    if (loc.contratoId) {
      lista.push({
        id: 'gps',
        concluido: gpsAtivo,
        titulo: gpsAtivo ? 'GPS de apoio 24h ativo' : 'Ativar GPS de apoio 24h',
        subtitulo: gpsAtivo
          ? loc.accuracy != null
            ? `Conectado à central RodaVolt (precisão ≈ ${Math.round(loc.accuracy)} m).`
            : 'Conectado em tempo real com o mapa da central.'
          : 'Compartilhe sua localização ao rodar para agilizar socorro e suporte.',
        tipoGps: true,
      });
    }

    if (contrato) {
      lista.push({
        id: 'contrato',
        concluido: !contratoPendenteAssinatura,
        titulo: contratoPendenteAssinatura ? 'Assinar contrato digital' : 'Contrato digital vigente',
        subtitulo: contratoPendenteAssinatura
          ? 'Documento liberado pela RodaVolt aguardando sua assinatura.'
          : 'Cláusulas, validade e selo de integridade arquivados no app.',
        to: '/motorista/contrato',
      });
    }

    lista.push({
      id: 'pagamentos',
      concluido: situacao.emDia,
      titulo: situacao.emDia ? 'Pagamentos em dia' : `${situacao.vencidas} cobrança(s) em atraso`,
      subtitulo: situacao.emDia
        ? situacao.proxima
          ? `Próxima semanal em ${formatDataSimples(situacao.proxima.data_prevista)}.`
          : 'Nenhuma pendência financeira em aberto.'
        : 'Regularize sua semanal para manter o contrato ativo.',
      to: '/motorista/pagamentos',
    });

    lista.push({
      id: 'vistoria-docs',
      concluido: vistoriaEmDia && docsEmDia,
      titulo:
        vistoriaEmDia && docsEmDia
          ? 'Vistoria 360º e documentos em ordem'
          : !vistoriaEmDia
            ? diasSemVistoria === null
              ? 'Fazer vistoria 360º com fotos'
              : `Atualizar vistoria (${diasSemVistoria} dias)`
            : docsRejeitados.length > 0
              ? 'Reenviar documento rejeitado'
              : 'Enviar CNH e comprovantes',
      subtitulo:
        vistoriaEmDia && docsEmDia
          ? 'Prontuário fotográfico do veículo e CNH validados pela central.'
          : !vistoriaEmDia
            ? 'Tire as fotos guiadas pelo Zé Volt — vai direto para o admin.'
            : 'Envie pelo celular para aprovação da central RodaVolt.',
      to: !vistoriaEmDia ? '/motorista/vistorias/nova' : '/motorista/documentos',
    });

    return lista;
  }, [
    temDadosMeta,
    precisaOnboardingMeta,
    loc.contratoId,
    loc.accuracy,
    gpsAtivo,
    contrato,
    contratoPendenteAssinatura,
    situacao,
    vistoriaEmDia,
    docsEmDia,
    docsRejeitados.length,
    diasSemVistoria,
  ]);

  const concluidosCount = itensChecklist.filter((i) => i.concluido).length;

  // Avisos urgentes derivados de dados reais (sincronizados com o Admin)
  const avisosUrgentes = useMemo<AvisoUrgente[]>(() => {
    const lista: AvisoUrgente[] = [];
    const agoraMs = Date.now();

    const sosAbertos = (chamados.data ?? []).filter(
      (c) => c.prioridade === 'critica' && c.status !== 'resolvido' && c.status !== 'cancelado',
    );
    if (sosAbertos.length > 0) {
      lista.push({
        id: 'sos-ativo',
        tom: 'vermelho',
        titulo: `Chamado SOS ativo (${sosAbertos[0].assunto})`,
        detalhe: 'Sua emergência foi enviada com prioridade máxima para a central RodaVolt.',
        to: '/motorista/suporte',
        acao: 'Acompanhar SOS',
        icon: Siren,
      });
    }

    if (contratoPendenteAssinatura) {
      lista.push({
        id: 'contrato-pendente',
        tom: 'ambar',
        titulo: 'Contrato aguardando sua assinatura digital',
        detalhe: 'Leia as cláusulas e confirme o aceite digital diretamente pelo app.',
        to: '/motorista/contrato',
        acao: 'Ler e assinar',
        icon: FileSignature,
      });
    }

    if (situacao.vencidas > 0) {
      lista.push({
        id: 'cobranca-vencida',
        tom: 'vermelho',
        titulo: `${situacao.vencidas} cobrança(s) em atraso`,
        detalhe: 'Toque para regularizar sua semanal e manter os benefícios ativos.',
        to: '/motorista/pagamentos',
        acao: 'Ver cobranças',
        icon: AlertTriangle,
      });
    } else if (situacao.proxima) {
      const diasAteVenc = Math.ceil(
        (new Date(`${situacao.proxima.data_prevista}T23:59:59`).getTime() - agoraMs) / (1000 * 60 * 60 * 24),
      );
      if (diasAteVenc <= 3) {
        lista.push({
          id: 'cobranca-proxima',
          tom: 'ambar',
          titulo: `Semanal de ${formatMoeda(situacao.proxima.valor)} vence ${diasAteVenc <= 0 ? 'hoje' : `em ${diasAteVenc} dia(s)`}`,
          detalhe: `Vencimento em ${formatDataSimples(situacao.proxima.data_prevista)}.`,
          to: '/motorista/pagamentos',
          acao: 'Abrir pagamento',
          icon: Wallet,
        });
      }
    }

    if (docsRejeitados.length > 0) {
      lista.push({
        id: 'doc-rejeitado',
        tom: 'vermelho',
        titulo: `${docsRejeitados.length} documento(s) precisa(m) de reenvio`,
        detalhe: docsRejeitados[0].motivo_rejeicao ?? 'A central solicitou uma nova foto mais legível.',
        to: '/motorista/documentos',
        acao: 'Reenviar agora',
        icon: FileText,
      });
    }

    if (contrato) {
      const rev = calcularRevisaoPreventiva(contrato.veiculo.quilometragem ?? 0);
      if (rev.urgente) {
        lista.push({
          id: 'revisao-km',
          tom: 'ambar',
          titulo: `Revisão preventiva em ${formatKm(rev.faltaRevisaoKm)}`,
          detalhe: `Agende a revisão de ${formatKm(rev.proximaRevisaoKm)} (inclusa no plano).`,
          to: '/motorista/suporte',
          acao: 'Agendar suporte',
          icon: Wrench,
        });
      }
    }

    const chamadosNormaisAbertos = (chamados.data ?? []).filter(
      (c) => c.prioridade !== 'critica' && c.status !== 'resolvido' && c.status !== 'cancelado',
    );
    if (chamadosNormaisAbertos.length > 0) {
      lista.push({
        id: 'chamados-abertos',
        tom: 'azul',
        titulo: `${chamadosNormaisAbertos.length} chamado(s) em andamento na central`,
        detalhe: 'A equipe RodaVolt está acompanhando sua solicitação.',
        to: '/motorista/suporte',
        acao: 'Acompanhar',
        icon: LifeBuoy,
      });
    }

    return lista;
  }, [situacao, contrato, chamados.data, contratoPendenteAssinatura, docsRejeitados]);

  if (contratoResult.isLoading) return <SkeletonPortal />;
  if (contratoResult.isError) return <ErroPortal onRetry={() => window.location.reload()} />;

  const fotoCarro = contrato
    ? fotoOficialDoVeiculo(contrato.veiculo.marca?.nome, contrato.veiculo.modelo?.nome, isDark)
    : null;
  const revisao = contrato ? calcularRevisaoPreventiva(contrato.veiculo.quilometragem ?? 0) : null;
  const nomeVeiculo = contrato
    ? `${contrato.veiculo.marca?.nome ?? ''} ${contrato.veiculo.modelo?.nome ?? ''}`.trim() || 'Veículo Elétrico'
    : null;

  return (
    <div className="space-y-4">
      <ZeVoltBoasVindasModal
        aberto={tourAberto}
        primeiroNome={primeiroNome}
        onFechar={fecharTour}
        onIrParaMeta={() => navigate('/motorista/meta')}
        onIrParaCopiloto={() => navigate('/motorista/centro-controle?aba=corrida')}
      />

      {/* 1. Hero do Zé Volt Guia + Meta do Dia */}
      <ZeVoltGuiaHero
        primeiroNome={primeiroNome}
        contratoAtivo={Boolean(contrato)}
        contratoEmDia={situacao.emDia}
        cobrancasVencidas={situacao.vencidas}
        precisaOnboardingMeta={precisaOnboardingMeta}
        temDadosMeta={temDadosMeta}
        metaLiquidaHoje={dMeta?.metaLiquidaHoje ?? 0}
        liquidoHoje={dMeta?.liquidoHoje ?? null}
        faltaLiquidaHoje={dMeta?.faltaLiquidaHoje ?? 0}
        progressoLiquidoHoje={dMeta?.progressoLiquidoHoje ?? 0}
        statusLiquidoHoje={dMeta?.statusLiquidoHoje}
        onAbrirTour={() => setTourAberto(true)}
      />

      {/* 2. Central de Ações Principais (4 pilares polegar-friendly) */}
      <section aria-label="Ações principais do motorista" className="grid grid-cols-2 gap-2.5">
        <AcaoRapida
          to="/motorista/centro-controle?aba=corrida"
          icon={Gauge}
          label="Avaliar corrida"
          sublabel="Copiloto R$/km e R$/h"
          variante="destaque"
        />
        <AcaoRapida
          to="/motorista/vistorias/nova"
          icon={Camera}
          label="Vistoria 360º"
          sublabel="Fotos guiadas do carro"
          badgeTexto={!vistoriaEmDia ? 'Fazer' : null}
        />
        <AcaoRapida
          to="/motorista/contrato"
          icon={FileSignature}
          label="Meu contrato"
          sublabel="Cláusulas e assinatura"
          badgeTexto={contratoPendenteAssinatura ? 'Assinar' : null}
        />
        <AcaoRapida
          to="/motorista/meta"
          icon={Target}
          label="Meta e projeções"
          sublabel="Simule horas e ganhos"
        />
      </section>

      {/* 3. Avisos em Tempo Real (sincronizados com a Central Admin) */}
      {avisosUrgentes.length > 0 && (
        <div className="space-y-2">
          {avisosUrgentes.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.id}
                to={item.to}
                className={cn(
                  'rv-card-surface flex items-start gap-3 rounded-2xl border bg-white p-3.5 transition-colors hover:border-brand-400',
                  item.tom === 'vermelho'
                    ? 'border-red-200 dark:border-red-500/40'
                    : item.tom === 'ambar'
                      ? 'border-amber-200 dark:border-amber-400/35'
                      : 'border-[#DFECFF]',
                )}
              >
                <span
                  className={cn(
                    'mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl',
                    item.tom === 'vermelho'
                      ? 'bg-red-50 text-red-600'
                      : item.tom === 'ambar'
                        ? 'bg-amber-50 text-amber-600'
                        : 'bg-[#EAF3FF] text-brand-600',
                  )}
                >
                  <Icon className="h-4.5 w-4.5" aria-hidden />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-extrabold text-[#0F1D33]">{item.titulo}</p>
                  <p className="mt-0.5 text-[11px] leading-snug text-[#5B7290]">{item.detalhe}</p>
                  <span className="mt-1 inline-flex items-center gap-0.5 text-[11px] font-bold text-brand-600">
                    {item.acao} <ChevronRight className="h-3 w-3" aria-hidden />
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      )}

      {/* 4. Meu Veículo Elétrico Showcase (fundo branco + carro preto no claro; escuro + carro branco no escuro) */}
      {contrato ? (
        <section className="overflow-hidden rounded-3xl border border-[#C5DFFF] bg-gradient-to-br from-white via-[#F5FAFF] to-[#E5F1FF] text-[#0F1D33] shadow-[0_8px_24px_rgba(27,111,219,0.09)] dark:border-sky-400/30 dark:from-[#061124] dark:via-[#0A1F40] dark:to-[#0F3878] dark:text-white dark:shadow-[0_12px_28px_rgba(4,16,40,0.35)]">
          {fotoCarro && (
            <div className="relative h-40 w-full overflow-hidden bg-white dark:bg-[#040B18]">
              <img
                src={fotoCarro}
                alt={nomeVeiculo ?? 'Veículo elétrico RodaVolt'}
                className="h-full w-full object-cover object-center"
              />
              <div className="absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-white via-white/40 to-transparent dark:inset-0 dark:h-auto dark:from-[#061124] dark:via-[#061124]/25 dark:to-transparent" />
              <div className="absolute left-3.5 top-3 flex items-center gap-1.5">
                <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50/95 px-2.5 py-0.5 text-[10px] font-extrabold text-emerald-700 backdrop-blur-sm dark:border-emerald-300/40 dark:bg-emerald-500/25 dark:text-emerald-100">
                  <Car className="h-3 w-3" aria-hidden />
                  {VEICULO_STATUS_LABEL[contrato.veiculo.status]}
                </span>
                <span className="rounded-full border border-[#CFE3FF] bg-white/95 px-2.5 py-0.5 text-[10px] font-extrabold tracking-wider text-[#0F1D33] shadow-xs backdrop-blur-sm dark:border-white/20 dark:bg-[#050E20]/75 dark:text-cyan-200">
                  {contrato.veiculo.placa}
                </span>
              </div>
            </div>
          )}

          <div className="p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-wider text-brand-600 dark:text-cyan-300/90">Meu elétrico RodaVolt</p>
                <p className="mt-0.5 truncate text-base font-extrabold text-[#0F1D33] dark:text-white">{nomeVeiculo}</p>
                <p className="mt-0.5 text-xs text-[#4A6282] dark:text-sky-100/85">
                  {!fotoCarro && (
                    <>
                      Placa <strong className="text-[#0F1D33] dark:text-white">{contrato.veiculo.placa}</strong> ·{' '}
                    </>
                  )}
                  {formatKm(contrato.veiculo.quilometragem)}
                  {contrato.veiculo.autonomia_km ? ` · Autonomia ${formatKm(contrato.veiculo.autonomia_km)}` : ''}
                </p>
              </div>
              {situacao.proxima && (
                <div className="shrink-0 rounded-xl border border-[#CFE3FF] bg-white/90 px-2.5 py-1.5 text-right dark:border-white/15 dark:bg-white/10">
                  <p className="text-[9px] font-bold uppercase tracking-wide text-[#5B7290] dark:text-sky-200">Semanal</p>
                  <p className="text-xs font-extrabold tabular-nums text-[#0F1D33] dark:text-white">{formatMoeda(situacao.proxima.valor)}</p>
                </div>
              )}
            </div>

            {revisao && (
              <div className="mt-3 rounded-xl border border-[#CFE3FF] bg-white/85 p-2.5 dark:border-white/12 dark:bg-[#040C1C]/55">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="inline-flex items-center gap-1 font-semibold text-[#1E3354] dark:text-sky-100">
                    <Wrench className="h-3 w-3 text-brand-600 dark:text-[#00D4FF]" aria-hidden />
                    Próxima revisão ({formatKm(revisao.proximaRevisaoKm)})
                  </span>
                  <strong className="tabular-nums text-brand-700 dark:text-[#00E5FF]">Faltam {formatKm(revisao.faltaRevisaoKm)}</strong>
                </div>
                <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[#DCEBFF] dark:bg-white/15">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#2389FF] to-[#00D4FF]"
                    style={{ width: `${revisao.pctRevisao}%` }}
                  />
                </div>
              </div>
            )}

            <div className="mt-3 grid grid-cols-3 gap-2">
              <Link
                to="/motorista/carro"
                className="inline-flex h-9 items-center justify-center gap-1 rounded-xl border border-[#CFE3FF] bg-white/90 text-[11px] font-bold text-[#0F1D33] transition-colors hover:bg-[#EAF3FF] dark:border-cyan-300/30 dark:bg-white/10 dark:text-white dark:hover:bg-white/20"
              >
                <Car className="h-3.5 w-3.5 text-brand-600 dark:text-[#00E5FF]" aria-hidden />
                Meu carro
              </Link>
              <a
                href={urlEletropostosProximos(loc.latitude, loc.longitude)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-9 items-center justify-center gap-1 rounded-xl border border-[#CFE3FF] bg-white/90 text-[11px] font-bold text-[#0F1D33] transition-colors hover:bg-[#EAF3FF] dark:border-cyan-300/30 dark:bg-white/10 dark:text-white dark:hover:bg-white/20"
              >
                <PlugZap className="h-3.5 w-3.5 text-brand-600 dark:text-[#00E5FF]" aria-hidden />
                Recarga EV
              </a>
              <Link
                to="/motorista/vistorias/nova"
                className="inline-flex h-9 items-center justify-center gap-1 rounded-xl bg-brand-600 text-[11px] font-extrabold text-white transition-colors hover:bg-brand-700 dark:bg-[#00D4FF] dark:text-[#041226] dark:hover:bg-[#3CE1FF]"
              >
                <Camera className="h-3.5 w-3.5" aria-hidden />
                Vistoria
              </Link>
            </div>
          </div>
        </section>
      ) : (
        <Secao titulo="Vínculo operacional">
          <p className="text-xs leading-relaxed text-[#5B7290]">
            Nenhum veículo elétrico vinculado ainda. Assim que a RodaVolt liberar seu carro, placa, km, vistorias e contrato aparecem aqui automaticamente.
          </p>
        </Secao>
      )}

      {/* 5. Checklist Sincronizado com a Central */}
      <Secao
        titulo="Sua rotina sincronizada"
        acao={
          <Pill tom={concluidosCount === itensChecklist.length ? 'verde' : 'azul'}>
            {concluidosCount}/{itensChecklist.length} em ordem
          </Pill>
        }
      >
        <div className="divide-y divide-[#EDF4FF]">
          {itensChecklist.map((item) => {
            if (item.tipoGps) {
              return (
                <div key={item.id} className="flex items-start gap-3 py-2.5 first:pt-0 last:pb-0">
                  <span className="mt-0.5 shrink-0">
                    {item.concluido ? (
                      <CheckCircle2 className="h-4.5 w-4.5 text-emerald-500" aria-hidden />
                    ) : (
                      <Radio className="h-4.5 w-4.5 text-brand-600" aria-hidden />
                    )}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-bold text-[#0F1D33]">{item.titulo}</p>
                    <p className="mt-0.5 text-[11px] leading-snug text-[#5B7290]">{item.subtitulo}</p>
                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      {gpsAtivo ? (
                        <>
                          <button
                            type="button"
                            onClick={loc.atualizarAgora}
                            className="inline-flex items-center gap-1 rounded-lg border border-[#CFE3FF] bg-[#F5F9FF] px-2.5 py-1 text-[11px] font-semibold text-brand-700"
                          >
                            <RefreshCw className={`h-3 w-3 ${loc.carregando ? 'animate-spin' : ''}`} />
                            Atualizar
                          </button>
                          <button
                            type="button"
                            onClick={loc.desativar}
                            className="text-[11px] font-medium text-[#647B99] underline hover:text-red-500"
                          >
                            Pausar GPS
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          onClick={loc.ativar}
                          disabled={!loc.suportado || loc.carregando}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-brand-600 px-3 py-1.5 text-[11px] font-bold text-white transition-colors hover:bg-brand-700 disabled:opacity-50"
                        >
                          <MapPin className="h-3 w-3" />
                          {loc.carregando ? 'Conectando…' : 'Ativar GPS ao vivo'}
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            }

            return (
              <Link
                key={item.id}
                to={item.to ?? '/motorista'}
                className="flex items-start gap-3 py-2.5 transition-opacity first:pt-0 last:pb-0 hover:opacity-85"
              >
                <span className="mt-0.5 shrink-0">
                  {item.concluido ? (
                    <CheckCircle2 className="h-4.5 w-4.5 text-emerald-500" aria-hidden />
                  ) : (
                    <Circle className="h-4.5 w-4.5 text-amber-500" aria-hidden />
                  )}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-bold text-[#0F1D33]">{item.titulo}</p>
                  <p className="mt-0.5 text-[11px] leading-snug text-[#5B7290]">{item.subtitulo}</p>
                </div>
                <ChevronRight className="mt-0.5 h-4 w-4 shrink-0 text-[#7A92B0]" aria-hidden />
              </Link>
            );
          })}
        </div>
      </Secao>

      {/* 6. Serviços Rápidos */}
      <div className="grid grid-cols-2 gap-2.5">
        <AtalhoCompacto to="/motorista/documentos" icon={FileText} label="Documentos" badge={docsRejeitados.length} />
        <AtalhoCompacto to="/motorista/suporte" icon={LifeBuoy} label="Suporte 24h" />
        <AtalhoCompacto
          to="/motorista/lojinha"
          icon={ShoppingBag}
          label="Lojinha EV"
          badge={carrinho.quantidadeTotal}
        />
        <AtalhoCompacto to="/motorista/notificacoes" icon={Bell} label="Avisos" badge={naoLidasCount} />
      </div>
    </div>
  );
}
