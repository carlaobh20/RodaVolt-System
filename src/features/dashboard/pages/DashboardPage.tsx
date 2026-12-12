import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  CalendarClock,
  Car,
  FileText,
  HeartPulse,
  IdCard,
  Landmark,
  ListChecks,
  ShieldAlert,
  Users,
  Wallet,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/components/ui/card';
import { KpiCard } from '@/shared/components/ui/kpi-card';
import { formatMoeda } from '@/shared/lib/format';
import { useEmpresaHealth } from '../hooks/useEmpresaHealth';
import { usePatrimonioEmpresa } from '../hooks/usePatrimonioEmpresa';
import { MetasPanel } from '../components/MetasPanel';
import { PatrimonioEmpresaCard } from '../components/PatrimonioEmpresaCard';

export function DashboardPage() {
  const health = useEmpresaHealth();
  const patrimonio = usePatrimonioEmpresa();

  return (
    <div className="mx-auto max-w-7xl space-y-6 p-4 sm:p-6 lg:p-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#0F1D33]">Saúde e Patrimônio</h1>
        <p className="mt-1 text-sm text-[#5B7290]">
          Placar consolidado da RodaVolt — finanças, frota, patrimônio líquido e metas da empresa.
        </p>
      </div>

      <section className="space-y-3">
        <h2 className="flex items-center gap-2 text-xs font-semibold text-[#526680]">
          <Wallet className="h-3.5 w-3.5 text-brand-600" />
          Financeiro
        </h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <KpiCard
            icon={Wallet}
            label="Receita confirmada"
            value={health.isLoading ? '—' : formatMoeda(health.financeiro.receitaConfirmada)}
            to="/financeiro"
          />
          <KpiCard
            icon={Wallet}
            label="Despesa confirmada"
            value={health.isLoading ? '—' : formatMoeda(health.financeiro.despesaConfirmada)}
            to="/financeiro"
          />
          <KpiCard
            icon={AlertTriangle}
            label="Pagamentos atrasados"
            value={health.isLoading ? '—' : String(health.financeiro.pagamentosPendentesAtrasados)}
            hint={health.isLoading ? undefined : formatMoeda(health.financeiro.valorPendenteAtrasado)}
            to="/financeiro/pagamentos"
          />
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="flex items-center gap-2 text-xs font-semibold text-[#526680]">
          <Car className="h-3.5 w-3.5 text-brand-600" />
          Frota e Ativos
        </h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <KpiCard
            icon={Car}
            label="Veículos na frota"
            value={health.isLoading ? '—' : String(health.frota.total)}
            to="/veiculos"
          />
          <KpiCard
            icon={Landmark}
            label="Valor em veículos"
            value={health.isLoading ? '—' : formatMoeda(health.ativos.valorTotalVeiculos)}
            to="/veiculos"
          />
          <KpiCard
            icon={HeartPulse}
            label="Health médio"
            value={health.isLoading ? '—' : (health.frota.healthMedio ?? '—').toString()}
            to="/veiculos"
          />
          <KpiCard
            icon={ShieldAlert}
            label="Veículos críticos"
            value={health.isLoading ? '—' : String(health.frota.criticos)}
            to="/veiculos"
          />
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="flex items-center gap-2 text-xs font-semibold text-[#526680]">
          <FileText className="h-3.5 w-3.5 text-brand-600" />
          Contratos e Motoristas
        </h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <KpiCard
            icon={FileText}
            label="Contratos ativos"
            value={health.isLoading ? '—' : String(health.contratos.ativos)}
            hint={health.isLoading ? undefined : `${health.contratos.total} no total`}
            to="/contratos"
          />
          <KpiCard
            icon={CalendarClock}
            label="Contratos vencendo (30d)"
            value={health.isLoading ? '—' : String(health.contratos.vencendoEm30Dias)}
            to="/juridico"
          />
          <KpiCard
            icon={Users}
            label="Motoristas ativos"
            value={health.isLoading ? '—' : String(health.motoristas.ativos)}
            hint={health.isLoading ? undefined : `${health.motoristas.total} no total`}
            to="/motoristas"
          />
          <KpiCard
            icon={IdCard}
            label="CNH vencendo (30d)"
            value={health.isLoading ? '—' : String(health.motoristas.cnhVencendoEm30Dias)}
            to="/motoristas"
          />
        </div>
      </section>

      <PatrimonioEmpresaCard patrimonio={patrimonio} />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ListChecks className="h-4 w-4 text-brand-600" />
              Fila Operacional
            </CardTitle>
          </CardHeader>
          <CardContent>
            {health.isLoading ? (
              <p className="text-sm text-[#5B7290]">Carregando…</p>
            ) : (
              <>
                <p className="tabular-nums text-3xl font-bold text-[#0F1D33]">{health.filaOperacional.total}</p>
                <p className="mt-1 text-xs text-[#647B99]">ações operacionais em aberto</p>
                <Link
                  to="/operacoes/acoes"
                  className="mt-3 inline-block text-xs font-semibold text-brand-600 hover:underline"
                >
                  Ver fila completa →
                </Link>
              </>
            )}
          </CardContent>
        </Card>

        <MetasPanel />
      </div>
    </div>
  );
}
