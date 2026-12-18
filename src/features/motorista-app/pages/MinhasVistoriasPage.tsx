import { Link } from 'react-router-dom';
import { Camera, ChevronRight, Gauge, BatteryCharging } from 'lucide-react';
import { formatDataSimples, formatKm } from '@/shared/lib/format';
import { Secao, Pill, SkeletonPortal, ErroPortal, VazioPortal } from '../components/ui';
import { ZeVoltDica } from '../components/ZeVoltGuia';
import { useMinhasVistorias } from '../hooks/useMotoristaApp';
import type { MinhaVistoria } from '../api/vistorias';

const TIPO_LABEL: Record<string, string> = {
  entrega: 'Entrega',
  devolucao: 'Devolução',
};

function statusVistoria(v: MinhaVistoria): { label: string; tom: 'verde' | 'ambar' | 'azul' | 'neutro' } {
  if (v.status === 'concluido') return { label: 'Validada', tom: 'verde' };
  if (v.status === 'aberto' && v.enviada_motorista_em) return { label: 'Em análise na central', tom: 'ambar' };
  if (v.status === 'aberto') return { label: 'Rascunho', tom: 'azul' };
  if (v.status === 'cancelado') return { label: 'Cancelada', tom: 'neutro' };
  return { label: v.status, tom: 'neutro' };
}

function ItemVistoria({ vistoria }: { vistoria: MinhaVistoria }) {
  const tipo = vistoria.tipo ? TIPO_LABEL[vistoria.tipo] ?? vistoria.tipo : null;
  const data = vistoria.concluido_em ?? vistoria.enviada_motorista_em ?? vistoria.criado_em;
  const st = statusVistoria(vistoria);

  return (
    <Link
      to={`/motorista/vistorias/${vistoria.id}`}
      className="flex items-center justify-between gap-3 py-3 transition-opacity first:pt-0 last:pb-0 hover:opacity-85"
    >
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-bold text-[#0F1D33] dark:text-white">{vistoria.titulo}</p>
        <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[#5B7290]">
          {tipo && <span className="font-semibold">{tipo}</span>}
          <span>· {formatDataSimples(data)}</span>
          {vistoria.odometro_km != null && (
            <span className="inline-flex items-center gap-0.5 tabular-nums">
              <Gauge className="h-3 w-3" aria-hidden /> {formatKm(vistoria.odometro_km)}
            </span>
          )}
          {vistoria.carga_pct != null && (
            <span className="inline-flex items-center gap-0.5 tabular-nums">
              <BatteryCharging className="h-3 w-3" aria-hidden /> {vistoria.carga_pct}%
            </span>
          )}
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-1.5">
        <Pill tom={st.tom}>{st.label}</Pill>
        <ChevronRight className="h-4 w-4 text-[#7A92B0]" aria-hidden />
      </div>
    </Link>
  );
}

export function MinhasVistoriasPage() {
  const { data, isLoading, isError, refetch } = useMinhasVistorias();

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-xl font-extrabold text-[#0F1D33] dark:text-white">Vistorias 360º</h1>
        <Link
          to="/motorista/vistorias/nova"
          className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-brand-600 px-3 text-xs font-extrabold text-white shadow-xs transition-colors hover:bg-brand-700 dark:bg-[#00D4FF] dark:text-[#041226]"
        >
          <Camera className="h-3.5 w-3.5" aria-hidden />
          Nova vistoria
        </Link>
      </div>

      <ZeVoltDica
        titulo="Zé Volt · Proteção em fotos"
        mensagem="Cada vistoria 360º fica gravada no seu prontuário com fotos, data e odômetro — e aparece direto no painel administrativo da RodaVolt para validação."
        acaoLabel="Iniciar vistoria guiada agora"
        acaoTo="/motorista/vistorias/nova"
      />

      {isLoading ? (
        <SkeletonPortal />
      ) : isError ? (
        <ErroPortal onRetry={() => refetch()} />
      ) : !data || data.length === 0 ? (
        <VazioPortal>Nenhuma vistoria registrada ainda. Toque em "Nova vistoria" para começar.</VazioPortal>
      ) : (
        <Secao titulo="Histórico de vistorias">
          <div className="divide-y divide-[#EDF4FF]">
            {data.map((v) => (
              <ItemVistoria key={v.id} vistoria={v} />
            ))}
          </div>
        </Secao>
      )}
    </div>
  );
}
