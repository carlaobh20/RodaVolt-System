import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Camera, CheckCircle2, ChevronLeft, Clock, ExternalLink, MapPin } from 'lucide-react';
import { formatKm, formatDataSimples } from '@/shared/lib/format';
import { Secao, Linha, Pill, SkeletonPortal, ErroPortal, VazioPortal } from '../components/ui';
import { useMinhasVistorias } from '../hooks/useMotoristaApp';
import {
  listItensDaVistoria,
  resolverEstadoItemVistoria,
  type EstadoItemVistoria,
  type MinhaVistoriaItem,
} from '../api/vistorias';
import { assinarUrlDocumento } from '../api/documentos';
import { urlPinMapa } from '../lib/veiculoVisual';

const ESTADO_LABEL: Record<EstadoItemVistoria, string> = {
  ok: 'OK',
  avaria: 'Avaria',
  nao_aplica: 'Não se aplica',
  pendente: 'Pendente',
};

const ESTADO_TOM: Record<EstadoItemVistoria, 'verde' | 'ambar' | 'neutro'> = {
  ok: 'verde',
  avaria: 'ambar',
  nao_aplica: 'neutro',
  pendente: 'neutro',
};

function FotoItemVistoria({ caminho, descricao }: { caminho: string; descricao: string }) {
  const [url, setUrl] = useState<string | null>(null);
  const [carregando, setCarregando] = useState(true);

  useEffect(() => {
    let ativo = true;
    setCarregando(true);
    assinarUrlDocumento(caminho)
      .then((res) => {
        if (ativo) setUrl(res);
      })
      .finally(() => {
        if (ativo) setCarregando(false);
      });
    return () => {
      ativo = false;
    };
  }, [caminho]);

  if (carregando) {
    return <div className="mt-2 h-24 w-36 animate-pulse rounded-xl bg-neutral-100 dark:bg-white/10" />;
  }

  if (!url) {
    return (
      <span className="mt-1.5 inline-flex items-center gap-1 text-xs text-[#5B7290]">
        <Camera className="h-3.5 w-3.5" /> Foto registrada
      </span>
    );
  }

  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className="group relative mt-2 inline-block overflow-hidden rounded-xl border border-[#CFE3FF]"
    >
      <img src={url} alt={`Foto — ${descricao}`} className="h-28 w-44 object-cover transition-transform group-hover:scale-105" />
      <span className="absolute bottom-1.5 right-1.5 inline-flex items-center gap-1 rounded-full bg-black/75 px-2 py-0.5 text-[10px] font-bold text-white">
        <ExternalLink className="h-2.5 w-2.5" aria-hidden /> Ampliar
      </span>
    </a>
  );
}

function ItemVistoria({ item }: { item: MinhaVistoriaItem }) {
  const estado = resolverEstadoItemVistoria(item);
  return (
    <div className="py-3 first:pt-0 last:pb-0">
      <div className="flex items-center justify-between gap-3">
        <span className="text-sm font-bold text-[#0F1D33] dark:text-white">{item.descricao}</span>
        <Pill tom={ESTADO_TOM[estado]}>{ESTADO_LABEL[estado]}</Pill>
      </div>
      {item.observacao && <p className="mt-1 text-xs leading-relaxed text-[#5B7290]">{item.observacao}</p>}
      {item.foto_url && <FotoItemVistoria caminho={item.foto_url} descricao={item.descricao} />}
    </div>
  );
}

