import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  Car,
  CheckCircle2,
  ChevronRight,
  Circle,
  ClipboardCheck,
  FileSignature,
  FileText,
  Gauge,
  LifeBuoy,
  Radio,
  RefreshCw,
  ShoppingBag,
  Target,
  Wallet,
  Wrench,
  Zap,
  type LucideIcon,
} from 'lucide-react';
import { useCurrentUsuario } from '@/shared/hooks/useCurrentUsuario';
import { formatMoeda, formatDataSimples } from '@/shared/lib/format';
import { VEICULO_STATUS_LABEL } from '@/features/frota/types';
import { Secao, Pill, SkeletonPortal, ErroPortal } from '../components/ui';
import { ZeVoltBoasVindasModal, ZeVoltGuiaHero } from '../components/ZeVoltGuia';
import { jaViuBoasVindas, marcarBoasVindasVistas } from '../lib/zeVoltStorage';
import { useMeuContrato } from '../hooks/useMeuContrato';
import { useMinhasCobrancas, useMinhasVistorias, useMeusChamados, useMeusDocumentos } from '../hooks/useMotoristaApp';
import { useMinhaMeta } from '../hooks/useMinhaMeta';
import { useLocalizacaoApp } from '../lib/localizacaoContext';
import { useCarrinho } from '../lib/carrinho';
import { situacaoFinanceira } from '../lib/statusCobranca';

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
  destaque = false,
}: {
  to: string;
  icon: LucideIcon;
  label: string;
  sublabel: string;
  destaque?: boolean;
}) {
  return (
    <Link
      to={to}
      className="rv-card-surface rv-kpi-surface flex min-h-20 flex-col items-start justify-between rounded-2xl border border-[#DFECFF] bg-white p-3.5 transition-all hover:-translate-y-0.5 hover:border-brand-300"
    >
      <span
        className={
          destaque
            ? 'inline-flex h-9 w-9 items-center justify-center rounded-xl bg-brand-600 text-white shadow-sm dark:bg-[#00D4FF] dark:text-[#041226]'
            : 'inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[#EAF3FF] text-brand-600'
        }
      >
        <Icon className="h-4.5 w-4.5" aria-hidden />
      </span>
      <div className="mt-2.5">
        <p className="text-sm font-bold leading-tight text-[#0F1D33]">{label}</p>
        <p className="mt-0.5 text-[11px] text-[#5B7290]">{sublabel}</p>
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
      className="rv-card-surface flex items-center gap-2.5 rounded-2xl border border-[#DFECFF] bg-white px-3.5 py-3 transition hover:border-brand-300"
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
  const { data: usuario } = useCurrentUsuario();
  const contratoResult = useMeuContrato();
  const cobrancas = useMinhasCobrancas();
  const vistorias = useMinhasVistorias();
  const chamados = useMeusChamados();
  const documentos = useMeusDocumentos();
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
  const docsEmDia = documentos.isLoading || (documentos.data ?? []).length > 0;
  const gpsAtivo = loc.estadoConsentimento === 'COMPARTILHADA';

  // Checklist inteligente dos 4 pilares que o motorista precisa manter em ordem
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
            ? `Conectado à central (precisão ≈ ${Math.round(loc.accuracy)} m).`
            : 'Conectado em tempo real com a central RodaVolt.'
          : 'Compartilhe sua localização ao sair para rodar com suporte rápido.',
        tipoGps: true,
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
          ? 'Vistoria e documentos em ordem'
          : !vistoriaEmDia
            ? diasSemVistoria === null
              ? 'Fazer vistoria inicial do carro'
              : `Atualizar vistoria (${diasSemVistoria} dias)`
            : 'Conferir documentos no app',
      subtitulo:
        vistoriaEmDia && docsEmDia
          ? 'Prontuário do veículo e CNH registrados.'
          : !vistoriaEmDia
            ? 'Envie as fotos 360º pelo celular — vai direto pro prontuário.'
            : 'Mantenha CNH e comprovantes atualizados.',
      to: !vistoriaEmDia ? '/motorista/vistorias/nova' : '/motorista/documentos',
    });

    return lista;
  }, [
    temDadosMeta,
    precisaOnboardingMeta,
    loc.contratoId,
    loc.accuracy,
    gpsAtivo,
    situacao,
    vistoriaEmDia,
    docsEmDia,
    diasSemVistoria,
  ]);

  const concluidosCount = itensChecklist.filter((i) => i.concluido).length;

  // Avisos urgentes derivados de dados reais (sem poluir quando não há nada urgente)
  const avisosUrgentes = useMemo<AvisoUrgente[]>(() => {
    const lista: AvisoUrgente[] = [];
    const agoraMs = Date.now();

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

    if (contrato) {
      const kmAtual = contrato.veiculo.quilometragem ?? 0;
      const proximaRevisaoKm = Math.ceil((kmAtual + 1) / 10000) * 10000;
      const faltaRevisaoKm = proximaRevisaoKm - kmAtual;
      if (kmAtual > 0 && faltaRevisaoKm <= 1200) {
        lista.push({
          id: 'revisao-km',
          tom: 'ambar',
          titulo: `Revisão preventiva em ${faltaRevisaoKm.toLocaleString('pt-BR')} km`,
          detalhe: `Agende a revisão de ${proximaRevisaoKm.toLocaleString('pt-BR')} km (inclusa no plano).`,
          to: '/motorista/suporte',
          acao: 'Agendar suporte',
          icon: Wrench,
        });
      }
    }

    const chamadosAbertos = (chamados.data ?? []).filter((c) => c.status !== 'resolvido' && c.status !== 'cancelado');
    if (chamadosAbertos.length > 0) {
      lista.push({
        id: 'chamados-abertos',
        tom: 'azul',
        titulo: `${chamadosAbertos.length} chamado(s) em andamento`,
        detalhe: 'A equipe RodaVolt está acompanhando sua solicitação.',
        to: '/motorista/suporte',
        acao: 'Acompanhar',
        icon: LifeBuoy,
      });
    }

    return lista;
  }, [situacao, contrato, chamados.data]);

  if (contratoResult.isLoading) return <SkeletonPortal />;
  if (contratoResult.isError) return <ErroPortal onRetry={() => window.location.reload()} />;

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

      {/* 2. Ações Rápidas do Turno (4 botões grandes polegar-friendly) */}
      <section aria-label="Ações rápidas do turno" className="grid grid-cols-2 gap-2.5">
        <AcaoRapida
          to="/motorista/centro-controle?aba=corrida"
          icon={Gauge}
          label="Avaliar corrida"
          sublabel="Semáforo R$/km e R$/h"
          destaque
        />
        <AcaoRapida
          to="/motorista/meta?aba=hoje"
          icon={Target}
          label="Lançar ganho"
          sublabel="Fechamento de hoje"
        />
        <AcaoRapida
          to="/motorista/meta?aba=hoje"
          icon={Zap}
          label="Registrar recarga"
          sublabel="Custo e kWh do dia"
        />
        <AcaoRapida
          to="/motorista/carro"
          icon={Car}
          label="Meu carro"
          sublabel="Km, revisão e vistoria"
        />
      </section>

      {/* 3. Avisos Urgentes (só aparece se houver algo exigindo atenção imediata) */}
      {avisosUrgentes.length > 0 && (
        <div className="space-y-2">
          {avisosUrgentes.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.id}
                to={item.to}
                className="rv-card-surface flex items-start gap-3 rounded-2xl border border-[#DFECFF] bg-white p-3.5 transition hover:border-brand-400"
              >
                <span
                  className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                    item.tom === 'vermelho'
                      ? 'bg-red-50 text-red-600'
                      : item.tom === 'ambar'
                        ? 'bg-amber-50 text-amber-600'
                        : 'bg-[#EAF3FF] text-brand-600'
                  }`}
                >
                  <Icon className="h-4.5 w-4.5" aria-hidden />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-bold text-[#0F1D33]">{item.titulo}</p>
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

      {/* 4. Checklist Inteligente — Tudo que o motorista precisa deixar em ordem */}
      <Secao
        titulo="Sua rotina organizada"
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
                          className="inline-flex items-center gap-1.5 rounded-lg bg-brand-600 px-3 py-1.5 text-[11px] font-bold text-white transition hover:bg-brand-700 disabled:opacity-50"
                        >
                          <Radio className="h-3 w-3" />
                          {loc.carregando ? 'Conectando…' : 'Ativar agora'}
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
                className="flex items-start gap-3 py-2.5 transition first:pt-0 last:pb-0 hover:opacity-85"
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

      {/* 5. Meu Veículo Elétrico */}
      {contrato ? (
        <Secao
          titulo="Meu veículo elétrico"
          acao={
            <Pill tom={contrato.veiculo.status === 'alugado' || contrato.veiculo.status === 'disponivel' ? 'verde' : 'neutro'}>
              {VEICULO_STATUS_LABEL[contrato.veiculo.status]}
            </Pill>
          }
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-base font-extrabold text-[#0F1D33]">
                {`${contrato.veiculo.marca?.nome ?? ''} ${contrato.veiculo.modelo?.nome ?? ''}`.trim() || 'Veículo Elétrico'}
              </p>
              <p className="mt-0.5 text-xs font-semibold text-[#5B7290]">
                Placa <strong className="text-[#0F1D33]">{contrato.veiculo.placa}</strong> ·{' '}
                {contrato.veiculo.quilometragem.toLocaleString('pt-BR')} km
              </p>
            </div>
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EAF3FF] text-brand-600">
              <Car className="h-5 w-5" aria-hidden />
            </span>
          </div>

          {situacao.proxima && (
            <div className="mt-3 flex items-center justify-between rounded-xl border border-[#E1EEFF] bg-[#F8FBFF] px-3 py-2 text-xs">
              <span className="text-[#526680]">Próxima semanal ({formatDataSimples(situacao.proxima.data_prevista)})</span>
              <strong className="tabular-nums text-[#0F1D33]">{formatMoeda(situacao.proxima.valor)}</strong>
            </div>
          )}

          <div className="mt-3 grid grid-cols-3 gap-2">
            <Link
              to="/motorista/carro"
              className="inline-flex h-9 items-center justify-center rounded-xl border border-[#CFE3FF] bg-[#F5F9FF] text-[11px] font-bold text-brand-700 hover:bg-[#EAF3FF]"
            >
              Detalhes
            </Link>
            <Link
              to="/motorista/vistorias/nova"
              className="inline-flex h-9 items-center justify-center gap-1 rounded-xl border border-[#CFE3FF] bg-[#F5F9FF] text-[11px] font-bold text-brand-700 hover:bg-[#EAF3FF]"
            >
              <ClipboardCheck className="h-3.5 w-3.5" aria-hidden />
              Vistoria
            </Link>
            <Link
              to="/motorista/contrato"
              className="inline-flex h-9 items-center justify-center gap-1 rounded-xl border border-[#CFE3FF] bg-[#F5F9FF] text-[11px] font-bold text-brand-700 hover:bg-[#EAF3FF]"
            >
              <FileSignature className="h-3.5 w-3.5" aria-hidden />
              Contrato
            </Link>
          </div>
        </Secao>
      ) : (
        <Secao titulo="Vínculo operacional">
          <p className="text-xs leading-relaxed text-[#5B7290]">
            Nenhum veículo elétrico vinculado ainda. Assim que a RodaVolt liberar seu carro, placa, km, vistorias e contrato aparecem aqui automaticamente.
          </p>
        </Secao>
      )}

      {/* 6. Outros Serviços Compactos */}
      <div className="grid grid-cols-2 gap-2.5">
        <AtalhoCompacto to="/motorista/contrato" icon={FileSignature} label="Contrato" />
        <AtalhoCompacto to="/motorista/documentos" icon={FileText} label="Documentos" />
        <AtalhoCompacto
          to="/motorista/lojinha"
          icon={ShoppingBag}
          label="Lojinha EV"
          badge={carrinho.quantidadeTotal}
        />
        <AtalhoCompacto to="/motorista/suporte" icon={LifeBuoy} label="Suporte 24h" />
      </div>
    </div>
  );
}
