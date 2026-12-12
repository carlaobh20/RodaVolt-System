import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  Calculator,
  Landmark,
  Plus,
  Receipt,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import { Button, buttonVariants } from '@/shared/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/components/ui/card';
import { KpiCard } from '@/shared/components/ui/kpi-card';
import { Badge } from '@/shared/components/ui/badge';
import { formatDataSimples, formatMoeda } from '@/shared/lib/format';
import { useCurrentUsuario } from '@/shared/hooks/useCurrentUsuario';
import { useVeiculos } from '@/features/frota/hooks/useVeiculos';
import { useCenarios } from '@/features/estrategia/hooks/useSimulacao';
import { SEMANAS_POR_MES } from '@/features/estrategia/intelligence/simulacaoEmpresarial';
import { useContasBancarias } from '../hooks/useContasBancarias';
import { useLancamentosPorEmpresa } from '../hooks/useLancamentos';
import { usePagamentosPorEmpresa } from '../hooks/usePagamentos';
import { calcularResumoFinanceiro, calcularSaldoPorConta } from '../intelligence/resumoFinanceiro';
import { LancamentoFormDialog } from '../components/LancamentoFormDialog';
import { FinanceiroNavBar } from '../components/FinanceiroNavBar';
import { LANCAMENTO_STATUS_LABEL } from '../types';

const PREMISSAS_BASE_PR = {
  aluguelSemanal: 1400,
  ocupacaoPct: 90,
  inadimplenciaPct: 4,
  taxaIrPct: 4,
  seguroMensal: 640,
  ipvaAnual: 1400,
  rastreadorMensal: 79,
  licenciamentoAnual: 95,
  manutencaoMensal: 450,
  lavagemMensal: 100,
  contadorMensal: 400,
  valorVeiculoRef: 139900,
  depreciacaoAmPct: 1.5,
};

