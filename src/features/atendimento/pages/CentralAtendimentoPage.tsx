import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  BatteryCharging,
  Camera,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ClipboardCheck,
  ExternalLink,
  FileText,
  Gauge,
  MapPin,
  MessageSquareWarning,
  Paperclip,
  RefreshCw,
  Siren,
} from 'lucide-react';
import { Button, buttonVariants } from '@/shared/components/ui/button';
import { Input } from '@/shared/components/ui/input';
import { Label } from '@/shared/components/ui/label';
import { Card, CardContent } from '@/shared/components/ui/card';
import { Badge } from '@/shared/components/ui/badge';
import { toast, extrairMensagemDeErro } from '@/shared/components/ui/toast';
import { EmptyState } from '@/shared/components/ui/empty-state';
import { diasDesde, formatKm } from '@/shared/lib/format';
import { cn } from '@/shared/lib/utils';
import {
  useVistoriasAguardando,
  useItensVistoriaAdmin,
  useDocumentosAguardando,
  useChamadosAbertos,
  useAnexosDoChamado,
  useRevisarDocumento,
  useMudarStatusChamado,
} from '../hooks/useAtendimento';
import {
  assinarUrlArquivo,
  type ChamadoFila,
  type ChamadoStatus,
  type VistoriaFila,
  type VistoriaItemAdmin,
} from '../api/atendimento';

// Central de Atendimento ao Motorista (Admin ↔ App do Motorista em tempo real).
// Recebe alertas SOS críticos com GPS, vistorias 360º com fotos, documentos e chamados.

type Aba = 'vistorias' | 'documentos' | 'chamados';

function textoDias(iso: string | null | undefined): string {
  const d = diasDesde(iso);
  if (d === null) return 'há pouco';
  if (d === 0) return 'hoje';
  return `há ${d} dia${d === 1 ? '' : 's'}`;
}

async function abrirArquivo(caminho: string) {
  const url = await assinarUrlArquivo(caminho);
  if (!url) {
    toast.error('Não foi possível abrir o arquivo.');
    return;
  }
  window.open(url, '_blank', 'noopener,noreferrer');
}

function extrairUrlMapa(texto: string): string | null {
  const match = texto.match(/https:\/\/www\.google\.com\/maps[^\s)]+/i);
  return match ? match[0] : null;
}

function ehChamadoSos(c: ChamadoFila): boolean {
  return c.prioridade?.toLowerCase() === 'critica' || c.assunto.toUpperCase().includes('[SOS]');
}

const PRIORIDADE_PESO: Record<string, number> = {
  critica: 0,
  urgente: 0,
  alta: 1,
  media: 2,
  média: 2,
  baixa: 3,
};

const PRIORIDADE_LABEL: Record<string, string> = {
  critica: 'SOS Crítica',
  urgente: 'Urgente',
  alta: 'Alta',
  media: 'Normal',
  média: 'Normal',
  baixa: 'Baixa',
};

const PRIORIDADE_VARIANT: Record<string, 'destructive' | 'warning' | 'secondary'> = {
  critica: 'destructive',
  urgente: 'destructive',
  alta: 'destructive',
  media: 'warning',
  média: 'warning',
  baixa: 'secondary',
};

const STATUS_LABEL: Record<ChamadoStatus, string> = {
  aberto: 'Aberto',
  em_analise: 'Em análise',
  aguardando_motorista: 'Aguardando motorista',
  resolvido: 'Resolvido',
  cancelado: 'Cancelado',
};

const STATUS_VARIANT: Record<ChamadoStatus, 'info' | 'warning' | 'secondary'> = {
  aberto: 'info',
  em_analise: 'warning',
  aguardando_motorista: 'secondary',
  resolvido: 'secondary',
  cancelado: 'secondary',
};

const TRANSICOES: Record<string, ChamadoStatus[]> = {
  aberto: ['em_analise', 'aguardando_motorista', 'resolvido', 'cancelado'],
  em_analise: ['aguardando_motorista', 'resolvido', 'cancelado'],
  aguardando_motorista: ['em_analise', 'resolvido', 'cancelado'],
};

