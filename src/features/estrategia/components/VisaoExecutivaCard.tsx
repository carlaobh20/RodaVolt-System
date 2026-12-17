import { Wallet, TrendingUp, TrendingDown, PiggyBank, Landmark, Coins, Building2, Gauge, Clock, Percent, Award, Repeat } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '@/shared/components/ui/card';
import { KpiCard } from '@/shared/components/ui/kpi-card';
import { formatMoeda } from '@/shared/lib/format';
import { cn } from '@/shared/lib/utils';
import type { MesSimulado, ModeloOperacaoFrota, PaybackResultado, RentabilidadeHorizonte } from '../intelligence/simulacaoEmpresarial';

function formatPct(valor: number | null): string {
  return valor === null ? '—' : `${valor.toFixed(1).replace('.', ',')}%`;
}

function formatPctAnual(valor: number | null): string {
  if (valor === null) return '—';
  const sinal = valor > 0 ? '+' : '';
  return `${sinal}${valor.toFixed(1).replace('.', ',')}% a.a.`;
}

function formatPayback(payback: PaybackResultado): string {
  switch (payback.estado) {
    case 'recuperado':
      return `${payback.mes} meses`;
    case 'nao_recuperado':
      return 'Não recuperado no horizonte';
    case 'sem_capital':
      return '—';
  }
}

