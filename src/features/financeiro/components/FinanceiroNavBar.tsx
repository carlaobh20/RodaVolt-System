import { ModuleSubNav, type ModuleSubNavItem } from '@/shared/components/ui/module-sub-nav';

const FINANCEIRO_ITEMS: ModuleSubNavItem[] = [
  { to: '/financeiro', label: 'Visão Geral e Custos', end: true },
  { to: '/financeiro/lancamentos', label: 'Lançamentos' },
  { to: '/financeiro/pagamentos', label: 'Pagamentos' },
  { to: '/financeiro/contas-bancarias', label: 'Contas Bancárias' },
  { to: '/financeiro/centros-custo', label: 'Centros de Custo' },
];

export function FinanceiroNavBar({ className }: { className?: string }) {
  return <ModuleSubNav items={FINANCEIRO_ITEMS} className={className} />;
}
