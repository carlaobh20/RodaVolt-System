import { ModuleSubNav, type ModuleSubNavItem } from '@/shared/components/ui/module-sub-nav';

const CONTRATOS_ITEMS: ModuleSubNavItem[] = [
  { to: '/contratos', label: 'Locações', end: true },
  { to: '/juridico', label: 'Painel Jurídico', end: true },
  { to: '/juridico/contratos', label: 'Minutas e Assinaturas' },
  { to: '/juridico/templates', label: 'Templates' },
  { to: '/juridico/sala-do-advogado', label: 'Sala do Advogado' },
];

export function ContratosNavBar({ className }: { className?: string }) {
  return <ModuleSubNav items={CONTRATOS_ITEMS} className={className} />;
}