export function VistoriaDetalhePage() {
  const { id = '' } = useParams();
  const vistorias = useMinhasVistorias();
  const itens = useQuery({
    queryKey: ['motorista-app', 'vistoria-itens', id],
    queryFn: () => listItensDaVistoria(id),
    enabled: !!id,
  });

  const contadores = useMemo(() => {
    let ok = 0;
    let avaria = 0;
    let fotos = 0;
    for (const it of itens.data ?? []) {
      const e = resolverEstadoItemVistoria(it);
      if (e === 'ok') ok++;
      if (e === 'avaria') avaria++;
      if (it.foto_url) fotos++;
    }
    return { ok, avaria, fotos };
  }, [itens.data]);

  const voltar = (
    <Link
      to="/motorista/vistorias"
      className="inline-flex items-center gap-1 text-xs font-bold text-[#5B7290] hover:text-[#0F1D33] dark:hover:text-white"
    >
      <ChevronLeft className="h-4 w-4" /> Voltar para vistorias
    </Link>
  );

  if (vistorias.isLoading) return <SkeletonPortal />;
  if (vistorias.isError) return <ErroPortal onRetry={() => vistorias.refetch()} />;

  const vistoria = vistorias.data?.find((v) => v.id === id);
  if (!vistoria) {
    return (
      <div className="space-y-4">
        {voltar}
        <VazioPortal>Vistoria não encontrada.</VazioPortal>
      </div>
    );
  }

  const data = vistoria.concluido_em ?? vistoria.enviada_motorista_em ?? vistoria.criado_em;
  const concluida = vistoria.status === 'concluido';

  return (
    <div className="space-y-4">
      {voltar}

      <div className="flex items-start justify-between gap-3">
        <h1 className="text-lg font-extrabold text-[#0F1D33] dark:text-white">{vistoria.titulo}</h1>
        <Pill tom={concluida ? 'verde' : 'ambar'}>{concluida ? 'Validada' : 'Em análise'}</Pill>
      </div>

      {/* Status de sincronização com a central */}
      <div
        className={
          concluida
            ? 'flex items-center gap-2.5 rounded-2xl border border-emerald-200 bg-emerald-50 p-3 text-xs font-semibold text-emerald-800 dark:border-emerald-400/35 dark:bg-emerald-500/15 dark:text-emerald-200'
            : 'flex items-center gap-2.5 rounded-2xl border border-amber-200 bg-amber-50 p-3 text-xs font-semibold text-amber-800 dark:border-amber-400/35 dark:bg-amber-500/15 dark:text-amber-200'
        }
      >
        {concluida ? (
          <>
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden />
            Vistoria validada e arquivada pela operação RodaVolt.
          </>
        ) : (
          <>
            <Clock className="h-4 w-4 shrink-0" aria-hidden />
            Enviada para a Central RodaVolt. Você receberá uma notificação assim que for validada.
          </>
        )}
      </div>

      <Secao titulo="Resumo">
        <div className="mb-2 flex flex-wrap gap-2">
          <Pill tom="verde">{contadores.ok} OK</Pill>
          <Pill tom="ambar">{contadores.avaria} avaria{contadores.avaria === 1 ? '' : 's'}</Pill>
          <Pill tom="azul">{contadores.fotos} foto{contadores.fotos === 1 ? '' : 's'}</Pill>
        </div>
        <div className="divide-y divide-[#EDF4FF]">
          <Linha label="Data" value={formatDataSimples(data)} />
          {vistoria.odometro_km != null && <Linha label="Odômetro" value={formatKm(vistoria.odometro_km)} />}
          {vistoria.carga_pct != null && <Linha label="Bateria" value={`${vistoria.carga_pct}%`} />}
          {vistoria.assinatura_url && <Linha label="Confirmação" value="Registrada" />}
        </div>
        {vistoria.gps_lat != null && vistoria.gps_lng != null && (
          <a
            href={urlPinMapa(vistoria.gps_lat, vistoria.gps_lng)}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-2 inline-flex items-center gap-1 text-xs font-bold text-brand-600 hover:underline dark:text-cyan-300"
          >
            <MapPin className="h-3.5 w-3.5" aria-hidden /> Ver localização da vistoria no mapa
          </a>
        )}
        {vistoria.observacoes && <p className="mt-2.5 text-xs leading-relaxed text-[#5B7290]">{vistoria.observacoes}</p>}
      </Secao>

      <Secao titulo="Itens e fotos registradas">
        {itens.isLoading ? (
          <div className="h-24 animate-pulse rounded-lg bg-neutral-100 dark:bg-white/5" />
        ) : itens.isError ? (
          <ErroPortal onRetry={() => itens.refetch()} />
        ) : !itens.data || itens.data.length === 0 ? (
          <p className="text-sm text-neutral-500">Nenhum item registrado.</p>
        ) : (
          <div className="divide-y divide-[#EDF4FF]">
            {itens.data.map((item) => (
              <ItemVistoria key={item.id} item={item} />
            ))}
          </div>
        )}
      </Secao>
    </div>
  );
}
