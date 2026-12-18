import { Suspense, useEffect, useState, type ComponentType } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import {
  BarChart3,
  Car,
  ChevronDown,
  ClipboardList,
  Compass,
  FileSignature,
  Headset,
  Landmark,
  LayoutDashboard,
  LogOut,
  MapPin,
  Menu,
  PlugZap,
  Plus,
  Search,
  ShoppingBag,
  Siren,
  Target,
  UserCog,
  Users,
  Wallet,
  X,
  Zap,
} from 'lucide-react';
import { cn } from '@/shared/lib/utils';
import { supabase } from '@/shared/lib/supabase';
import { clearDevDemoSession } from '@/shared/lib/devDemoAuth';
import { useCurrentUsuario } from '@/shared/hooks/useCurrentUsuario';
import { useTheme } from '@/shared/hooks/themeContext';
import { ThemeToggleButton } from '@/shared/components/ui/theme-toggle';
import { GlobalSearchPalette } from '@/features/search/components/GlobalSearchPalette';
import {
  useChamadosAbertos,
  useDocumentosAguardando,
  useVistoriasAguardando,
} from '@/features/atendimento/hooks/useAtendimento';
import rodavoltLogoLight from '@/features/auth/assets/rodavolt-logo-preto.svg';
import rodavoltLogoOfficial from '@/features/landing/assets/rodavolt-logo-official.png';

type NavItem = {
  to: string;
  label: string;
  icon: ComponentType<{ className?: string }>;
  end?: boolean;
  ownerOnly?: boolean;
  matchPrefixes?: string[];
};

const PRIMARY_NAV: NavItem[] = [
  { to: '/', label: 'Início', icon: LayoutDashboard, end: true },
  { to: '/veiculos', label: 'Frota', icon: Car, matchPrefixes: ['/veiculos'] },
  { to: '/mapa-ao-vivo', label: 'Mapa ao Vivo', icon: MapPin, matchPrefixes: ['/mapa-ao-vivo'] },
  { to: '/motoristas', label: 'Motoristas', icon: Users, matchPrefixes: ['/motoristas'] },
  { to: '/atendimento', label: 'Atendimento Motorista', icon: Headset, matchPrefixes: ['/atendimento'] },
  {
    to: '/contratos',
    label: 'Contratos e Jurídico',
    icon: FileSignature,
    matchPrefixes: ['/contratos', '/juridico'],
  },
  {
    to: '/financeiro',
    label: 'Financeiro',
    icon: Wallet,
    matchPrefixes: ['/financeiro'],
  },
  { to: '/eletroposto', label: 'Eletroposto (Piloto)', icon: PlugZap, matchPrefixes: ['/eletroposto'] },
  { to: '/investidor', label: 'Investidor', icon: Landmark, ownerOnly: true, matchPrefixes: ['/investidor'] },
  { to: '/plano-de-acao', label: 'Plano de Ação', icon: Target, ownerOnly: true, matchPrefixes: ['/plano-de-acao'] },
  { to: '/estrategia', label: 'Estratégia', icon: Compass, ownerOnly: true, matchPrefixes: ['/estrategia'] },
];

const SECONDARY_NAV: NavItem[] = [
  { to: '/dashboard', label: 'Saúde e Patrimônio', icon: BarChart3, end: true, matchPrefixes: ['/dashboard'] },
  { to: '/operacoes/acoes', label: 'Ações Operacionais', icon: ClipboardList, matchPrefixes: ['/operacoes'] },
  { to: '/lojinha/pedidos', label: 'Lojinha', icon: ShoppingBag, matchPrefixes: ['/lojinha'] },
  { to: '/usuarios', label: 'Usuários', icon: UserCog, end: true, matchPrefixes: ['/usuarios'] },
];

function itemEstaAtivo(item: NavItem, pathname: string): boolean {
  if (item.end) return pathname === item.to;
  if (item.matchPrefixes && item.matchPrefixes.length > 0) {
    return item.matchPrefixes.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));
  }
  return pathname === item.to || pathname.startsWith(`${item.to}/`);
}

