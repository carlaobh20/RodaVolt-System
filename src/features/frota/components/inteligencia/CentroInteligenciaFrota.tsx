import { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  MapPin,
  Car,
  Radio,
  Clock,
  CircleOff,
  History,
  RefreshCw,
  PlugZap,
  ExternalLink,
  Cpu,
  CheckCircle2,
  Signal,
  Zap,
} from 'lucide-react';
import { supabase } from '@/shared/lib/supabase';
import { Badge } from '@/shared/components/ui/badge';
import { Button } from '@/shared/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/components/ui/card';
import { EmptyState } from '@/shared/components/ui/empty-state';
import { cn } from '@/shared/lib/utils';
import { CONECTORES_TELEMETRIA } from '@/features/telemetria/types';
import { listFrotaComLocalizacao, getHistoricoLocalizacoes, type VeiculoFrotaComLocalizacao } from '../../api/localizacaoFrota';
import { frescorLocalizacao, resumoFrota, type EstadoFrescorLocalizacao } from '../../lib/localizacaoFrota';
import { presencaMotorista, JANELAS_PRESENCA_PADRAO } from '../../lib/presenca';
import type { MarcadorFrota, PontoTrilha } from './MapaFrota';

const MapaFrota = lazy(() => import('./MapaFrota'));

const REFETCH_INTERVAL_MS = 15_000; // polling complementar ao Supabase Realtime

const LABEL_ESTADO: Record<EstadoFrescorLocalizacao, string> = {
  LOCALIZACAO_ATUAL: 'Ao vivo agora',
  LOCALIZACAO_RECENTE: 'Sinal recente',
  SEM_ATUALIZACAO: 'Sem sinal recente',
  SEM_LOCALIZACAO: 'Aguardando GPS',
};

function idadeLegivel(ms: number, agoraMs: number): string {
  const segundos = Math.max(0, Math.round((agoraMs - ms) / 1000));
  if (segundos < 60) return `${segundos}s`;
  const minutos = Math.round(segundos / 60);
  if (minutos < 60) return `${minutos} min`;
  const horas = Math.round(minutos / 60);
  return `${horas}h`;
}

type FiltroResumo = 'todos' | 'localizacao_ativa' | 'sem_atualizacao' | 'sem_localizacao';

