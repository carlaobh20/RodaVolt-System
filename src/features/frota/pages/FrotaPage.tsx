import { useSearchParams } from 'react-router-dom';
import { Tabs } from '@/shared/components/ui/tabs';
import { FrotaDashboardPage } from './FrotaDashboardPage';
import { VeiculosListPage } from './VeiculosListPage';
import { ComparativoFrotaTab } from '../components/ComparativoFrotaTab';
import { CentroInteligenciaFrota } from '../components/inteligencia/CentroInteligenciaFrota';

const ABAS_VALIDAS = new Set(['todos', 'dashboard', 'comparativo', 'inteligencia']);

export function FrotaPage() {
  const [searchParams] = useSearchParams();
  const tabParam = searchParams.get('tab');
  const abaInicial = tabParam && ABAS_VALIDAS.has(tabParam) ? tabParam : 'todos';

  return (
    <div className="mx-auto max-w-7xl p-4 sm:p-6 lg:p-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#0F1D33]">Frota</h1>
        <p className="mt-1 text-sm text-[#5B7290]">
          Cadastre seus veículos elétricos e acompanhe disponibilidade, manutenção, multas e retorno financeiro.
        </p>
      </div>

      <div className="mt-6">
        <Tabs
          key={abaInicial}
          defaultValue={abaInicial}
          items={[
            { value: 'todos', label: 'Meus veículos', content: <VeiculosListPage /> },
            { value: 'dashboard', label: 'Resumo da frota', content: <FrotaDashboardPage /> },
            { value: 'comparativo', label: 'Comparativo', content: <ComparativoFrotaTab /> },
            { value: 'inteligencia', label: 'Mapa e presença', content: <CentroInteligenciaFrota /> },
          ]}
        />
      </div>
    </div>
  );
}
