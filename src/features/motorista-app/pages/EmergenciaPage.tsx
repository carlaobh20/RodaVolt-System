import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import {
  AlertTriangle,
  Camera,
  Car,
  CheckCircle2,
  ExternalLink,
  MapPin,
  MessageCircle,
  PhoneCall,
  RefreshCw,
  ShieldAlert,
  Siren,
  Trash2,
  Wrench,
  ZapOff,
  type LucideIcon,
} from 'lucide-react';
import { linkWhatsApp } from '@/config/empresa';
import { formatDataSimples } from '@/shared/lib/format';
import { cn } from '@/shared/lib/utils';
import { toast } from '@/shared/components/ui/toast';
import { Button } from '@/shared/components/ui/button';
import { Label } from '@/shared/components/ui/label';
import { Pill, Secao } from '../components/ui';
import { ZeVoltPassoAPasso } from '../components/ZeVoltGuia';
import { useMeuContrato } from '../hooks/useMeuContrato';
import { useAbrirChamado, useMeusChamados } from '../hooks/useMotoristaApp';
import { useLocalizacaoApp } from '../lib/localizacaoContext';
import { anexarAoChamado } from '../api/uploads';
import { CHAMADO_STATUS_LABEL, type ChamadoStatus } from '../api/chamados';
import { urlPinMapa } from '../lib/veiculoVisual';

type CenarioSosId = 'colisao' | 'pane_eletrica' | 'roubo_risco' | 'pneu_avaria';

type CenarioSos = {
  id: CenarioSosId;
  titulo: string;
  subtitulo: string;
  icon: LucideIcon;
  assuntoPadrao: string;
  placeholder: string;
  protocolo: readonly string[];
};

const CENARIOS_SOS: readonly CenarioSos[] = [
  {
    id: 'colisao',
    titulo: 'Acidente / Colisão',
    subtitulo: 'Sinistro com ou sem terceiros',
    icon: AlertTriangle,
    assuntoPadrao: '[SOS] Acidente / Colisão na via',
    placeholder: 'Ex.: colisão traseira na Av. Brasil, sem feridos, veículo consegue rodar...',
    protocolo: [
      'Ligue o pisca-alerta, sinalize o local e verifique se há feridos (se houver, ligue 192 SAMU imediatamente).',
      'Fotografe a posição dos carros, placas envolvidas e a CNH/contato do terceiro, se seguro.',
      'Envie o alerta SOS abaixo para a central RodaVolt acionar o seguro e orientar o Boletim de Ocorrência.',
    ],
  },
  {
    id: 'pane_eletrica',
    titulo: 'Pane / Bateria 0% / Guincho',
    subtitulo: 'Veículo parado ou falha elétrica',
    icon: ZapOff,
    assuntoPadrao: '[SOS] Pane elétrica / Solicitação de guincho',
    placeholder: 'Ex.: bateria em 2% próximo ao Catuaí / alerta no painel / carro não engata D...',
    protocolo: [
      'Pare em local iluminado e seguro com o pisca-alerta ligado.',
      'Informe na descrição o % de bateria, avisos no painel e um ponto de referência.',
      'Capture sua localização GPS abaixo e acione a central para envio de guincho plataforma.',
    ],
  },
  {
    id: 'roubo_risco',
    titulo: 'Roubo / Furto / Risco',
    subtitulo: 'Emergência de segurança imediata',
    icon: ShieldAlert,
    assuntoPadrao: '[SOS] Emergência de segurança / Roubo ou furto',
    placeholder: 'Ex.: local exato do ocorrido, direção que seguiu, se já está em local seguro...',
    protocolo: [
      'Sua vida vem sempre em primeiro lugar: não reaja e afaste-se para um local seguro.',
      'Ligue imediatamente para a Polícia Militar (190) usando o botão rápido abaixo.',
      'Acione a Central RodaVolt aqui para iniciarmos o protocolo de rastreamento e bloqueio.',
    ],
  },
  {
    id: 'pneu_avaria',
    titulo: 'Pneu / Avaria na rua',
    subtitulo: 'Pneu furado, vidro ou pane leve',
    icon: Wrench,
    assuntoPadrao: '[SOS] Pneu furado / Avaria operacional',
    placeholder: 'Ex.: pneu dianteiro direito rasgado após buraco na Av. Colombo...',
    protocolo: [
      'Estacione fora do fluxo de trânsito com pisca-alerta acionado.',
      'Anexe uma foto do pneu ou da avaria para agilizarmos o atendimento.',
      'Envie o alerta abaixo com seu GPS para a equipe coordenar o socorro.',
    ],
  },
] as const;

