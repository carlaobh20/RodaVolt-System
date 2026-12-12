import { useEffect, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { AlertTriangle, Car, CheckCircle2, Plus, Sparkles, UserCheck } from 'lucide-react';
import { useVeiculos } from '@/features/frota/hooks/useVeiculos';
import { VEICULO_STATUS_LABEL } from '@/features/frota/types';
import { useMotoristas } from '@/features/motoristas/hooks/useMotoristas';
import { Badge } from '@/shared/components/ui/badge';
import { Label } from '@/shared/components/ui/label';
import { Input } from '@/shared/components/ui/input';
import { Select } from '@/shared/components/ui/select';
import { Textarea } from '@/shared/components/ui/textarea';
import { Button, buttonVariants } from '@/shared/components/ui/button';
import { formatDataSimples } from '@/shared/lib/format';
import { contratoSchema, type ContratoFormInput, type ContratoFormValues } from '../schemas/contrato.schema';
import { CONTRATO_PERIODICIDADE_LABEL, CONTRATO_FORMA_PAGAMENTO_LABEL, CONTRATO_TIPO_GARANTIA_LABEL } from '../types';

export function ContratoForm({
  defaultValues,
  onSubmit,
  isSubmitting,
  submitLabel = 'Salvar',
  isEdit = false,
  extraFooter,
}: {
  defaultValues?: Partial<ContratoFormInput>;
  onSubmit: (values: ContratoFormValues) => void;
  isSubmitting?: boolean;
  submitLabel?: string;
  isEdit?: boolean;
  extraFooter?: ReactNode;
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
    control,
    setValue,
    handleSubmit,
    formState: { errors },
  } = useForm<ContratoFormInput, unknown, ContratoFormValues>({
    resolver: zodResolver(contratoSchema),
    defaultValues: {
      data_inicio: new Date().toISOString().slice(0, 10),
      periodicidade: 'semanal',
      valor_periodico: 1400,
      valor_caucao: 1500,
      forma_pagamento: 'pix',
      tipo_garantia: 'caucao',
      ...defaultValues,
    },
  });

  const veiculoIdAtual = useWatch({ control, name: 'veiculo_id' });
  const motoristaIdAtual = useWatch({ control, name: 'motorista_id' });
  const kmInicialAtual = useWatch({ control, name: 'km_inicial' });

  const veiculoSelecionado = (todosVeiculos ?? []).find((v) => v.id === veiculoIdAtual) ?? null;
  const motoristaSelecionado = (motoristas ?? []).find((m) => m.id === motoristaIdAtual) ?? null;

  // Auto-preenche km inicial a partir do odômetro do veículo selecionado
  useEffect(() => {
    if (isEdit || !veiculoSelecionado) return;
    if (kmInicialAtual === undefined || kmInicialAtual === null || kmInicialAtual === '') {
      setValue('km_inicial', veiculoSelecionado.quilometragem);
    }
  }, [isEdit, veiculoSelecionado, kmInicialAtual, setValue]);

  const cnhVencida =
    !!motoristaSelecionado?.cnh_validade &&
    new Date(`${motoristaSelecionado.cnh_validade.slice(0, 10)}T23:59:59`).getTime() < Date.now();

  const pendenciasMotorista: string[] = [];
  if (motoristaSelecionado) {
    if (!motoristaSelecionado.cpf) pendenciasMotorista.push('CPF');
    if (!motoristaSelecionado.cnh_numero) pendenciasMotorista.push('Número da CNH');
    if (!motoristaSelecionado.endereco) pendenciasMotorista.push('Endereço');
    if (!motoristaSelecionado.telefone) pendenciasMotorista.push('Telefone');
    if (cnhVencida) pendenciasMotorista.push('CNH vencida');
  }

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
                  {v.placa} · {[v.marca?.nome, v.modelo?.nome].filter(Boolean).join(' ') || 'Veículo'} (
                  {VEICULO_STATUS_LABEL[v.status]})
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
                  {m.nome_completo} {m.cpf ? `· CPF ${m.cpf}` : ''}
                </option>
              ))}
            </Select>
            {errors.motorista_id && <p className="mt-1 text-xs text-red-600">{errors.motorista_id.message}</p>}
            {isEdit && <p className="mt-1 text-xs text-[#647B99]">Motorista não pode ser trocado após a criação.</p>}
          </div>
        </div>

        {/* Prévia ao vivo dos dados puxados automaticamente para o contrato */}
        {(motoristaSelecionado || veiculoSelecionado) && (
          <div className="rounded-2xl border border-[#CFE3FF] bg-[#F5F9FF] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="flex items-center gap-1.5 text-xs font-bold text-[#0F1D33]">
                <Sparkles className="h-3.5 w-3.5 text-brand-600" />
                Dados puxados automaticamente do cadastro para o contrato
              </p>
              {pendenciasMotorista.length === 0 && motoristaSelecionado && veiculoSelecionado ? (
                <Badge variant="success" className="gap-1">
                  <CheckCircle2 className="h-3 w-3" /> Cadastro completo
                </Badge>
              ) : pendenciasMotorista.length > 0 ? (
                <Badge variant="warning" className="gap-1">
                  <AlertTriangle className="h-3 w-3" /> Faltando: {pendenciasMotorista.join(', ')}
                </Badge>
              ) : null}
            </div>

            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              {motoristaSelecionado && (
                <div className="rounded-xl border border-[#DCEBFF] bg-white p-3 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-1.5 font-bold text-[#0F1D33]">
                      <UserCheck className="h-3.5 w-3.5 text-brand-600" />
                      {motoristaSelecionado.nome_completo}
                    </span>
                    <Link
                      to={`/motoristas/${motoristaSelecionado.id}/editar`}
                      className="text-[11px] font-semibold text-brand-600 hover:underline"
                    >
                      Editar ficha
                    </Link>
                  </div>
                  <dl className="mt-2 space-y-1 text-[#5B7290]">
                    <div className="flex justify-between gap-2">
                      <dt>CPF:</dt>
                      <dd className="font-semibold text-[#0F1D33]">{motoristaSelecionado.cpf || 'Não informado'}</dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt>CNH:</dt>
                      <dd className="font-semibold text-[#0F1D33]">
                        {motoristaSelecionado.cnh_numero
                          ? `${motoristaSelecionado.cnh_numero}${motoristaSelecionado.cnh_categoria ? ` (${motoristaSelecionado.cnh_categoria})` : ''}`
                          : 'Não informada'}
                        {motoristaSelecionado.cnh_validade && (
                          <span className={cnhVencida ? ' ml-1 text-red-600' : ' ml-1 text-[#647B99]'}>
                            · val. {formatDataSimples(motoristaSelecionado.cnh_validade)}
                          </span>
                        )}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt>Contato:</dt>
                      <dd className="truncate font-medium text-[#0F1D33]">
                        {[motoristaSelecionado.telefone, motoristaSelecionado.email].filter(Boolean).join(' · ') ||
                          'Não informado'}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt>Endereço:</dt>
                      <dd className="truncate font-medium text-[#0F1D33]">
                        {[
                          motoristaSelecionado.endereco,
                          motoristaSelecionado.cidade && motoristaSelecionado.estado
                            ? `${motoristaSelecionado.cidade}/${motoristaSelecionado.estado}`
                            : motoristaSelecionado.cidade,
                        ]
                          .filter(Boolean)
                          .join(' — ') || 'Não informado'}
                      </dd>
                    </div>
                  </dl>
                </div>
              )}

              {veiculoSelecionado && (
                <div className="rounded-xl border border-[#DCEBFF] bg-white p-3 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-1.5 font-bold text-[#0F1D33]">
                      <Car className="h-3.5 w-3.5 text-brand-600" />
                      {[veiculoSelecionado.marca?.nome, veiculoSelecionado.modelo?.nome].filter(Boolean).join(' ') ||
                        'Veículo elétrico'}
                    </span>
                    <Badge variant="info">{veiculoSelecionado.placa}</Badge>
                  </div>
                  <dl className="mt-2 space-y-1 text-[#5B7290]">
                    <div className="flex justify-between gap-2">
                      <dt>RENAVAM / Ano:</dt>
                      <dd className="font-semibold text-[#0F1D33]">
                        {veiculoSelecionado.renavam || '—'} · {veiculoSelecionado.ano_fabricacao}/
                        {veiculoSelecionado.ano_modelo}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt>Chassi:</dt>
                      <dd className="truncate font-mono text-[11px] font-semibold text-[#0F1D33]">
                        {veiculoSelecionado.chassi || '—'}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt>Odômetro / Bateria:</dt>
                      <dd className="font-semibold text-[#0F1D33]">
                        {veiculoSelecionado.quilometragem.toLocaleString('pt-BR')} km
                        {veiculoSelecionado.capacidade_bateria_kwh
                          ? ` · ${veiculoSelecionado.capacidade_bateria_kwh} kWh`
                          : ''}
                      </dd>
                    </div>
                  </dl>
                </div>
              )}
            </div>
          </div>
        )}
      </section>

      <section className="space-y-4">
        <h2 className="text-sm font-semibold text-[#0F1D33]">Vigência e valores</h2>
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
        <h2 className="text-sm font-semibold text-[#0F1D33]">Financeiro</h2>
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
        <h2 className="text-sm font-semibold text-[#0F1D33]">Vistoria de entrega</h2>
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
        <Textarea rows={3} {...register('observacoes')} />
      </section>

      {extraFooter}

      <div className="flex justify-end gap-2">
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? 'Salvando…' : submitLabel}
        </Button>
      </div>
    </form>
  );
}