function tituloDaRota(pathname: string): string {
  if (pathname === '/') return 'Início';
  if (pathname.startsWith('/veiculos')) return 'Frota';
  if (pathname.startsWith('/mapa-ao-vivo')) return 'Mapa ao Vivo & Telemetria';
  if (pathname.startsWith('/eletroposto')) return 'Eletroposto RodaVolt (Piloto)';
  if (pathname.startsWith('/motoristas')) return 'Motoristas';
  if (pathname.startsWith('/contratos') || pathname.startsWith('/juridico')) return 'Contratos e Jurídico';
  if (pathname.startsWith('/financeiro')) return 'Financeiro';
  if (pathname.startsWith('/investidor')) return 'Painel do Investidor';
  if (pathname.startsWith('/plano-de-acao')) return 'Plano de Ação';
  if (pathname.startsWith('/estrategia')) return 'Estratégia e Simulações';
  if (pathname.startsWith('/dashboard')) return 'Saúde e Patrimônio';
  if (pathname.startsWith('/atendimento')) return 'Atendimento Motorista';
  if (pathname.startsWith('/operacoes')) return 'Ações Operacionais';
  if (pathname.startsWith('/lojinha')) return 'Lojinha';
  if (pathname.startsWith('/usuarios')) return 'Usuários';
  return 'RodaVolt';
}

function iniciaisDoNome(nome: string | null | undefined, email: string | null | undefined): string {
  const base = (nome || email || 'RV').trim();
  const partes = base.split(/\s+/).filter(Boolean);
  if (partes.length >= 2) return `${partes[0][0]}${partes[1][0]}`.toUpperCase();
  return base.slice(0, 2).toUpperCase();
}