export function CentroInteligenciaFrota() {
  const queryClient = useQueryClient();
  const [agoraMs, setAgoraMs] = useState(() => Date.now());
  const [filtroResumo, setFiltroResumo] = useState<FiltroResumo>('todos');
  const [busca, setBusca] = useState('');
  const [statusFiltro, setStatusFiltro] = useState<string>('todos');
  const [selecionadoId, setSelecionadoId] = useState<string | null>(null);
  const [mostrarHubEletroposto, setMostrarHubEletroposto] = useState(true);
  const [trilhaAtiva, setTrilhaAtiva] = useState<PontoTrilha[]>([]);
  const [realtimeConectado, setRealtimeConectado] = useState(false);

  // Atualiza relógio local para o tempo "há Xs / X min" ficar vivo
  useEffect(() => {
    const atualizar = () => {
      if (document.visibilityState === 'visible') setAgoraMs(Date.now());
    };
    const intervalo = window.setInterval(atualizar, 10_000);
    document.addEventListener('visibilitychange', atualizar);
    return () => {
      window.clearInterval(intervalo);
      document.removeEventListener('visibilitychange', atualizar);
    };
  }, []);

  // Assinatura em TEMPO REAL na tabela motorista_localizacoes (Supabase Realtime)
  useEffect(() => {
    const canal = supabase
      .channel('rodavolt-mapa-frota-realtime')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'motorista_localizacoes' },
        () => {
          setAgoraMs(Date.now());
          void queryClient.invalidateQueries({ queryKey: ['frota', 'inteligencia', 'localizacao'] });
        },
      )
      .subscribe((status) => {
        setRealtimeConectado(status === 'SUBSCRIBED');
      });

    return () => {
      void supabase.removeChannel(canal);
    };
  }, [queryClient]);

  const query = useQuery({
    queryKey: ['frota', 'inteligencia', 'localizacao'],
    queryFn: listFrotaComLocalizacao,
    refetchInterval: REFETCH_INTERVAL_MS,
    refetchIntervalInBackground: false,
  });

  const itens = useMemo(() => query.data ?? [], [query.data]);

  const resumo = useMemo(
    () =>
      resumoFrota(
        itens.map((i) => ({
          veiculoId: i.id,
          placa: i.placa,
          statusVeiculo: i.status,
          motoristaId: i.motoristaId,
          motoristaNome: i.motoristaNome,
          contratoId: i.contratoId,
          ultimaLocalizacao: i.ultimaLocalizacao,
        })),
        agoraMs,
      ),
    [itens, agoraMs],
  );

  const statusDisponiveis = useMemo(() => [...new Set(itens.map((i) => i.status))].sort(), [itens]);

  const itensFiltrados = useMemo(() => {
    const buscaNorm = busca.trim().toLowerCase();
    return itens.filter((i) => {
      const estado = frescorLocalizacao(i.ultimaLocalizacao?.timestampMs ?? null, agoraMs);
      if (filtroResumo === 'localizacao_ativa' && !(estado === 'LOCALIZACAO_ATUAL' || estado === 'LOCALIZACAO_RECENTE')) return false;
      if (filtroResumo === 'sem_atualizacao' && estado !== 'SEM_ATUALIZACAO') return false;
      if (filtroResumo === 'sem_localizacao' && estado !== 'SEM_LOCALIZACAO') return false;
      if (statusFiltro !== 'todos' && i.status !== statusFiltro) return false;
      if (buscaNorm && !`${i.placa} ${i.motoristaNome ?? ''}`.toLowerCase().includes(buscaNorm)) return false;
      return true;
    });
  }, [itens, agoraMs, filtroResumo, statusFiltro, busca]);

  const marcadores: MarcadorFrota[] = useMemo(
    () =>
      itensFiltrados
        .filter((i) => i.ultimaLocalizacao != null)
        .map((i) => ({
          id: i.id,
          latitude: i.ultimaLocalizacao!.latitude,
          longitude: i.ultimaLocalizacao!.longitude,
          estado: frescorLocalizacao(i.ultimaLocalizacao!.timestampMs, agoraMs),
          placaLabel: i.placa,
          motoristaNome: i.motoristaNome,
        })),
    [itensFiltrados, agoraMs],
  );

  const selecionado = itens.find((i) => i.id === selecionadoId) ?? null;

  useEffect(() => {
    setTrilhaAtiva([]);
  }, [selecionadoId]);

  if (query.isLoading) {
    return <div className="h-72 animate-pulse rounded-2xl bg-[#EDF5FF]" />;
  }

  if (query.isError) {
    return (
      <EmptyState
        icon={CircleOff}
        title="Não foi possível carregar o Mapa da Frota"
        description="Verifique sua conexão e tente novamente."
      />
    );
  }

  return (
    <div className="space-y-5">
      {/* Faixa de status ao vivo + controles */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
            </span>
            {realtimeConectado ? 'Tempo real conectado · Maringá/PR' : 'Sincronização automática (15s) · Maringá/PR'}
          </span>
          <Badge variant="info">
            <Signal className="mr-1 h-3 w-3" />
            Fonte ativa: App Motorista (GPS)
          </Badge>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant={mostrarHubEletroposto ? 'default' : 'outline'}
            size="sm"
            onClick={() => setMostrarHubEletroposto((v) => !v)}
          >
            <Zap className="h-3.5 w-3.5" />
            Eletroposto no mapa
          </Button>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => {
              setAgoraMs(Date.now());
              void query.refetch();
            }}
          >
            <RefreshCw className={cn('h-3.5 w-3.5', query.isFetching && 'animate-spin')} />
            Atualizar
          </Button>
        </div>
      </div>

      {/* KPIs clicáveis */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <CardResumo icon={Car} label="Total na frota" value={resumo.totalVeiculos} ativo={filtroResumo === 'todos'} onClick={() => setFiltroResumo('todos')} />
        <CardResumo icon={Radio} label="Rodando ao vivo" value={resumo.localizacaoAtiva} tom="verde" ativo={filtroResumo === 'localizacao_ativa'} onClick={() => setFiltroResumo('localizacao_ativa')} />
        <CardResumo icon={Clock} label="Sinal antigo" value={resumo.semAtualizacao} tom="ambar" ativo={filtroResumo === 'sem_atualizacao'} onClick={() => setFiltroResumo('sem_atualizacao')} />
        <CardResumo icon={MapPin} label="Aguardando GPS" value={resumo.semLocalizacao} tom="neutro" ativo={filtroResumo === 'sem_localizacao'} onClick={() => setFiltroResumo('sem_localizacao')} />
      </div>

      {/* Filtros */}
      <div className="flex flex-wrap items-center gap-2">
        <input
          type="text"
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
          placeholder="Buscar por placa ou motorista…"
          className="min-w-[220px] flex-1 rounded-xl border border-[#D3E4FF] bg-white px-3 py-2 text-sm text-[#0F1D33]"
        />
        {statusDisponiveis.length > 1 && (
          <select
            value={statusFiltro}
            onChange={(e) => setStatusFiltro(e.target.value)}
            className="rounded-xl border border-[#D3E4FF] bg-white px-3 py-2 text-sm text-[#0F1D33]"
          >
            <option value="todos">Todos os status</option>
            {statusDisponiveis.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        )}
      </div>

      {/* Lista de Veículos + Mapa da Cidade em Tempo Real (SEMPRE visível!) */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <Card className="order-2 flex max-h-[540px] flex-col lg:order-1 lg:col-span-4">
          <CardHeader className="border-b border-[#EDF4FF] pb-3">
            <CardTitle className="flex items-center justify-between text-sm">
              <span>Veículos conectados ({itensFiltrados.length})</span>
              {trilhaAtiva.length >= 2 && (
                <button
                  type="button"
                  onClick={() => setTrilhaAtiva([])}
                  className="text-[11px] font-medium text-brand-600 hover:underline"
                >
                  Limpar trilha
                </button>
              )}
            </CardTitle>
          </CardHeader>
          <CardContent className="flex-1 space-y-1.5 overflow-y-auto pt-3">
            {itensFiltrados.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[#CFE3FF] bg-[#F8FBFF] p-4 text-center">
                <p className="text-sm font-semibold text-[#0F1D33]">Nenhum veículo cadastrado ou filtrado</p>
                <p className="mt-1 text-xs text-[#5B7290]">
                  Cadastre seus carros na aba Frota e ative um contrato para ver o motorista rodando em tempo real no mapa.
                </p>
                <Link
                  to="/veiculos/novo"
                  className="mt-3 inline-flex items-center gap-1 rounded-lg bg-brand-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-brand-700"
                >
                  Cadastrar 1º veículo
                </Link>
              </div>
            ) : (
              itensFiltrados.map((item) => {
                const estado = frescorLocalizacao(item.ultimaLocalizacao?.timestampMs ?? null, agoraMs);
                const ativo = item.id === selecionadoId;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSelecionadoId(item.id)}
                    className={cn(
                      'flex w-full items-center justify-between gap-2 rounded-xl border px-3 py-2.5 text-left text-sm transition-colors',
                      ativo
                        ? 'border-brand-500 bg-[#EAF3FF] text-brand-700 shadow-sm'
                        : 'border-transparent hover:bg-[#F5F9FF]',
                    )}
                  >
                    <div className="min-w-0">
                      <p className="truncate font-bold text-[#0F1D33]">
                        {item.placa}
                        {item.modelo && <span className="ml-1.5 text-xs font-medium text-[#5B7290]">{item.modelo}</span>}
                      </p>
                      <p className="truncate text-xs text-[#5B7290]">
                        {item.motoristaNome ?? 'Sem motorista vinculado'}
                      </p>
                    </div>
                    <span className={cn('shrink-0 text-[11px] font-semibold', PONTO_COR[estado])}>
                      {estado === 'SEM_LOCALIZACAO' ? 'Sem GPS' : `há ${idadeLegivel(item.ultimaLocalizacao!.timestampMs, agoraMs)}`}
                    </span>
                  </button>
                );
              })
            )}
          </CardContent>
        </Card>

        <div className="relative order-1 h-[400px] overflow-hidden rounded-2xl border border-[#DFECFF] bg-[#060E1F] shadow-sm lg:order-2 lg:col-span-8 lg:h-[540px]">
          <Suspense fallback={<div className="flex h-full items-center justify-center text-sm text-[#7D9CC4]">Carregando mapa de Maringá/PR…</div>}>
            <MapaFrota
              marcadores={marcadores}
              selecionadoId={selecionadoId}
              onSelecionar={setSelecionadoId}
              trilha={trilhaAtiva}
              mostrarHubEletroposto={mostrarHubEletroposto}
            />
          </Suspense>

          {marcadores.length === 0 && (
            <div className="pointer-events-none absolute bottom-4 left-4 right-4 z-[400] flex justify-center">
              <div className="rounded-xl border border-sky-400/35 bg-[#060E1F]/90 px-4 py-2 text-center text-xs font-medium text-sky-100 shadow-lg backdrop-blur-md">
                Mapa de Maringá/PR pronto · Assim que o motorista autorizar o GPS no App RodaVolt, o carro aparece aqui ao vivo.
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Detalhe do Veículo Selecionado + Trilha no Mapa */}
      {selecionado && (
        <PainelDetalhe
          key={selecionado.id}
          item={selecionado}
          agoraMs={agoraMs}
          onMostrarTrilha={setTrilhaAtiva}
          onFechar={() => setSelecionadoId(null)}
        />
      )}

      {/* Arquitetura de Telemetria & Expansão (Rastreadores / OBD-II / Montadoras) */}
      <Card>
        <CardHeader className="border-b border-[#EDF4FF]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle className="flex items-center gap-2 text-sm">
                <Cpu className="h-4 w-4 text-brand-600" />
                Central de Telemetria & Integrações (Preparado para Expansão)
              </CardTitle>
              <p className="mt-0.5 text-xs text-[#5B7290]">
                O banco já grava a origem de cada posição (<code className="text-[11px]">PWA_GPS</code>, <code className="text-[11px]">TELEMETRIA</code>, <code className="text-[11px]">OBD</code>, <code className="text-[11px]">OUTRA</code>) — basta conectar o próximo hardware conforme a frota cresce.
              </p>
            </div>
            <Badge variant="success">
              <PlugZap className="mr-1 h-3 w-3" />
              Arquitetura Multi-Fonte Pronta
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="pt-4">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4">
            {CONECTORES_TELEMETRIA.map((c) => (
              <div key={c.id} className="flex flex-col justify-between rounded-2xl border border-[#E1EEFF] bg-[#F8FBFF] p-4">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-xs font-bold text-[#0F1D33]">{c.nome}</p>
                    <Badge
                      variant={c.status === 'ativo' ? 'success' : c.status === 'pronto_para_conectar' ? 'info' : 'secondary'}
                    >
                      {c.status === 'ativo' ? 'Ativo' : c.status === 'pronto_para_conectar' ? 'Pronto' : 'Roadmap'}
                    </Badge>
                  </div>
                  <p className="mt-1 text-[11px] font-medium text-brand-700">{c.protocolo}</p>
                  <p className="mt-2 text-xs leading-relaxed text-[#526680]">{c.descricao}</p>
                </div>
                <div className="mt-3 space-y-2 border-t border-[#DCEBFF] pt-2.5">
                  <div className="flex flex-wrap gap-1">
                    {c.dadosSuportados.map((d) => (
                      <span key={d} className="inline-flex items-center gap-1 rounded-md bg-white px-1.5 py-0.5 text-[10px] font-medium text-[#4A6282]">
                        <CheckCircle2 className="h-2.5 w-2.5 text-brand-600" />
                        {d}
                      </span>
                    ))}
                  </div>
                  <p className="text-[10px] text-[#647B99]">Compatível: {c.exemplosHardware}</p>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

const PONTO_COR: Record<EstadoFrescorLocalizacao, string> = {
  LOCALIZACAO_ATUAL: 'text-emerald-600',
  LOCALIZACAO_RECENTE: 'text-sky-600',
  SEM_ATUALIZACAO: 'text-amber-600',
  SEM_LOCALIZACAO: 'text-[#7A92B0]',
};

function CardResumo({
  icon: Icon,
  label,
  value,
  tom,
  ativo,
  onClick,
}: {
  icon: typeof Car;
  label: string;
  value: number;
  tom?: 'verde' | 'ambar' | 'neutro';
  ativo: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'rv-card-surface rv-kpi-surface flex flex-col gap-1.5 rounded-2xl border bg-white p-4 text-left transition-all duration-200 hover:-translate-y-0.5',
        ativo ? 'border-brand-500 ring-1 ring-brand-300' : 'border-[#DFECFF]',
      )}
    >
      <div className="flex items-center gap-2 text-[#5B7290]">
        <Icon className="h-3.5 w-3.5 text-brand-600" />
        <span className="text-[11px] font-semibold uppercase tracking-wide">{label}</span>
      </div>
      <span
        className={cn(
          'tabular-nums text-2xl font-bold',
          tom === 'verde' && 'text-emerald-600',
          tom === 'ambar' && 'text-amber-600',
          !tom && 'text-[#0F1D33]',
          tom === 'neutro' && 'text-[#526680]',
        )}
      >
        {value}
      </span>
    </button>
  );
}

function PainelDetalhe({
  item,
  agoraMs,
  onMostrarTrilha,
  onFechar,
}: {
  item: VeiculoFrotaComLocalizacao;
  agoraMs: number;
  onMostrarTrilha: (pontos: PontoTrilha[]) => void;
  onFechar: () => void;
}) {
  const estado = frescorLocalizacao(item.ultimaLocalizacao?.timestampMs ?? null, agoraMs);
  const presenca = presencaMotorista(item.ultimaLocalizacao?.timestampMs ?? null, agoraMs, JANELAS_PRESENCA_PADRAO);

  return (
    <Card>
      <CardContent className="pt-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-[#0F1D33]">
              {item.placa} {item.marca ? `— ${item.marca} ${item.modelo ?? ''}` : ''}
            </h3>
            <p className="text-xs text-[#5B7290]">{LABEL_ESTADO[estado]}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Link
              to={`/veiculos/${item.id}`}
              className="inline-flex items-center gap-1 rounded-lg border border-[#D3E4FF] bg-[#F6FAFF] px-2.5 py-1 text-xs font-semibold text-brand-700 hover:bg-[#EAF3FF]"
            >
              Ver veículo <ExternalLink className="h-3 w-3" />
            </Link>
            {item.motoristaId && (
              <Link
                to={`/motoristas/${item.motoristaId}`}
                className="inline-flex items-center gap-1 rounded-lg border border-[#D3E4FF] bg-[#F6FAFF] px-2.5 py-1 text-xs font-semibold text-brand-700 hover:bg-[#EAF3FF]"
              >
                Ver motorista <ExternalLink className="h-3 w-3" />
              </Link>
            )}
            {item.contratoId && (
              <Link
                to={`/contratos/${item.contratoId}`}
                className="inline-flex items-center gap-1 rounded-lg border border-[#D3E4FF] bg-[#F6FAFF] px-2.5 py-1 text-xs font-semibold text-brand-700 hover:bg-[#EAF3FF]"
              >
                Ver contrato <ExternalLink className="h-3 w-3" />
              </Link>
            )}
            <button type="button" onClick={onFechar} className="text-xs text-[#647B99] underline">
              fechar
            </button>
          </div>
        </div>
        <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm sm:grid-cols-3 lg:grid-cols-6">
          <Campo label="Motorista" valor={item.motoristaNome ?? 'Sem contrato ativo'} />
          <Campo label="Status operacional" valor={item.status} />
          <Campo label="Presença" valor={presenca === 'SEM_DADO' ? 'Sem dado' : presenca.replace('_', ' ')} />
          <Campo label="Sinal GPS" valor={LABEL_ESTADO[estado]} />
          <Campo label="Última captura" valor={item.ultimaLocalizacao ? `há ${idadeLegivel(item.ultimaLocalizacao.timestampMs, agoraMs)}` : 'Sem dado'} />
          <Campo label="Precisão" valor={item.ultimaLocalizacao?.accuracyM != null ? `≈ ${Math.round(item.ultimaLocalizacao.accuracyM)} m` : 'Não informado'} />
        </dl>
        <HistoricoVeiculo veiculoId={item.id} agoraMs={agoraMs} onMostrarTrilha={onMostrarTrilha} />
      </CardContent>
    </Card>
  );
}

function HistoricoVeiculo({
  veiculoId,
  agoraMs,
  onMostrarTrilha,
}: {
  veiculoId: string;
  agoraMs: number;
  onMostrarTrilha: (pontos: PontoTrilha[]) => void;
}) {
  const [aberto, setAberto] = useState(false);
  const query = useQuery({
    queryKey: ['frota', 'inteligencia', 'historico', veiculoId],
    queryFn: () => getHistoricoLocalizacoes(veiculoId),
    enabled: aberto,
  });

  useEffect(() => {
    if (aberto && query.data && query.data.length >= 2) {
      // Ordena do mais antigo para o mais recente para desenhar a trilha na ordem real
      const ordenados = [...query.data].reverse().map((p) => ({ latitude: p.latitude, longitude: p.longitude }));
      onMostrarTrilha(ordenados);
    }
  }, [aberto, query.data, onMostrarTrilha]);

  if (!aberto) {
    return (
      <button
        type="button"
        onClick={() => setAberto(true)}
        className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-[#D3E4FF] bg-[#F6FAFF] px-3 py-1.5 text-xs font-semibold text-brand-700 hover:bg-[#EAF3FF]"
      >
        <History className="h-3.5 w-3.5" /> Mostrar trilha recente no mapa
      </button>
    );
  }

  return (
    <div className="mt-3 border-t border-[#EDF4FF] pt-3">
      <div className="mb-2 flex items-center justify-between">
        <span className="text-[11px] font-semibold uppercase tracking-wide text-[#5B7290]">Histórico (últimas capturas — trilha exibida no mapa)</span>
        <button
          type="button"
          onClick={() => {
            setAberto(false);
            onMostrarTrilha([]);
          }}
          className="text-xs text-[#647B99] underline"
        >
          recolher
        </button>
      </div>
      {query.isLoading && <p className="text-xs text-[#5B7290]">Carregando histórico…</p>}
      {query.isError && <p className="text-xs text-red-600">Não foi possível carregar o histórico.</p>}
      {query.data && query.data.length === 0 && <p className="text-xs text-[#5B7290]">Nenhuma captura registrada ainda para este veículo.</p>}
      {query.data && query.data.length > 0 && (
        <div className="max-h-44 overflow-y-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="text-[#5B7290]">
                <th className="pb-1 font-medium">Quando</th>
                <th className="pb-1 font-medium">Latitude</th>
                <th className="pb-1 font-medium">Longitude</th>
                <th className="pb-1 font-medium">Precisão</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EDF4FF]">
              {query.data.map((p) => (
                <tr key={p.id}>
                  <td className="py-1.5 text-[#0F1D33]">há {idadeLegivel(new Date(p.timestamp_localizacao).getTime(), agoraMs)}</td>
                  <td className="py-1.5 tabular-nums text-[#526680]">{p.latitude.toFixed(5)}</td>
                  <td className="py-1.5 tabular-nums text-[#526680]">{p.longitude.toFixed(5)}</td>
                  <td className="py-1.5 tabular-nums text-[#526680]">{p.accuracy_m != null ? `≈ ${Math.round(p.accuracy_m)} m` : '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function Campo({ label, valor }: { label: string; valor: string }) {
  return (
    <div>
      <dt className="text-[10px] font-semibold uppercase tracking-wide text-[#647B99]">{label}</dt>
      <dd className="text-xs font-semibold text-[#0F1D33]">{valor}</dd>
    </div>
  );
}
