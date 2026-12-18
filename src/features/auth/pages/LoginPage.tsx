import { useState, type FormEvent } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import {
  Eye,
  EyeOff,
  ArrowLeft,
  ArrowRight,
  ShieldCheck,
  Zap,
  Camera,
  FileSignature,
  Siren,
  Gauge,
} from 'lucide-react';
import { Button } from '@/shared/components/ui/button';
import { Input } from '@/shared/components/ui/input';
import { Label } from '@/shared/components/ui/label';
import { cn } from '@/shared/lib/utils';
import { supabase } from '@/shared/lib/supabase';
import {
  DEV_DEMO_EMAIL,
  DEV_DEMO_PASSWORD,
  isDevDemoSessionActive,
  startDevDemoSession,
  tryDevDemoSignIn,
} from '@/shared/lib/devDemoAuth';
import { useAuth } from '@/app/providers/AuthProvider';
import rodavoltLogoOfficial from '@/features/landing/assets/rodavolt-logo-official.png';
import zeVoltGuiaImg from '@/features/motorista-app/assets/ze-volt-guia.png';
import rodavoltLogoPreto from '../assets/rodavolt-logo-preto.svg';
import motoristaPhoto from '../assets/motorista-login.jpg';

// Redesign visual da tela de login (pedido do Carlos, com mockup de referência),
// mantendo 100% da lógica de autenticação original abaixo intacta: handleSubmit,
// signInWithPassword, mensagem de erro, redirecionamento pós-login (useAuth +
// <Navigate>) e o link de recuperação de senha. O único estado novo é
// `showPassword`, puramente visual (mostrar/ocultar senha), sem nenhum efeito
// sobre Supabase/sessão.
//
// Esta tela é compartilhada por motorista E staff (rota única /login — ver
// ProtectedRoute.tsx), por isso o texto evita "Portal do Motorista" ou algo
// que só faça sentido pra um dos dois perfis; segue exatamente a copy que o
// Carlos pediu.
//
// Logo: o arquivo oficial (rodavolt-logo.svg) só existe em ícone azul #2389FF +
// wordmark branco, pensado pra fundo escuro — é o que fica direto sobre a foto.
// A pedido do Carlos, o painel branco do formulário usa uma segunda versão
// (rodavolt-logo-preto.svg) idêntica em traço/proporção/tipografia, só com o
// preenchimento do wordmark trocado de branco pra preto (o ícone continua o
// mesmo azul da marca) — pensada especificamente pra fundo claro, sem chip
// escuro por trás.
//
// Selo "Acesso administrativo" (pedido do Carlos): quando essa mesma tela é
// aberta via /admin (ver router.tsx — é só um alias de rota, não uma tela
// nova), mostramos um selinho acima do título deixando claro que aquele
// endereço é pra quem administra a empresa. Puramente visual — detectado
// pelo pathname da URL, sem nenhuma mudança na autenticação/Supabase.
export function LoginPage() {
  const { session, loading } = useAuth();
  const location = useLocation();
  const isAdminRoute = location.pathname === '/admin';
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  if (!loading && session) {
    return <Navigate to={isDevDemoSessionActive() ? '/motorista' : '/'} replace />;
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    if (tryDevDemoSignIn(email, password)) {
      setSubmitting(false);
      return;
    }
    const { error: signInError } = await supabase.auth.signInWithPassword({ email, password });
    setSubmitting(false);
    if (signInError) {
      setError('E-mail ou senha inválidos.');
    }
  }

  // Força aparência clara mesmo com o navegador/SO em modo escuro: o Input
  // compartilhado tem um variant dark: (fundo quase preto) que ficava ativando
  // sozinho e deixando os campos ilegíveis — aqui a tela é sempre clara.
  const inputClassName =
    'h-11 border-neutral-300 bg-white text-[15px] text-neutral-900 placeholder:text-neutral-400 dark:border-neutral-300 dark:bg-white dark:text-neutral-900 dark:placeholder:text-neutral-400 focus-visible:ring-[#2389FF] focus-visible:ring-offset-0';

  return (
    <div className="flex min-h-screen flex-col lg:flex-row">
      {/* Coluna da foto — banner compacto com Zé Volt no mobile, painel de ~55% no desktop */}
      <div className="relative h-56 w-full overflow-hidden bg-[#040812] sm:h-64 lg:h-auto lg:w-[55%]">
        <img
          src={motoristaPhoto}
          alt="Zé Volt sorridente mostrando o app RodaVolt no celular, dentro do carro elétrico"
          className="absolute inset-0 h-full w-full object-cover object-[30%_22%] sm:object-[30%_30%] lg:object-[30%_38%]"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#040A18]/92 via-[#040A18]/20 to-[#040A18]/45 lg:bg-gradient-to-t lg:from-[#040A18]/95 lg:via-[#040A18]/15 lg:to-[#040A18]/50" />
        <span aria-hidden className="rv-electric-conduit absolute inset-x-0 bottom-0 h-[2px] lg:hidden" />

        <div className="relative flex h-full flex-col justify-between p-5 sm:p-7 lg:p-12">
          <div className="flex items-center justify-between gap-2">
            <img
              src={rodavoltLogoOfficial}
              alt="RodaVolt"
              width={1151}
              height={353}
              className="h-8 w-auto object-contain lg:h-11"
            />
            <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan-300/35 bg-[#071936]/80 px-2.5 py-1 text-[11px] font-bold text-cyan-200 backdrop-blur-sm lg:hidden">
              <Zap className="h-3 w-3 fill-[#00D4FF] text-[#00D4FF]" aria-hidden />
              Zé Volt · Guia
            </span>
          </div>

          <div className="lg:hidden">
            <h2 className="text-xl font-black leading-tight text-white">
              Seu elétrico, sua meta e o Zé Volt com você.
            </h2>
          </div>

          <div className="hidden max-w-lg lg:block">
            <span className="mb-3 inline-flex items-center gap-1.5 rounded-full border border-cyan-300/35 bg-[#081A38]/85 px-3 py-1 text-xs font-bold text-cyan-200 backdrop-blur-sm">
              <Zap className="h-3.5 w-3.5 fill-[#00D4FF] text-[#00D4FF]" aria-hidden />
              Zé Volt · Seu Copiloto 100% Elétrico
            </span>
            <h2 className="text-3xl font-black leading-tight text-white xl:text-4xl">
              Sua próxima jornada
              <br />
              começa aqui.
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-sky-100/85">
              Copiloto de corridas, vistoria 360º com fotos, contrato digital e botão de emergência SOS 24h integrados direto à central RodaVolt.
            </p>
            <div className="mt-5 grid grid-cols-2 gap-2.5">
              {[
                { icon: Gauge, label: 'Copiloto & Meta líquida' },
                { icon: Camera, label: 'Vistoria 360º com fotos' },
                { icon: FileSignature, label: 'Contrato digital na mão' },
                { icon: Siren, label: 'SOS 24h com GPS ao vivo' },
              ].map((item) => (
                <div
                  key={item.label}
                  className="flex items-center gap-2 rounded-xl border border-sky-300/20 bg-[#06152E]/75 px-3 py-2 text-xs font-semibold text-sky-50 backdrop-blur-sm"
                >
                  <item.icon className="h-3.5 w-3.5 shrink-0 text-[#00D4FF]" aria-hidden />
                  <span className="truncate">{item.label}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Coluna do formulário */}
      <div className="flex flex-1 items-center justify-center bg-white px-6 py-7 sm:px-10 sm:py-10">
        <div className="w-full max-w-[400px]">
          <img src={rodavoltLogoPreto} alt="Rodavolt" className="mb-5 hidden h-10 w-auto sm:h-11 lg:block" />

          {isAdminRoute && (
            <div className="mb-3 inline-flex items-center gap-1.5 rounded-full bg-[#2389FF]/10 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-[#2389FF]">
              <ShieldCheck className="h-3.5 w-3.5" />
              Acesso administrativo
            </div>
          )}

          <h1 className="text-2xl font-extrabold tracking-tight text-[#0F1D33] sm:text-[28px]">Bom ter você de volta.</h1>
          <p className="mt-1 text-sm text-[#5B7290]">
            {isAdminRoute
              ? 'Área restrita à administração da RodaVolt.'
              : 'Entre no aplicativo para acompanhar seu carro elétrico e seu turno.'}
          </p>

          {/* Guia compacto do Zé Volt orientando o login */}
          <div className="mt-5 flex items-center gap-3 rounded-2xl border border-[#CFE3FF] bg-gradient-to-r from-[#F0F7FF] to-[#E6F1FF]/70 p-3.5">
            <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-full border-2 border-[#00D4FF]/60 bg-gradient-to-b from-[#0C2652] to-[#061229] shadow-sm">
              <img
                src={zeVoltGuiaImg}
                alt="Zé Volt orientando seu acesso"
                width={339}
                height={440}
                className="h-14 w-14 max-w-none -translate-x-1 translate-y-0.5 object-contain"
              />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-[11px] font-extrabold uppercase tracking-wide text-[#1B6FDB]">
                {isAdminRoute ? 'Zé Volt · Painel Administrativo' : 'Zé Volt · Passo a passo do acesso'}
              </p>
              <p className="mt-0.5 text-xs leading-snug text-[#1E3354]">
                {isAdminRoute
                  ? 'Acesso exclusivo para gestão de frota, atendimento ao motorista, financeiro e contratos.'
                  : 'Use o e-mail e a senha do seu cadastro aprovado. Lá dentro eu te guio em vistorias, contrato, metas e SOS 24h!'}
              </p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <Label htmlFor="email">E-mail</Label>
              <Input
                id="email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="username"
                placeholder="Seu e-mail"
                className={inputClassName}
              />
            </div>

            <div>
              <Label htmlFor="password">Senha</Label>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="current-password"
                  placeholder="Sua senha"
                  className={cn(inputClassName, 'pr-10')}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                  aria-pressed={showPassword}
                  className="absolute inset-y-0 right-0 flex w-10 items-center justify-center text-neutral-400 hover:text-neutral-600"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              <Link to="/recuperar-senha" className="mt-2 inline-block text-sm text-[#2389FF] hover:underline">
                Esqueci minha senha
              </Link>
            </div>

            {error && (
              <p role="alert" className="text-sm text-red-600">
                {error}
              </p>
            )}

            <Button
              type="submit"
              disabled={submitting}
              className="h-11 w-full bg-[#2389FF] text-[15px] font-semibold text-white hover:bg-[#1B6FDB] focus-visible:ring-[#2389FF] focus-visible:ring-offset-0"
            >
              {submitting ? 'Entrando…' : 'Entrar'}
            </Button>
          </form>

          {!isAdminRoute && (
            <div className="mt-5 rounded-2xl border border-[#CFE3FF] bg-[#F2F7FF] p-3.5">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wide text-[#1B6FDB]">
                  <Zap className="h-3.5 w-3.5 fill-[#2389FF] text-[#2389FF]" aria-hidden />
                  Acesso Teste · App do Motorista
                </span>
                <span className="rounded-full bg-[#2389FF]/12 px-2 py-0.5 text-[10px] font-bold text-[#1B6FDB]">
                  Demonstração
                </span>
              </div>
              <p className="mt-1 text-xs leading-snug text-[#4A6282]">
                Explore todas as telas do motorista (Zé Volt, Copiloto, Vistoria 360º, Contrato e SOS 24h) com dados de teste.
              </p>
              <button
                type="button"
                onClick={() => startDevDemoSession()}
                className="mt-2.5 inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-[#071A38] px-4 text-xs font-extrabold text-white transition-colors hover:bg-[#0D2B5C]"
              >
                <Zap className="h-3.5 w-3.5 fill-[#00D4FF] text-[#00D4FF]" aria-hidden />
                Entrar no App do Motorista (Teste)
                <ArrowRight className="h-3.5 w-3.5" aria-hidden />
              </button>
              <p className="mt-2 text-center text-[11px] text-[#5B7290]">
                Ou entre com <strong className="font-semibold text-[#0F1D33]">{DEV_DEMO_EMAIL}</strong> · senha{' '}
                <strong className="font-semibold text-[#0F1D33]">{DEV_DEMO_PASSWORD}</strong>
              </p>
            </div>
          )}

          {!isAdminRoute && (
            <div className="mt-4 rounded-xl border border-neutral-200 bg-neutral-50 px-4 py-3 text-center">
              <p className="text-xs text-neutral-600">Ainda não aluga com a RodaVolt?</p>
              <Link
                to="/quero-alugar"
                className="mt-1 inline-flex items-center gap-1 text-sm font-bold text-[#2389FF] hover:underline"
              >
                Quero meu carro agora
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          )}

          <Link
            to="/"
            className="mt-6 inline-flex items-center gap-1.5 text-sm text-neutral-500 hover:text-neutral-700"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Voltar ao site
          </Link>
        </div>
      </div>
    </div>
  );
}
