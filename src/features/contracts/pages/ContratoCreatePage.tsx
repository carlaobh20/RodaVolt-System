import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ChevronLeft } from 'lucide-react';
import { Card, CardContent } from '@/shared/components/ui/card';
import { toast } from '@/shared/components/ui/toast';
import { useCurrentUsuario } from '@/shared/hooks/useCurrentUsuario';
import { ContratoForm } from '../components/ContratoForm';
import { useCreateContrato } from '../hooks/useContratos';
import type { ContratoFormInput, ContratoFormValues } from '../schemas/contrato.schema';

// Landing page dos links "Novo contrato" a partir do Cockpit de Veículo/Motorista — por isso
// lê veiculoId/motoristaId da query string pra pré-preencher o ContratoForm em vez de forçar o
// usuário a procurar de novo o veículo/motorista que ele já estava olhando.
export function ContratoCreatePage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { data: usuario } = useCurrentUsuario();
  const createContrato = useCreateContrato();

  const defaultValues: Partial<ContratoFormInput> = {
    veiculo_id: searchParams.get('veiculoId') ?? undefined,
    motorista_id: searchParams.get('motoristaId') ?? undefined,
  };

  function handleSubmit(values: ContratoFormValues) {
    if (!usuario?.empresa_id) return;
    createContrato.mutate(
      {
        empresaId: usuario.empresa_id,
        payload: {
          veiculo_id: values.veiculo_id,
          motorista_id: values.motorista_id,
          data_inicio: values.data_inicio,
          data_fim_prevista: values.data_fim_prevista ?? null,
          periodicidade: values.periodicidade,
          valor_periodico: values.valor_periodico,
          valor_caucao: values.valor_caucao ?? null,
          km_inicial: values.km_inicial ?? null,
          carga_inicial_pct: values.carga_inicial_pct ?? null,
          observacoes: values.observacoes ?? null,
          dia_vencimento: values.dia_vencimento ?? null,
          data_reajuste: values.data_reajuste ?? null,
          indice_reajuste: values.indice_reajuste ?? null,
          forma_pagamento: values.forma_pagamento ?? null,
          tipo_garantia: values.tipo_garantia ?? null,
          percentual_multa_atraso: values.percentual_multa_atraso ?? null,
          percentual_juros_atraso: values.percentual_juros_atraso ?? null,
        },
      },
      {
        onSuccess: (contrato) => {
          toast.success('Contrato criado', 'Agora você pode gerar a minuta jurídica e acompanhar as cobranças.');
          navigate(`/contratos/${contrato.id}`);
        },
        onError: (e) => toast.error('Erro ao cadastrar contrato', (e as Error).message),
      }
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6 p-4 sm:p-6 lg:p-8">
      <div>
        <Link to="/contratos" className="mb-3 inline-flex items-center gap-1 text-xs font-medium text-[#5B7290] hover:text-brand-700">
          <ChevronLeft className="h-3.5 w-3.5" /> Voltar para Contratos
        </Link>
        <h1 className="text-2xl font-bold tracking-tight text-[#0F1D33]">Novo contrato</h1>
        <p className="mt-1 text-sm text-[#5B7290]">
          Vincule o veículo e o motorista, defina o valor semanal e depois gere o documento jurídico em 1 clique.
        </p>
      </div>

      <Card>
        <CardContent className="pt-6">
          <ContratoForm defaultValues={defaultValues} onSubmit={handleSubmit} isSubmitting={createContrato.isPending} submitLabel="Cadastrar contrato" />
          {createContrato.isError && (
            <p className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
              Erro ao cadastrar contrato: {(createContrato.error as Error).message}
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
