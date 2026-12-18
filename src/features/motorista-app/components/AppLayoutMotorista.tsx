import { Suspense } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Home, Gauge, Target, Wallet, Menu, Radio, Siren, LogOut, Sparkles } from 'lucide-react';
import { cn } from '@/shared/lib/utils';
import { useTheme } from '@/shared/hooks/themeContext';
import { ThemeToggleButton } from '@/shared/components/ui/theme-toggle';
import { clearDevDemoSession, isDevDemoSessionActive } from '@/shared/lib/devDemoAuth';
import rodavoltLogoLight from '@/features/auth/assets/rodavolt-logo-preto.svg';
import rodavoltLogoOfficial from '@/features/landing/assets/rodavolt-logo-official.png';
import { CarrinhoProvider, useCarrinho } from '../lib/carrinho';
import { LocalizacaoMotoristaProvider } from '../lib/localizacaoProvider';
import { useLocalizacaoApp } from '../lib/localizacaoContext';
import { SkeletonPortal } from './ui';
import { SinoNotificacoes } from './SinoNotificacoes';

const ITENS = [
  { to: '/motorista', label: 'Início', icon: Home, end: true },
  { to: '/motorista/centro-controle', label: 'Copiloto', icon: Gauge, end: false },
  { to: '/motorista/meta', label: 'Meta', icon: Target, end: false },
  { to: '/motorista/pagamentos', label: 'Pagamentos', icon: Wallet, end: false },
  { to: '/motorista/mais', label: 'Mais', icon: Menu, end: false },
] as const;

const ROTAS_MAIS = [
  '/motorista/mais',
  '/motorista/carro',
  '/motorista/lojinha',
  '/motorista/contrato',
  '/motorista/vistorias',
  '/motorista/documentos',
  '/motorista/suporte',
  '/motorista/emergencia',
  '/motorista/notificacoes',
  '/motorista/perfil',
] as const;

function IndicadorGpsHeader() {
  const loc = useLocalizacaoApp();
  if (!loc.contratoId) return null;

  const ativo = loc.estadoConsentimento === 'COMPARTILHADA';

  return (
    <button
      type="button"
      onClick={() => (loc.ativado ? loc.desativar() : loc.ativar())}
      title={ativo ? 'GPS ao vivo ativo — toque para pausar' : 'Toque para compartilhar sua localização ao vivo'}
      className={cn(
        'inline-flex h-8 items-center gap-1 rounded-full border px-2 text-[11px] font-bold transition-colors',
        ativo
          ? 'border-emerald-400/50 bg-emerald-500/15 text-emerald-700 dark:border-emerald-400/45 dark:bg-emerald-500/15 dark:text-emerald-300'
          : 'border-[#CFE3FF] bg-[#F5F9FF] text-[#4A6282] hover:border-brand-400 dark:border-sky-400/25 dark:bg-[#0A1933] dark:text-sky-200',
      )}
    >
      <span className="relative flex h-2 w-2">
        {ativo && <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />}
        <span className={cn('relative inline-flex h-2 w-2 rounded-full', ativo ? 'bg-emerald-500' : 'bg-[#94A3B8]')} />
      </span>
      <Radio className="h-3 w-3" aria-hidden />
      <span>{ativo ? 'GPS' : 'Off'}</span>
    </button>
  );
}

function BotaoSosHeader() {
  const location = useLocation();
  const emEmergencia = location.pathname.startsWith('/motorista/emergencia');

  return (
    <Link
      to="/motorista/emergencia"
      aria-label="Emergência SOS 24 horas"
      className={cn(
        'inline-flex h-8 items-center gap-1 rounded-full border px-2.5 text-[11px] font-extrabold tracking-wide transition-colors',
        emEmergencia
          ? 'border-red-500 bg-red-600 text-white shadow-[0_0_16px_rgba(239,68,68,0.55)] dark:bg-red-600 dark:text-white'
          : 'border-red-300 bg-red-50 text-red-700 hover:bg-red-100 dark:border-red-500/45 dark:bg-red-500/20 dark:text-red-300 dark:hover:bg-red-500/30',
      )}
    >
      <Siren className="h-3.5 w-3.5 shrink-0" aria-hidden />
      <span>SOS</span>
    </Link>
  );
}

