import { ModuleSubNav, type ModuleSubNavItem } from '@/shared/components/ui/module-sub-nav';

const LOJINHA_ITEMS: ModuleSubNavItem[] = [
  { to: '/lojinha/pedidos', label: 'Pedidos' },
  { to: '/lojinha/produtos', label: 'Produtos' },
  { to: '/lojinha/estoque', label: 'Estoque' },
];

export function LojinhaNavBar({ className }: { className?: string }) {
  return <ModuleSubNav items={LOJINHA_ITEMS} className={className} />;
}
