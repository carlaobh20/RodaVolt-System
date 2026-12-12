import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  BellRing,
  Car,
  CheckCircle2,
  ChevronRight,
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
import { useMeuContrato } from '../hooks/useMeuContrato';
import { useMinhasCobrancas, useMinhasVistorias, useMeusChamados, useMeusDocumentos } from '../hooks/useMotoristaApp';
import { useMinhaMeta } from '../hooks/useMinhaMeta';
import { useLocalizacaoApp } from '../lib/localizacaoContext';
import { formatBRL } from '../lib/metas';
import { situacaoFinanceira } from '../lib/statusCobranca';

type LembreteReal = {
  id: string;
  tom: 'vermelho' | 'ambar' | 'azul';
  titulo: string;
  detalhe: string;
  to: string;
  acao: string;
  icon: LucideIcon;
};

function Atalho({ to, icon: Icon, label, sublabel }: { to: string; icon: LucideIcon; label: string; sublabel: string }) {
  return (
    <Link
      to={to}
      className="rv-card-surface rv-kpi-surface flex min-h-22 flex-col items-start justify-between rounded-2xl border border-[#DFECFF] bg-white p-3.5 transition-all hover:-translate-y-0.5"
    >
      <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[#EAF3FF] text-brand-600">
        <Icon className="h-4.5 w-4.5" />
      </span>
      <div className="mt-2.5">
        <p className="text-sm font-bold text-[#0F1D33]">{label}</p>
        <p className="text-[11px] text-[#5B7290]">{sublabel}</p>
      </div>
    </Link>
  );
}

function CardHojeNaRua() {
  const meta = useMinhaMeta();
  const d = meta.derivado;
  const temDadosMeta = !meta.carregando && !meta.erro && d != null && !d.indisponivel;
  const pctBarra = temDadosMeta ? Math.max(0, Math.min(100, d.progressoLiquidoHoje)) : 0;

  return (
    <section className="relative overflow-hidden rounded-2xl border border-sky-400/35 bg-gradient-to-br from-[#050E20] via-[#0B2246] to-[#1352A8] p-4 text-white shadow-[0_12px_32px_rgba(6,24,58,0.45)]">
      <div
        aria-hidden
        className="pointer-events-none absolute -right-12 -top-12 h-36 w-36 rounded-full bg-[#00D4FF]/20 blur-2xl"
      />
      <div className="relative flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-sky-200">
          <Zap className="h-3.5 w-3.5 fill-[#00D4FF] text-[#00D4FF]" aria-hidden />
          Painel Financeiro · Hoje
        </span>
        {temDadosMeta && (
          <span className="rounded-full border border-sky-300/30 bg-white/10 px-2.5 py-0.5 text-[11px] font-bold text-cyan-200">
            {d.statusLiquidoHoje === 'atingida' || d.statusLiquidoHoje === 'superada'
              ? 'Meta batida ⚡'
              : d.statusLiquidoHoje === 'abaixo'
                ? `${pctBarra}% da meta`
                : 'Pronto pra rodar'}
          </span>
        )}
      </div>

      {temDadosMeta ? (
        <div className="relative mt-3.5">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-wide text-sky-200/80">Meta líquida hoje</p>
              <p className="text-2xl font-extrabold tabular-nums text-white">{formatBRL(d.metaLiquidaHoje)}</p>
            </div>
            <div className="text-right">
              <p className="text-[10px] font-semibold uppercase tracking-wide text-sky-200/80">Lucro feito hoje</p>
              <p className="text-2xl font-extrabold tabular-nums text-[#00E5FF]">
                {d.liquidoHoje != null ? formatBRL(d.liquidoHoje) : 'R$ 0,00'}
              </p>
            </div>
          </div>

          <div
            className="mt-3 h-2 w-full overflow-hidden rounded-full bg-white/15"
            role="img"
            aria-label={`${pctBarra}% da meta líquida de hoje`}
          >
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#2389FF] to-[#00E5FF] shadow-[0_0_12px_rgba(0,229,255,0.65)] transition-all"
              style={{ width: `${pctBarra}%` }}
            />
          </div>

          <p className="mt-2 text-xs text-sky-100/90">
            {d.faltaLiquidaHoje > 0
              ? `Faltam ${formatBRL(d.faltaLiquidaHoje)} líquidos para bater sua meta de hoje.`
              : 'Parabéns! Meta líquida de hoje garantida no bolso.'}
          </p>
        </div>
      ) : (
        <p className="relative mt-2.5 text-sm leading-relaxed text-sky-100/90">
          Configure sua meta diária, avalie corridas pelo R$/km e acompanhe seu lucro líquido real já descontando aluguel e recarga.
        </p>
      )}

      <div className="relative mt-4 grid grid-cols-2 gap-2.5">
        <Link
          to="/motorista/centro-controle"
          className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-white px-3 text-xs font-extrabold text-[#071A38] shadow-sm transition hover:bg-sky-50"
        >
          <Gauge className="h-4 w-4 text-brand-600" aria-hidden />
          Abrir Copiloto
        </Link>
        <Link
          to="/motorista/meta"
          className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border border-cyan-300/40 bg-white/10 px-3 text-xs font-bold text-white backdrop-blur transition hover:bg-white/20"
        >
          <Target className="h-4 w-4 text-[#00E5FF]" aria-hidden />
          Lançar ganho
        </Link>
      </div>
    </section>
  );
}

function CardGpsTempoReal() {
  const loc = useLocalizacaoApp();
  if (!loc.contratoId) return null;

  const ativo = loc.estadoConsentimento === 'COMPARTILHADA';

  return (
    <Secao
      titulo="Localização em tempo real"
      acao={
        ativo ? (
          <Pill tom="verde">● Conectado ao painel</Pill>
        ) : loc.estadoConsentimento === 'PERMISSAO_NEGADA' ? (
          <Pill tom="vermelho">● Permissão negada</Pill>
        ) : (
          <Pill tom="neutro">● Desativado</Pill>
        )
      }
    >
      {ativo ? (
        <div className="space-y-2.5">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="text-[#526680]">
              GPS ativo para suporte 24h e mapa da frota RodaVolt.
              {loc.accuracy != null && ` Precisão ≈ ${Math.round(loc.accuracy)} m.`}
            </span>
          </div>
          <div className="flex items-center justify-between gap-2 pt-1">
            <button
              type="button"
              onClick={loc.atualizarAgora}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#CFE3FF] bg-[#F5F9FF] px-3 py-1.5 text-xs font-semibold text-brand-700 hover:bg-[#EAF3FF]"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loc.carregando ? 'animate-spin' : ''}`} />
              Atualizar posição
            </button>
            <button
              type="button"
              onClick={loc.desativar}
              className="text-xs font-medium text-[#647B99] underline hover:text-red-500"
            >
              Pausar GPS
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-2.5">
          <p className="text-xs leading-relaxed text-[#526680]">
            Autorize o GPS no celular para compartilhar sua localização em tempo real com a central RodaVolt durante o trabalho (segurança, socorro rápido e telemetria da frota).
          </p>
          <button
            type="button"
            onClick={loc.ativar}
            disabled={!loc.suportado || loc.carregando}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand-600 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-brand-700 disabled:opacity-50"
          >
            <Radio className="h-4 w-4" />
            {loc.carregando ? 'Conectando GPS…' : 'Ativar localização ao vivo'}
          </button>
        </div>
      )}
    </Secao>
  );
}

export function MotoristaHomePage() {
  const { data: usuario } = useCurrentUsuario();
  const contratoResult = useMeuContrato();
  const cobrancas = useMinhasCobrancas();
  const vistorias = useMinhasVistorias();
  const chamados = useMeusChamados();
  const documentos = useMeusDocumentos();

  const primeiroNome = usuario?.nome_completo?.split(' ')[0];
  const saudacao = primeiroNome ? `Olá, ${primeiroNome}` : 'Olá, Motorista';

  const contrato = !contratoResult.isLoading && !contratoResult.isError ? contratoResult.contratoAtivo : null;
  const lancamentos = useMemo(() => cobrancas.data ?? [], [cobrancas.data]);
  const situacao = useMemo(() => situacaoFinanceira(lancamentos), [lancamentos]);

  // Lembretes inteligentes 100% derivados de dados reais do Supabase (conversando com o Admin!)
  const lembretes = useMemo<LembreteReal[]>(() => {
    const lista: LembreteReal[] = [];
    const agoraMs = Date.now();

    if (situacao.vencidas > 0) {
      lista.push({
        id: 'cobranca-vencida',
        tom: 'vermelho',
        titulo: `${situacao.vencidas} cobrança(s) em atraso`,
        detalhe: 'Regularize sua semanal para manter o contrato e benefícios ativos.',
        to: '/motorista/pagamentos',
        acao: 'Ver cobranças',
        icon: AlertTriangle,
      });
    } else if (situacao.proxima) {
      const diasAteVenc = Math.ceil((new Date(`${situacao.proxima.data_prevista}T23:59:59`).getTime() - agoraMs) / (1000 * 60 * 60 * 24));
      if (diasAteVenc <= 3) {
        lista.push({
          id: 'cobranca-proxima',
          tom: 'ambar',
          titulo: `Aluguel de ${formatMoeda(situacao.proxima.valor)} vence em ${diasAteVenc <= 0 ? 'hoje' : `${diasAteVenc} dia(s)`}`,
          detalhe: `Vencimento em ${formatDataSimples(situacao.proxima.data_prevista)}.`,
          to: '/motorista/pagamentos',
          acao: 'Abrir pagamento',
          icon: Wallet,
        });
      }
    }

    if (contrato) {
      const listaVist = vistorias.data ?? [];
      const ultimaVist = listaVist[0];
      const diasSemVistoria = ultimaVist
        ? Math.floor((agoraMs - new Date(ultimaVist.criado_em).getTime()) / (1000 * 60 * 60 * 24))
        : null;
      if (diasSemVistoria === null || diasSemVistoria >= 30) {
        lista.push({
          id: 'vistoria-recomendada',
          tom: 'azul',
          titulo: diasSemVistoria === null ? 'Faça sua vistoria inicial do carro' : `Última vistoria há ${diasSemVistoria} dias`,
          detalhe: 'Envie as fotos pelo app — elas vão direto para o prontuário do seu veículo na RodaVolt.',
          to: '/motorista/vistorias/nova',
          acao: 'Fazer vistoria',
          icon: ClipboardCheck,
        });
      }

      // Lembrete de revisão preventiva a cada 10.000 km
      const kmAtual = contrato.veiculo.quilometragem ?? 0;
      const proximaRevisaoKm = Math.ceil((kmAtual + 1) / 10000) * 10000;
      const faltaRevisaoKm = proximaRevisaoKm - kmAtual;
      if (kmAtual > 0 && faltaRevisaoKm <= 1200) {
        lista.push({
          id: 'revisao-km',
          tom: 'ambar',
          titulo: `Revisão preventiva em ${faltaRevisaoKm.toLocaleString('pt-BR')} km`,
          detalhe: `Agende a revisão de ${proximaRevisaoKm.toLocaleString('pt-BR')} km com a equipe RodaVolt (inclusa no plano).`,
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
        detalhe: 'A equipe da RodaVolt acompanha sua solicitação em tempo real.',
        to: '/motorista/suporte',
        acao: 'Acompanhar',
        icon: LifeBuoy,
      });
    }

    if ((documentos.data ?? []).length === 0 && !documentos.isLoading) {
      lista.push({
        id: 'docs-vazios',
        tom: 'azul',
        titulo: 'Mantenha seus documentos no app',
        detalhe: 'Confira CNH e comprovantes salvos no seu perfil.',
        to: '/motorista/documentos',
        acao: 'Ver documentos',
        icon: FileText,
      });
    }

    return lista;
  }, [situacao, contrato, vistorias.data, chamados.data, documentos.data, documentos.isLoading]);

  if (contratoResult.isLoading) return <SkeletonPortal />;
  if (contratoResult.isError) return <ErroPortal onRetry={() => window.location.reload()} />;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h1 className="text-lg font-extrabold tracking-tight text-[#0F1D33]">{saudacao} ⚡</h1>
          <p className="text-xs text-[#5B7290]">Cockpit oficial do motorista RodaVolt</p>
        </div>
        {contrato && (
          <Pill tom={situacao.emDia ? 'verde' : 'vermelho'}>
            {situacao.emDia ? 'Contrato em dia' : `${situacao.vencidas} atraso(s)`}
          </Pill>
        )}
      </div>

      {/* Hero Financeiro Hoje na Rua */}
      <CardHojeNaRua />

      {/* GPS em Tempo Real (alimenta o Mapa ao Vivo da Cidade no Admin) */}
      <CardGpsTempoReal />

      {/* Central de Lembretes Inteligentes */}
      <Secao
        titulo="Lembretes e avisos"
        acao={
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-brand-600">
            <BellRing className="h-3.5 w-3.5" />
            {lembretes.length}
          </span>
        }
      >
        {lembretes.length === 0 ? (
          <div className="flex items-center gap-2.5 rounded-xl bg-emerald-50/70 p-3 text-xs font-medium text-emerald-800">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
            <span>Tudo em dia! Aluguel, vistoria e veículo sem pendências no momento.</span>
          </div>
        ) : (
          <div className="space-y-2.5">
            {lembretes.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.id}
                  to={item.to}
                  className="flex items-start gap-3 rounded-xl border border-[#E1EEFF] bg-[#F8FBFF] p-3 transition hover:border-brand-400"
                >
                  <span
                    className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                      item.tom === 'vermelho'
                        ? 'bg-red-50 text-red-600'
                        : item.tom === 'ambar'
                          ? 'bg-amber-50 text-amber-600'
                          : 'bg-[#EAF3FF] text-brand-600'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-bold text-[#0F1D33]">{item.titulo}</p>
                    <p className="mt-0.5 text-[11px] leading-snug text-[#5B7290]">{item.detalhe}</p>
                    <span className="mt-1 inline-flex items-center gap-0.5 text-[11px] font-bold text-brand-600">
                      {item.acao} <ChevronRight className="h-3 w-3" />
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </Secao>

      {/* Card Meu Elétrico + Próxima Cobrança */}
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
              <Car className="h-5 w-5" />
            </span>
          </div>

          {situacao.proxima && (
            <div className="mt-3 flex items-center justify-between rounded-xl border border-[#E1EEFF] bg-[#F8FBFF] px-3 py-2 text-xs">
              <span className="text-[#526680]">Próxima semanal ({formatDataSimples(situacao.proxima.data_prevista)})</span>
              <strong className="tabular-nums text-[#0F1D33]">{formatMoeda(situacao.proxima.valor)}</strong>
            </div>
          )}

          <div className="mt-3 grid grid-cols-2 gap-2">
            <Link
              to="/motorista/carro"
              className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl border border-[#CFE3FF] bg-[#F5F9FF] text-xs font-bold text-brand-700 hover:bg-[#EAF3FF]"
            >
              Detalhes do carro
            </Link>
            <Link
              to="/motorista/contrato"
              className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl border border-[#CFE3FF] bg-[#F5F9FF] text-xs font-bold text-brand-700 hover:bg-[#EAF3FF]"
            >
              <FileSignature className="h-3.5 w-3.5" />
              Meu contrato
            </Link>
          </div>
        </Secao>
      ) : (
        <Secao titulo="Vínculo operacional">
          <p className="text-sm text-[#5B7290]">
            Nenhum contrato ativo vinculado ainda. Assim que seu veículo elétrico for liberado pela RodaVolt, ele aparecerá aqui automaticamente.
          </p>
        </Secao>
      )}

      {/* Grade Completa de Atalhos do Motorista */}
      <div className="grid grid-cols-2 gap-3">
        <Atalho to="/motorista/pagamentos" icon={Wallet} label="Pagamentos" sublabel="Semanais e histórico" />
        <Atalho to="/motorista/vistorias" icon={ClipboardCheck} label="Vistorias" sublabel="Fotos e check-in 360º" />
        <Atalho to="/motorista/contrato" icon={FileSignature} label="Contrato" sublabel="PDF e termos oficiais" />
        <Atalho to="/motorista/documentos" icon={FileText} label="Documentos" sublabel="CNH e comprovantes" />
        <Atalho to="/motorista/lojinha" icon={ShoppingBag} label="Lojinha" sublabel="Acessórios e cabos EV" />
        <Atalho to="/motorista/suporte" icon={LifeBuoy} label="Suporte 24h" sublabel="Chamados direto c/ equipe" />
      </div>
    </div>
  );
}
