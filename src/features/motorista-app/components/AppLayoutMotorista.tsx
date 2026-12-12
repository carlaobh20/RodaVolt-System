import { Suspense } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { Home, Gauge, Target, Wallet, ShoppingBag, Menu } from 'lucide-react';
import { cn } from '@/shared/lib/utils';
import { useTheme } from '@/shared/hooks/themeContext';
import { ThemeToggleButton } from '@/shared/components/ui/theme-toggle';
import rodavoltLogoLight from '@/features/auth/assets/rodavolt-logo-preto.svg';
import rodavoltLogoOfficial from '@/features/landing/assets/rodavolt-logo-official.png';
import { CarrinhoProvider, useCarrinho } from '../lib/carrinho';
import { SkeletonPortal } from './ui';
import { SinoNotificacoes } from './SinoNotificacoes';

// Shell mobile-first do App do Motorista (Fase 2). Header enxuto + <Outlet/> num container
// max-w-md + bottom navigation fixa. safe-area-inset pra não passar por baixo do notch/home
// indicator no iOS. O carrinho da Lojinha vive num provider aqui em cima pra sobreviver à
// navegação entre abas.

const ITENS = [
  { to: '/motorista', label: 'Início', icon: Home, end: true },
  { to: '/motorista/centro-controle', label: 'Copiloto', icon: Gauge, end: false },
  { to: '/motorista/meta', label: 'Meta', icon: Target, end: false },
  { to: '/motorista/pagamentos', label: 'Pagamentos', icon: Wallet, end: false },
  { to: '/motorista/lojinha', label: 'Lojinha', icon: ShoppingBag, end: false },
  { to: '/motorista/mais', label: 'Mais', icon: Menu, end: false },
] as const;

function TabBar() {
  const carrinho = useCarrinho();
  const location = useLocation();
  return (
    <nav
      className="rv-chrome-surface fixed inset-x-0 bottom-0 z-20 border-t border-[#DFECFF] bg-white/95 backdrop-blur-md"
      style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
    >
      <div className="mx-auto flex max-w-md items-stretch justify-around">
        {ITENS.map((item) => {
          const Icon = item.icon;
          const ativo = item.end ? location.pathname === item.to : location.pathname.startsWith(item.to);
          const mostrarBadge = item.to === '/motorista/lojinha' && carrinho.quantidadeTotal > 0;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={cn(
                'relative flex flex-1 flex-col items-center gap-0.5 py-2 text-[11px] transition-colors',
                ativo
                  ? 'font-semibold text-brand-600 dark:text-[#38BDF8]'
                  : 'font-medium text-neutral-400 hover:text-neutral-600 dark:text-[#6E8EB8] dark:hover:text-[#B8D2F2]',
              )}
            >
              {ativo && (
                <span
                  aria-hidden
                  className="absolute inset-x-3 top-0 h-0.5 rounded-b-full bg-brand-600 dark:bg-gradient-to-r dark:from-[#2389FF] dark:via-[#00D4FF] dark:to-[#2389FF] dark:shadow-[0_0_10px_rgba(0,212,255,0.75)]"
                />
              )}
              <Icon className="h-5 w-5" />
              {item.label}
              {mostrarBadge && (
                <span className="absolute right-1/2 top-1 translate-x-3 rounded-full bg-brand-600 px-1.5 text-[10px] font-semibold leading-4 text-white">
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
  return (
    <CarrinhoProvider>
      <div className="rv-themed-app rv-app-bg min-h-screen bg-[#F4F8FF] text-[#0F1D33]">
        <header
          className={cn(
            'rv-chrome-surface sticky top-0 z-10 border-b backdrop-blur-md transition-colors',
            isDark
              ? 'border-sky-400/20 bg-[#050D1E]/95'
              : 'border-[#DFECFF] bg-white/95'
          )}
          style={{ paddingTop: 'env(safe-area-inset-top)' }}
        >
          <div className="mx-auto flex h-13 max-w-md items-center px-4">
            <Link to="/motorista" className="inline-flex items-center" aria-label="RodaVolt — Início">
              <img
                src={isDark ? rodavoltLogoOfficial : rodavoltLogoLight}
                alt="RodaVolt"
                className="h-7 w-auto object-contain"
              />
            </Link>
            <div className="ml-auto flex items-center gap-1.5">
              <ThemeToggleButton compact />
              <SinoNotificacoes dark={isDark} />
            </div>
          </div>
          {isDark && <span aria-hidden className="rv-electric-conduit absolute inset-x-0 bottom-0 h-[1.5px]" />}
        </header>

        <main className="mx-auto max-w-md px-4 py-4 pb-24">
          <Suspense fallback={<SkeletonPortal />}>
            <Outlet />
          </Suspense>
        </main>

        <TabBar />
      </div>
    </CarrinhoProvider>
  );
}