export function VisaoExecutivaCard({
  mesAtual,
  payback,
  rentabilidade,
  modeloOperacao = 'aluguel',
}: {
  mesAtual: MesSimulado;
  payback: PaybackResultado;
  rentabilidade: RentabilidadeHorizonte;
  modeloOperacao?: ModeloOperacaoFrota;
}) {
  const semFrota = mesAtual.frota === 0;
  const rentabPositiva = (rentabilidade.rentabilidadeAnualCompostaPct ?? 0) >= 0;
  const bateCdi = rentabilidade.pctDoCdi !== null && rentabilidade.pctDoCdi >= 100;
  const diffCdiPositiva = rentabilidade.diferencaVsCdi >= 0;

  return (
    <Card>
      <CardHeader className="flex flex-wrap flex-row items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <CardTitle>Visão executiva</CardTitle>
          <span
            className={cn(
              'rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide',
              modeloOperacao === 'assinatura'
                ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                : 'bg-sky-500/15 text-sky-700 dark:text-sky-300'
            )}
          >
            {modeloOperacao === 'assinatura' ? 'Plano Assinatura' : 'Aluguel tradicional'}
          </span>
        </div>
        <span className="text-[11px] font-medium text-neutral-400">
          Rentabilidade anual ({rentabilidade.horizonteMeses}m) + 1º mês operacional
        </span>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Faixa de Destaque: Rentabilidade Anual (% a.a.) sobre o Valor Aportado nos Carros (SEM juros do caixa) */}
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          <div className="rounded-xl border border-emerald-500/30 bg-emerald-50/45 p-3.5 dark:border-emerald-400/25 dark:bg-emerald-500/[0.08]">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-emerald-800 dark:text-emerald-300">
                <Award className="h-3.5 w-3.5" />
                Rentabilidade anual da frota (sem CDI)
              </span>
              {rentabilidade.pctDoCdi !== null && (
                <span
                  className={cn(
                    'rounded-full px-2 py-0.5 text-[10px] font-bold tabular-nums',
                    bateCdi
                      ? 'bg-emerald-600/20 text-emerald-800 dark:text-emerald-200'
                      : 'bg-amber-500/20 text-amber-800 dark:text-amber-200'
                  )}
                >
                  {Math.round(rentabilidade.pctDoCdi)}% do CDI
                </span>
              )}
            </div>
            <p
              className={cn(
                'mt-1.5 text-2xl font-extrabold tabular-nums',
                rentabPositiva ? 'text-emerald-700 dark:text-emerald-300' : 'text-rose-600 dark:text-rose-400'
              )}
            >
              {formatPctAnual(rentabilidade.rentabilidadeAnualCompostaPct)}
            </p>
            <p className="mt-1 text-[11px] leading-snug text-neutral-600 dark:text-slate-300">
              Média simples: <strong>{formatPctAnual(rentabilidade.rentabilidadeAnualSimplesPct)}</strong> · Lucro real da operação:{' '}
              <strong>
                {rentabilidade.ganhoLiquidoOperacaoFrota >= 0 ? '+' : ''}
                {formatMoeda(rentabilidade.ganhoLiquidoOperacaoFrota)}
              </strong>{' '}
              em {rentabilidade.horizonteMeses}m sobre <strong>{formatMoeda(rentabilidade.capitalProprioEmpregado)}</strong> aportados nos
              carros (sem {formatMoeda(rentabilidade.jurosCaixaLiquidoTotal)} de juros do caixa).
            </p>
          </div>

          <div className="rounded-xl border border-sky-500/25 bg-sky-50/45 p-3.5 dark:border-sky-400/25 dark:bg-sky-500/[0.07]">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-sky-800 dark:text-sky-300">
                <Percent className="h-3.5 w-3.5" />
                Ritmo anualizado do carro (1º mês)
              </span>
            </div>
            <p
              className={cn(
                'mt-1.5 text-2xl font-extrabold tabular-nums',
                (rentabilidade.retornoAnualizadoMes1Pct ?? 0) >= 0
                  ? 'text-sky-700 dark:text-sky-300'
                  : 'text-rose-600 dark:text-rose-400'
              )}
            >
              {formatPctAnual(rentabilidade.retornoAnualizadoMes1Pct)}
            </p>
            <p className="mt-1 text-[11px] leading-snug text-neutral-600 dark:text-slate-300">
              Sobra real da frota: <strong>{formatMoeda(mesAtual.lucroOperacionalFrotaMensal)}/mês</strong> (
              <strong>{formatPct(mesAtual.retornoMensalSobreCapitalPropioPct)}/mês</strong>) sobre{' '}
              <strong>{formatMoeda(mesAtual.capitalInvestidoAcumulado)}</strong> aportados nos carros — fora juros do caixa.
            </p>
          </div>

          <div className="rounded-xl border border-neutral-200 bg-neutral-50/70 p-3.5 dark:border-sky-400/20 dark:bg-[#081730]">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-neutral-600 dark:text-sky-200">
                <Repeat className="h-3.5 w-3.5" />
                Operação dos carros vs. CDI ({rentabilidade.cdiReferenciaAaPct.toFixed(2).replace('.', ',')}% a.a.)
              </span>
            </div>
            <p
              className={cn(
                'mt-1.5 text-2xl font-extrabold tabular-nums',
                diffCdiPositiva ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'
              )}
            >
              {diffCdiPositiva ? '+' : ''}
              {formatMoeda(rentabilidade.diferencaVsCdi)}
            </p>
            <p className="mt-1 text-[11px] leading-snug text-neutral-600 dark:text-slate-300">
              Aporte de <strong>{formatMoeda(rentabilidade.capitalProprioEmpregado)}</strong> vira{' '}
              <strong>{formatMoeda(rentabilidade.patrimonioFinalOperacaoFrota)}</strong> (no CDI viraria{' '}
              {formatMoeda(rentabilidade.patrimonioFinalCdi)}). Caixa ocioso rendeu à parte:{' '}
              <strong>{formatMoeda(rentabilidade.jurosCaixaLiquidoTotal)}</strong>.
            </p>
            {modeloOperacao === 'assinatura' && (
              <p className="mt-1 text-[11px] font-medium text-emerald-700 dark:text-emerald-300">
                Assinatura: {rentabilidade.veiculosTransferidosTotal}{' '}
                {rentabilidade.veiculosTransferidosTotal === 1 ? 'carro entregue' : 'carros entregues'} ·{' '}
                {formatMoeda(rentabilidade.entradasExtrasAssinaturaTotal)} em adesões + vendas finais.
              </p>
            )}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          <KpiCard
            icon={Wallet}
            label="Fluxo livre mensal"
            value={formatMoeda(mesAtual.fluxoLivreMensal)}
            hint={semFrota ? 'nenhum veículo adquirido ainda — este número é só o rendimento do caixa parado, não lucro de operação' : 'quanto o caixa mudou neste mês (comprar um carro faz cair, operação + juros do caixa fazem subir)'}
          />
          <KpiCard
            icon={mesAtual.lucroOperacionalFrotaMensal >= 0 ? TrendingUp : TrendingDown}
            label="Lucro operacional (sem CDI)"
            value={formatMoeda(mesAtual.lucroOperacionalFrotaMensal)}
            hint={
              semFrota
                ? 'nenhum veículo adquirido ainda — sem operação de frota'
                : `sobra real dos carros (aluguel − custos − parcela − IR operacional). Juros do caixa à parte: ${formatMoeda(mesAtual.jurosCaixaLiquidoMensal)}/mês · Pós-depreciação: ${formatMoeda(mesAtual.lucroEconomicoMensal)}`
            }
          />
          <KpiCard
            icon={Gauge}
            label="Seu dinheiro rende (acumulado)"
            value={formatPct(mesAtual.roiAcumuladoPct)}
            hint="lucro operacional acumulado dos carros (sem juros do caixa) dividido pelo capital PRÓPRIO aportado nos carros"
          />
          <KpiCard
            icon={Clock}
            label="Tempo para recuperar o investimento"
            value={formatPayback(payback)}
            hint="em quantos meses o lucro operacional dos carros (sem juros do caixa) recupera o capital próprio aportado"
          />
          <KpiCard
            icon={Landmark}
            label="Capital investido"
            value={formatMoeda(mesAtual.capitalInvestidoAcumulado)}
            hint="capital PRÓPRIO colocado nos carros até agora (sua entrada) — não inclui o que o banco financiou nem caixa parado"
          />
          <KpiCard
            icon={Coins}
            label="Capital livre"
            value={formatMoeda(mesAtual.caixaDisponivel)}
            hint="dinheiro em caixa agora, disponível pra comprar outro carro ou cobrir uma emergência"
          />
          <KpiCard
            icon={PiggyBank}
            label="Patrimônio nos veículos"
            value={semFrota ? 'Nenhum veículo adquirido' : formatMoeda(mesAtual.patrimonioLiquido)}
            hint="patrimônio líquido atualmente representado pelos veículos, após descontar a dívida — é o termo técnico 'equity'"
          />
          <KpiCard
            icon={Percent}
            label="Seu dinheiro rende (este mês)"
            value={formatPct(mesAtual.retornoMensalSobreCapitalPropioPct)}
            hint={`lucro operacional deste mês (sem juros do caixa) dividido pelo capital PRÓPRIO aportado nos carros (ritmo de ${formatPctAnual(rentabilidade.retornoAnualizadoMes1Pct)})`}
          />
          <KpiCard
            icon={Building2}
            label="Quanto os carros valem hoje"
            value={semFrota ? 'Nenhum veículo adquirido' : formatMoeda(mesAtual.valorTotalFrota)}
            hint="valor total da frota, ANTES de descontar o que ainda se deve ao banco"
          />
          <KpiCard
            icon={TrendingUp}
            label="Valor da empresa"
            value={formatMoeda(mesAtual.valorDaEmpresa)}
            hint="caixa livre + patrimônio líquido — uma estimativa simples de quanto a empresa vale hoje"
          />
        </div>
      </CardContent>
    </Card>
  );
}
