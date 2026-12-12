import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ChevronLeft, FileSignature } from 'lucide-react';
import { Card, CardContent } from '@/shared/components/ui/card';
import { toast, extrairMensagemDeErro } from '@/shared/components/ui/toast';
import { useCurrentUsuario } from '@/shared/hooks/useCurrentUsuario';
import { getMotorista } from '@/features/motoristas/api/motoristas';
import { getVeiculo } from '@/features/frota/api/veiculos';
import { ContratoForm } from '../components/ContratoForm';
import { useCreateContrato } from '../hooks/useContratos';
import { getEmpresaParaContrato } from '../juridico/api';
import { instalarEPublicarContratoMaster } from '../juridico/apiBiblioteca';
import { useGerarVersao } from '../juridico/hooks';
import { montarSnapshot } from '../juridico/validacao';
import type { ContratoFormInput, ContratoFormValues } from '../schemas/contrato.schema';

// Criação unificada de contrato: puxa automaticamente os dados completos do motorista e do
// veículo do cadastro, cria o registro operacional e (quando marcado — padrão) já gera a
// Minuta Oficial v1.0 preenchida pronta para conferência, PDF e envio para assinatura.
export function ContratoCreatePage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { data: usuario } = useCurrentUsuario();
  const createContrato = useCreateContrato();
  const gerarVersao = useGerarVersao();

  const [gerarMinutaAuto, setGerarMinutaAuto] = useState(true);
  const [gerandoMinuta, setGerandoMinuta] = useState(false);

  const defaultValues: Partial<ContratoFormInput> = {
    veiculo_id: searchParams.get('veiculoId') ?? undefined,
    motorista_id: searchParams.get('motoristaId') ?? undefined,
  };

  async function handleSubmit(values: ContratoFormValues) {
    if (!usuario?.empresa_id) return;
    const empresaId = usuario.empresa_id;

    try {
      const contrato = await createContrato.mutateAsync({
        empresaId,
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
      });

      if (!gerarMinutaAuto) {
        toast.success('Contrato criado', 'Você pode gerar a minuta jurídica quando quiser na aba Documento.');
        navigate(`/contratos/${contrato.id}`);
        return;
      }

      setGerandoMinuta(true);
      try {
        const [templateMaster, empresa, motorista, veiculo] = await Promise.all([
          instalarEPublicarContratoMaster(empresaId),
          getEmpresaParaContrato(empresaId),
          getMotorista(values.motorista_id),
          getVeiculo(values.veiculo_id),
        ]);

        const enderecoCompletoMotorista = [
          motorista.endereco,
          motorista.cidade && motorista.estado
            ? `${motorista.cidade}/${motorista.estado}`
            : motorista.cidade,
        ]
          .filter(Boolean)
          .join(' — ');

        const snapshot = montarSnapshot({
          empresa,
          motorista: {
            ...motorista,
            endereco: enderecoCompletoMotorista || motorista.endereco,
          },
          veiculo,
          condicoes: {
            valor_periodico: values.valor_periodico,
            periodicidade: values.periodicidade,
            dia_vencimento: values.dia_vencimento ?? null,
            valor_caucao: values.valor_caucao ?? null,
            data_inicio: values.data_inicio,
            data_fim_prevista: values.data_fim_prevista ?? null,
            km_incluso: 'Livre',
            regras_especificas: values.observacoes ?? null,
          },
          template: {
            id: templateMaster.id,
            nome: templateMaster.nome,
            versao_template: templateMaster.versao_template,
          },
          localAssinatura: 'Maringá/PR',
        });

        await gerarVersao.mutateAsync({
          empresaId,
          contratoId: contrato.id,
          templateId: templateMaster.id,
          templateCorpo: templateMaster.corpo,
          snapshot,
        });

        toast.success(
          'Contrato criado e minuta preenchida!',
          'Os dados do motorista e do veículo já foram inseridos no documento. Agora é só revisar, baixar o PDF ou enviar para assinatura.'
        );
        navigate(`/juridico/contratos/${contrato.id}`);
      } catch (errMinuta) {
        toast.info(
          'Contrato criado (minuta pendente)',
          `O contrato foi salvo, mas não foi possível gerar a minuta automática: ${extrairMensagemDeErro(errMinuta)}`
        );
        navigate(`/juridico/contratos/${contrato.id}`);
      } finally {
        setGerandoMinuta(false);
      }
    } catch (e) {
      toast.error('Erro ao cadastrar contrato', extrairMensagemDeErro(e));
    }
  }

  const salvando = createContrato.isPending || gerandoMinuta;

  return (
    <div className="mx-auto max-w-4xl space-y-6 p-4 sm:p-6 lg:p-8">
      <div>
        <Link
          to="/contratos"
          className="mb-3 inline-flex items-center gap-1 text-xs font-medium text-[#5B7290] hover:text-brand-700"
        >
          <ChevronLeft className="h-3.5 w-3.5" /> Voltar para Contratos
        </Link>
        <h1 className="text-2xl font-bold tracking-tight text-[#0F1D33]">Novo contrato</h1>
        <p className="mt-1 text-sm text-[#5B7290]">
          Selecione o veículo e o motorista — o sistema puxa automaticamente CPF, CNH, endereço e dados do carro para
          montar a minuta oficial RodaVolt.
        </p>
      </div>

      <Card>
        <CardContent className="pt-6">
          <ContratoForm
            defaultValues={defaultValues}
            onSubmit={(values) => {
              void handleSubmit(values);
            }}
            isSubmitting={salvando}
            submitLabel={gerarMinutaAuto ? 'Criar contrato e gerar minuta preenchida' : 'Cadastrar contrato'}
            extraFooter={
              <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-[#CFE3FF] bg-[#F5F9FF] p-4">
                <input
                  type="checkbox"
                  checked={gerarMinutaAuto}
                  onChange={(e) => setGerarMinutaAuto(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-brand-500 text-brand-600"
                />
                <div className="text-xs">
                  <p className="flex items-center gap-1.5 font-bold text-[#0F1D33]">
                    <FileSignature className="h-3.5 w-3.5 text-brand-600" />
                    Gerar automaticamente o Contrato Master RodaVolt preenchido (v1.0)
                  </p>
                  <p className="mt-0.5 text-[#5B7290]">
                    Preenche todos os campos do motorista, veículo, valores e caução automaticamente e já abre a tela de
                    PDF e controle de assinaturas (Motorista + RodaVolt).
                  </p>
                </div>
              </label>
            }
          />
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