export function CentralAtendimentoPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const abaParam = searchParams.get('aba');
  const abaInicial: Aba =
    abaParam === 'vistorias' || abaParam === 'documentos' || abaParam === 'chamados' ? abaParam : 'chamados';
  const [aba, setAbaState] = useState<Aba>(abaInicial);

  useEffect(() => {
    if (abaParam === 'vistorias' || abaParam === 'documentos' || abaParam === 'chamados') {
      setAbaState(abaParam);
    }
  }, [abaParam]);

  function setAba(proxima: Aba) {
    setAbaState(proxima);
    setSearchParams({ aba: proxima }, { replace: true });
  }

  const vistorias = useVistoriasAguardando();
  const documentos = useDocumentosAguardando();
  const chamados = useChamadosAbertos();
  const mudarStatus = useMudarStatusChamado();

  const chamadosOrdenados = useMemo(() => {
    const lista = [...(chamados.data ?? [])];
    return lista.sort((a, b) => {
      const pa = PRIORIDADE_PESO[a.prioridade?.toLowerCase()] ?? 2;
      const pb = PRIORIDADE_PESO[b.prioridade?.toLowerCase()] ?? 2;
      if (pa !== pb) return pa - pb;
      return new Date(b.criado_em).getTime() - new Date(a.criado_em).getTime();
    });
  }, [chamados.data]);

  const alertasSos = useMemo(() => chamadosOrdenados.filter(ehChamadoSos), [chamadosOrdenados]);

  const atualizando = vistorias.isFetching || documentos.isFetching || chamados.isFetching;
  function atualizarTudo() {
    void vistorias.refetch();
    void documentos.refetch();
    void chamados.refetch();
  }

  async function assumirSos(chamadoId: string) {
    try {
      await mudarStatus.mutateAsync({ chamadoId, status: 'em_analise' });
      toast.success('Emergência assumida! O motorista foi notificado no app.');
    } catch (e) {
      toast.error(extrairMensagemDeErro(e));
    }
  }

  const abas: { id: Aba; label: string; count: number | undefined }[] = [
    { id: 'chamados', label: 'Chamados & SOS', count: chamados.data?.length },
    { id: 'vistorias', label: 'Vistorias 360º', count: vistorias.data?.length },
    { id: 'documentos', label: 'Documentos', count: documentos.data?.length },
  ];

  return (
    <div className="mx-auto max-w-7xl space-y-6 p-4 sm:p-6 lg:p-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#0F1D33]">
            Atendimento ao Motorista
          </h1>
          <p className="mt-1 text-sm text-[#5B7290]">
            Sincronizado em tempo real com o App do Motorista — emergências SOS, vistorias com fotos, documentos e chamados.
          </p>
        </div>

        <Button variant="outline" size="sm" onClick={atualizarTudo} disabled={atualizando}>
          <RefreshCw className={cn('mr-1.5 h-3.5 w-3.5', atualizando && 'animate-spin')} />
          {atualizando ? 'Sincronizando…' : 'Atualizar filas'}
        </Button>
      </div>

      {/* ALERTA EMERGÊNCIA SOS — aparece em destaque imediato quando há prioridade crítica */}
      {alertasSos.length > 0 && (
        <section
          aria-label="Alertas de emergência SOS"
          className="rounded-2xl border border-red-400/60 bg-gradient-to-r from-[#4B0B17] via-[#6D1122] to-[#3B0813] p-4 text-white shadow-[0_12px_32px_rgba(185,28,28,0.35)]"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-red-500/30 text-red-100">
                <Siren className="h-5 w-5 animate-pulse" aria-hidden />
              </span>
              <div>
                <p className="text-xs font-extrabold uppercase tracking-wider text-red-200">
                  Emergência SOS ativa ({alertasSos.length})
                </p>
                <p className="text-sm font-bold text-white">
                  Acionamento imediato enviado pelo App do Motorista
                </p>
              </div>
            </div>
            <Badge variant="destructive">Prioridade máxima</Badge>
          </div>

          <div className="mt-3 space-y-2">
            {alertasSos.map((sos) => {
              const mapaUrl = extrairUrlMapa(sos.descricao);
              return (
                <div
                  key={sos.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/15 bg-black/25 p-3"
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-extrabold text-white">{sos.assunto}</p>
                    <p className="mt-0.5 text-xs text-red-100/90">
                      {sos.motorista?.nome_completo ?? 'Motorista não identificado'}
                      {sos.veiculo?.placa ? ` · Placa ${sos.veiculo.placa}` : ''}
                      {' · '}status: <strong>{STATUS_LABEL[sos.status]}</strong> ({textoDias(sos.criado_em)})
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {mapaUrl && (
                      <a
                        href={mapaUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#00D4FF] px-3 text-xs font-extrabold text-[#041226] hover:bg-[#3CE1FF]"
                      >
                        <MapPin className="h-3.5 w-3.5" aria-hidden />
                        Abrir GPS no Mapa
                      </a>
                    )}
                    {sos.status === 'aberto' && (
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={mudarStatus.isPending}
                        onClick={() => assumirSos(sos.id)}
                        className="border-white/30 bg-white/15 text-white hover:bg-white/25"
                      >
                        Assumir SOS
                      </Button>
                    )}
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => setAba('chamados')}
                      className="text-red-100 hover:bg-white/10 hover:text-white"
                    >
                      Ver detalhes
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* KPIs clicáveis das 4 filas */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <KpiFila
          label="Emergências SOS"
          valor={alertasSos.length}
          destaque={alertasSos.length > 0 ? 'vermelho' : 'neutro'}
          icon={Siren}
          onClick={() => setAba('chamados')}
        />
        <KpiFila
          label="Chamados abertos"
          valor={chamados.data?.length ?? 0}
          destaque={(chamados.data?.length ?? 0) > 0 ? 'azul' : 'neutro'}
          icon={MessageSquareWarning}
          onClick={() => setAba('chamados')}
        />
        <KpiFila
          label="Vistorias 360º"
          valor={vistorias.data?.length ?? 0}
          destaque={(vistorias.data?.length ?? 0) > 0 ? 'ambar' : 'neutro'}
          icon={ClipboardCheck}
          onClick={() => setAba('vistorias')}
        />
        <KpiFila
          label="Documentos pendentes"
          valor={documentos.data?.length ?? 0}
          destaque={(documentos.data?.length ?? 0) > 0 ? 'azul' : 'neutro'}
          icon={FileText}
          onClick={() => setAba('documentos')}
        />
      </div>

      {/* Abas */}
      <div className="flex gap-1 overflow-x-auto border-b border-neutral-200 dark:border-neutral-800">
        {abas.map((a) => (
          <button
            key={a.id}
            type="button"
            onClick={() => setAba(a.id)}
            className={cn(
              'relative -mb-px flex shrink-0 items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-semibold transition-colors',
              aba === a.id
                ? 'border-brand-600 text-[#0F1D33] dark:border-[#00D4FF] dark:text-white'
                : 'border-transparent text-[#5B7290] hover:text-[#0F1D33]',
            )}
          >
            {a.label}
            {a.count !== undefined && (
              <Badge variant={a.id === 'chamados' && alertasSos.length > 0 ? 'destructive' : aba === a.id ? 'default' : 'secondary'}>
                {a.count}
              </Badge>
            )}
          </button>
        ))}
      </div>

      <div>
        {aba === 'chamados' && <FilaChamados query={chamados} chamadosOrdenados={chamadosOrdenados} />}
        {aba === 'vistorias' && <FilaVistorias query={vistorias} />}
        {aba === 'documentos' && <FilaDocumentos query={documentos} />}
      </div>
    </div>
  );
}

function KpiFila({
  label,
  valor,
  destaque,
  icon: Icon,
  onClick,
}: {
  label: string;
  valor: number;
  destaque: 'vermelho' | 'ambar' | 'azul' | 'neutro';
  icon: React.ComponentType<{ className?: string }>;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'flex items-center justify-between gap-3 rounded-2xl border p-4 text-left transition-colors',
        destaque === 'vermelho'
          ? 'border-red-300 bg-red-50/80 dark:border-red-500/45 dark:bg-red-950/40'
          : 'rv-card-surface rv-kpi-surface border-[#DFECFF] bg-white hover:border-brand-300',
      )}
    >
      <div>
        <p className="text-xs font-semibold text-[#5B7290]">{label}</p>
        <p
          className={cn(
            'mt-1 text-2xl font-extrabold tabular-nums',
            destaque === 'vermelho' ? 'text-red-600 dark:text-red-400' : 'text-[#0F1D33]',
          )}
        >
          {valor}
        </p>
      </div>
      <span
        className={cn(
          'inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl',
          destaque === 'vermelho'
            ? 'bg-red-600 text-white'
            : destaque === 'ambar'
              ? 'bg-amber-50 text-amber-600'
              : destaque === 'azul'
                ? 'bg-[#EAF3FF] text-brand-600'
                : 'bg-neutral-100 text-[#647B99]',
        )}
      >
        <Icon className="h-5 w-5" aria-hidden />
      </span>
    </button>
  );
}

function EstadoFila({
  isLoading, isError, vazio, refetch, emptyIcon, emptyTitle, children,
}: {
  isLoading: boolean;
  isError: boolean;
  vazio: boolean;
  refetch: () => void;
  emptyIcon: React.ComponentType<{ className?: string }>;
  emptyTitle: string;
  children: React.ReactNode;
}) {
  if (isLoading) {
    return <p className="py-10 text-center text-sm text-[#5B7290]">Carregando…</p>;
  }
  if (isError) {
    return (
      <div className="flex flex-col items-center gap-3 py-10 text-center">
        <p className="text-sm text-[#5B7290]">Não foi possível carregar esta fila.</p>
        <Button variant="outline" size="sm" onClick={refetch}>Tentar de novo</Button>
      </div>
    );
  }
  if (vazio) {
    return (
      <EmptyState
        icon={emptyIcon}
        title={emptyTitle}
        description="Assim que o motorista enviar algo novo no aplicativo, aparece aqui automaticamente."
      />
    );
  }
  return <>{children}</>;
}

// ---- Fila 1: vistorias aguardando análise (com preview inline dos itens e fotos!) ----
function FilaVistorias({ query }: { query: ReturnType<typeof useVistoriasAguardando> }) {
  const { data, isLoading, isError, refetch } = query;
  const [expandidoId, setExpandidoId] = useState<string | null>(null);

  return (
    <EstadoFila
      isLoading={isLoading}
      isError={isError}
      vazio={(data?.length ?? 0) === 0}
      refetch={refetch}
      emptyIcon={ClipboardCheck}
      emptyTitle="Nenhuma vistoria aguardando"
    >
      <div className="space-y-3">
        {data?.map((v) => (
          <CardVistoriaAdmin
            key={v.id}
            vistoria={v}
            aberto={expandidoId === v.id}
            onToggle={() => setExpandidoId(expandidoId === v.id ? null : v.id)}
          />
        ))}
      </div>
    </EstadoFila>
  );
}

function CardVistoriaAdmin({
  vistoria: v,
  aberto,
  onToggle,
}: {
  vistoria: VistoriaFila;
  aberto: boolean;
  onToggle: () => void;
}) {
  const itensQuery = useItensVistoriaAdmin(v.id, aberto);
  const mapaUrl =
    v.gps_lat != null && v.gps_lng != null
      ? `https://www.google.com/maps?q=${Number(v.gps_lat).toFixed(6)},${Number(v.gps_lng).toFixed(6)}`
      : null;

  return (
    <Card className="rv-card-surface">
      <CardContent className="p-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <p className="font-bold text-[#0F1D33]">
                {v.motorista?.nome_completo ?? 'Motorista não identificado'}
              </p>
              {v.veiculo?.placa && (
                <Badge variant="secondary">
                  {[v.veiculo.marca?.nome, v.veiculo.modelo?.nome, v.veiculo.placa].filter(Boolean).join(' · ')}
                </Badge>
              )}
              {v.tipo && (
                <Badge variant="info" className="capitalize">
                  {v.tipo}
                </Badge>
              )}
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#5B7290]">
              <span>Enviada {textoDias(v.enviada_motorista_em)}</span>
              {v.odometro_km != null && (
                <span className="inline-flex items-center gap-1 tabular-nums">
                  <Gauge className="h-3.5 w-3.5" aria-hidden /> {formatKm(v.odometro_km)}
                </span>
              )}
              {v.carga_pct != null && (
                <span className="inline-flex items-center gap-1 tabular-nums">
                  <BatteryCharging className="h-3.5 w-3.5 text-emerald-500" aria-hidden /> {v.carga_pct}%
                </span>
              )}
              {mapaUrl && (
                <a
                  href={mapaUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-semibold text-brand-600 hover:underline"
                >
                  <MapPin className="h-3.5 w-3.5" aria-hidden /> GPS da vistoria
                </a>
              )}
            </div>
            {v.observacoes && (
              <p className="mt-1.5 text-xs text-[#4A6282]">Obs.: {v.observacoes}</p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button variant="outline" size="sm" onClick={onToggle}>
              <Camera className="mr-1.5 h-3.5 w-3.5" aria-hidden />
              {aberto ? 'Ocultar fotos' : 'Ver itens e fotos'}
            </Button>
            {v.contrato_id && (
              <Link
                to={`/contratos/${v.contrato_id}`}
                className={cn(buttonVariants({ variant: 'default', size: 'sm' }))}
              >
                Validar no contrato <ExternalLink className="ml-1 h-3.5 w-3.5" />
              </Link>
            )}
          </div>
        </div>

        {aberto && (
          <div className="mt-4 border-t border-[#EDF4FF] pt-4">
            {itensQuery.isLoading ? (
              <p className="text-xs text-[#5B7290]">Carregando itens e fotos da vistoria…</p>
            ) : itensQuery.isError ? (
              <p className="text-xs text-red-600">Não foi possível carregar os itens desta vistoria.</p>
            ) : !itensQuery.data || itensQuery.data.length === 0 ? (
              <p className="text-xs text-[#5B7290]">Nenhum item preenchido ainda.</p>
            ) : (
              <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                {itensQuery.data.map((it) => (
                  <ItemVistoriaAdminCard key={it.id} item={it} />
                ))}
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function ItemVistoriaAdminCard({ item }: { item: VistoriaItemAdmin }) {
  const [thumbUrl, setThumbUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!item.foto_url) return;
    let ativo = true;
    assinarUrlArquivo(item.foto_url).then((url) => {
      if (ativo) setThumbUrl(url);
    });
    return () => {
      ativo = false;
    };
  }, [item.foto_url]);

  const statusBadge =
    item.aplicavel === false
      ? { label: 'N/A', variant: 'secondary' as const }
      : item.resposta === false
        ? { label: 'Avaria', variant: 'destructive' as const }
        : item.resposta === true
          ? { label: 'OK', variant: 'success' as const }
          : { label: 'Pendente', variant: 'secondary' as const };

  return (
    <div className="rounded-xl border border-[#E4EEFF] bg-[#F8FBFF] p-3 dark:border-sky-400/20 dark:bg-[#0B1A34]">
      <div className="flex items-center justify-between gap-2">
        <span className="truncate text-xs font-bold text-[#0F1D33]">{item.descricao}</span>
        <Badge variant={statusBadge.variant}>{statusBadge.label}</Badge>
      </div>
      {item.observacao && (
        <p className="mt-1 text-[11px] leading-snug text-[#5B7290]">{item.observacao}</p>
      )}
      {item.foto_url && (
        <div className="mt-2">
          {thumbUrl ? (
            <button
              type="button"
              onClick={() => window.open(thumbUrl, '_blank', 'noopener,noreferrer')}
              className="group relative block w-full overflow-hidden rounded-lg border border-[#CFE3FF] bg-[#050E20]"
            >
              <img
                src={thumbUrl}
                alt={`Vistoria — ${item.descricao}`}
                className="h-28 w-full object-cover transition-opacity group-hover:opacity-90"
              />
              <span className="absolute bottom-1 right-1 inline-flex items-center gap-1 rounded-full bg-black/75 px-2 py-0.5 text-[10px] font-bold text-white">
                <ExternalLink className="h-2.5 w-2.5" /> Ampliar
              </span>
            </button>
          ) : (
            <Button variant="outline" size="sm" onClick={() => abrirArquivo(item.foto_url as string)}>
              <Camera className="mr-1 h-3.5 w-3.5" /> Ver foto
            </Button>
          )}
        </div>
      )}
    </div>
  );
}

// ---- Fila 2: documentos aguardando análise ----
function FilaDocumentos({ query }: { query: ReturnType<typeof useDocumentosAguardando> }) {
  const { data, isLoading, isError, refetch } = query;
  const revisar = useRevisarDocumento();
  const [rejeitando, setRejeitando] = useState<string | null>(null);
  const [motivo, setMotivo] = useState('');

  async function aprovar(arquivoId: string) {
    try {
      await revisar.mutateAsync({ arquivoId, status: 'aprovado', motivo: null });
      toast.success('Documento aprovado! Motorista notificado automaticamente.');
    } catch (e) {
      toast.error(extrairMensagemDeErro(e));
    }
  }

  async function confirmarRejeicao(arquivoId: string) {
    const texto = motivo.trim();
    if (!texto) {
      toast.error('Informe o motivo da rejeição.');
      return;
    }
    try {
      await revisar.mutateAsync({ arquivoId, status: 'rejeitado', motivo: texto });
      toast.success('Documento rejeitado. O motorista recebeu o motivo no app.');
      setRejeitando(null);
      setMotivo('');
    } catch (e) {
      toast.error(extrairMensagemDeErro(e));
    }
  }

  return (
    <EstadoFila
      isLoading={isLoading}
      isError={isError}
      vazio={(data?.length ?? 0) === 0}
      refetch={refetch}
      emptyIcon={FileText}
      emptyTitle="Nenhum documento aguardando"
    >
      <div className="space-y-2.5">
        {data?.map((d) => (
          <Card key={d.id} className="rv-card-surface">
            <CardContent className="p-4">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="min-w-0">
                  <p className="truncate font-bold text-[#0F1D33]">{d.nome_arquivo}</p>
                  <p className="mt-0.5 text-xs text-[#5B7290]">
                    {d.categoria ?? 'Sem categoria'} · enviado {textoDias(d.criado_em)}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <Button variant="ghost" size="sm" onClick={() => abrirArquivo(d.caminho_storage)}>
                    <ExternalLink className="mr-1 h-3.5 w-3.5" /> Abrir
                  </Button>
                  <Button
                    variant="default"
                    size="sm"
                    disabled={revisar.isPending}
                    onClick={() => aprovar(d.id)}
                  >
                    <CheckCircle2 className="mr-1 h-3.5 w-3.5" /> Aprovar
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={revisar.isPending}
                    onClick={() => {
                      setRejeitando(rejeitando === d.id ? null : d.id);
                      setMotivo('');
                    }}
                  >
                    Rejeitar
                  </Button>
                </div>
              </div>

              {rejeitando === d.id && (
                <div className="mt-3 border-t border-[#EDF4FF] pt-3">
                  <Label htmlFor={`motivo-${d.id}`}>Motivo da rejeição *</Label>
                  <div className="mt-1 flex items-center gap-2">
                    <Input
                      id={`motivo-${d.id}`}
                      value={motivo}
                      onChange={(e) => setMotivo(e.target.value)}
                      placeholder="Ex.: documento ilegível, foto cortada…"
                      autoFocus
                    />
                    <Button
                      variant="destructive"
                      size="sm"
                      disabled={revisar.isPending}
                      onClick={() => confirmarRejeicao(d.id)}
                    >
                      Confirmar
                    </Button>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        ))}
      </div>
    </EstadoFila>
  );
}

// ---- Fila 3: chamados abertos & emergências SOS ----
function FilaChamados({
  query,
  chamadosOrdenados,
}: {
  query: ReturnType<typeof useChamadosAbertos>;
  chamadosOrdenados: ChamadoFila[];
}) {
  const { isLoading, isError, refetch } = query;
  const [expandido, setExpandido] = useState<string | null>(null);

  return (
    <EstadoFila
      isLoading={isLoading}
      isError={isError}
      vazio={chamadosOrdenados.length === 0}
      refetch={refetch}
      emptyIcon={MessageSquareWarning}
      emptyTitle="Nenhum chamado aberto"
    >
      <div className="space-y-2.5">
        {chamadosOrdenados.map((c) => (
          <LinhaChamado
            key={c.id}
            chamado={c}
            aberto={expandido === c.id || ehChamadoSos(c)}
            onToggle={() => setExpandido(expandido === c.id ? null : c.id)}
          />
        ))}
      </div>
    </EstadoFila>
  );
}

function LinhaChamado({
  chamado, aberto, onToggle,
}: {
  chamado: ChamadoFila;
  aberto: boolean;
  onToggle: () => void;
}) {
  const mudarStatus = useMudarStatusChamado();
  const transicoes = TRANSICOES[chamado.status] ?? [];
  const prioKey = chamado.prioridade?.toLowerCase() ?? 'media';
  const prioridadeVariant = PRIORIDADE_VARIANT[prioKey] ?? 'secondary';
  const prioridadeLabel = PRIORIDADE_LABEL[prioKey] ?? chamado.prioridade;
  const sos = ehChamadoSos(chamado);
  const mapaUrl = extrairUrlMapa(chamado.descricao);

  async function mudar(status: ChamadoStatus) {
    try {
      await mudarStatus.mutateAsync({ chamadoId: chamado.id, status });
      toast.success(`Chamado movido para "${STATUS_LABEL[status]}". Motorista notificado!`);
    } catch (e) {
      toast.error(extrairMensagemDeErro(e));
    }
  }

  return (
    <Card className={cn('rv-card-surface', sos && 'border-red-400/60 dark:border-red-500/50')}>
      <CardContent className="p-4">
        <button type="button" onClick={onToggle} className="flex w-full items-start gap-3 text-left">
          <span className="mt-0.5 text-[#7A92B0]">
            {aberto ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              {sos && <Siren className="h-4 w-4 shrink-0 text-red-600" aria-hidden />}
              <p className="font-bold text-[#0F1D33]">{chamado.assunto}</p>
              <Badge variant={prioridadeVariant}>{prioridadeLabel}</Badge>
              <Badge variant={STATUS_VARIANT[chamado.status]}>{STATUS_LABEL[chamado.status]}</Badge>
            </div>
            <p className="mt-0.5 text-xs text-[#5B7290]">
              <span className="capitalize">{chamado.categoria}</span>
              {' · '}{chamado.motorista?.nome_completo ?? 'Motorista não identificado'}
              {chamado.veiculo?.placa && ` · ${chamado.veiculo.placa}`}
              {' · '}aberto {textoDias(chamado.criado_em)}
            </p>
          </div>
        </button>

        {aberto && (
          <div className="mt-3 space-y-4 border-t border-[#EDF4FF] pt-3">
            <p className="whitespace-pre-wrap text-sm leading-relaxed text-[#1E3354]">
              {chamado.descricao}
            </p>

            {mapaUrl && (
              <div>
                <a
                  href={mapaUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={cn(buttonVariants({ variant: 'default', size: 'sm' }))}
                >
                  <MapPin className="mr-1.5 h-3.5 w-3.5" aria-hidden />
                  Ver localização GPS no Google Maps
                  <ExternalLink className="ml-1.5 h-3 w-3" aria-hidden />
                </a>
              </div>
            )}

            <AnexosChamado chamadoId={chamado.id} />

            {transicoes.length > 0 && (
              <div>
                <p className="mb-1.5 text-xs font-semibold text-[#5B7290]">
                  Atualizar status (notifica o motorista no app)
                </p>
                <div className="flex flex-wrap gap-2">
                  {transicoes.map((t) => (
                    <Button
                      key={t}
                      variant={t === 'cancelado' ? 'ghost' : t === 'resolvido' ? 'default' : 'outline'}
                      size="sm"
                      disabled={mudarStatus.isPending}
                      onClick={() => mudar(t)}
                    >
                      {STATUS_LABEL[t]}
                    </Button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function AnexosChamado({ chamadoId }: { chamadoId: string }) {
  const { data, isLoading } = useAnexosDoChamado(chamadoId);

  if (isLoading) return <p className="text-xs text-[#7A92B0]">Carregando anexos…</p>;
  if (!data || data.length === 0) return null;

  return (
    <div>
      <p className="mb-2 flex items-center gap-1 text-xs font-semibold text-[#5B7290]">
        <Paperclip className="h-3.5 w-3.5" /> Anexos enviados pelo motorista ({data.length})
      </p>
      <div className="flex flex-wrap gap-2">
        {data.map((a) => (
          <AnexoChip key={a.id} nome={a.nome_arquivo} caminho={a.caminho_storage} />
        ))}
      </div>
    </div>
  );
}

function AnexoChip({ nome, caminho }: { nome: string; caminho: string }) {
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const ehImagem = /\.(png|jpe?g|webp|gif|heic)$/i.test(nome);

  useEffect(() => {
    if (!ehImagem) return;
    let ativo = true;
    assinarUrlArquivo(caminho).then((u) => {
      if (ativo) setPreviewUrl(u);
    });
    return () => {
      ativo = false;
    };
  }, [caminho, ehImagem]);

  if (ehImagem && previewUrl) {
    return (
      <button
        type="button"
        onClick={() => window.open(previewUrl, '_blank', 'noopener,noreferrer')}
        className="group relative h-24 w-32 overflow-hidden rounded-xl border border-[#CFE3FF] bg-[#061228]"
      >
        <img src={previewUrl} alt={nome} className="h-full w-full object-cover transition-opacity group-hover:opacity-90" />
        <span className="absolute inset-x-0 bottom-0 truncate bg-black/75 px-1.5 py-0.5 text-[10px] font-semibold text-white">
          {nome}
        </span>
      </button>
    );
  }

  return (
    <Button variant="outline" size="sm" onClick={() => abrirArquivo(caminho)}>
      <ExternalLink className="mr-1 h-3.5 w-3.5" /> {nome}
    </Button>
  );
}
