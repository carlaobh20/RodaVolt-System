import { Link, useNavigate } from 'react-router-dom';
import {
  Bell,
  Car,
  ChevronRight,
  ClipboardCheck,
  Compass,
  FileCheck2,
  FileText,
  LifeBuoy,
  Package,
  ShoppingBag,
  Siren,
  User,
  type LucideIcon,
} from 'lucide-react';
import { useCurrentUsuario } from '@/shared/hooks/useCurrentUsuario';
import { cn } from '@/shared/lib/utils';
import { Secao } from '../components/ui';
import { ZeVoltDica } from '../components/ZeVoltGuia';
import { resetarBoasVindas } from '../lib/zeVoltStorage';
import { useCarrinho } from '../lib/carrinho';

type ItemMenu = {
  to: string;
  icon: LucideIcon;
  label: string;
  sublabel: string;
  badge?: number;
  destaqueSos?: boolean;
};

function ItemNavegacao({ item }: { item: ItemMenu }) {
  const Icon = item.icon;
  return (
    <Link
      to={item.to}
      className="flex min-h-14 items-center justify-between gap-3 py-2.5 transition-opacity first:pt-0 last:pb-0 hover:opacity-85"
    >
      <span className="flex min-w-0 items-center gap-3">
        <span
          className={cn(
            'inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl',
            item.destaqueSos ? 'bg-red-600 text-white' : 'bg-[#EAF3FF] text-brand-600',
          )}
        >
          <Icon className="h-4.5 w-4.5" aria-hidden />
        </span>
        <span className="min-w-0">
          <span
            className={cn(
              'block truncate text-sm font-bold',
              item.destaqueSos ? 'text-red-700 dark:text-red-300' : 'text-[#0F1D33]',
            )}
          >
            {item.label}
          </span>
          <span className="block truncate text-[11px] text-[#5B7290]">{item.sublabel}</span>
        </span>
      </span>
      <span className="flex shrink-0 items-center gap-2">
        {item.destaqueSos && (
          <span className="rounded-full bg-red-600 px-2 py-0.5 text-[10px] font-extrabold text-white">24h</span>
        )}
        {item.badge != null && item.badge > 0 && (
          <span className="rounded-full bg-brand-600 px-2 py-0.5 text-[11px] font-bold text-white">{item.badge}</span>
        )}
        <ChevronRight className="h-4.5 w-4.5 text-[#7A92B0]" aria-hidden />
      </span>
    </Link>
  );
}

export function MaisPage() {
  const navigate = useNavigate();
  const { data: usuario } = useCurrentUsuario();
  const carrinho = useCarrinho();

  const grupos: { titulo: string; itens: ItemMenu[] }[] = [
    {
      titulo: 'Carro e documentos',
      itens: [
        { to: '/motorista/carro', icon: Car, label: 'Meu carro', sublabel: 'Placa, km, autonomia e eletropostos' },
        { to: '/motorista/vistorias', icon: ClipboardCheck, label: 'Vistorias 360º', sublabel: 'Fotos guiadas e histórico do veículo' },
        { to: '/motorista/contrato', icon: FileText, label: 'Meu contrato', sublabel: 'PDF oficial, assinatura e cláusulas' },
        { to: '/motorista/documentos', icon: FileCheck2, label: 'Documentos', sublabel: 'CNH e comprovantes salvos' },
      ],
    },
    {
      titulo: 'Emergência, suporte e benefícios',
      itens: [
        {
          to: '/motorista/emergencia',
          icon: Siren,
          label: 'Emergência SOS 24h',
          sublabel: 'Sinistro, guincho, GPS crítico e 190/192',
          destaqueSos: true,
        },
        { to: '/motorista/suporte', icon: LifeBuoy, label: 'Suporte e chamados', sublabel: 'Manutenção, dúvidas e anexos com a central' },
        {
          to: '/motorista/lojinha',
          icon: ShoppingBag,
          label: 'Lojinha RodaVolt',
          sublabel: 'Cabos, suportes e acessórios para EV',
          badge: carrinho.quantidadeTotal,
        },
        { to: '/motorista/lojinha/pedidos', icon: Package, label: 'Meus pedidos', sublabel: 'Acompanhe compras da lojinha' },
      ],
    },
    {
      titulo: 'Conta e preferências',
      itens: [
        { to: '/motorista/notificacoes', icon: Bell, label: 'Notificações', sublabel: 'Avisos de cobrança, vistoria e central' },
        { to: '/motorista/perfil', icon: User, label: 'Meu perfil', sublabel: 'Dados pessoais e saída do app' },
      ],
    },
  ];

  const reverGuia = () => {
    resetarBoasVindas(usuario?.id);
    navigate('/motorista?tour=1');
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <h1 className="text-xl font-extrabold text-[#0F1D33] dark:text-white">Mais</h1>
        <button
          type="button"
          onClick={reverGuia}
          className="inline-flex items-center gap-1.5 rounded-xl border border-[#CFE3FF] bg-[#EAF3FF] px-3 py-1.5 text-xs font-bold text-brand-700 transition-colors hover:bg-[#DCEBFF] dark:border-sky-400/30 dark:bg-[#0A1E3E] dark:text-cyan-200"
        >
          <Compass className="h-3.5 w-3.5" aria-hidden />
          Tour Zé Volt
        </button>
      </div>

      <ZeVoltDica
        titulo="Zé Volt · Tudo no lugar certo"
        mensagem="Separei seu carro, contrato, vistorias 360º, SOS 24h, lojinha e suporte por categoria para você achar qualquer coisa em 2 segundos."
        acaoLabel="Rever boas-vindas do Zé Volt"
        onAcao={reverGuia}
      />

      {grupos.map((grupo) => (
        <Secao key={grupo.titulo} titulo={grupo.titulo}>
          <div className="divide-y divide-[#EDF4FF]">
            {grupo.itens.map((item) => (
              <ItemNavegacao key={item.to} item={item} />
            ))}
          </div>
        </Secao>
      ))}
    </div>
  );
}
