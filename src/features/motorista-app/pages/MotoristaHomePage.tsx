import { Link } from 'react-router-dom';
import {
  Wallet,
  ShoppingBag,
  ClipboardCheck,
  LifeBuoy,
  ChevronRight,
  Gauge,
  Target,
  Zap,
  type LucideIcon,
} from 'lucide-react';
import { useCurrentUsuario } from '@/shared/hooks/useCurrentUsuario';
import { formatMoeda, formatDataSimples } from '@/shared/lib/format';
import { VEICULO_STATUS_LABEL } from '@/features/frota/types';
import { Secao, Pill, SkeletonPortal, ErroPortal } from '../components/ui';
import { useMeuContrato } from '../hooks/useMeuContrato';
import { useMinhasCobrancas } from '../hooks/useMotoristaApp';
import { useMinhaMeta } from '../hooks/useMinhaMeta';
import { formatBRL } from '../lib/metas';
import { situacaoFinanceira } from '../lib/statusCobranca';

// Épico 11 — App do Motorista, Fase 1. Home: primeira coisa que o motorista vê. Responde
// "como está hoje na rua? meu carro tá ok? devo algo? pra onde vou?" em uma olhada.

// Atalho grande de navegação — alvo de toque generoso (min-h-20), estilo consistente.
function Atalho({ to, icon: Icon, label }: { to: string; icon: LucideIcon; label: string }) {
  return (
    <Link
      to={to}
      className="flex min-h-20 flex-col items-start justify-between rounded-2xl border border-neutral-200 bg-white p-4 transition-colors hover:border-brand-200 hover:bg-brand-50/30 dark:border-white/10 dark:bg-white/[0.03] dark:hover:bg-white/[0.06]"
    >
      <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-brand-50 text-brand-600 dark:bg-brand-500/10 dark:text-brand-400">
        <Icon className="h-5 w-5" />
      </span>
      <span className="mt-2 text-sm font-semibold text-neutral-900 dark:text-neutral-100">{label}</span>
    </Link>
  );
}

// Os 4 atalhos são sempre exibidos; ordem = frequência de uso esperada no dia a dia.
function GradeAtalhos() {
  return (
    <div className="grid grid-cols-2 gap-3">
      <Atalho to="/motorista/pagamentos" icon={Wallet} label="Pagamentos" />
      <Atalho to="/motorista/vistorias" icon={ClipboardCheck} label="Vistorias" />
      <Atalho to="/motorista/lojinha" icon={ShoppingBag} label="Lojinha" />
      <Atalho to="/motorista/suporte" icon={LifeBuoy} label="Suporte" />
    </div>
  );
}

