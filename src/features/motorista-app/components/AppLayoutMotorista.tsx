import { Suspense } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { Home, Gauge, Target, Wallet, ShoppingBag, Menu } from 'lucide-react';
import { cn } from '@/shared/lib/utils';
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
      className="fixed inset-x-0 bottom-0 z-20 border-t border-neutral-200 bg-white/95 backdrop-blur dark:border-white/10 dark:bg-neutral-950/95"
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
                  ? 'font-semibold text-brand-600 dark:text-brand-400'
                  : 'font-medium text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-300',
              )}
            >
              {ativo && (
                <span
                  aria-hidden
                  className="absolute inset-x-3 top-0 h-0.5 rounded-b-full bg-brand-600 dark:bg-brand-400"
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
  return (
    <CarrinhoProvider>
      <div className="min-h-screen bg-neutral-50 dark:bg-neutral-950">
        <header
          className="sticky top-0 z-10 border-b border-white/10 bg-[#060B14]/95 backdrop-blur"
          style={{ paddingTop: 'env(safe-area-inset-top)' }}
        >
          <div className="mx-auto flex h-13 max-w-md items-center px-4">
            <Link to="/motorista" className="inline-flex items-center" aria-label="RodaVolt — Início">
              <img
                src={rodavoltLogoOfficial}
                alt="RodaVolt"
                width={1151}
                height={353}
                className="h-7 w-auto object-contain"
              />
            </Link>
            <div className="ml-auto">
              <SinoNotificacoes dark />
            </div>
          </div>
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