type FotoLocal = { file: File; previewUrl: string };

function tomStatusSos(status: ChamadoStatus): 'vermelho' | 'ambar' | 'verde' | 'neutro' {
  if (status === 'aberto') return 'vermelho';
  if (status === 'em_analise' || status === 'aguardando_motorista') return 'ambar';
  if (status === 'resolvido') return 'verde';
  return 'neutro';
}

export function EmergenciaPage() {
  const qc = useQueryClient();
  const contratoResult = useMeuContrato();
  const contrato = !contratoResult.isLoading && !contratoResult.isError ? contratoResult.contratoAtivo : null;
  const chamados = useMeusChamados();
  const abrirChamado = useAbrirChamado();
  const loc = useLocalizacaoApp();

  const [cenarioId, setCenarioId] = useState<CenarioSosId>('colisao');
  const [descricao, setDescricao] = useState('');
  const [fotos, setFotos] = useState<FotoLocal[]>([]);
  const [gpsManual, setGpsManual] = useState<{ lat: number; lng: number } | null>(null);
  const [buscandoGps, setBuscandoGps] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [enviadoId, setEnviadoId] = useState<string | null>(null);

  const fotosRef = useRef<FotoLocal[]>(fotos);
  fotosRef.current = fotos;

  useEffect(() => {
    return () => {
      for (const f of fotosRef.current) URL.revokeObjectURL(f.previewUrl);
    };
  }, []);

  const cenario = CENARIOS_SOS.find((c) => c.id === cenarioId) ?? CENARIOS_SOS[0];
  const latAtual = gpsManual?.lat ?? loc.latitude;
  const lngAtual = gpsManual?.lng ?? loc.longitude;
  const temGps = latAtual != null && lngAtual != null;
  const linkMapaAtual = temGps ? urlPinMapa(latAtual, lngAtual) : null;

  const placa = contrato?.veiculo.placa ?? 'Sem placa vinculada';
  const modelo = contrato
    ? [contrato.veiculo.marca?.nome, contrato.veiculo.modelo?.nome].filter(Boolean).join(' ')
    : 'Veículo RodaVolt';

  function capturarGpsAgora() {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      toast.error('Seu navegador não suporta captura de GPS.');
      return;
    }
    setBuscandoGps(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGpsManual({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setBuscandoGps(false);
        toast.success('Localização GPS capturada!');
      },
      () => {
        setBuscandoGps(false);
        toast.error('Não foi possível obter o GPS. Verifique a permissão de localização.');
      },
      { enableHighAccuracy: true, timeout: 10000 },
    );
  }

  function adicionarFoto(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (fotos.length >= 3) {
      toast.error('Máximo de 3 fotos por acionamento SOS.');
      return;
    }
    const previewUrl = URL.createObjectURL(file);
    setFotos((prev) => [...prev, { file, previewUrl }]);
  }

  function removerFoto(index: number) {
    setFotos((prev) => {
      const alvo = prev[index];
      if (alvo) URL.revokeObjectURL(alvo.previewUrl);
      return prev.filter((_, i) => i !== index);
    });
  }

  async function enviarSos(e: FormEvent) {
    e.preventDefault();
    if (!descricao.trim()) {
      toast.error('Conte brevemente o que aconteceu e um ponto de referência.');
      return;
    }

    setEnviando(true);
    try {
      const linhas = [
        `Tipo de emergência: ${cenario.titulo}`,
        `Veículo: ${modelo} (${placa})`,
        `Relato do motorista: ${descricao.trim()}`,
      ];
      if (linkMapaAtual) {
        linhas.push(`Localização GPS: ${linkMapaAtual}`);
      } else {
        linhas.push('Localização GPS: não capturada automaticamente.');
      }

      const chamadoId = await abrirChamado.mutateAsync({
        categoria: 'ocorrencia',
        prioridade: 'critica',
        assunto: `${cenario.assuntoPadrao} — ${placa}`,
        descricao: linhas.join('\n'),
        contratoId: contrato?.id ?? null,
        veiculoId: contrato?.veiculo.id ?? null,
      });

      let falhasFoto = 0;
      for (const f of fotos) {
        try {
          await anexarAoChamado(f.file, chamadoId);
        } catch {
          falhasFoto++;
        }
      }

      for (const f of fotos) URL.revokeObjectURL(f.previewUrl);
      setFotos([]);
      setDescricao('');
      setEnviadoId(chamadoId);
      await qc.invalidateQueries({ queryKey: ['motorista-app', 'chamados'] });

      if (falhasFoto > 0) {
        toast.success('Alerta SOS enviado à central! Algumas fotos podem ser reenviadas em Suporte.');
      } else {
        toast.success('Alerta SOS Crítico enviado direto para a Central RodaVolt!');
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Não foi possível acionar o SOS agora.');
    } finally {
      setEnviando(false);
    }
  }

  const mensagemWhatsApp = [
    `🚨 *EMERGÊNCIA SOS RODAVOLT*`,
    `Tipo: ${cenario.titulo}`,
    `Veículo: ${modelo} · Placa ${placa}`,
    descricao.trim() ? `Relato: ${descricao.trim()}` : null,
    linkMapaAtual ? `GPS: ${linkMapaAtual}` : null,
  ]
    .filter(Boolean)
    .join('\n');

  const whatsUrl = linkWhatsApp(mensagemWhatsApp);

  const sosRecentes = (chamados.data ?? []).filter((c) => c.prioridade === 'critica' || c.assunto.startsWith('[SOS]'));

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-red-300 bg-red-50 px-2.5 py-0.5 text-[11px] font-extrabold uppercase tracking-wide text-red-700 dark:border-red-500/45 dark:bg-red-500/20 dark:text-red-300">
            <Siren className="h-3.5 w-3.5" aria-hidden />
            Plantão 24 horas
          </span>
          <h1 className="mt-1 text-xl font-extrabold text-[#0F1D33] dark:text-white">Emergência SOS</h1>
        </div>
        <Link
          to="/motorista/suporte"
          className="text-xs font-bold text-brand-600 hover:underline dark:text-cyan-300"
        >
          Ver chamados
        </Link>
      </div>

      {/* Discagem de Emergência Pública (1 toque) */}
      <div className="grid grid-cols-3 gap-2">
        {[
          { numero: '190', nome: 'Polícia', cor: 'border-red-200 bg-red-50 text-red-700 dark:border-red-500/35 dark:bg-red-500/15 dark:text-red-300' },
          { numero: '192', nome: 'SAMU', cor: 'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-500/35 dark:bg-amber-500/15 dark:text-amber-200' },
          { numero: '193', nome: 'Bombeiros', cor: 'border-orange-200 bg-orange-50 text-orange-800 dark:border-orange-500/35 dark:bg-orange-500/15 dark:text-orange-200' },
        ].map((item) => (
          <a
            key={item.numero}
            href={`tel:${item.numero}`}
            className={cn(
              'flex min-h-14 flex-col items-center justify-center rounded-2xl border px-2 py-2 text-center transition-opacity active:opacity-80',
              item.cor,
            )}
          >
            <span className="inline-flex items-center gap-1 text-base font-black tabular-nums">
              <PhoneCall className="h-3.5 w-3.5" aria-hidden />
              {item.numero}
            </span>
            <span className="text-[11px] font-bold">{item.nome}</span>
          </a>
        ))}
      </div>

      {/* Confirmação imediata pós-envio */}
      {enviadoId && (
        <div className="rounded-2xl border border-emerald-300 bg-emerald-50 p-4 dark:border-emerald-400/40 dark:bg-emerald-500/15">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-extrabold text-emerald-900 dark:text-emerald-200">
                Alerta SOS recebido pela Central RodaVolt!
              </p>
              <p className="mt-1 text-xs leading-relaxed text-emerald-800 dark:text-emerald-100/90">
                Seu chamado já está piscando em vermelho no painel administrativo com sua placa e localização. Fique em local seguro — avisaremos por notificação assim que a equipe assumir.
              </p>
              <Link
                to="/motorista/suporte"
                className="mt-2 inline-flex items-center gap-1 text-xs font-extrabold text-emerald-700 underline dark:text-emerald-300"
              >
                Acompanhar status ao vivo
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* Passo 1: Escolher o tipo de ocorrência */}
      <Secao titulo="1. O que aconteceu?">
        <div className="grid grid-cols-2 gap-2">
          {CENARIOS_SOS.map((op) => {
            const Icon = op.icon;
            const ativo = op.id === cenarioId;
            return (
              <button
                key={op.id}
                type="button"
                onClick={() => setCenarioId(op.id)}
                className={cn(
                  'flex min-h-[82px] flex-col items-start justify-between rounded-2xl border p-3 text-left transition-colors',
                  ativo
                    ? 'border-red-500 bg-red-50 text-red-900 shadow-xs dark:border-red-400 dark:bg-red-500/20 dark:text-white'
                    : 'border-[#DFECFF] bg-[#F8FBFF] text-[#0F1D33] hover:border-red-300 dark:border-sky-400/20 dark:bg-[#0A1933] dark:text-sky-100',
                )}
              >
                <span
                  className={cn(
                    'inline-flex h-7 w-7 items-center justify-center rounded-lg',
                    ativo ? 'bg-red-600 text-white' : 'bg-[#EAF3FF] text-brand-600 dark:bg-white/10 dark:text-cyan-300',
                  )}
                >
                  <Icon className="h-4 w-4" aria-hidden />
                </span>
                <div className="mt-2">
                  <p className="text-xs font-extrabold leading-tight">{op.titulo}</p>
                  <p className="mt-0.5 text-[10px] leading-snug opacity-80">{op.subtitulo}</p>
                </div>
              </button>
            );
          })}
        </div>
      </Secao>

      {/* Guia calmo passo a passo do Zé Volt para o cenário selecionado */}
      <ZeVoltPassoAPasso
        tom="vermelho"
        badge={`Zé Volt · Protocolo ${cenario.titulo}`}
        titulo="Respire fundo — siga estes 3 passos"
        instrucao="A RodaVolt está conectada com você. Siga a ordem abaixo para garantir sua segurança:"
        passos={cenario.protocolo}
      />

      {/* Passo 2: Contexto Automático + Formulário SOS para o Admin */}
      <Secao titulo="2. Acionar Central RodaVolt (Prioridade Crítica)">
        <form className="space-y-3.5" onSubmit={enviarSos}>
          {/* Cartão automático de Veículo + GPS */}
          <div className="rounded-xl border border-[#DCEBFF] bg-[#F5F9FF] p-3 dark:border-sky-400/25 dark:bg-[#07152D]">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="inline-flex items-center gap-1.5 font-bold text-[#0F1D33] dark:text-white">
                <Car className="h-3.5 w-3.5 text-brand-600 dark:text-cyan-300" aria-hidden />
                {modelo}
              </span>
              <span className="rounded-md bg-[#0B2246] px-2 py-0.5 text-[11px] font-extrabold text-cyan-200">
                {placa}
              </span>
            </div>

            <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-[#DFECFF] pt-2.5 dark:border-sky-400/15">
              {temGps ? (
                <a
                  href={linkMapaAtual!}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 hover:underline dark:text-emerald-300"
                >
                  <MapPin className="h-3.5 w-3.5" aria-hidden />
                  GPS pronto ({latAtual.toFixed(4)}, {lngAtual.toFixed(4)})
                  <ExternalLink className="h-3 w-3" aria-hidden />
                </a>
              ) : (
                <span className="text-xs text-[#5B7290] dark:text-sky-200/75">
                  GPS ainda não capturado
                </span>
              )}

              <button
                type="button"
                onClick={capturarGpsAgora}
                disabled={buscandoGps}
                className="inline-flex items-center gap-1 rounded-lg border border-brand-300 bg-white px-2.5 py-1 text-[11px] font-bold text-brand-700 hover:bg-[#EAF3FF] disabled:opacity-50 dark:border-cyan-400/35 dark:bg-[#0B2246] dark:text-cyan-200"
              >
                <RefreshCw className={cn('h-3 w-3', buscandoGps && 'animate-spin')} aria-hidden />
                {buscandoGps ? 'Capturando…' : temGps ? 'Atualizar GPS' : 'Capturar GPS'}
              </button>
            </div>
          </div>

          <div>
            <Label htmlFor="sos-descricao">Descreva o ocorrido e ponto de referência *</Label>
            <textarea
              id="sos-descricao"
              rows={3}
              required
              value={descricao}
              onChange={(e) => setDescricao(e.target.value)}
              placeholder={cenario.placeholder}
              className="mt-1 block w-full rounded-xl border border-[#CFE3FF] bg-white px-3 py-2.5 text-sm text-[#0F1D33] placeholder:text-[#7A92B0] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500 dark:border-sky-400/25 dark:bg-[#061022] dark:text-white"
            />
          </div>

          {/* Fotos opcionais direto da câmera */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#4A6282] dark:text-sky-200">
                Fotos do ocorrido (opcional, até 3)
              </span>
              {fotos.length < 3 && (
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#CFE3FF] bg-[#F5F9FF] px-3 py-1.5 text-xs font-bold text-brand-700 hover:bg-[#EAF3FF] dark:border-sky-400/30 dark:bg-[#0A1E3E] dark:text-cyan-200">
                  <Camera className="h-3.5 w-3.5" aria-hidden />
                  Tirar foto
                  <input
                    type="file"
                    accept="image/*"
                    capture="environment"
                    onChange={adicionarFoto}
                    className="hidden"
                  />
                </label>
              )}
            </div>

            {fotos.length > 0 && (
              <div className="grid grid-cols-3 gap-2">
                {fotos.map((f, idx) => (
                  <div key={f.previewUrl} className="relative overflow-hidden rounded-xl border border-[#CFE3FF]">
                    <img
                      src={f.previewUrl}
                      alt={`Foto da ocorrência ${idx + 1}`}
                      className="h-20 w-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => removerFoto(idx)}
                      aria-label="Remover foto"
                      className="absolute right-1 top-1 inline-flex h-6 w-6 items-center justify-center rounded-full bg-black/70 text-white"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <Button
            type="submit"
            disabled={enviando}
            className="h-12 w-full rounded-xl bg-red-600 text-sm font-extrabold text-white shadow-[0_8px_22px_rgba(220,38,38,0.35)] hover:bg-red-700 dark:bg-red-600 dark:text-white dark:hover:bg-red-500"
          >
            <Siren className="mr-2 h-4.5 w-4.5" aria-hidden />
            {enviando ? 'Enviando alerta SOS…' : 'Acionar Central RodaVolt (SOS Crítico)'}
          </Button>

          {whatsUrl && (
            <a
              href={whatsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-emerald-300 bg-emerald-50 text-xs font-extrabold text-emerald-800 transition-colors hover:bg-emerald-100 dark:border-emerald-400/40 dark:bg-emerald-500/15 dark:text-emerald-200"
            >
              <MessageCircle className="h-4 w-4" aria-hidden />
              Enviar também pelo WhatsApp do Plantão
            </a>
          )}
        </form>
      </Secao>

      {/* Histórico de acionamentos SOS */}
      {sosRecentes.length > 0 && (
        <Secao titulo="Seus acionamentos SOS">
          <div className="divide-y divide-[#EDF4FF]">
            {sosRecentes.slice(0, 5).map((item) => (
              <div key={item.id} className="py-2.5 first:pt-0 last:pb-0">
                <div className="flex items-start justify-between gap-2">
                  <p className="min-w-0 flex-1 text-xs font-extrabold text-[#0F1D33] dark:text-white">
                    {item.assunto}
                  </p>
                  <Pill tom={tomStatusSos(item.status)}>{CHAMADO_STATUS_LABEL[item.status]}</Pill>
                </div>
                <p className="mt-0.5 text-[11px] text-[#5B7290]">
                  Enviado em {formatDataSimples(item.criado_em)}
                </p>
              </div>
            ))}
          </div>
        </Secao>
      )}
    </div>
  );
}
