import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Clock, FileCheck2, Lightbulb, ShieldCheck, Sparkles, Zap } from 'lucide-react';
import { cn } from '@/shared/lib/utils';
import zeVoltGuiaImg from '@/features/motorista-app/assets/ze-volt-guia.png';
import zeVoltApontandoImg from '@/features/landing/assets/ze-volt-cta-apontando.png';
import zeVoltDocumentosImg from '../assets/ze-volt-documentos.png';
import {
  ZE_VOLT_DICAS_DOCUMENTOS,
  ZE_VOLT_ETAPAS,
  obterStatusDocumentosZeVolt,
  type ZeVoltPose,
} from '../lib/zeVoltEtapas';

function imagemPorPose(pose: ZeVoltPose): { src: string; alt: string } {
  if (pose === 'documentos') {
    return {
      src: zeVoltDocumentosImg,
      alt: 'Zé Volt segurando prancheta digital de documentos fazendo sinal positivo',
    };
  }
  if (pose === 'apontando') {
    return {
      src: zeVoltApontandoImg,
      alt: 'Zé Volt apontando para orientar o preenchimento do cadastro',
    };
  }
  return {
    src: zeVoltGuiaImg,
    alt: 'Zé Volt acenando e dando boas-vindas ao cadastro RodaVolt',
  };
}