function CardHojeNaRua() {
  const meta = useMinhaMeta();
  const d = meta.derivado;
  const temDadosMeta = !meta.carregando && !meta.erro && d != null && !d.indisponivel;
  const pctBarra = temDadosMeta ? Math.max(0, Math.min(100, d.progressoLiquidoHoje)) : 0;

  return (
    <section className="rounded-2xl border border-[#2389FF]/30 bg-gradient-to-br from-[#071426] via-[#0C254A] to-[#1558B0] p-4 text-white shadow-md shadow-[#0C254A]/15">
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-sky-200">
          <Zap className="h-3.5 w-3.5 text-[#00D4FF]" aria-hidden />
          Hoje na rua
        </span>
        {temDadosMeta && (
          <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-semibold text-white">
            {d.statusLiquidoHoje === 'atingida' || d.statusLiquidoHoje === 'superada'
              ? 'Meta batida'
              : d.statusLiquidoHoje === 'abaixo'
                ? `${pctBarra}% da meta`
                : 'Pronto pra rodar'}
          </span>
        )}
      </div>

      {temDadosMeta ? (
        <>
          <div className="mt-3 grid grid-cols-2 gap-3">
            <div>
              <p className="text-[10px] uppercase tracking-wide text-sky-200/80">Meta líquida hoje</p>
              <p className="text-2xl font-extrabold tabular-nums">{formatBRL(d.metaLiquidaHoje)}</p>
            </div>
            <div className="text-right">
              <p className="text-[10px] uppercase tracking-wide text-sky-200/80">Líquido feito</p>
              <p className="text-2xl font-extrabold tabular-nums">
                {d.liquidoHoje != null ? formatBRL(d.liquidoHoje) : '—'}
              </p>
            </div>
          </div>

          <div
            className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-white/15"
            role="img"
            aria-label={`${pctBarra}% da meta líquida de hoje`}
          >
            <div
              className="h-full rounded-full bg-[#00D4FF] transition-all"
              style={{ width: `${pctBarra}%` }}
            />
          </div>

          <p className="mt-1.5 text-xs text-sky-100/90">
            {d.faltaLiquidaHoje > 0
              ? `Faltam ${formatBRL(d.faltaLiquidaHoje)} líquidos para fechar a meta de hoje.`
              : 'Meta líquida de hoje coberta.'}
          </p>
        </>
      ) : (
        <p className="mt-2 text-sm text-sky-100/90">
          Avalie corridas pelo R$/km e R$/h em tempo real e acompanhe sua meta diária.
        </p>
      )}

      <div className="mt-3.5 grid grid-cols-2 gap-2">
        <Link
          to="/motorista/centro-controle"
          className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-white px-3 text-xs font-bold text-[#0C254A] shadow-sm transition-colors hover:bg-sky-50"
        >
          <Gauge className="h-4 w-4 text-brand-600" aria-hidden />
          Abrir Copiloto
        </Link>
        <Link
          to="/motorista/meta"
          className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border border-white/25 bg-white/10 px-3 text-xs font-semibold text-white transition-colors hover:bg-white/20"
        >
          <Target className="h-4 w-4 text-[#00D4FF]" aria-hidden />
          Lançar ganho
        </Link>
      </div>
    </section>
  );
}

export function MotoristaHomePage() {
  const { data: usuario } = useCurrentUsuario();
  const contratoResult = useMeuContrato();
  const cobrancas = useMinhasCobrancas();

  const primeiroNome = usuario?.nome_completo?.split(' ')[0];
  const saudacao = primeiroNome ? `Olá, ${primeiroNome}` : 'Olá';

  if (contratoResult.isLoading) return <SkeletonPortal />;

  // Erro do contrato: refetch das cobranças não resolve, então recarrega a página.
  if (contratoResult.isError) return <ErroPortal onRetry={() => window.location.reload()} />;

  const contrato = contratoResult.contratoAtivo;

  // Sem contrato ativo: ainda mostramos saudação, aviso e os atalhos úteis.
  if (!contrato) {
    return (
      <div className="space-y-4">
        <h1 className="text-lg font-semibold text-neutral-900 dark:text-neutral-100">{saudacao}</h1>
        <CardHojeNaRua />
        <Secao>
          <p className="text-sm text-neutral-500">Nenhum contrato ativo. Fale com a locadora.</p>
        </Secao>
        <div className="grid grid-cols-2 gap-3">
          <Atalho to="/motorista/lojinha" icon={ShoppingBag} label="Lojinha" />
          <Atalho to="/motorista/suporte" icon={LifeBuoy} label="Suporte" />
        </div>
      </div>
    );
  }

  const veiculo = contrato.veiculo;
  const nomeVeiculo = `${veiculo.marca?.nome ?? ''} ${veiculo.modelo?.nome ?? ''}`.trim() || 'Veículo';
  // Verde só quando o carro está efetivamente em uso/pronto; demais estados são neutros.
  const tomVeiculo = veiculo.status === 'alugado' || veiculo.status === 'disponivel' ? 'verde' : 'neutro';

  // Situação financeira derivada pelo motor — a tela nunca recalcula vencimento.
  const lancamentos = cobrancas.data ?? [];
  const situacao = situacaoFinanceira(lancamentos);

  return (
    <div className="space-y-4">
      <h1 className="text-lg font-semibold text-neutral-900 dark:text-neutral-100">{saudacao}</h1>

      <CardHojeNaRua />

      {/* Card "Meu carro" */}
      <Secao titulo="Meu carro" acao={<Pill tom={tomVeiculo}>{VEICULO_STATUS_LABEL[veiculo.status]}</Pill>}>
        <p className="text-base font-semibold text-neutral-900 dark:text-neutral-100">{nomeVeiculo}</p>
        <p className="text-sm text-neutral-500">{veiculo.placa}</p>
        <p className="mt-2 text-sm text-neutral-500">{veiculo.quilometragem.toLocaleString('pt-BR')} km</p>
        <Link
          to="/motorista/carro"
          className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-brand-600 hover:text-brand-700 dark:text-brand-400"
        >
          Ver meu carro <ChevronRight className="h-4 w-4" />
        </Link>
      </Secao>

      {/* Card "Minha situação" — depende das cobranças; trata loading/erro localmente
          sem derrubar o resto da Home. */}
      <Secao
        titulo="Minha situação"
        acao={
          cobrancas.isLoading || cobrancas.isError ? undefined : situacao.emDia ? (
            <Pill tom="verde">Em dia</Pill>
          ) : (
            <Pill tom="vermelho">{situacao.vencidas} em atraso</Pill>
          )
        }
      >
        {cobrancas.isLoading ? (
          <div className="h-10 animate-pulse rounded-lg bg-neutral-100 dark:bg-white/5" />
        ) : cobrancas.isError ? (
          <ErroPortal onRetry={() => cobrancas.refetch()} />
        ) : situacao.proxima ? (
          <>
            <p className="text-sm text-neutral-500">Próxima cobrança</p>
            <div className="mt-1 flex items-baseline justify-between gap-3">
              <span className="text-base font-semibold text-neutral-900 dark:text-neutral-100">
                {formatMoeda(situacao.proxima.valor)}
              </span>
              <span className="text-sm text-neutral-500">
                Vence em {formatDataSimples(situacao.proxima.data_prevista)}
              </span>
            </div>
            <Link
              to="/motorista/pagamentos"
              className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-brand-600 hover:text-brand-700 dark:text-brand-400"
            >
              Ver pagamentos <ChevronRight className="h-4 w-4" />
            </Link>
          </>
        ) : (
          <p className="text-sm text-neutral-500">Nenhuma cobrança em aberto.</p>
        )}
      </Secao>

      {/* Atalhos grandes */}
      <GradeAtalhos />
    </div>
  );
}
