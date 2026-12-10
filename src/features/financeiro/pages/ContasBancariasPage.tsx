import { useMemo } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Label } from '@/shared/components/ui/label';
import { Input } from '@/shared/components/ui/input';
import { Select } from '@/shared/components/ui/select';
import { Button } from '@/shared/components/ui/button';
import { toast } from '@/shared/components/ui/toast';
import { formatMoeda } from '@/shared/lib/format';
import { useCurrentUsuario } from '@/shared/hooks/useCurrentUsuario';
import { useContasBancarias, useCreateContaBancaria } from '../hooks/useContasBancarias';
import { usePagamentosPorEmpresa } from '../hooks/usePagamentos';
import { calcularSaldoPorConta } from '../intelligence/resumoFinanceiro';
import { contaBancariaSchema, type ContaBancariaFormInput, type ContaBancariaFormValues } from '../schemas/contaBancaria.schema';
import { FinanceiroNavBar } from '../components/FinanceiroNavBar';

export function ContasBancariasPage() {
  const { data: usuario } = useCurrentUsuario();
  const { data: contas, isLoading } = useContasBancarias();
  // Achado da auditoria do Épico 1 (Operação Perfeita, achado #2): a tela só mostrava
  // "Saldo inicial", nunca o saldo real após os pagamentos — ver calcularSaldoPorConta em
  // intelligence/resumoFinanceiro.ts pro porquê de ser sempre derivado, nunca persistido.
  const { data: todosPagamentos } = usePagamentosPorEmpresa();
  const createConta = useCreateContaBancaria();

  const saldosPorConta = useMemo(() => {
    const pagamentosPagos = (todosPagamentos ?? [])
      .filter((p) => p.status === 'pago')
      .map((p) => ({ conta_bancaria_id: p.conta_bancaria_id, valor: p.valor, tipo: p.lancamento?.tipo ?? 'despesa' }));
    return calcularSaldoPorConta(contas ?? [], pagamentosPagos);
  }, [contas, todosPagamentos]);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ContaBancariaFormInput, unknown, ContaBancariaFormValues>({
    resolver: zodResolver(contaBancariaSchema),
    defaultValues: { tipo: 'corrente', saldo_inicial: 0, ativa: true },
  });

  function onSubmit(values: ContaBancariaFormValues) {
    if (!usuario?.empresa_id) return;
    createConta.mutate(
      {
        empresaId: usuario.empresa_id,
        payload: {
          nome: values.nome,
          banco: values.banco ?? null,
          agencia: values.agencia ?? null,
          conta: values.conta ?? null,
          tipo: values.tipo,
          saldo_inicial: values.saldo_inicial,
          ativa: values.ativa,
        },
      },
      {
        onSuccess: () => {
          reset();
          toast.success('Conta bancária adicionada');
        },
        onError: (e) => toast.error('Erro ao adicionar conta bancária', (e as Error).message),
      }
    );
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6 p-4 sm:p-6 lg:p-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#0F1D33]">Contas Bancárias</h1>
        <p className="mt-1 text-sm text-[#5B7290]">Origem e destino real das movimentações financeiras.</p>
      </div>

      <FinanceiroNavBar />

      <form onSubmit={handleSubmit(onSubmit)} className="grid max-w-2xl grid-cols-1 gap-4 rounded-2xl border border-[#DFECFF] bg-white p-5 shadow-[0_1px_2px_rgba(23,91,176,0.04)] sm:grid-cols-2">
        <div>
          <Label>Nome *</Label>
          <Input {...register('nome')} placeholder="Ex.: Conta principal PJ" />
          {errors.nome && <p className="mt-1 text-xs text-red-600">{errors.nome.message}</p>}
        </div>
        <div>
          <Label>Tipo</Label>
          <Select {...register('tipo')}>
            <option value="corrente">Corrente</option>
            <option value="poupanca">Poupança</option>
            <option value="investimento">Investimento</option>
          </Select>
        </div>
        <div>
          <Label>Banco</Label>
          <Input {...register('banco')} />
        </div>
        <div>
          <Label>Saldo inicial</Label>
          <Input type="number" step="0.01" {...register('saldo_inicial')} />
        </div>
        <div className="col-span-2 flex justify-end">
          <Button type="submit" disabled={createConta.isPending}>
            {createConta.isPending ? 'Salvando…' : 'Adicionar conta'}
          </Button>
        </div>
      </form>

      <div className="overflow-x-auto rounded-2xl border border-[#DFECFF] bg-white shadow-[0_1px_2px_rgba(23,91,176,0.04)]">
        <table className="w-full text-left text-sm">
          <thead className="bg-[#F5F9FF] text-xs font-semibold text-[#4A6282]">
            <tr>
              <th className="px-4 py-3">Nome</th>
              <th className="px-4 py-3">Banco</th>
              <th className="px-4 py-3">Tipo</th>
              <th className="px-4 py-3">Saldo inicial</th>
              <th className="px-4 py-3">Saldo atual</th>
              <th className="px-4 py-3">Ativa</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-200 dark:divide-neutral-800">
            {isLoading && (
              <tr>
                <td colSpan={6} className="px-4 py-6 text-center text-neutral-500">
                  Carregando…
                </td>
              </tr>
            )}
            {!isLoading && contas?.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-6 text-center text-neutral-500">
                  Nenhuma conta cadastrada ainda.
                </td>
              </tr>
            )}
            {contas?.map((c) => (
              <tr key={c.id}>
                <td className="px-4 py-3 font-medium text-neutral-900 dark:text-neutral-100">{c.nome}</td>
                <td className="px-4 py-3 text-neutral-700 dark:text-neutral-300">{c.banco ?? '—'}</td>
                <td className="px-4 py-3 text-neutral-700 dark:text-neutral-300 capitalize">{c.tipo}</td>
                <td className="px-4 py-3 text-neutral-700 dark:text-neutral-300">{formatMoeda(c.saldo_inicial)}</td>
                <td className="px-4 py-3 font-medium text-neutral-900 dark:text-neutral-100">
                  {formatMoeda(saldosPorConta[c.id] ?? c.saldo_inicial)}
                </td>
                <td className="px-4 py-3 text-neutral-700 dark:text-neutral-300">{c.ativa ? 'Sim' : 'Não'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