export function ZeVoltHeroBanner({ etapaAtual, totalEtapas }: { etapaAtual: number; totalEtapas: number }) {
  return (
    <div className="relative overflow-hidden bg-gradient-to-br from-[#040B1A] via-[#091C3C] to-[#0E2E63] px-4 pt-8 pb-0 sm:px-8 sm:pt-10">
      <div
        aria-hidden
        className="pointer-events-none absolute -right-20 -top-20 h-72 w-72 rounded-full bg-[#00D4FF]/20 blur-3xl"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -bottom-24 left-1/3 h-64 w-64 rounded-full bg-[#2389FF]/20 blur-3xl"
      />

      <div className="relative mx-auto grid max-w-6xl grid-cols-[minmax(0,1fr)_116px] items-end gap-4 sm:grid-cols-[minmax(0,1fr)_168px] lg:grid-cols-[minmax(0,1fr)_210px]">
        <div className="pb-8 sm:pb-10">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan-300/35 bg-cyan-400/15 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-cyan-200">
            <Zap className="h-3.5 w-3.5 fill-[#00D4FF] text-[#00D4FF]" aria-hidden />
            Guia Zé Volt · Fila de espera oficial
          </span>

          <h1 className="mt-3 text-2xl font-black leading-tight text-white sm:text-4xl">
            Entre na fila do seu carro elétrico
          </h1>

          <p className="mt-2 max-w-xl text-sm leading-relaxed text-sky-100/85">
            O Zé Volt te acompanha em cada passo para garantir prioridade na fila do <strong>Leapmotor B03X (0 km em breve)</strong> ou do{' '}
            <strong>GAC AION UT Elite</strong> — no aluguel semanal ou na <strong>Assinatura 36 meses (R$ 1.700/sem)</strong>.
          </p>

          <div className="mt-3 flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan-300/35 bg-cyan-400/15 px-2.5 py-0.5 text-[11px] font-semibold text-cyan-100">
              B03X (0 km): Lançamento em breve · Fila aberta
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-300/35 bg-amber-400/15 px-2.5 py-0.5 text-[11px] font-semibold text-amber-100">
              AION UT Elite: Indisponível no momento · Fila aberta
            </span>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2.5">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-semibold text-white">
              <Sparkles className="h-3.5 w-3.5 text-[#00E5FF]" aria-hidden />
              Etapa {etapaAtual} de {totalEtapas}
            </span>
            <Link
              to="/login"
              className="inline-flex items-center gap-1 rounded-full border border-cyan-300/30 bg-[#071936]/80 px-3 py-1 text-xs font-semibold text-cyan-200 transition hover:bg-[#0D2854] hover:text-white"
            >
              Já sou motorista aprovado · Entrar
              <ArrowRight className="h-3 w-3" aria-hidden />
            </Link>
          </div>
        </div>

        <div className="flex justify-end self-end">
          <img
            src={zeVoltGuiaImg}
            alt="Zé Volt dando boas-vindas ao cadastro RodaVolt"
            width={339}
            height={440}
            className="h-36 w-auto object-contain drop-shadow-[0_14px_24px_rgba(0,0,0,0.45)] sm:h-44 lg:h-48"
          />
        </div>
      </div>
    </div>
  );
}

export function ZeVoltEtapaCard({
  etapaAtual,
  primeiroNome,
  docs,
  aceitouPolitica,
}: {
  etapaAtual: number;
  primeiroNome: string | null;
  docs: Partial<Record<string, File>>;
  aceitouPolitica: boolean;
}) {
  const guia = ZE_VOLT_ETAPAS[etapaAtual] ?? ZE_VOLT_ETAPAS[1];
  const img = imagemPorPose(guia.pose);
  const ehEtapaDocs = etapaAtual === 8;
  const statusDocs = ehEtapaDocs ? obterStatusDocumentosZeVolt(docs, aceitouPolitica, primeiroNome) : null;

  const tituloPersonalizado =
    etapaAtual > 1 && primeiroNome && !ehEtapaDocs ? `${primeiroNome}, ${guia.titulo.charAt(0).toLowerCase()}${guia.titulo.slice(1)}` : guia.titulo;

  return (
    <div className="mb-6 overflow-hidden rounded-2xl border border-[#CFE3FF] bg-gradient-to-br from-[#F2F8FF] via-[#F8FBFF] to-[#EAF4FF] p-4 shadow-sm sm:p-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
        {/* Retrato do Zé Volt com fundo elétrico para destacar o uniforme */}
        <div className="flex items-center gap-3 sm:block sm:shrink-0">
          <div className="relative flex h-20 w-20 shrink-0 items-end justify-center overflow-hidden rounded-2xl border border-[#2389FF]/35 bg-gradient-to-b from-[#0C2652] via-[#091D3E] to-[#051024] shadow-[0_8px_18px_rgba(12,38,82,0.25)] sm:h-24 sm:w-24">
            <div aria-hidden className="pointer-events-none absolute -top-4 h-12 w-12 rounded-full bg-[#00D4FF]/25 blur-xl" />
            <img
              src={img.src}
              alt={img.alt}
              className="relative h-[92%] w-auto object-contain object-bottom drop-shadow-[0_6px_12px_rgba(0,0,0,0.4)]"
            />
          </div>
          <div className="min-w-0 sm:hidden">
            <span className="inline-flex items-center gap-1 rounded-full bg-[#2389FF]/12 px-2.5 py-0.5 text-[11px] font-bold text-[#1464CC]">
              <Zap className="h-3 w-3 fill-[#2389FF] text-[#2389FF]" aria-hidden />
              Zé Volt orienta
            </span>
            <p className="mt-1 text-sm font-extrabold leading-snug text-[#0C1E3A]">{tituloPersonalizado}</p>
          </div>
        </div>

        {/* Texto de orientação do passo */}
        <div className="min-w-0 flex-1">
          <div className="hidden flex-wrap items-center justify-between gap-2 sm:flex">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#2389FF]/12 px-2.5 py-0.5 text-[11px] font-bold text-[#1464CC]">
              <Zap className="h-3 w-3 fill-[#2389FF] text-[#2389FF]" aria-hidden />
              Zé Volt · {guia.badge}
            </span>
            {statusDocs && (
              <span
                className={cn(
                  'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold',
                  statusDocs.tudoPronto
                    ? 'bg-emerald-100 text-emerald-800'
                    : 'bg-amber-100 text-amber-800',
                )}
              >
                <FileCheck2 className="h-3.5 w-3.5" aria-hidden />
                {statusDocs.anexadosObrigatorios}/{statusDocs.totalObrigatorios} obrigatórios
                {statusDocs.tudoPronto ? ' · Pronto!' : ''}
              </span>
            )}
          </div>

          <p className="mt-1.5 hidden text-base font-extrabold leading-snug text-[#0C1E3A] sm:block">
            {tituloPersonalizado}
          </p>

          <p className="text-sm leading-relaxed text-[#274166] sm:mt-1">
            {statusDocs ? statusDocs.falaDinamica : guia.fala}
          </p>

          <div className="mt-3 flex items-start gap-2 rounded-xl border border-[#D8E9FF] bg-white/85 px-3 py-2 text-xs text-[#2B466E]">
            <Lightbulb className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#2389FF]" aria-hidden />
            <span>
              <strong className="font-semibold text-[#0C1E3A]">Dica do Zé Volt:</strong> {guia.dica}
            </span>
          </div>
        </div>
      </div>

      {/* Checklist visual extra na Etapa 8 (Envio de documentos) */}
      {ehEtapaDocs && statusDocs && (
        <div className="mt-4 border-t border-[#D3E5FF] pt-3.5">
          <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-bold uppercase tracking-wide text-[#1464CC]">
              Checklist rápido para seus documentos passarem de primeira
            </p>
            <span
              className={cn(
                'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold sm:hidden',
                statusDocs.tudoPronto ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800',
              )}
            >
              <FileCheck2 className="h-3.5 w-3.5" aria-hidden />
              {statusDocs.anexadosObrigatorios}/{statusDocs.totalObrigatorios} obrigatórios
            </span>
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            {ZE_VOLT_DICAS_DOCUMENTOS.map((item) => (
              <div
                key={item.titulo}
                className="flex items-start gap-2 rounded-xl border border-[#DCEBFF] bg-white/90 p-2.5"
              >
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#00A86B]" aria-hidden />
                <div className="min-w-0">
                  <p className="text-xs font-bold text-[#0C1E3A]">{item.titulo}</p>
                  <p className="mt-0.5 text-[11px] leading-snug text-[#476082]">{item.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export function ZeVoltCadastroRecebido({ primeiroNome }: { primeiroNome: string | null }) {
  const proximosPassos = [
    {
      icon: FileCheck2,
      titulo: 'Conferência dos seus documentos',
      desc: 'Nossa equipe analisa seus dados, CNH e comprovante de residência para aprovar sua entrada prioritária na fila.',
    },
    {
      icon: Clock,
      titulo: 'Prioridade na fila do B03X (0 km) ou AION UT',
      desc: 'Avisamos você em primeira mão no WhatsApp ou e-mail assim que o carro da sua fila liberar.',
    },
    {
      icon: ShieldCheck,
      titulo: 'Contrato, acesso ao app + retirada do elétrico',
      desc: 'Aprovado e com carro liberado, fechamos aluguel ou Assinatura 36m e liberamos seu login com o Zé Volt.',
    },
  ];

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#F4F8FF] px-4 py-10">
      <div className="w-full max-w-lg overflow-hidden rounded-3xl border border-[#CFE3FF] bg-white shadow-[0_18px_50px_rgba(9,28,60,0.12)]">
        <div className="relative flex flex-col items-center bg-gradient-to-br from-[#040B1A] via-[#091C3C] to-[#113C7A] px-6 pt-6 text-center text-white">
          <div aria-hidden className="pointer-events-none absolute -top-12 h-40 w-40 rounded-full bg-[#00D4FF]/25 blur-3xl" />
          <span className="relative inline-flex items-center gap-1.5 rounded-full border border-emerald-300/40 bg-emerald-400/20 px-3 py-1 text-xs font-bold text-emerald-200">
            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden />
            Cadastro e documentos enviados!
          </span>
          <img
            src={zeVoltGuiaImg}
            alt="Zé Volt comemorando o envio do cadastro RodaVolt"
            width={339}
            height={440}
            className="relative mt-4 h-44 w-auto object-contain drop-shadow-[0_14px_24px_rgba(0,0,0,0.45)]"
          />
        </div>

        <div className="p-6 text-center sm:p-8">
          <h1 className="text-2xl font-black text-[#0C1E3A]">
            {primeiroNome ? `Show de bola, ${primeiroNome}! Você está na fila!` : 'Show de bola! Você está na fila de espera!'}
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-[#476082]">
            Eu já encaminhei seus dados e documentos para a equipe da RodaVolt. Assim que sua análise for aprovada, você
            entra com prioridade na fila escolhida — fica de olho no WhatsApp e e-mail!
          </p>

          <div className="mt-6 space-y-3 rounded-2xl border border-[#DCEBFF] bg-[#F5F9FF] p-4 text-left">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#1464CC]">O que acontece agora</p>
            {proximosPassos.map((passo) => {
              const Icon = passo.icon;
              return (
                <div key={passo.titulo} className="flex items-start gap-3">
                  <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#2389FF]/12 text-[#1B6FDB]">
                    <Icon className="h-4 w-4" aria-hidden />
                  </span>
                  <div>
                    <p className="text-xs font-bold text-[#0C1E3A]">{passo.titulo}</p>
                    <p className="text-xs text-[#476082]">{passo.desc}</p>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
            <Link
              to="/"
              className="inline-flex h-11 flex-1 items-center justify-center rounded-xl bg-[#2389FF] px-5 text-sm font-bold text-white transition hover:bg-[#1B6FDB]"
            >
              Voltar ao site
            </Link>
            <Link
              to="/login"
              className="inline-flex h-11 flex-1 items-center justify-center gap-1.5 rounded-xl border border-[#CFE3FF] bg-[#F2F7FF] px-5 text-sm font-bold text-[#1464CC] transition hover:bg-[#E4F0FF]"
            >
              Já tenho acesso
              <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
