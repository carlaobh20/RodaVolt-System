import { Link, useNavigate } from 'react-router-dom';
import { ChevronLeft } from 'lucide-react';
import { Card, CardContent } from '@/shared/components/ui/card';
import { toast } from '@/shared/components/ui/toast';
import { useCurrentUsuario } from '@/shared/hooks/useCurrentUsuario';
import { MotoristaForm } from '../components/MotoristaForm';
import { useCreateMotorista } from '../hooks/useMotoristas';
import { useFunilEtapas } from '../hooks/useFunilEtapas';
import type { MotoristaFormValues } from '../schemas/motorista.schema';

export function MotoristaCreatePage() {
  const navigate = useNavigate();
  const { data: usuario } = useCurrentUsuario();
  const { data: etapas } = useFunilEtapas(usuario?.empresa_id ?? undefined);
  const createMotorista = useCreateMotorista();

  function handleSubmit(values: MotoristaFormValues) {
    if (!usuario?.empresa_id) return;
    // Épico 6, Fase 1.1 — motorista criado pelo formulário entra no Kanban já classificado na
    // primeira etapa do funil (grupo 'lead', menor ordem; se não houver nenhuma com esse grupo
    // — ex.: Carlos apagou/renomeou todas — cai na etapa de menor ordem que sobrar; sem etapa
    // nenhuma cadastrada, entra null e aparece em "Não classificados", igual a quem existia
    // antes do Kanban — nunca inventamos uma etapa que não existe).
    const listaEtapas = etapas ?? [];
    const primeiraLead = listaEtapas.filter((e) => e.grupo === 'lead').sort((a, b) => a.ordem - b.ordem)[0];
    const primeiraQualquer = [...listaEtapas].sort((a, b) => a.ordem - b.ordem)[0];
    const etapaInicial = primeiraLead ?? primeiraQualquer ?? null;

    createMotorista.mutate(
      {
        empresaId: usuario.empresa_id,
        payload: {
          ...values,
          email: values.email ?? null,
          telefone: values.telefone ?? null,
          data_nascimento: values.data_nascimento ?? null,
          cnh_numero: values.cnh_numero ?? null,
          cnh_categoria: values.cnh_categoria ?? null,
          cnh_validade: values.cnh_validade ?? null,
          endereco: values.endereco ?? null,
          cidade: values.cidade ?? null,
          estado: values.estado ?? null,
          observacoes: values.observacoes ?? null,
          origem_lead: values.origem_lead ?? null,
          origem_lead_detalhe: values.origem_lead_detalhe ?? null,
          etapa_funil_id: etapaInicial?.id ?? null,
          responsavel_id: null,
          prioridade: 'media',
        },
      },
      {
        onSuccess: (motorista) => {
          toast.success('Motorista cadastrado', `${motorista.nome_completo} pronto para vinculação em contrato.`);
          navigate(`/motoristas/${motorista.id}`);
        },
        onError: (e) => toast.error('Erro ao cadastrar motorista', (e as Error).message),
      }
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6 p-4 sm:p-6 lg:p-8">
      <div>
        <Link to="/motoristas" className="mb-3 inline-flex items-center gap-1 text-xs font-medium text-[#5B7290] hover:text-brand-700">
          <ChevronLeft className="h-3.5 w-3.5" /> Voltar para Motoristas
        </Link>
        <h1 className="text-2xl font-bold tracking-tight text-[#0F1D33]">Novo motorista</h1>
        <p className="mt-1 text-sm text-[#5B7290]">
          Cadastre o motorista para vincular a um contrato, gerar a minuta jurídica e liberar o App do Motorista.
        </p>
      </div>

      <Card>
        <CardContent className="pt-6">
          <MotoristaForm onSubmit={handleSubmit} isSubmitting={createMotorista.isPending} submitLabel="Cadastrar motorista" />
          {createMotorista.isError && (
            <p className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
              Erro ao cadastrar motorista: {(createMotorista.error as Error).message}
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