export function AppLayout() {
  const { data: usuario } = useCurrentUsuario();
  const { isDark } = useTheme();
  const location = useLocation();
  const logoAtual = isDark ? rodavoltLogoOfficial : rodavoltLogoLight;
  const [buscaAberta, setBuscaAberta] = useState(false);
  const [menuMobileAberto, setMenuMobileAberto] = useState(false);

  const emSecundario = SECONDARY_NAV.some((item) => itemEstaAtivo(item, location.pathname));
  const [maisAberto, setMaisAberto] = useState(emSecundario);

  useEffect(() => {
    if (emSecundario) setMaisAberto(true);
  }, [emSecundario]);

  useEffect(() => {
    setMenuMobileAberto(false);
  }, [location.pathname]);

  useEffect(() => {
    function handleKey(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setBuscaAberta(true);
      }
    }
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, []);

  const isOwner = usuario?.role === 'owner' || usuario?.role === 'super_admin';
  const itensPrincipais = PRIMARY_NAV.filter((item) => !item.ownerOnly || isOwner);
  const tituloAtual = tituloDaRota(location.pathname);

  // Sincronização em tempo real com o App do Motorista (alertas SOS, vistorias e documentos)
  const vistoriasFila = useVistoriasAguardando();
  const documentosFila = useDocumentosAguardando();
  const chamadosFila = useChamadosAbertos();
  const sosAbertos = (chamadosFila.data ?? []).filter(
    (c) => c.prioridade?.toLowerCase() === 'critica' || c.assunto.toUpperCase().includes('[SOS]'),
  ).length;
  const totalAtendimentoPendente =
    (vistoriasFila.data?.length ?? 0) +
    (documentosFila.data?.length ?? 0) +
    (chamadosFila.data?.length ?? 0);

  function renderNavItem(item: NavItem) {
    const ativo = itemEstaAtivo(item, location.pathname);
    const ehAtendimento = item.to === '/atendimento';
    return (
      <NavLink
        key={item.to}
        to={item.to}
        end={item.end}
        className={cn(
          'group relative flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors',
          ativo
            ? 'bg-[#EAF3FF] text-brand-700 shadow-[inset_0_0_0_1px_#CFE3FF]'
            : 'text-[#4B617E] hover:bg-[#F5F9FF] hover:text-[#0F1D33]'
        )}
      >
        {ativo && (
          <span
            className="absolute left-0 top-2 bottom-2 w-1 rounded-r-full bg-brand-600 dark:bg-gradient-to-b dark:from-[#00D4FF] dark:to-[#2389FF] dark:shadow-[0_0_12px_rgba(0,212,255,0.75)]"
            aria-hidden="true"
          />
        )}
        <item.icon
          className={cn(
            'h-4 w-4 shrink-0',
            ativo
              ? 'text-brand-600 dark:text-[#38BDF8]'
              : 'text-[#738CA9] group-hover:text-brand-600 dark:group-hover:text-[#38BDF8]'
          )}
        />
        <span className="min-w-0 flex-1 truncate">{item.label}</span>
        {ehAtendimento && sosAbertos > 0 ? (
          <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-red-600 px-2 py-0.5 text-[10px] font-extrabold text-white shadow-xs">
            <Siren className="h-3 w-3 animate-pulse" aria-hidden />
            SOS {sosAbertos}
          </span>
        ) : ehAtendimento && totalAtendimentoPendente > 0 ? (
          <span className="inline-flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-brand-600 px-1.5 text-[10px] font-bold text-white">
            {totalAtendimentoPendente}
          </span>
        ) : null}
      </NavLink>
    );
  }

  const sidebarConteudo = (
    <div className="rv-chrome-surface flex h-full flex-col bg-white">
      <div className="relative flex items-center justify-between gap-2 border-b border-[#EAF2FF] px-5 py-4 dark:border-sky-400/15">
        <div className="flex items-center gap-2.5">
          <Link to="/" className="flex items-center focus:outline-none">
            <img src={logoAtual} alt="RodaVolt" className="h-8 w-auto object-contain" />
          </Link>
          <ThemeToggleButton />
        </div>
        <button
          type="button"
          onClick={() => setMenuMobileAberto(false)}
          aria-label="Fechar menu"
          className="rounded-lg p-1.5 text-[#526680] hover:bg-[#EDF5FF] lg:hidden"
        >
          <X className="h-5 w-5" />
        </button>
        {isDark && <span aria-hidden className="rv-electric-conduit absolute inset-x-0 bottom-0 h-[1.5px]" />}
      </div>

      <div className="px-3.5 pt-4 pb-2">
        <button
          type="button"
          onClick={() => {
            setMenuMobileAberto(false);
            setBuscaAberta(true);
          }}
          className="flex w-full items-center gap-2 rounded-xl border border-[#DCEBFF] bg-[#F6FAFF] px-3 py-2 text-xs text-[#617896] transition-colors hover:border-[#B6D4FF] hover:bg-[#EDF5FF]"
        >
          <Search className="h-3.5 w-3.5 text-brand-600" />
          <span>Buscar no sistema…</span>
          <kbd className="ml-auto rounded-md border border-[#D3E4FF] bg-white px-1.5 py-0.5 text-[10px] font-medium text-[#5B7290]">
            Ctrl K
          </kbd>
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-2" aria-label="Navegação principal">
        <p className="px-3 pb-1.5 text-[11px] font-semibold text-[#7A92B0]">Operação</p>
        <div className="space-y-1">{itensPrincipais.map(renderNavItem)}</div>

        <div className="mt-5 border-t border-[#EDF4FF] pt-4">
          <button
            type="button"
            onClick={() => setMaisAberto((prev) => !prev)}
            aria-expanded={maisAberto}
            className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-xs font-semibold text-[#647B99] transition-colors hover:bg-[#F5F9FF] hover:text-[#0F1D33]"
          >
            <span>Mais ferramentas</span>
            <ChevronDown className={cn('h-3.5 w-3.5 transition-transform duration-200', maisAberto && 'rotate-180')} />
          </button>

          {maisAberto && <div className="mt-1 space-y-1">{SECONDARY_NAV.map(renderNavItem)}</div>}
        </div>
      </nav>

      <div className="border-t border-[#EAF2FF] p-3.5">
        <div className="flex items-center gap-2.5 rounded-xl border border-[#E3EFFF] bg-[#F7FAFF] px-3 py-2.5">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-600 text-xs font-bold text-white">
            {iniciaisDoNome(usuario?.nome_completo, usuario?.email)}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-semibold text-[#0F1D33]">
              {usuario?.nome_completo || usuario?.email || 'Administrador'}
            </p>
            <p className="truncate text-[11px] text-[#647B99]">{isOwner ? 'Proprietário' : 'Equipe RodaVolt'}</p>
          </div>
          <button
            type="button"
            title="Sair"
            aria-label="Sair da conta"
            onClick={() => {
              clearDevDemoSession();
              void supabase.auth.signOut();
            }}
            className="rounded-lg p-1.5 text-[#647B99] transition-colors hover:bg-red-50 hover:text-red-600"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="rv-themed-app rv-app-bg flex min-h-screen bg-[#F4F8FF] text-[#0F1D33]">
      {/* Sidebar fixa no desktop */}
      <aside className="rv-chrome-surface sticky top-0 hidden h-screen w-64 shrink-0 border-r border-[#DFECFF] bg-white lg:block">
        {sidebarConteudo}
      </aside>

      {/* Drawer lateral no celular/tablet */}
      {menuMobileAberto && (
        <div className="fixed inset-0 z-50 flex lg:hidden" role="dialog" aria-modal="true" aria-label="Menu de navegação">
          <div
            className="fixed inset-0 bg-[#040812]/55 backdrop-blur-[3px]"
            onClick={() => setMenuMobileAberto(false)}
          />
          <aside className="rv-chrome-surface relative z-10 flex h-full w-72 max-w-[85vw] flex-col border-r border-[#DFECFF] bg-white shadow-xl">
            {sidebarConteudo}
          </aside>
        </div>
      )}

      {/* Área principal */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="rv-chrome-surface sticky top-0 z-30 flex h-14 items-center justify-between gap-3 border-b border-[#DFECFF] bg-white/90 px-4 backdrop-blur-md lg:px-8">
          <div className="flex min-w-0 items-center gap-2.5">
            <button
              type="button"
              onClick={() => setMenuMobileAberto(true)}
              aria-label="Abrir menu"
              className="rounded-lg border border-[#DCEBFF] bg-[#F6FAFF] p-1.5 text-[#1E3354] hover:bg-[#EAF3FF] lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <img src={logoAtual} alt="RodaVolt" className="h-6 w-auto object-contain lg:hidden" />
            <ThemeToggleButton className="lg:hidden" />
            <span className="hidden items-center gap-2 truncate text-sm font-semibold text-[#0F1D33] lg:inline-flex">
              <Zap
                className={cn(
                  'h-3.5 w-3.5 shrink-0',
                  isDark ? 'rv-bolt-glow fill-[#00D4FF] text-[#00D4FF]' : 'fill-brand-600/20 text-brand-600'
                )}
              />
              <span className="truncate">{tituloAtual}</span>
            </span>
          </div>

          <div className="flex items-center gap-2">
            {sosAbertos > 0 && (
              <Link
                to="/atendimento?aba=chamados"
                className="inline-flex items-center gap-1.5 rounded-full bg-red-600 px-3 py-1.5 text-xs font-extrabold text-white shadow-[0_0_16px_rgba(220,38,38,0.55)] transition-colors hover:bg-red-700"
              >
                <Siren className="h-3.5 w-3.5 animate-pulse" aria-hidden />
                <span>SOS Motorista ({sosAbertos})</span>
              </Link>
            )}
            <button
              type="button"
              onClick={() => setBuscaAberta(true)}
              aria-label="Buscar"
              className="rounded-lg border border-[#DCEBFF] bg-[#F6FAFF] p-2 text-[#4B617E] hover:bg-[#EAF3FF] lg:hidden"
            >
              <Search className="h-4 w-4" />
            </button>

            <Link
              to="/veiculos/novo"
              className="hidden items-center gap-1.5 rounded-lg border border-[#D3E4FF] bg-[#F6FAFF] px-3 py-1.5 text-xs font-medium text-brand-700 transition-colors hover:border-[#A8CCFF] hover:bg-[#EAF3FF] sm:inline-flex"
            >
              <Plus className="h-3.5 w-3.5" />
              Veículo
            </Link>
            <Link
              to="/motoristas/novo"
              className="hidden items-center gap-1.5 rounded-lg border border-[#D3E4FF] bg-[#F6FAFF] px-3 py-1.5 text-xs font-medium text-brand-700 transition-colors hover:border-[#A8CCFF] hover:bg-[#EAF3FF] md:inline-flex"
            >
              <Plus className="h-3.5 w-3.5" />
              Motorista
            </Link>
            <Link
              to="/contratos/novo"
              className="hidden items-center gap-1.5 rounded-lg bg-brand-600 px-3 py-1.5 text-xs font-medium text-white shadow-[0_1px_2px_rgba(27,111,219,0.22)] transition-colors hover:bg-brand-700 dark:shadow-[0_0_16px_rgba(35,137,255,0.4)] md:inline-flex"
            >
              <Plus className="h-3.5 w-3.5" />
              Contrato
            </Link>
          </div>
          {isDark && <span aria-hidden className="rv-electric-conduit absolute inset-x-0 bottom-0 h-[1.5px]" />}
        </header>

        <main className="min-w-0 flex-1">
          <Suspense fallback={<div className="p-8 text-sm text-[#5B7290]">Carregando…</div>}>
            <Outlet />
          </Suspense>
        </main>
      </div>

      {buscaAberta && <GlobalSearchPalette open onOpenChange={setBuscaAberta} />}
    </div>
  );
}
