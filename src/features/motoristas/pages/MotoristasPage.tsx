import { useSearchParams } from 'react-router-dom';
import { Tabs } from '@/shared/components/ui/tabs';
import { MotoristasCrmPage } from './MotoristasCrmPage';
import { MotoristasListPage } from './MotoristasListPage';
import { CandidatosRodaScorePage } from './CandidatosRodaScorePage';

const ABAS_VALIDAS = new Set(['todos', 'candidatos', 'crm']);

export function MotoristasPage() {
  const [searchParams] = useSearchParams();
  const tabParam = searchParams.get('tab');
  const abaInicial = tabParam && ABAS_VALIDAS.has(tabParam) ? tabParam : 'todos';

  return (
    <div className="mx-auto max-w-7xl p-4 sm:p-6 lg:p-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#0F1D33]">Motoristas</h1>
        <p className="mt-1 text-sm text-[#5B7290]">
          Cadastro de motoristas, triagem RodaScore e acompanhamento de interessados.
        </p>
      </div>

      <div className="mt-6">
        <Tabs
          key={abaInicial}
          defaultValue={abaInicial}
          items={[
            { value: 'todos', label: 'Motoristas', content: <MotoristasListPage /> },
            { value: 'candidatos', label: 'Candidatos (RodaScore)', content: <CandidatosRodaScorePage /> },
            { value: 'crm', label: 'Funil CRM', content: <MotoristasCrmPage /> },
          ]}
        />
      </div>
    </div>
  );
}
