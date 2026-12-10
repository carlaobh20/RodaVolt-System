import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Plus } from 'lucide-react';
import { useVeiculos } from '@/features/frota/hooks/useVeiculos';
import { VEICULO_STATUS_LABEL } from '@/features/frota/types';
import { useMotoristas } from '@/features/motoristas/hooks/useMotoristas';
import { Label } from '@/shared/components/ui/label';
import { Input } from '@/shared/components/ui/input';
import { Select } from '@/shared/components/ui/select';
import { Textarea } from '@/shared/components/ui/textarea';
import { Button, buttonVariants } from '@/shared/components/ui/button';
import { contratoSchema, type ContratoFormInput, type ContratoFormValues } from '../schemas/contrato.schema';
import { CONTRATO_PERIODICIDADE_LABEL, CONTRATO_FORMA_PAGAMENTO_LABEL, CONTRATO_TIPO_GARANTIA_LABEL } from '../types';

export function ContratoForm({
  defaultValues,
  onSubmit,
  isSubmitting,
  submitLabel = 'Salvar',
  isEdit = false,
}: {
  defaultValues?: Partial<ContratoFormInput>;
  onSubmit: (values: ContratoFormValues) => void;
  isSubmitting?: boolean;
  submitLabel?: string;
  isEdit?: boolean;
}) {
  // Na criação, permite selecionar qualquer veículo que ainda não esteja alugado/baixado
  // (inclui 'disponivel', 'reservado', 'novo', 'comprado', 'preparacao', 'devolvido'), evitando
  // que um veículo recém-cadastrado suma do dropdown.
  const { data: todosVeiculos } = useVeiculos();
  const { data: motoristas } = useMotoristas();

  const statusIndisponiveis = new Set(['alugado', 'manutencao', 'venda', 'encerrado']);
  const opcoesVeiculo = isEdit
    ? todosVeiculos ?? []
    : (todosVeiculos ?? []).filter((v) => !statusIndisponiveis.has(v.status) || v.id === defaultValues?.veiculo_id);
  const semVeiculos = !isEdit && opcoesVeiculo.length === 0;
  const semMotoristas = !isEdit && (motoristas?.length ?? 0) === 0;

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ContratoFormInput, unknown, ContratoFormValues>({
    resolver: zodResolver(contratoSchema),
    defaultValues: {
      data_inicio: new Date().toISOString().slice(0, 10),
      periodicidade: 'semanal',
      valor_periodico: 1400,
      forma_pagamento: 'pix',
      tipo_garantia: 'caucao',
      ...defaultValues,
    },
  });

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-8">
      {(semVeiculos || semMotoristas) && (
        <div className="rounded-2xl border border-[#CFE3FF] bg-[#F4F8FF] p-4 text-sm text-[#1E3354]">
          <p className="font-semibold text-[#0F1D33]">Antes de criar o contrato, conclua o cadastro básico:</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {semVeiculos && (
              <Link to="/veiculos/novo" className={buttonVariants({ size: 'sm' })}>
                <Plus className="h-3.5 w-3.5" />
                Cadastrar veículo
              </Link>
            )}
            {semMotoristas && (
              <Link to="/motoristas/novo" className={buttonVariants({ size: 'sm', variant: 'secondary' })}>
                <Plus className="h-3.5 w-3.5" />
                Cadastrar motorista
              </Link>
            )}
          </div>
        </div>
      )}

      <section className="space-y-4">
        <h2 className="text-sm font-semibold text-[#0F1D33]">Partes do contrato</h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <Label>Veículo *</Label>
            <Select {...register('veiculo_id')} disabled={isEdit || semVeiculos}>
              <option value="">{semVeiculos ? 'Nenhum veículo disponível' : 'Selecione um veículo…'}</option>
              {opcoesVeiculo.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.placa} · {[v.marca?.nome, v.modelo?.nome].filter(Boolean).join(' ') || 'Veículo'} ({VEICULO_STATUS_LABEL[v.status]})
                </option>
              ))}
            </Select>
            {errors.veiculo_id && <p className="mt-1 text-xs text-red-600">{errors.veiculo_id.message}</p>}
            {isEdit && <p className="mt-1 text-xs text-[#647B99]">Veículo não pode ser trocado após a criação.</p>}
          </div>
          <div>
            <Label>Motorista *</Label>
            <Select {...register('motorista_id')} disabled={isEdit || semMotoristas}>
              <option value="">{semMotoristas ? 'Nenhum motorista cadastrado' : 'Selecione um motorista…'}</option>
              {motoristas?.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.nome_completo}
                </option>
              ))}
            </Select>
            {errors.motorista_id && <p className="mt-1 text-xs text-red-600">{errors.motorista_id.message}</p>}
            {isEdit && <p className="mt-1 text-xs text-[#647B99]">Motorista não pode ser trocado após a criação.</p>}
          </div>
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">Vigência e valores</h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <Label>Data de início *</Label>
            <Input type="date" {...register('data_inicio')} />
            {errors.data_inicio && <p className="mt-1 text-xs text-red-600">{errors.data_inicio.message}</p>}
          </div>
          <div>
            <Label>Data de fim prevista</Label>
            <Input type="date" {...register('data_fim_prevista')} />
          </div>
          <div>
            <Label>Periodicidade *</Label>
            <Select {...register('periodicidade')}>
              {Object.entries(CONTRATO_PERIODICIDADE_LABEL).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </Select>
          </div>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <Label>Valor por período (R$) *</Label>
            <Input type="number" step="0.01" min="0" {...register('valor_periodico')} />
            {errors.valor_periodico && <p className="mt-1 text-xs text-red-600">{errors.valor_periodico.message}</p>}
          </div>
          <div>
            <Label>Caução (R$)</Label>
            <Input type="number" step="0.01" min="0" {...register('valor_caucao')} />
          </div>
          <div>
            <Label>Dia de vencimento</Label>
            <Input type="number" min="1" max="31" {...register('dia_vencimento')} />
          </div>
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">Financeiro</h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <Label>Forma de pagamento</Label>
            <Select {...register('forma_pagamento')}>
              <option value="">Selecione…</option>
              {Object.entries(CONTRATO_FORMA_PAGAMENTO_LABEL).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <Label>Garantia</Label>
            <Select {...register('tipo_garantia')}>
              <option value="">Selecione…</option>
              {Object.entries(CONTRATO_TIPO_GARANTIA_LABEL).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <Label>Data de reajuste</Label>
            <Input type="date" {...register('data_reajuste')} />
          </div>
          <div>
            <Label>Índice de reajuste</Label>
            <Input type="text" placeholder="Ex.: IGPM" {...register('indice_reajuste')} />
          </div>
          <div>
            <Label>Multa por atraso (%)</Label>
            <Input type="number" step="0.01" min="0" {...register('percentual_multa_atraso')} />
          </div>
          <div>
            <Label>Juros por atraso (% a.m.)</Label>
            <Input type="number" step="0.01" min="0" {...register('percentual_juros_atraso')} />
          </div>
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">Vistoria de entrega</h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <Label>Quilometragem inicial</Label>
            <Input type="number" min="0" {...register('km_inicial')} />
          </div>
          <div>
            <Label>Carga da bateria na entrega (%)</Label>
            <Input type="number" min="0" max="100" {...register('carga_inicial_pct')} />
          </div>
        </div>
      </section>

      <section className="space-y-4">
        <Label>Observações</Label>
        <Textarea rows={4} {...register('observacoes')} />
      </section>

      <div className="flex justify-end gap-2">
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? 'Salvando…' : submitLabel}
        </Button>
      </div>
    </form>
  );
}
