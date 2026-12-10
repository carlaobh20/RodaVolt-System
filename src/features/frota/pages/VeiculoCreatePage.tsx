import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ChevronLeft } from 'lucide-react';
import { Card, CardContent } from '@/shared/components/ui/card';
import { toast } from '@/shared/components/ui/toast';
import { useCurrentUsuario } from '@/shared/hooks/useCurrentUsuario';
import { VeiculoForm } from '../components/VeiculoForm';
import { useCreateVeiculo } from '../hooks/useVeiculos';
import type { VeiculoFormInput, VeiculoFormValues } from '../schemas/veiculo.schema';

// "Duplicar veículo" (Command Action do Cockpit, Sprint 2) navega pra cá com os campos
// não-únicos pré-preenchidos via router state — chassi/RENAVAM/placa/status ficam em branco
// de propósito, são únicos por empresa e o usuário precisa informar os do veículo novo.
type DuplicarState = { defaultValues?: Partial<VeiculoFormInput>; origemPlaca?: string };

export function VeiculoCreatePage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { defaultValues, origemPlaca } = (location.state as DuplicarState | null) ?? {};
  const { data: usuario } = useCurrentUsuario();
  const createVeiculo = useCreateVeiculo();

  function handleSubmit(values: VeiculoFormValues) {
    if (!usuario?.empresa_id) return;
    createVeiculo.mutate(
      {
        empresaId: usuario.empresa_id,
        payload: {
          ...values,
          cor: values.cor ?? null,
          autonomia_km: values.autonomia_km ?? null,
          capacidade_bateria_kwh: values.capacidade_bateria_kwh ?? null,
          data_compra: values.data_compra ?? null,
          valor_compra: values.valor_compra ?? null,
          valor_fipe: values.valor_fipe ?? null,
          valor_mercado: values.valor_mercado ?? null,
          valor_residual_estimado: values.valor_residual_estimado ?? null,
          observacoes: values.observacoes ?? null,
          // Épico 4, Parte 1 (2026-08-10).
          fornecedor: values.fornecedor ?? null,
          banco: values.banco ?? null,
          valor_entrada: values.valor_entrada ?? null,
          valor_financiado: values.valor_financiado ?? null,
          taxa_juros_am_pct: values.taxa_juros_am_pct ?? null,
          prazo_financiamento_meses: values.prazo_financiamento_meses ?? null,
          sistema_amortizacao: values.sistema_amortizacao ?? null,
          primeiro_vencimento_financiamento: values.primeiro_vencimento_financiamento ?? null,
          // Só preenchidos pelo fluxo de venda (VenderVeiculoDialog, Missão 4) — nunca no
          // cadastro inicial.
          comprador: null,
          valor_venda: null,
          data_venda: null,
        },
      },
      {
        onSuccess: (veiculo) => {
          toast.success('Veículo cadastrado', `${veiculo.placa} adicionado à frota.`);
          navigate(`/veiculos/${veiculo.id}`);
        },
        onError: (e) => toast.error('Erro ao cadastrar veículo', (e as Error).message),
      }
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6 p-4 sm:p-6 lg:p-8">
      <div>
        <Link to="/veiculos" className="mb-3 inline-flex items-center gap-1 text-xs font-medium text-[#5B7290] hover:text-brand-700">
          <ChevronLeft className="h-3.5 w-3.5" /> Voltar para Frota
        </Link>
        <h1 className="text-2xl font-bold tracking-tight text-[#0F1D33]">Novo veículo</h1>
        <p className="mt-1 text-sm text-[#5B7290]">
          {origemPlaca ? `Duplicando dados de ${origemPlaca} — confira e preencha chassi, RENAVAM e placa novos.` : 'Cadastre o veículo na frota para vincular a contratos, manutenções e financeiro.'}
        </p>
      </div>

      <Card>
        <CardContent className="pt-6">
          <VeiculoForm
            onSubmit={handleSubmit}
            isSubmitting={createVeiculo.isPending}
            submitLabel="Cadastrar veículo"
            defaultValues={defaultValues}
          />
          {createVeiculo.isError && (
            <p className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
              Erro ao cadastrar veículo: {(createVeiculo.error as Error).message}
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