export function FinanceiroResumoPage() {
  const [dialogAberto, setDialogAberto] = useState(false);
  const { data: usuario } = useCurrentUsuario();
  const isOwner = usuario?.role === 'owner' || usuario?.role === 'super_admin';

  const { data: lancamentos, isLoading: loadingLancamentos } = useLancamentosPorEmpresa();
  const { data: pagamentos, isLoading: loadingPagamentos } = usePagamentosPorEmpresa();
  const { data: contas, isLoading: loadingContas } = useContasBancarias();
  const { data: veiculos } = useVeiculos();
  const { data: cenarios } = useCenarios(isOwner);

  const resumo = useMemo(() => {
    const listaLancamentos = lancamentos ?? [];
    const listaPagamentos = (pagamentos ?? []).map((p) => ({
      status: p.status,
      data_prevista: p.data_prevista,
      data_pagamento: p.data_pagamento,
      valor: p.valor,
      tipo: p.lancamento?.tipo ?? ('despesa' as const),
    }));
    return calcularResumoFinanceiro({ lancamentos: listaLancamentos, pagamentos: listaPagamentos });
  }, [lancamentos, pagamentos]);

  const saldosPorConta = useMemo(() => {
    const pagos = (pagamentos ?? [])
      .filter((p) => p.status === 'pago')
      .map((p) => ({
        conta_bancaria_id: p.conta_bancaria_id,
        valor: p.valor,
        tipo: p.lancamento?.tipo ?? ('despesa' as const),
      }));
    return calcularSaldoPorConta(contas ?? [], pagos);
  }, [contas, pagamentos]);

  const saldoTotalContas = useMemo(
    () => Object.values(saldosPorConta).reduce((acc, val) => acc + val, 0),
    [saldosPorConta]
  );

  const cenarioAtivo = cenarios && cenarios.length > 0 ? cenarios[0] : null;
  const custosModelo = useMemo(() => {
    const aluguelSemanal = cenarioAtivo?.aluguel_esperado_semanal_por_veiculo ?? PREMISSAS_BASE_PR.aluguelSemanal;
    const ocupacaoPct = cenarioAtivo?.ocupacao_esperada_pct ?? PREMISSAS_BASE_PR.ocupacaoPct;
    const inadimplenciaPct = cenarioAtivo?.inadimplencia_esperada_pct ?? PREMISSAS_BASE_PR.inadimplenciaPct;
    const taxaIrPct = cenarioAtivo?.taxa_ir_pct ?? PREMISSAS_BASE_PR.taxaIrPct;
    const seguroMensal = cenarioAtivo?.seguro_mensal_por_veiculo ?? PREMISSAS_BASE_PR.seguroMensal;
    const ipvaMensal = (cenarioAtivo?.ipva_anual_por_veiculo ?? PREMISSAS_BASE_PR.ipvaAnual) / 12;
    const rastreadorMensal = cenarioAtivo?.rastreador_mensal_por_veiculo ?? PREMISSAS_BASE_PR.rastreadorMensal;
    const licenciamentoMensal = (cenarioAtivo?.licenciamento_anual_por_veiculo ?? PREMISSAS_BASE_PR.licenciamentoAnual) / 12;
    const manutencaoMensal = cenarioAtivo?.manutencao_mensal_por_veiculo ?? PREMISSAS_BASE_PR.manutencaoMensal;
    const lavagemMensal = cenarioAtivo?.lavagem_mensal_por_veiculo ?? PREMISSAS_BASE_PR.lavagemMensal;
    const contadorMensal = cenarioAtivo?.contador_mensal ?? PREMISSAS_BASE_PR.contadorMensal;
    const depreciacaoAmPct = cenarioAtivo?.depreciacao_am_pct ?? PREMISSAS_BASE_PR.depreciacaoAmPct;

    const listaVeiculosAtivos = (veiculos ?? []).filter((v) => v.status !== 'encerrado' && v.status !== 'venda');
    const veiculosAtivos = listaVeiculosAtivos.length;
    const qtdBase = Math.max(1, veiculosAtivos);

    const valoresFrota = listaVeiculosAtivos.map((v) => v.valor_compra ?? 0).filter((v) => v > 0);
    const precoCenario = cenarioAtivo
      ? (cenarioAtivo.valor_entrada_por_veiculo ?? 0) + (cenarioAtivo.valor_financiado_por_veiculo ?? 0)
      : 0;
    const valorVeiculoMedio =
      valoresFrota.length > 0
        ? valoresFrota.reduce((a, b) => a + b, 0) / valoresFrota.length
        : precoCenario > 0
          ? precoCenario
          : PREMISSAS_BASE_PR.valorVeiculoRef;

    const custoFixoPorCarro = seguroMensal + ipvaMensal + rastreadorMensal + licenciamentoMensal;
    const custoEstimadoPorCarro = manutencaoMensal + lavagemMensal;
    const receitaBrutaPorCarro = aluguelSemanal * SEMANAS_POR_MES;
    const receitaEstimadaPorCarro = receitaBrutaPorCarro * (ocupacaoPct / 100) * (1 - inadimplenciaPct / 100);
    const tributoMensalPorCarro = receitaEstimadaPorCarro * (taxaIrPct / 100);
    const totalPorCarro = custoFixoPorCarro + custoEstimadoPorCarro + tributoMensalPorCarro;
    const custoTotalEmpresa = totalPorCarro * qtdBase + contadorMensal;
    const receitaTotalEmpresa = receitaEstimadaPorCarro * qtdBase;
    const margemEstimadaEmpresa = receitaTotalEmpresa - custoTotalEmpresa;
    const depreciacaoMensalEmpresa = valorVeiculoMedio * (depreciacaoAmPct / 100) * qtdBase;
    const lucroEconomicoEmpresa = margemEstimadaEmpresa - depreciacaoMensalEmpresa;

    return {
      origemSalva: Boolean(cenarioAtivo),
      veiculosAtivos,
      qtdBase,
      aluguelSemanal,
      ocupacaoPct,
      inadimplenciaPct,
      taxaIrPct,
      receitaEstimadaPorCarro,
      receitaTotalEmpresa,
      tributoMensalPorCarro,
      seguroMensal,
      ipvaMensal,
      rastreadorMensal,
      licenciamentoMensal,
      manutencaoMensal,
      lavagemMensal,
      contadorMensal,
      custoFixoPorCarro,
      custoEstimadoPorCarro,
      totalPorCarro,
      custoTotalEmpresa,
      margemEstimadaEmpresa,
      depreciacaoAmPct,
      depreciacaoMensalEmpresa,
      lucroEconomicoEmpresa,
    };
  }, [cenarioAtivo, veiculos]);

  const ultimosLancamentos = useMemo(() => (lancamentos ?? []).slice(0, 5), [lancamentos]);
  const carregando = loadingLancamentos || loadingPagamentos || loadingContas;

  return (
    <div className="mx-auto max-w-7xl space-y-6 p-4 sm:p-6 lg:p-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#0F1D33]">Financeiro</h1>
          <p className="mt-1 text-sm text-[#5B7290]">
            Controle de caixa, gastos reais, custos fixos e estimativa mensal da sua operação.
          </p>
        </div>
        <Button onClick={() => setDialogAberto(true)}>
          <Plus className="h-4 w-4" />
          Novo lançamento
        </Button>
      </div>

      <FinanceiroNavBar />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          icon={Landmark}
          label="Saldo em contas"
          value={carregando ? '—' : formatMoeda(saldoTotalContas)}
          hint={`${contas?.length ?? 0} conta(s) cadastrada(s)`}
          to="/financeiro/contas-bancarias"
        />
        <KpiCard
          icon={ArrowUpRight}
          label="Receita confirmada"
          value={carregando ? '—' : formatMoeda(resumo.receitaConfirmada)}
          hint={`Prevista: ${formatMoeda(resumo.receitaPrevista)}`}
          to="/financeiro/lancamentos"
        />
        <KpiCard
          icon={ArrowDownRight}
          label="Despesa confirmada"
          value={carregando ? '—' : formatMoeda(resumo.despesaConfirmada)}
          hint={`Prevista: ${formatMoeda(resumo.despesaPrevista)}`}
          to="/financeiro/lancamentos"
        />
        <KpiCard
          icon={TrendingUp}
          label="Resultado confirmado"
          value={carregando ? '—' : formatMoeda(resumo.lucroConfirmado)}
          hint={`Previsto líquido: ${formatMoeda(resumo.lucroPrevisto)}`}
        />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-3 border-b border-[#EDF4FF]">
            <div>
              <CardTitle className="flex items-center gap-2 text-base">
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#EAF3FF] text-brand-600">
                  <Calculator className="h-4 w-4" />
                </span>
                Custo fixo e custo estimado mensal
              </CardTitle>
              <p className="mt-1 text-xs text-[#5B7290]">
                {custosModelo.veiculosAtivos > 0
                  ? `Baseado nos ${custosModelo.veiculosAtivos} veículo(s) ativo(s) e nas premissas ${custosModelo.origemSalva ? 'do seu Simulador' : 'padrão PR 2026'}.`
                  : `Simulação para começar com 1 carro (premissas ${custosModelo.origemSalva ? 'do seu Simulador' : 'padrão PR 2026'}).`}
              </p>
            </div>
            {isOwner && (
              <Link to="/estrategia" className={buttonVariants({ variant: 'secondary', size: 'sm' })}>
                Ajustar no Simulador
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            )}
          </CardHeader>

          <CardContent className="space-y-5 pt-5">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="rounded-2xl border border-[#E1EEFF] bg-[#F8FBFF] p-4">
                <p className="text-xs font-semibold text-brand-800">Custos fixos por carro (mês)</p>
                <dl className="mt-3 space-y-2 text-sm">
                  <div className="flex items-center justify-between gap-3">
                    <dt className="text-[#526680]">Seguro mensal</dt>
                    <dd className="shrink-0 whitespace-nowrap tabular-nums font-medium text-[#0F1D33]">{formatMoeda(custosModelo.seguroMensal)}</dd>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <dt className="text-[#526680]">IPVA (rateio/mês)</dt>
                    <dd className="shrink-0 whitespace-nowrap tabular-nums font-medium text-[#0F1D33]">{formatMoeda(custosModelo.ipvaMensal)}</dd>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <dt className="text-[#526680]">Rastreador</dt>
                    <dd className="shrink-0 whitespace-nowrap tabular-nums font-medium text-[#0F1D33]">{formatMoeda(custosModelo.rastreadorMensal)}</dd>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <dt className="text-[#526680]">Licenciamento (mês)</dt>
                    <dd className="shrink-0 whitespace-nowrap tabular-nums font-medium text-[#0F1D33]">{formatMoeda(custosModelo.licenciamentoMensal)}</dd>
                  </div>
                </dl>
                <div className="mt-3 flex items-center justify-between gap-3 border-t border-[#DCEBFF] pt-2.5 text-sm">
                  <span className="font-semibold text-[#1E3354]">Subtotal fixo</span>
                  <span className="shrink-0 whitespace-nowrap tabular-nums font-bold text-brand-700">{formatMoeda(custosModelo.custoFixoPorCarro)}</span>
                </div>
              </div>

              <div className="rounded-2xl border border-[#E1EEFF] bg-[#F8FBFF] p-4">
                <p className="text-xs font-semibold text-brand-800">Custos estimados e estrutura (mês)</p>
                <dl className="mt-3 space-y-2 text-sm">
                  <div className="flex items-center justify-between gap-3">
                    <dt className="text-[#526680]">Manutenção estimada</dt>
                    <dd className="shrink-0 whitespace-nowrap tabular-nums font-medium text-[#0F1D33]">{formatMoeda(custosModelo.manutencaoMensal)}</dd>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <dt className="text-[#526680]">Lavagem e cuidados</dt>
                    <dd className="shrink-0 whitespace-nowrap tabular-nums font-medium text-[#0F1D33]">{formatMoeda(custosModelo.lavagemMensal)}</dd>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <dt className="text-[#526680]">Contador (empresa)</dt>
                    <dd className="shrink-0 whitespace-nowrap tabular-nums font-medium text-[#0F1D33]">{formatMoeda(custosModelo.contadorMensal)}</dd>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <dt className="text-[#526680]">Impostos ({custosModelo.taxaIrPct}% s/ rec.)</dt>
                    <dd className="shrink-0 whitespace-nowrap tabular-nums font-medium text-[#0F1D33]">{formatMoeda(custosModelo.tributoMensalPorCarro)}</dd>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <dt className="text-[#526680]">Aluguel ref. semanal</dt>
                    <dd className="shrink-0 whitespace-nowrap tabular-nums font-medium text-emerald-700">{formatMoeda(custosModelo.aluguelSemanal)}/sem</dd>
                  </div>
                </dl>
                <div className="mt-3 flex items-center justify-between gap-3 border-t border-[#DCEBFF] pt-2.5 text-sm">
                  <span className="font-semibold text-[#1E3354]">Subtotal estimado</span>
                  <span className="shrink-0 whitespace-nowrap tabular-nums font-bold text-brand-700">{formatMoeda(custosModelo.custoEstimadoPorCarro)}</span>
                </div>
              </div>
            </div>

            <div className="space-y-3 rounded-2xl border border-[#CFE3FF] bg-[#EDF5FF]/80 p-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="flex flex-col justify-between">
                  <p className="text-xs text-[#4A6282]">
                    Receita efetiva ({custosModelo.qtdBase} carro{custosModelo.qtdBase > 1 ? 's' : ''})
                  </p>
                  <p className="mt-1.5 whitespace-nowrap tabular-nums text-base font-bold text-[#0F1D33] xl:text-lg">
                    {formatMoeda(custosModelo.receitaTotalEmpresa)}/mês
                  </p>
                  <p className="mt-0.5 text-[11px] text-[#5B7290]">
                    {custosModelo.ocupacaoPct}% ocupação · {custosModelo.inadimplenciaPct}% inadimpl.
                  </p>
                </div>
                <div className="flex flex-col justify-between">
                  <p className="text-xs text-[#4A6282]">Custos + impostos</p>
                  <p className="mt-1.5 whitespace-nowrap tabular-nums text-base font-bold text-[#1E3354] xl:text-lg">
                    {formatMoeda(custosModelo.custoTotalEmpresa)}/mês
                  </p>
                  <p className="mt-0.5 text-[11px] text-[#5B7290]">
                    Inclui contador ({formatMoeda(custosModelo.contadorMensal)})
                  </p>
                </div>
                <div className="flex flex-col justify-between">
                  <p className="text-xs text-[#4A6282]">Caixa operacional livre</p>
                  <p className={`mt-1.5 whitespace-nowrap tabular-nums text-base font-bold xl:text-lg ${custosModelo.margemEstimadaEmpresa >= 0 ? 'text-emerald-700' : 'text-red-600'}`}>
                    {formatMoeda(custosModelo.margemEstimadaEmpresa)}/mês
                  </p>
                  <p className="mt-0.5 text-[11px] text-[#5B7290]">
                    Antes de parcelas de financiamento
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#CFE3FF] pt-2.5 text-xs text-[#4A6282]">
                <span>
                  Lucro econômico real (após depreciação de {custosModelo.depreciacaoAmPct.toFixed(1).replace('.', ',')}% a.m. ≈ {formatMoeda(custosModelo.depreciacaoMensalEmpresa)}/mês):
                </span>
                <strong className={custosModelo.lucroEconomicoEmpresa >= 0 ? 'tabular-nums text-[#0F1D33]' : 'tabular-nums text-amber-700'}>
                  {formatMoeda(custosModelo.lucroEconomicoEmpresa)}/mês
                </strong>
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="space-y-6 lg:col-span-5">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between border-b border-[#EDF4FF]">
              <CardTitle className="flex items-center gap-2">
                <Landmark className="h-4 w-4 text-brand-600" />
                Contas Bancárias
              </CardTitle>
              <Link to="/financeiro/contas-bancarias" className="text-xs font-medium text-brand-600 hover:underline">
                Gerenciar →
              </Link>
            </CardHeader>
            <CardContent className="pt-4">
              {!contas || contas.length === 0 ? (
                <div className="rounded-xl border border-dashed border-[#C7DFFF] bg-[#F8FBFF] p-4 text-center">
                  <p className="text-sm font-medium text-[#0F1D33]">Nenhuma conta bancária cadastrada</p>
                  <p className="mt-1 text-xs text-[#5B7290]">
                    Cadastre a conta PJ ou principal para acompanhar o saldo real dos recebimentos.
                  </p>
                  <Link
                    to="/financeiro/contas-bancarias"
                    className={buttonVariants({ variant: 'secondary', size: 'sm', className: 'mt-3' })}
                  >
                    Cadastrar conta
                  </Link>
                </div>
              ) : (
                <ul className="divide-y divide-[#EDF4FF]">
                  {contas.map((c) => (
                    <li key={c.id} className="flex items-center justify-between py-2.5 text-sm">
                      <div>
                        <p className="font-medium text-[#0F1D33]">{c.nome}</p>
                        <p className="text-xs text-[#647B99]">{c.banco || 'Conta operacional'}</p>
                      </div>
                      <span className="tabular-nums font-semibold text-[#0F1D33]">
                        {formatMoeda(saldosPorConta[c.id] ?? c.saldo_inicial)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between border-b border-[#EDF4FF]">
              <CardTitle className="flex items-center gap-2">
                <Receipt className="h-4 w-4 text-brand-600" />
                Últimos Lançamentos
              </CardTitle>
              <Link to="/financeiro/lancamentos" className="text-xs font-medium text-brand-600 hover:underline">
                Ver todos →
              </Link>
            </CardHeader>
            <CardContent className="pt-4">
              {ultimosLancamentos.length === 0 ? (
                <div className="rounded-xl border border-dashed border-[#C7DFFF] bg-[#F8FBFF] p-4 text-center">
                  <Wallet className="mx-auto h-5 w-5 text-brand-500" />
                  <p className="mt-2 text-sm font-medium text-[#0F1D33]">Sem lançamentos ainda</p>
                  <p className="mt-1 text-xs text-[#5B7290]">
                    Registre aluguéis semanais, seguro, rastreador ou qualquer gasto da empresa.
                  </p>
                  <Button variant="secondary" size="sm" className="mt-3" onClick={() => setDialogAberto(true)}>
                    <Plus className="h-3.5 w-3.5" />
                    Registrar lançamento
                  </Button>
                </div>
              ) : (
                <ul className="divide-y divide-[#EDF4FF]">
                  {ultimosLancamentos.map((l) => (
                    <li key={l.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                      <div className="min-w-0">
                        <p className="truncate font-medium text-[#0F1D33]">{l.descricao}</p>
                        <p className="text-xs text-[#647B99]">
                          {formatDataSimples(l.data_prevista)} · {LANCAMENTO_STATUS_LABEL[l.status]}
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        <Badge variant={l.tipo === 'receita' ? 'success' : 'destructive'}>
                          {l.tipo === 'receita' ? '+' : '−'}
                          {formatMoeda(l.valor)}
                        </Badge>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      <LancamentoFormDialog open={dialogAberto} onOpenChange={setDialogAberto} />
    </div>
  );
}
