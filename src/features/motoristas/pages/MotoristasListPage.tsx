import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Plus, Search } from 'lucide-react';
import { buttonVariants } from '@/shared/components/ui/button';
import { Input } from '@/shared/components/ui/input';
import { Select } from '@/shared/components/ui/select';
import { useMotoristas } from '../hooks/useMotoristas';
import { StatusBadge } from '../components/StatusBadge';
import { MOTORISTA_STATUS_LABEL, type MotoristaStatus } from '../types';

// `?status=` opcional (Épico 1, Centro de Operações) — mesmo raciocínio de VeiculosListPage.
// Épico 6 — embutida como aba "Todos os Motoristas" dentro de MotoristasPage (mesmo padrão já
// usado em VeiculosListPage/FrotaPage): perdeu o próprio `<h1>`/wrapper `p-8`, só faz sentido
// montada dentro da casca de abas agora.
export function MotoristasListPage() {
  const [searchParams] = useSearchParams();
  const statusInicial = (searchParams.get('status') as MotoristaStatus | null) ?? 'todos';
  const [busca, setBusca] = useState('');
  const [status, setStatus] = useState<MotoristaStatus | 'todos'>(statusInicial);
  const { data: motoristas, isLoading, isError } = useMotoristas({ status, busca });

  return (
    <div>
      <div className="flex items-center justify-end">
        <Link to="/motoristas/novo" className={buttonVariants({})}>
          <Plus className="h-4 w-4" />
          Novo motorista
        </Link>
      </div>

      <div className="mt-4 flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[240px]">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
          <Input
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Buscar por nome, CPF ou e-mail…"
            className="pl-9"
          />
        </div>
        <Select value={status} onChange={(e) => setStatus(e.target.value as MotoristaStatus | 'todos')} className="max-w-xs">
          <option value="todos">Todos os status</option>
          {Object.entries(MOTORISTA_STATUS_LABEL).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </Select>
      </div>

      <div className="mt-6 overflow-x-auto rounded-2xl border border-[#DFECFF] bg-white shadow-[0_1px_2px_rgba(23,91,176,0.04)]">
        <table className="w-full text-left text-sm">
          <thead className="bg-[#F5F9FF] text-xs font-semibold text-[#4A6282]">
            <tr>
              <th className="px-4 py-3">Nome</th>
              <th className="px-4 py-3">CPF</th>
              <th className="px-4 py-3">Telefone</th>
              <th className="px-4 py-3">Cidade</th>
              <th className="px-4 py-3">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-200 dark:divide-neutral-800">
            {isLoading && (
              <tr>
                <td colSpan={5} className="px-4 py-6 text-center text-neutral-500">
                  Carregando…
                </td>
              </tr>
            )}
            {isError && (
              <tr>
                <td colSpan={5} className="px-4 py-6 text-center text-red-600">
                  Erro ao carregar motoristas.
                </td>
              </tr>
            )}
            {!isLoading && motoristas?.length === 0 && (
              <tr>
                <td colSpan={5} className="px-6 py-10 text-center">
                  <p className="text-sm font-semibold text-[#0F1D33]">Nenhum motorista cadastrado ainda</p>
                  <p className="mt-1 text-xs text-[#5B7290]">
                    Cadastre seu primeiro motorista para vincular ao contrato e liberar o App do Motorista.
                  </p>
                  <Link to="/motoristas/novo" className={buttonVariants({ size: 'sm', className: 'mt-4' })}>
                    <Plus className="h-3.5 w-3.5" />
                    Cadastrar primeiro motorista
                  </Link>
                </td>
              </tr>
            )}
            {motoristas?.map((motorista) => (
              <tr key={motorista.id} className="hover:bg-[#F7FAFF]">
                <td className="px-4 py-3">
                  <Link
                    to={`/motoristas/${motorista.id}`}
                    className="font-semibold text-brand-700 hover:underline"
                  >
                    {motorista.nome_completo}
                  </Link>
                </td>
                <td className="px-4 py-3 text-neutral-700 dark:text-neutral-300">{motorista.cpf}</td>
                <td className="px-4 py-3 text-neutral-700 dark:text-neutral-300">{motorista.telefone ?? '—'}</td>
                <td className="px-4 py-3 text-neutral-700 dark:text-neutral-300">{motorista.cidade ?? '—'}</td>
                <td className="px-4 py-3">
                  <StatusBadge status={motorista.status} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