function TabBar() {
  const carrinho = useCarrinho();
  const location = useLocation();
  return (
    <nav
      aria-label="Navegação principal do aplicativo"
      className="rv-chrome-surface fixed inset-x-0 bottom-0 z-20 border-t border-[#DFECFF] bg-white/95 backdrop-blur-md"
      style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
    >
      <div className="mx-auto flex max-w-md items-stretch justify-around">
        {ITENS.map((item) => {
          const Icon = item.icon;
          const ativo = item.end
            ? location.pathname === item.to
            : item.to === '/motorista/mais'
              ? ROTAS_MAIS.some((prefix) => location.pathname.startsWith(prefix))
              : location.pathname.startsWith(item.to);
          const mostrarBadge = item.to === '/motorista/mais' && carrinho.quantidadeTotal > 0;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={cn(
                'relative flex min-h-[56px] flex-1 flex-col items-center justify-center gap-0.5 py-2 text-[11px] transition-colors',
                ativo
                  ? 'font-bold text-brand-600 dark:text-[#38BDF8]'
                  : 'font-medium text-neutral-400 hover:text-neutral-600 dark:text-[#6E8EB8] dark:hover:text-[#B8D2F2]',
              )}
            >
              {ativo && (
                <span
                  aria-hidden
                  className="absolute inset-x-3 top-0 h-0.5 rounded-b-full bg-brand-600 dark:bg-gradient-to-r dark:from-[#2389FF] dark:via-[#00D4FF] dark:to-[#2389FF] dark:shadow-[0_0_10px_rgba(0,212,255,0.75)]"
                />
              )}
              <Icon className="h-5 w-5" aria-hidden />
              {item.label}
              {mostrarBadge && (
                <span className="absolute right-1/2 top-1.5 translate-x-3 rounded-full bg-brand-600 px-1.5 text-[10px] font-bold leading-4 text-white">
                  {carrinho.quantidadeTotal}
                </span>
              )}
            </NavLink>
          );
        })}
      </div>
    </nav>
  );
}

export function AppLayoutMotorista() {
  const { isDark } = useTheme();
  const navigate = useNavigate();
  const modoTeste = isDevDemoSessionActive();

  function sairDoTeste() {
    clearDevDemoSession();
    navigate('/login', { replace: true });
  }

  return (
    <CarrinhoProvider>
      <LocalizacaoMotoristaProvider>
        <div className="rv-themed-app rv-app-bg min-h-screen bg-[#F4F8FF] text-[#0F1D33]">
          <header
            className={cn(
              'rv-chrome-surface sticky top-0 z-20 border-b backdrop-blur-md transition-colors',
              isDark ? 'border-sky-400/20 bg-[#050D1E]/95' : 'border-[#DFECFF] bg-white/95',
            )}
            style={{ paddingTop: 'env(safe-area-inset-top)' }}
          >
            <div className="mx-auto flex h-14 max-w-md items-center gap-1.5 px-3.5">
              <Link to="/motorista" className="inline-flex shrink-0 items-center" aria-label="RodaVolt — Início">
                <img
                  src={isDark ? rodavoltLogoOfficial : rodavoltLogoLight}
                  alt="RodaVolt"
                  className="h-6 w-auto object-contain sm:h-7"
                />
              </Link>
              <ThemeToggleButton />
              <div className="ml-auto flex items-center gap-1.5">
                <BotaoSosHeader />
                <IndicadorGpsHeader />
                <SinoNotificacoes dark={isDark} />
              </div>
            </div>
            {isDark && <span aria-hidden className="rv-electric-conduit absolute inset-x-0 bottom-0 h-[1.5px]" />}
          </header>

          {modoTeste && (
            <div className="border-b border-amber-300/60 bg-amber-50/95 px-3.5 py-1.5 text-amber-950 dark:border-amber-400/30 dark:bg-amber-500/15 dark:text-amber-100">
              <div className="mx-auto flex max-w-md items-center justify-between gap-2 text-[11px]">
                <span className="inline-flex min-w-0 items-center gap-1.5 font-semibold">
                  <Sparkles className="h-3.5 w-3.5 shrink-0 text-amber-600 dark:text-amber-300" aria-hidden />
                  <span className="truncate">Acesso teste · Dados demonstrativos</span>
                </span>
                <button
                  type="button"
                  onClick={sairDoTeste}
                  className="inline-flex shrink-0 items-center gap-1 rounded-full border border-amber-400/60 bg-white/80 px-2.5 py-0.5 text-[10px] font-extrabold text-amber-900 transition-colors hover:bg-white dark:border-amber-300/40 dark:bg-amber-400/20 dark:text-amber-100"
                >
                  <LogOut className="h-3 w-3" aria-hidden />
                  Sair
                </button>
              </div>
            </div>
          )}

          <main className="mx-auto max-w-md px-4 py-4 pb-24">
            <Suspense fallback={<SkeletonPortal />}>
              <Outlet />
            </Suspense>
          </main>

          <TabBar />
        </div>
      </LocalizacaoMotoristaProvider>
    </CarrinhoProvider>
  );
}
