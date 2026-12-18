import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Car,
  ChevronRight,
  Compass,
  Gauge,
  Sparkles,
  Target,
  Wallet,
  X,
  Zap,
} from 'lucide-react';
import { cn } from '@/shared/lib/utils';
import zeVoltGuiaImg from '../assets/ze-volt-guia.png';
import { formatBRL, type StatusMetaLiquidaDia } from '../lib/metas';

function saudacaoPorHorario(primeiroNome?: string): string {
  const hora = new Date().getHours();
  const base = hora < 12 ? 'Bom dia' : hora < 18 ? 'Boa tarde' : 'Boa noite';
  return primeiroNome ? `${base}, ${primeiroNome}` : `${base}, Motorista`;
}

export function ZeVoltBoasVindasModal({
  aberto,
  primeiroNome,
  onFechar,
  onIrParaMeta,
  onIrParaCopiloto,
}: {
  aberto: boolean;
  primeiroNome?: string;
  onFechar: () => void;
  onIrParaMeta: () => void;
  onIrParaCopiloto: () => void;
}) {
  const [passo, setPasso] = useState(0);

  if (!aberto) return null;

  const nome = primeiroNome || 'Motorista';
  const passos = [
    {
      badge: 'Boas-vindas · Guia RodaVolt',
      titulo: `Fala, ${nome}! Eu sou o Zé Volt ⚡`,
      texto:
        'Sou seu guia e copiloto aqui no app da RodaVolt. Organizamos tudo para você controlar seu turno, seu lucro real e seu carro elétrico sem complicação.',
      destaques: [
        { icon: Gauge, label: 'Copiloto ao vivo para avaliar corridas' },
        { icon: Target, label: 'Meta diária real descontando aluguel e recarga' },
        { icon: Car, label: 'Carro, vistoria, contrato e suporte na mão' },
      ],
    },
    {
      badge: 'Passo 2 de 3 · Seu turno mais lucrativo',
      titulo: 'Escolha melhor cada corrida e bata sua meta',
      texto:
        'Na aba Copiloto, você testa R$/km e R$/h de qualquer corrida na hora com o semáforo. Na aba Meta, lança seus ganhos, recargas e contas do mês em poucos toques.',
      destaques: [
        { icon: Gauge, label: 'Semáforo verde, amarelo e vermelho na hora' },
        { icon: Target, label: 'Acompanhamento do quanto falta no bolso hoje' },
        { icon: Zap, label: 'Registro rápido de recargas e custos do mês' },
      ],
    },
    {
      badge: 'Passo 3 de 3 · Tudo sob controle',
      titulo: 'Vistoria 360º, contrato digital e SOS 24h',
      texto:
        'Faça a vistoria com fotos pelo celular, assine e consulte seu contrato digital, acompanhe semanais e acione o botão SOS 24h se precisar de apoio na rua — tudo integrado com a central.',
      destaques: [
        { icon: Wallet, label: 'Vistoria 360º com fotos direto pro prontuário' },
        { icon: Car, label: 'Contrato digital e revisão preventiva em Meu carro' },
        { icon: Compass, label: 'Suporte e Emergência SOS 24h organizados em Mais' },
      ],
    },
  ] as const;

  const atual = passos[passo];
  const ultimo = passo === passos.length - 1;

  const fecharReset = () => {
    setPasso(0);
    onFechar();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#020814]/80 p-3 backdrop-blur-sm sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="zevolt-welcome-title"
    >
      <div className="relative w-full max-w-md overflow-hidden rounded-3xl border border-sky-400/35 bg-gradient-to-b from-[#071630] via-[#0A2044] to-[#061126] text-white shadow-[0_24px_60px_rgba(2,10,28,0.85)]">
        <div
          aria-hidden
          className="pointer-events-none absolute -right-10 -top-10 h-44 w-44 rounded-full bg-[#00D4FF]/20 blur-3xl"
        />

        <button
          type="button"
          onClick={fecharReset}
          aria-label="Fechar boas-vindas"
          className="absolute right-3.5 top-3.5 z-10 inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-white/10 text-sky-100 transition hover:bg-white/20 dark:bg-white/10 dark:text-sky-100"
        >
          <X className="h-4 w-4" />
        </button>

        {/* Cabeçalho com Zé Volt dando boas-vindas */}
        <div className="relative flex items-end justify-center bg-gradient-to-b from-[#0F3168]/60 to-transparent px-5 pt-6">
          <img
            src={zeVoltGuiaImg}
            alt="Zé Volt acenando e dando boas-vindas ao aplicativo do motorista RodaVolt"
            width={339}
            height={440}
            className="h-44 w-auto object-contain drop-shadow-[0_12px_22px_rgba(0,0,0,0.45)]"
          />
        </div>

        <div className="relative space-y-3.5 px-5 pb-5 pt-2">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan-300/35 bg-cyan-400/15 px-2.5 py-0.5 text-[11px] font-bold text-cyan-200">
              <Sparkles className="h-3 w-3 text-[#00D4FF]" />
              {atual.badge}
            </span>
            <div className="flex items-center gap-1.5" aria-label={`Etapa ${passo + 1} de ${passos.length}`}>
              {passos.map((_, idx) => (
                <span
                  key={idx}
                  className={cn(
                    'h-1.5 rounded-full transition-all',
                    idx === passo ? 'w-5 bg-[#00D4FF]' : 'w-1.5 bg-white/25',
                  )}
                />
              ))}
            </div>
          </div>

          <div>
            <h2 id="zevolt-welcome-title" className="text-lg font-extrabold leading-snug text-white">
              {atual.titulo}
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-sky-100/90">{atual.texto}</p>
          </div>

          <div className="space-y-2 rounded-2xl border border-sky-400/20 bg-white/[0.06] p-3">
            {atual.destaques.map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.label} className="flex items-center gap-2.5 text-xs font-medium text-sky-50">
                  <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-[#00D4FF]/20 text-[#00D4FF]">
                    <Icon className="h-3.5 w-3.5" aria-hidden />
                  </span>
                  <span>{item.label}</span>
                </div>
              );
            })}
          </div>

          {ultimo ? (
            <div className="grid grid-cols-1 gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  fecharReset();
                  onIrParaMeta();
                }}
                className="inline-flex h-11 w-full items-center justify-center gap-1.5 rounded-xl bg-[#00D4FF] px-4 text-sm font-extrabold text-[#041226] shadow-[0_8px_22px_rgba(0,212,255,0.35)] transition hover:bg-[#3CE1FF] dark:bg-[#00D4FF] dark:text-[#041226]"
              >
                <Target className="h-4 w-4" aria-hidden />
                Organizar minha meta agora
              </button>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    fecharReset();
                    onIrParaCopiloto();
                  }}
                  className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border border-sky-300/30 bg-white/10 px-3 text-xs font-bold text-white transition hover:bg-white/20 dark:bg-white/10 dark:text-white"
                >
                  <Gauge className="h-3.5 w-3.5 text-[#00D4FF]" aria-hidden />
                  Abrir Copiloto
                </button>
                <button
                  type="button"
                  onClick={fecharReset}
                  className="inline-flex h-10 items-center justify-center rounded-xl border border-white/15 bg-transparent px-3 text-xs font-semibold text-sky-200 transition hover:bg-white/10 dark:bg-transparent dark:text-sky-200"
                >
                  Ir para o Início
                </button>
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-between gap-2 pt-1">
              {passo > 0 ? (
                <button
                  type="button"
                  onClick={() => setPasso((p) => Math.max(0, p - 1))}
                  className="inline-flex h-10 items-center justify-center rounded-xl border border-white/15 bg-white/5 px-4 text-xs font-semibold text-sky-200 transition hover:bg-white/15 dark:bg-white/5 dark:text-sky-200"
                >
                  Voltar
                </button>
              ) : (
                <button
                  type="button"
                  onClick={fecharReset}
                  className="inline-flex h-10 items-center justify-center px-3 text-xs font-medium text-sky-200/80 transition hover:text-white"
                >
                  Pular guia
                </button>
              )}
              <button
                type="button"
                onClick={() => setPasso((p) => Math.min(passos.length - 1, p + 1))}
                className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#00D4FF] px-4 text-xs font-extrabold text-[#041226] transition hover:bg-[#3CE1FF] dark:bg-[#00D4FF] dark:text-[#041226]"
              >
                Próximo <ArrowRight className="h-3.5 w-3.5" aria-hidden />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function ZeVoltGuiaHero({
  primeiroNome,
  contratoAtivo,
  contratoEmDia,
  cobrancasVencidas,
  precisaOnboardingMeta,
  temDadosMeta,
  metaLiquidaHoje,
  liquidoHoje,
  faltaLiquidaHoje,
  progressoLiquidoHoje,
  statusLiquidoHoje,
  onAbrirTour,
}: {
  primeiroNome?: string;
  contratoAtivo: boolean;
  contratoEmDia: boolean;
  cobrancasVencidas: number;
  precisaOnboardingMeta: boolean;
  temDadosMeta: boolean;
  metaLiquidaHoje: number;
  liquidoHoje: number | null;
  faltaLiquidaHoje: number;
  progressoLiquidoHoje: number;
  statusLiquidoHoje?: StatusMetaLiquidaDia;
  onAbrirTour: () => void;
}) {
  const saudacao = saudacaoPorHorario(primeiroNome);
  const pctBarra = temDadosMeta ? Math.max(0, Math.min(100, progressoLiquidoHoje)) : 0;

  let falaZeVolt: string;
  let ctaPrincipal: { label: string; to: string; icon: typeof Gauge };
  let badgeTexto: string;
  let badgeTom: 'verde' | 'ambar' | 'azul';

  if (cobrancasVencidas > 0) {
    falaZeVolt = `Você tem ${cobrancasVencidas} cobrança(s) em atraso. Dá uma olhada em Pagamentos pra deixar tudo 100% em dia.`;
    ctaPrincipal = { label: 'Ver pagamentos', to: '/motorista/pagamentos', icon: Wallet };
    badgeTexto = `${cobrancasVencidas} pendência(s)`;
    badgeTom = 'ambar';
  } else if (precisaOnboardingMeta) {
    falaZeVolt =
      'Bora montar sua meta em 2 minutinhos? Assim eu calculo quanto você precisa fazer hoje e te ajudo a escolher as melhores corridas.';
    ctaPrincipal = { label: 'Montar minha meta', to: '/motorista/meta', icon: Target };
    badgeTexto = 'Passo 1 · Sua meta';
    badgeTom = 'azul';
  } else if (temDadosMeta && (statusLiquidoHoje === 'atingida' || statusLiquidoHoje === 'superada')) {
    falaZeVolt = 'Mandou bem demais! Meta líquida de hoje garantida — tudo que entrar agora é sobra extra no bolso.';
    ctaPrincipal = { label: 'Abrir Copiloto', to: '/motorista/centro-controle?aba=corrida', icon: Gauge };
    badgeTexto = 'Meta batida ⚡';
    badgeTom = 'verde';
  } else if (temDadosMeta && (liquidoHoje == null || liquidoHoje <= 0)) {
    falaZeVolt = `Sua meta líquida hoje é ${formatBRL(metaLiquidaHoje)}. Abra o Copiloto na rua pra avaliar cada corrida pelo R$/km.`;
    ctaPrincipal = { label: 'Abrir Copiloto', to: '/motorista/centro-controle?aba=corrida', icon: Gauge };
    badgeTexto = contratoAtivo && contratoEmDia ? 'Tudo em dia' : 'Pronto pra rodar';
    badgeTom = 'azul';
  } else if (temDadosMeta && faltaLiquidaHoje > 0) {
    falaZeVolt = `Você já fez ${pctBarra}% da meta! Faltam ${formatBRL(faltaLiquidaHoje)} líquidos para fechar o turno de hoje forte.`;
    ctaPrincipal = { label: 'Lançar ganho', to: '/motorista/meta?aba=hoje', icon: Target };
    badgeTexto = `${pctBarra}% da meta`;
    badgeTom = 'azul';
  } else {
    falaZeVolt =
      'Sou o Zé Volt, seu guia aqui no app! Organizamos seu Copiloto, suas metas e seu carro elétrico num painel simples.';
    ctaPrincipal = { label: 'Abrir Copiloto', to: '/motorista/centro-controle?aba=corrida', icon: Gauge };
    badgeTexto = contratoAtivo && contratoEmDia ? 'Contrato em dia' : 'Guia ativo';
    badgeTom = 'azul';
  }

  const PrimaryIcon = ctaPrincipal.icon;

  return (
    <section className="relative overflow-hidden rounded-3xl border border-sky-400/35 bg-gradient-to-br from-[#050E20] via-[#0B2246] to-[#1352A8] p-4 text-white shadow-[0_14px_34px_rgba(6,24,58,0.45)]">
      <div
        aria-hidden
        className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-[#00D4FF]/25 blur-3xl"
      />

      {/* Topo: badge + botão Tour */}
      <div className="relative z-10 flex items-center justify-between gap-2">
        <span
          className={cn(
            'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-bold',
            badgeTom === 'verde'
              ? 'border-emerald-300/40 bg-emerald-400/20 text-emerald-200'
              : badgeTom === 'ambar'
                ? 'border-amber-300/45 bg-amber-400/20 text-amber-200'
                : 'border-cyan-300/35 bg-white/10 text-cyan-200',
          )}
        >
          <Zap className="h-3 w-3 fill-[#00D4FF] text-[#00D4FF]" aria-hidden />
          {badgeTexto}
        </span>

        <button
          type="button"
          onClick={onAbrirTour}
          className="inline-flex items-center gap-1 rounded-full border border-white/20 bg-white/10 px-2.5 py-1 text-[11px] font-semibold text-sky-100 transition hover:bg-white/20 dark:bg-white/10 dark:text-sky-100"
        >
          <Compass className="h-3 w-3 text-[#00D4FF]" aria-hidden />
          Guia
        </button>
      </div>

      {/* Corpo com Zé Volt acenando à direita */}
      <div className="relative z-10 mt-3 grid grid-cols-[minmax(0,1fr)_104px] items-end gap-2">
        <div className="min-w-0 pb-1">
          <p className="text-[11px] font-semibold text-cyan-200/90">Zé Volt · Seu guia</p>
          <h1 className="mt-0.5 text-xl font-extrabold leading-tight tracking-tight text-white">{saudacao}</h1>
          <p className="mt-1.5 text-xs leading-relaxed text-sky-100/95">{falaZeVolt}</p>
        </div>

        <div className="relative -mb-4 -mr-2 flex justify-end">
          <img
            src={zeVoltGuiaImg}
            alt="Zé Volt acenando"
            width={339}
            height={440}
            className="h-32 w-auto object-contain drop-shadow-[0_10px_18px_rgba(0,0,0,0.45)]"
          />
        </div>
      </div>

      {/* Barra de progresso financeira integrada quando há meta */}
      {temDadosMeta && (
        <div className="relative z-10 mt-3 rounded-2xl border border-white/12 bg-[#040D1E]/55 p-3 backdrop-blur-sm">
          <div className="grid grid-cols-2 gap-2">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-wide text-sky-200/80">Meta líquida hoje</p>
              <p className="text-lg font-extrabold tabular-nums text-white">{formatBRL(metaLiquidaHoje)}</p>
            </div>
            <div className="text-right">
              <p className="text-[10px] font-semibold uppercase tracking-wide text-sky-200/80">Feito hoje</p>
              <p className="text-lg font-extrabold tabular-nums text-[#00E5FF]">
                {liquidoHoje != null ? formatBRL(liquidoHoje) : 'R$ 0,00'}
              </p>
            </div>
          </div>
          <div
            className="mt-2 h-2 w-full overflow-hidden rounded-full bg-white/15"
            role="img"
            aria-label={`${pctBarra}% da meta líquida de hoje`}
          >
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#2389FF] to-[#00E5FF] shadow-[0_0_12px_rgba(0,229,255,0.65)] transition-all"
              style={{ width: `${pctBarra}%` }}
            />
          </div>
        </div>
      )}

      {/* Ações principais do hero (alto contraste explícito em claro e escuro) */}
      <div className="relative z-10 mt-3 grid grid-cols-2 gap-2">
        <Link
          to={ctaPrincipal.to}
          className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-[#00D4FF] px-3 text-xs font-extrabold text-[#041226] shadow-[0_6px_18px_rgba(0,212,255,0.3)] transition hover:bg-[#3CE1FF] dark:bg-[#00D4FF] dark:text-[#041226]"
        >
          <PrimaryIcon className="h-4 w-4 shrink-0" aria-hidden />
          <span className="truncate">{ctaPrincipal.label}</span>
        </Link>
        <Link
          to={ctaPrincipal.to === '/motorista/meta?aba=hoje' ? '/motorista/centro-controle?aba=corrida' : '/motorista/meta?aba=hoje'}
          className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border border-cyan-300/35 bg-white/10 px-3 text-xs font-bold text-white backdrop-blur transition hover:bg-white/20 dark:bg-white/10 dark:text-white"
        >
          {ctaPrincipal.to === '/motorista/meta?aba=hoje' ? (
            <>
              <Gauge className="h-4 w-4 text-[#00E5FF]" aria-hidden />
              Copiloto
            </>
          ) : (
            <>
              <Target className="h-4 w-4 text-[#00E5FF]" aria-hidden />
              Minha Meta
            </>
          )}
        </Link>
      </div>
    </section>
  );
}

export function ZeVoltDica({
  titulo = 'Dica do Zé Volt',
  mensagem,
  acaoLabel,
  acaoTo,
  onAcao,
  tom = 'azul',
}: {
  titulo?: string;
  mensagem: string;
  acaoLabel?: string;
  acaoTo?: string;
  onAcao?: () => void;
  tom?: 'azul' | 'verde' | 'ambar' | 'vermelho';
}) {
  const borda =
    tom === 'verde'
      ? 'border-emerald-200 bg-emerald-50/70 dark:border-emerald-400/30 dark:bg-emerald-500/10'
      : tom === 'ambar'
        ? 'border-amber-200 bg-amber-50/70 dark:border-amber-400/35 dark:bg-amber-500/10'
        : tom === 'vermelho'
          ? 'border-red-200 bg-red-50/80 dark:border-red-400/35 dark:bg-red-500/12'
          : 'border-[#CFE3FF] bg-[#F2F7FF] dark:border-sky-400/25 dark:bg-[#0A1A36]';

  const tituloCor =
    tom === 'vermelho'
      ? 'text-red-700 dark:text-red-300'
      : tom === 'ambar'
        ? 'text-amber-700 dark:text-amber-300'
        : tom === 'verde'
          ? 'text-emerald-700 dark:text-emerald-300'
          : 'text-brand-600 dark:text-cyan-300';

  return (
    <div className={cn('flex items-center gap-3 rounded-2xl border p-3', borda)}>
      <div className="relative h-11 w-11 shrink-0 overflow-hidden rounded-full border border-cyan-400/45 bg-gradient-to-b from-[#0C2652] to-[#061229]">
        <img
          src={zeVoltGuiaImg}
          alt="Zé Volt"
          width={339}
          height={440}
          className="h-14 w-14 max-w-none -translate-x-1.5 translate-y-0.5 object-contain"
        />
      </div>
      <div className="min-w-0 flex-1">
        <p className={cn('text-[11px] font-bold uppercase tracking-wide', tituloCor)}>{titulo}</p>
        <p className="mt-0.5 text-xs leading-snug text-[#1E3354] dark:text-sky-100">{mensagem}</p>
        {acaoLabel && acaoTo && (
          <Link
            to={acaoTo}
            className="mt-1 inline-flex items-center gap-0.5 text-[11px] font-bold text-brand-600 hover:underline dark:text-cyan-300"
          >
            {acaoLabel} <ChevronRight className="h-3 w-3" aria-hidden />
          </Link>
        )}
        {acaoLabel && !acaoTo && onAcao && (
          <button
            type="button"
            onClick={onAcao}
            className="mt-1 inline-flex items-center gap-0.5 text-[11px] font-bold text-brand-600 hover:underline dark:text-cyan-300"
          >
            {acaoLabel} <ChevronRight className="h-3 w-3" aria-hidden />
          </button>
        )}
      </div>
    </div>
  );
}

/**
 * Guia contextual passo a passo do Zé Volt usado dentro de fluxos críticos
 * (Vistoria 360º com fotos, Contrato digital, Emergência SOS e Suporte).
 */
export function ZeVoltPassoAPasso({
  badge,
  titulo,
  instrucao,
  passos,
  tom = 'azul',
}: {
  badge: string;
  titulo: string;
  instrucao: string;
  passos?: readonly string[];
  tom?: 'azul' | 'vermelho' | 'verde' | 'ambar';
}) {
  const containerClass =
    tom === 'vermelho'
      ? 'border-red-400/40 bg-gradient-to-br from-[#2B0912] via-[#450D1A] to-[#1A0710] text-white'
      : tom === 'verde'
        ? 'border-emerald-400/35 bg-gradient-to-br from-[#06221C] via-[#0B362C] to-[#071A18] text-white'
        : tom === 'ambar'
          ? 'border-amber-400/40 bg-gradient-to-br from-[#2A1905] via-[#3F2508] to-[#181006] text-white'
          : 'border-sky-400/35 bg-gradient-to-br from-[#061229] via-[#0B234A] to-[#0E3572] text-white';

  const badgeClass =
    tom === 'vermelho'
      ? 'border-red-300/40 bg-red-500/25 text-red-100'
      : tom === 'verde'
        ? 'border-emerald-300/40 bg-emerald-400/20 text-emerald-100'
        : tom === 'ambar'
          ? 'border-amber-300/40 bg-amber-400/20 text-amber-100'
          : 'border-cyan-300/35 bg-cyan-400/15 text-cyan-200';

  const numeroClass =
    tom === 'vermelho'
      ? 'bg-red-500/30 text-red-100'
      : tom === 'verde'
        ? 'bg-emerald-400/25 text-emerald-100'
        : tom === 'ambar'
          ? 'bg-amber-400/25 text-amber-100'
          : 'bg-[#00D4FF]/20 text-[#00E5FF]';

  return (
    <div className={cn('relative overflow-hidden rounded-2xl border p-3.5 shadow-[0_10px_24px_rgba(4,12,30,0.28)]', containerClass)}>
      <div className="flex items-start gap-3">
        <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-2xl border border-white/20 bg-[#051024]/70">
          <img
            src={zeVoltGuiaImg}
            alt="Zé Volt orientando"
            width={339}
            height={440}
            className="h-14 w-14 max-w-none -translate-x-1 translate-y-0.5 object-contain"
          />
        </div>
        <div className="min-w-0 flex-1">
          <span className={cn('inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide', badgeClass)}>
            <Zap className="h-2.5 w-2.5 fill-current" aria-hidden />
            {badge}
          </span>
          <p className="mt-1 text-sm font-extrabold leading-snug text-white">{titulo}</p>
          <p className="mt-0.5 text-xs leading-relaxed text-white/85">{instrucao}</p>
        </div>
      </div>

      {passos && passos.length > 0 && (
        <ol className="mt-3 space-y-1.5 border-t border-white/15 pt-2.5">
          {passos.map((texto, idx) => (
            <li key={texto} className="flex items-start gap-2 text-xs text-white/90">
              <span className={cn('mt-0.5 inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-[10px] font-extrabold', numeroClass)}>
                {idx + 1}
              </span>
              <span className="leading-snug">{texto}</span>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

export function SegmentedTabs<T extends string>({
  opcoes,
  valor,
  onChange,
  ariaLabel,
}: {
  opcoes: readonly { id: T; label: string }[];
  valor: T;
  onChange: (novo: T) => void;
  ariaLabel: string;
}) {
  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className="grid gap-1 rounded-2xl border border-[#DFECFF] bg-[#EAF3FF]/80 p-1 dark:border-sky-400/20 dark:bg-[#08152B]"
      style={{ gridTemplateColumns: `repeat(${opcoes.length}, minmax(0, 1fr))` }}
    >
      {opcoes.map((op) => {
        const ativo = op.id === valor;
        return (
          <button
            key={op.id}
            type="button"
            role="tab"
            aria-selected={ativo}
            onClick={() => onChange(op.id)}
            className={cn(
              'h-9 rounded-xl px-2 text-xs font-bold transition-all',
              ativo
                ? 'bg-white text-[#071A38] shadow-sm dark:bg-[#1558B0] dark:text-white dark:shadow-[0_4px_14px_rgba(35,137,255,0.35)]'
                : 'text-[#4A6282] hover:text-[#0F1D33] dark:text-sky-200/75 dark:hover:text-white',
            )}
          >
            {op.label}
          </button>
        );
      })}
    </div>
  );
}
