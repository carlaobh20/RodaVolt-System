import { useEffect, useMemo, useRef, useState, type ChangeEvent, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import {
  AlertTriangle,
  BatteryCharging,
  Camera,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Image as ImageIcon,
  MapPin,
  ShieldCheck,
  X,
} from 'lucide-react';
import { toast } from '@/shared/components/ui/toast';
import { Button } from '@/shared/components/ui/button';
import { Input } from '@/shared/components/ui/input';
import { Label } from '@/shared/components/ui/label';
import { cn } from '@/shared/lib/utils';
import { formatKm } from '@/shared/lib/format';
import { useTheme } from '@/shared/hooks/themeContext';
import { Secao, Pill, SkeletonPortal, ErroPortal, VazioPortal } from '../components/ui';
import { ZeVoltPassoAPasso } from '../components/ZeVoltGuia';
import { useMeuContrato } from '../hooks/useMeuContrato';
import { useLocalizacaoApp } from '../lib/localizacaoContext';
import { enviarFotoVistoria } from '../api/uploads';
import {
  ITENS_VISTORIA_GUIADOS,
  iniciarOuRetomarVistoria,
  responderItem,
  enviarVistoria,
  type RespostaItem,
  type ZonaVistoria,
} from '../api/vistoriaWrite';
import { fotoOficialDoVeiculo } from '../lib/veiculoVisual';

type TipoVistoria = 'entrega' | 'devolucao';

type ItemLocal = {
  id: string;
  descricao: string;
  resposta: RespostaItem | null;
  observacao: string;
  fotoPath: string | null;
  fotoPreviewUrl: string | null;
  gravado: boolean;
};

const PRESETS_BATERIA = [20, 50, 80, 100] as const;

const ZONAS_RESUMO: { zona: ZonaVistoria; qtd: number }[] = [
  'Exterior 360º',
  'Rodas & Vidros',
  'Interior & Painel',
  'Kit Elétrico & Docs',
].map((zona) => ({
  zona: zona as ZonaVistoria,
  qtd: ITENS_VISTORIA_GUIADOS.filter((it) => it.zona === zona).length,
}));

export function NovaVistoriaPage() {
  const { isDark } = useTheme();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const contrato = useMeuContrato();
  const loc = useLocalizacaoApp();

  const [tipo, setTipo] = useState<TipoVistoria>('entrega');
  const [checklistId, setChecklistId] = useState<string | null>(null);
  const [jaEnviadaId, setJaEnviadaId] = useState<string | null>(null);
  const [itens, setItens] = useState<ItemLocal[]>([]);
  const [passo, setPasso] = useState(-1); // -1 início; 0..N-1 item; N = revisão/envio
  const [iniciando, setIniciando] = useState(false);

  const [odometro, setOdometro] = useState('');
  const [carga, setCarga] = useState('80');
  const [obsGerais, setObsGerais] = useState('');
  const [declara, setDeclara] = useState(false);
  const [enviando, setEnviando] = useState(false);

  const previewUrlsRef = useRef<string[]>([]);

  useEffect(() => {
    const urls = previewUrlsRef.current;
    return () => {
      for (const u of urls) URL.revokeObjectURL(u);
    };
  }, []);

  const total = itens.length;

  const resumo = useMemo(() => {
    let ok = 0;
    let avaria = 0;
    let na = 0;
    let fotos = 0;
    for (const it of itens) {
      if (it.resposta === 'ok') ok++;
      else if (it.resposta === 'avaria') avaria++;
      else if (it.resposta === 'nao_aplica') na++;
      if (it.fotoPath) fotos++;
    }
    return { ok, avaria, na, fotos };
  }, [itens]);

  const todosRespondidos =
    itens.length > 0 &&
    itens.every((it) => it.resposta !== null && (it.resposta !== 'avaria' || it.observacao.trim() !== ''));

  if (contrato.isLoading) return <SkeletonPortal />;
  if (contrato.isError) return <ErroPortal onRetry={() => window.location.reload()} />;
  if (!contrato.contratoAtivo) {
    return (
      <div className="space-y-4">
        <h1 className="text-xl font-extrabold text-[#0F1D33] dark:text-white">Vistoria 360º</h1>
        <VazioPortal>Você precisa de um contrato ativo para fazer vistoria.</VazioPortal>
      </div>
    );
  }

  const c = contrato.contratoAtivo;
  const veiculoLabel = [c.veiculo.marca?.nome, c.veiculo.modelo?.nome].filter(Boolean).join(' ') || 'Veículo Elétrico';
  const fotoCarro = fotoOficialDoVeiculo(c.veiculo.marca?.nome, c.veiculo.modelo?.nome, isDark);

  async function iniciar() {
    setIniciando(true);
    setJaEnviadaId(null);
    try {
      const res = await iniciarOuRetomarVistoria(tipo, c.id, c.veiculo.id);
      if (res.status === 'ja_enviada') {
        setJaEnviadaId(res.checklistId);
        return;
      }
      setChecklistId(res.checklistId);
      setItens(
        res.itens.map((it) => ({
          id: it.id,
          descricao: it.descricao,
          resposta: it.resposta,
          observacao: it.observacao,
          fotoPath: it.fotoPath,
          fotoPreviewUrl: null,
          gravado: it.resposta !== null,
        })),
      );
      if (!odometro && c.veiculo.quilometragem > 0) {
        setOdometro(String(c.veiculo.quilometragem));
      }
      if (res.retomada) {
        const primeiroPendente = res.itens.findIndex((it) => it.resposta === null);
        setPasso(primeiroPendente >= 0 ? primeiroPendente : 0);
        toast.success('Retomamos seu rascunho de vistoria de onde você parou!');
      } else {
        setPasso(0);
      }
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Não foi possível iniciar a vistoria.');
    } finally {
      setIniciando(false);
    }
  }

  function patchItem(idx: number, patch: Partial<ItemLocal>) {
    setItens((prev) => prev.map((it, i) => (i === idx ? { ...it, ...patch } : it)));
  }

  async function gravarItem(idx: number): Promise<boolean> {
    const it = itens[idx];
    if (!it.resposta) {
      toast.error('Escolha OK, Avaria ou Não se aplica.');
      return false;
    }
    if (it.resposta === 'avaria' && it.observacao.trim() === '') {
      toast.error('Descreva a avaria encontrada antes de avançar.');
      return false;
    }
    if (it.gravado) return true;
    try {
      await responderItem(it.id, it.resposta, it.observacao.trim(), it.fotoPath);
      patchItem(idx, { gravado: true });
      return true;
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Não foi possível salvar este item.');
      return false;
    }
  }

  async function proximo() {
    const ok = await gravarItem(passo);
    if (ok) setPasso((p) => p + 1);
  }

  async function irParaPasso(alvoIdx: number) {
    if (passo >= 0 && passo < total && itens[passo].resposta) {
      const podeSair = itens[passo].resposta !== 'avaria' || itens[passo].observacao.trim() !== '';
      if (podeSair && !itens[passo].gravado) {
        await gravarItem(passo);
      }
    }
    setPasso(alvoIdx);
  }

  async function enviar() {
    if (!checklistId) return;
    if (!todosRespondidos) {
      toast.error('Responda todos os itens obrigatórios antes de enviar.');
      return;
    }
    const kmNum = odometro.trim() === '' ? null : Number(odometro);
    const cargaNum = carga.trim() === '' ? null : Number(carga);
    if (kmNum == null || Number.isNaN(kmNum) || kmNum < 0) {
      toast.error('Informe o odômetro (km) atual do painel.');
      return;
    }
    if (cargaNum == null || Number.isNaN(cargaNum) || cargaNum < 0 || cargaNum > 100) {
      toast.error('Informe a porcentagem de bateria (0 a 100%).');
      return;
    }
    if (!declara) {
      toast.error('Confirme a declaração de veracidade para enviar.');
      return;
    }
    setEnviando(true);
    try {
      // Garante que todos os itens modificados foram persistidos
      for (let i = 0; i < itens.length; i++) {
        if (!itens[i].gravado && itens[i].resposta) {
          await responderItem(itens[i].id, itens[i].resposta!, itens[i].observacao.trim(), itens[i].fotoPath);
        }
      }
      await enviarVistoria(checklistId, {
        odometroKm: kmNum,
        cargaPct: cargaNum,
        observacoes: obsGerais.trim() === '' ? null : obsGerais.trim(),
        gpsLat: loc.latitude,
        gpsLng: loc.longitude,
      });
      await qc.invalidateQueries({ queryKey: ['motorista-app', 'vistorias'] });
      toast.success('Vistoria 360º enviada para a Central RodaVolt!');
      navigate(`/motorista/vistorias/${checklistId}`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Não foi possível enviar a vistoria.');
    } finally {
      setEnviando(false);
    }
  }

  // ================= PASSO -1: PREPARAÇÃO =================
  if (passo === -1) {
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-extrabold text-[#0F1D33] dark:text-white">Vistoria 360º</h1>
          <Link to="/motorista/vistorias" className="text-xs font-bold text-brand-600 hover:underline dark:text-cyan-300">
            Histórico
          </Link>
        </div>

        <ZeVoltPassoAPasso
          badge="Zé Volt · Vistoria guiada em 3 min"
          titulo="Vamos fotografar seu elétrico juntos!"
          instrucao="Eu te mostro o enquadramento ideal de cada parte. Tudo vai direto para o prontuário no painel da RodaVolt — protegendo você e o carro."
          passos={[
            'Escolha se a vistoria é de Entrega ou Devolução.',
            'Avalie os 14 pontos e tire fotos nítidas (inclusive dos itens OK!).',
            'Informe km e bateria (%) do painel e envie para validação da central.',
          ]}
        />

        {/* Card do veículo com foto oficial (fundo branco + carro preto no claro; escuro + carro branco no escuro) */}
        <div className="overflow-hidden rounded-2xl border border-[#C5DFFF] bg-gradient-to-br from-white via-[#F5FAFF] to-[#E5F1FF] text-[#0F1D33] shadow-[0_6px_18px_rgba(27,111,219,0.08)] dark:border-sky-400/30 dark:from-[#061228] dark:via-[#0B2246] dark:to-[#113C82] dark:text-white">
          {fotoCarro && (
            <div className="relative h-32 w-full overflow-hidden bg-white dark:bg-[#040B18]">
              <img src={fotoCarro} alt={veiculoLabel} className="h-full w-full object-cover object-center" />
              <div className="absolute inset-x-0 bottom-0 h-8 bg-gradient-to-t from-white via-white/40 to-transparent dark:inset-0 dark:h-auto dark:from-[#061228] dark:via-[#061228]/30 dark:to-transparent" />
            </div>
          )}
          <div className="flex items-center justify-between gap-3 p-3.5">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-brand-600 dark:text-cyan-300">Veículo vinculado</p>
              <p className="text-sm font-extrabold text-[#0F1D33] dark:text-white">{veiculoLabel}</p>
              <p className="text-xs text-[#4A6282] dark:text-sky-100/85">Odômetro atual: {formatKm(c.veiculo.quilometragem)}</p>
            </div>
            <span className="rounded-xl border border-[#CFE3FF] bg-white/95 px-3 py-1.5 text-xs font-black tracking-wider text-[#0F1D33] dark:border-cyan-300/35 dark:bg-white/10 dark:text-cyan-200">
              {c.veiculo.placa}
            </span>
          </div>
        </div>

        <Secao titulo="Tipo de vistoria">
          <div className="grid grid-cols-2 gap-2.5">
            <BotaoTipo
              ativo={tipo === 'entrega'}
              onClick={() => {
                setTipo('entrega');
                setJaEnviadaId(null);
              }}
              sublabel="Retirada / Conferência"
            >
              Entrega
            </BotaoTipo>
            <BotaoTipo
              ativo={tipo === 'devolucao'}
              onClick={() => {
                setTipo('devolucao');
                setJaEnviadaId(null);
              }}
              sublabel="Encerramento / Troca"
            >
              Devolução
            </BotaoTipo>
          </div>
        </Secao>

        {jaEnviadaId && (
          <div className="rounded-2xl border border-amber-300 bg-amber-50 p-4 dark:border-amber-400/40 dark:bg-amber-500/15">
            <p className="text-sm font-extrabold text-amber-900 dark:text-amber-200">
              Vistoria de {tipo === 'entrega' ? 'entrega' : 'devolução'} já enviada!
            </p>
            <p className="mt-1 text-xs leading-relaxed text-amber-800 dark:text-amber-100/85">
              A central RodaVolt já recebeu essa vistoria e está validando as fotos. Assim que for concluída, você recebe uma notificação no app.
            </p>
            <Link
              to={`/motorista/vistorias/${jaEnviadaId}`}
              className="mt-2.5 inline-flex items-center gap-1 rounded-xl bg-amber-600 px-3 py-1.5 text-xs font-bold text-white"
            >
              Ver vistoria enviada <ChevronRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        )}

        <Secao titulo="Mapa dos 14 pontos de inspeção">
          <div className="grid grid-cols-2 gap-2">
            {ZONAS_RESUMO.map((z) => (
              <div
                key={z.zona}
                className="rounded-xl border border-[#E1EEFF] bg-[#F6FAFF] px-3 py-2 dark:border-sky-400/20 dark:bg-[#0A1A36]"
              >
                <p className="text-xs font-extrabold text-[#0F1D33] dark:text-white">{z.zona}</p>
                <p className="text-[11px] text-[#5B7290]">{z.qtd} itens com foto</p>
              </div>
            ))}
          </div>
        </Secao>

        <Button
          className="h-12 w-full rounded-xl bg-brand-600 text-base font-extrabold text-white shadow-[0_8px_22px_rgba(35,137,255,0.35)] hover:bg-brand-700"
          disabled={iniciando}
          onClick={iniciar}
        >
          <Camera className="mr-2 h-5 w-5" aria-hidden />
          {iniciando ? 'Preparando checklist…' : 'Começar vistoria guiada'}
        </Button>
      </div>
    );
  }

  // ================= PASSO FINAL: REVISÃO E ENVIO =================
  if (passo >= total) {
    const fotosTiradas = itens
      .map((it, idx) => ({ it, idx }))
      .filter(({ it }) => it.fotoPath != null);

    return (
      <div className="space-y-4">
        <h1 className="text-xl font-extrabold text-[#0F1D33] dark:text-white">Revisar e enviar</h1>

        <ZeVoltPassoAPasso
          tom="verde"
          badge="Zé Volt · Última etapa"
          titulo="Tudo conferido! Agora feche os dados do painel"
          instrucao="Preencha a quilometragem exata e a porcentagem de bateria que aparece no painel do carro e envie direto para a equipe RodaVolt."
        />

        <Secao titulo="Resumo da inspeção 360º">
          <div className="flex flex-wrap gap-2">
            <Pill tom="verde">{resumo.ok} OK</Pill>
            <Pill tom="ambar">
              {resumo.avaria} avaria{resumo.avaria === 1 ? '' : 's'}
            </Pill>
            <Pill tom="azul">{resumo.fotos} foto{resumo.fotos === 1 ? '' : 's'}</Pill>
            {resumo.na > 0 && <Pill tom="neutro">{resumo.na} N/A</Pill>}
          </div>

          {fotosTiradas.length > 0 && (
            <div className="mt-3">
              <p className="mb-1.5 text-[11px] font-bold text-[#5B7290]">
                Fotos registradas (toque para editar o item)
              </p>
              <div className="flex gap-2 overflow-x-auto pb-1">
                {fotosTiradas.map(({ it, idx }) => (
                  <button
                    key={it.id}
                    type="button"
                    onClick={() => setPasso(idx)}
                    className="group relative h-16 w-20 shrink-0 overflow-hidden rounded-xl border border-[#CFE3FF] bg-[#0B1E3D]"
                  >
                    {it.fotoPreviewUrl ? (
                      <img src={it.fotoPreviewUrl} alt={it.descricao} className="h-full w-full object-cover" />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-cyan-300">
                        <Camera className="h-4 w-4" />
                      </div>
                    )}
                    <span className="absolute inset-x-0 bottom-0 truncate bg-black/70 px-1 py-0.5 text-[9px] font-bold text-white">
                      {it.descricao}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </Secao>

        <Secao titulo="Medições obrigatórias do painel">
          <div className="space-y-3.5">
            <div>
              <Label htmlFor="odometro">Odômetro atual (km) *</Label>
              <Input
                id="odometro"
                type="number"
                inputMode="numeric"
                min={0}
                value={odometro}
                onChange={(e) => setOdometro(e.target.value)}
                placeholder={`Ex.: ${c.veiculo.quilometragem || 4820}`}
                className="mt-1 h-11 text-base font-bold tabular-nums"
              />
            </div>

            <div>
              <div className="flex items-center justify-between">
                <Label htmlFor="carga" className="inline-flex items-center gap-1.5">
                  <BatteryCharging className="h-4 w-4 text-emerald-500" aria-hidden />
                  Carga da bateria (%) *
                </Label>
                <span className="text-sm font-extrabold tabular-nums text-brand-600 dark:text-cyan-300">
                  {carga || '0'}%
                </span>
              </div>
              <div className="mt-2 grid grid-cols-4 gap-1.5">
                {PRESETS_BATERIA.map((pct) => (
                  <button
                    key={pct}
                    type="button"
                    onClick={() => setCarga(String(pct))}
                    className={cn(
                      'h-9 rounded-xl border text-xs font-extrabold tabular-nums transition-colors',
                      carga === String(pct)
                        ? 'border-brand-600 bg-brand-600 text-white dark:border-[#00D4FF] dark:bg-[#00D4FF] dark:text-[#041226]'
                        : 'border-[#CFE3FF] bg-[#F5F9FF] text-[#1E3354] dark:border-sky-400/25 dark:bg-[#0A1933] dark:text-sky-100',
                    )}
                  >
                    {pct}%
                  </button>
                ))}
              </div>
              <Input
                id="carga"
                type="number"
                inputMode="numeric"
                min={0}
                max={100}
                value={carga}
                onChange={(e) => setCarga(e.target.value)}
                placeholder="Ex.: 84"
                className="mt-2 h-10 tabular-nums"
              />
            </div>

            <div>
              <Label htmlFor="obs">Observações gerais (opcional)</Label>
              <textarea
                id="obs"
                rows={3}
                value={obsGerais}
                onChange={(e) => setObsGerais(e.target.value)}
                placeholder="Algo importante para a operação saber?"
                className="mt-1 block w-full rounded-xl border border-[#CFE3FF] bg-white px-3 py-2 text-sm text-[#0F1D33] dark:border-sky-400/25 dark:bg-[#061022] dark:text-white"
              />
            </div>

            {loc.latitude != null && loc.longitude != null && (
              <p className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-[11px] font-semibold text-emerald-800 dark:border-emerald-400/35 dark:bg-emerald-500/15 dark:text-emerald-200">
                <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden />
                Coordenadas GPS registradas automaticamente na vistoria.
              </p>
            )}
          </div>
        </Secao>

        <label className="rv-card-surface flex cursor-pointer items-start gap-3 rounded-2xl border border-[#DFECFF] bg-white p-4">
          <input
            type="checkbox"
            checked={declara}
            onChange={(e) => setDeclara(e.target.checked)}
            className="mt-0.5 h-5 w-5 rounded border-neutral-300 text-brand-600 accent-brand-600"
          />
          <span className="text-xs leading-relaxed text-[#1E3354] dark:text-sky-100">
            Declaro que as fotos, o estado dos itens e as medições do painel conferem com a condição real do veículo.
          </span>
        </label>

        <div className="flex gap-2.5">
          <Button variant="outline" className="h-12 flex-1 rounded-xl text-sm font-bold" onClick={() => setPasso(total - 1)}>
            <ChevronLeft className="mr-1 h-4 w-4" /> Voltar
          </Button>
          <Button
            className="h-12 flex-[1.6] rounded-xl bg-brand-600 text-sm font-extrabold text-white hover:bg-brand-700"
            disabled={enviando || !todosRespondidos || !declara}
            onClick={enviar}
          >
            <ShieldCheck className="mr-1.5 h-4 w-4" aria-hidden />
            {enviando ? 'Enviando…' : 'Enviar para a Central'}
          </Button>
        </div>
      </div>
    );
  }

  // ================= PASSO 0..N-1: ITEM A ITEM GUIADO =================
  const item = itens[passo];
  const guia = ITENS_VISTORIA_GUIADOS.find((g) => g.descricao === item.descricao);
  const pct = Math.round(((passo + 1) / total) * 100);

  return (
    <div className="space-y-3.5">
      {/* Barra de progresso + mapa de 14 pílulas */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs">
          <span className="font-extrabold text-[#0F1D33] dark:text-white">
            {guia?.zona ?? 'Vistoria 360º'} · Item {passo + 1} de {total}
          </span>
          <span className="font-bold tabular-nums text-brand-600 dark:text-cyan-300">{pct}%</span>
        </div>
        <div className="h-2 w-full overflow-hidden rounded-full bg-[#DCEBFF] dark:bg-white/10">
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#2389FF] to-[#00D4FF] transition-[width] duration-300"
            style={{ width: `${pct}%` }}
          />
        </div>

        {/* Faixa clicável para pular entre os 14 itens */}
        <div className="flex gap-1.5 overflow-x-auto pb-1">
          {itens.map((it, idx) => {
            const atual = idx === passo;
            return (
              <button
                key={it.id}
                type="button"
                onClick={() => void irParaPasso(idx)}
                aria-label={`Ir para item ${idx + 1}: ${it.descricao}`}
                className={cn(
                  'relative flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border text-xs font-extrabold tabular-nums transition-colors',
                  atual
                    ? 'border-[#00D4FF] bg-[#0B2246] text-[#00E5FF] shadow-[0_0_12px_rgba(0,212,255,0.4)]'
                    : it.resposta === 'ok'
                      ? 'border-emerald-300 bg-emerald-50 text-emerald-700 dark:border-emerald-400/40 dark:bg-emerald-500/20 dark:text-emerald-300'
                      : it.resposta === 'avaria'
                        ? 'border-amber-300 bg-amber-50 text-amber-700 dark:border-amber-400/40 dark:bg-amber-500/20 dark:text-amber-300'
                        : it.resposta === 'nao_aplica'
                          ? 'border-neutral-300 bg-neutral-100 text-neutral-500 dark:border-white/15 dark:bg-white/10 dark:text-neutral-300'
                          : 'border-[#CFE3FF] bg-white text-[#5B7290] dark:border-sky-400/20 dark:bg-[#09152B] dark:text-sky-200/70',
                )}
              >
                {idx + 1}
                {it.fotoPath && (
                  <span
                    aria-hidden
                    className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full border border-white bg-[#00D4FF]"
                  />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Zé Volt orientando o enquadramento do item atual */}
      <ZeVoltPassoAPasso
        badge={`Passo ${passo + 1} de ${total} · ${guia?.fotoRecomendada ? 'Foto recomendada' : 'Inspeção visual'}`}
        titulo={item.descricao}
        instrucao={
          guia?.dicaZeVolt ??
          'Verifique com calma em boa iluminação e registre uma foto para deixar salvo no prontuário.'
        }
      />

      {/* Avaliação + Câmera liberada em OK e Avaria */}
      <Secao titulo="Condição deste ponto">
        <div className="grid grid-cols-3 gap-2">
          <BotaoResposta
            ativo={item.resposta === 'ok'}
            tom="verde"
            onClick={() => patchItem(passo, { resposta: 'ok', gravado: false })}
          >
            <Check className="h-5 w-5" /> OK
          </BotaoResposta>
          <BotaoResposta
            ativo={item.resposta === 'avaria'}
            tom="ambar"
            onClick={() => patchItem(passo, { resposta: 'avaria', gravado: false })}
          >
            <AlertTriangle className="h-5 w-5" /> Avaria
          </BotaoResposta>
          <BotaoResposta
            ativo={item.resposta === 'nao_aplica'}
            tom="neutro"
            onClick={() => patchItem(passo, { resposta: 'nao_aplica', gravado: false })}
          >
            <X className="h-5 w-5" /> Não se aplica
          </BotaoResposta>
        </div>

        {/* Foto habilitada tanto para OK quanto para Avaria (ou mesmo antes de marcar!) */}
        {item.resposta !== 'nao_aplica' && (
          <div className="mt-4 space-y-3 border-t border-[#EDF4FF] pt-3.5 dark:border-sky-400/15">
            <BotaoFoto360
              checklistId={checklistId!}
              itemId={item.id}
              descricao={item.descricao}
              fotoPath={item.fotoPath}
              previewUrl={item.fotoPreviewUrl}
              onFoto={(path, localUrl) => {
                previewUrlsRef.current.push(localUrl);
                patchItem(passo, {
                  fotoPath: path,
                  fotoPreviewUrl: localUrl,
                  resposta: item.resposta ?? 'ok',
                  gravado: false,
                });
              }}
            />

            <div>
              <Label htmlFor={`obs-${passo}`}>
                {item.resposta === 'avaria' ? 'Descreva a avaria *' : 'Observação (opcional)'}
              </Label>
              <textarea
                id={`obs-${passo}`}
                rows={2}
                value={item.observacao}
                onChange={(e) => patchItem(passo, { observacao: e.target.value, gravado: false })}
                placeholder={
                  item.resposta === 'avaria'
                    ? 'Ex.: pequeno risco no para-choque dianteiro direito'
                    : 'Se estiver tudo perfeito, pode deixar em branco'
                }
                className="mt-1 block w-full rounded-xl border border-[#CFE3FF] bg-white px-3 py-2 text-sm text-[#0F1D33] dark:border-sky-400/25 dark:bg-[#061022] dark:text-white"
              />
            </div>
          </div>
        )}
      </Secao>

      <div className="flex gap-2.5">
        <Button variant="outline" className="h-12 flex-1 rounded-xl text-sm font-bold" onClick={() => setPasso((p) => p - 1)}>
          <ChevronLeft className="mr-1 h-4 w-4" /> Voltar
        </Button>
        <Button
          className="h-12 flex-[1.5] rounded-xl bg-brand-600 text-sm font-extrabold text-white hover:bg-brand-700"
          onClick={proximo}
        >
          {passo === total - 1 ? 'Ir para revisão' : 'Salvar e próximo'} <ChevronRight className="ml-1 h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}

function BotaoTipo({
  ativo,
  onClick,
  sublabel,
  children,
}: {
  ativo: boolean;
  onClick: () => void;
  sublabel: string;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'flex flex-col items-start rounded-2xl border p-3.5 text-left transition-colors',
        ativo
          ? 'border-brand-600 bg-[#EAF3FF] text-brand-700 dark:border-[#00D4FF] dark:bg-[#0E2C5E] dark:text-white'
          : 'border-[#DFECFF] bg-white text-[#4A6282] dark:border-sky-400/20 dark:bg-[#09152B] dark:text-sky-200/80',
      )}
    >
      <span className="text-sm font-extrabold">{children}</span>
      <span className="mt-0.5 text-[11px] opacity-80">{sublabel}</span>
    </button>
  );
}

function BotaoResposta({
  ativo,
  tom,
  onClick,
  children,
}: {
  ativo: boolean;
  tom: 'verde' | 'ambar' | 'neutro';
  onClick: () => void;
  children: ReactNode;
}) {
  const cores: Record<typeof tom, string> = {
    verde: 'border-emerald-500 bg-emerald-50 text-emerald-700 dark:border-emerald-400 dark:bg-emerald-500/20 dark:text-emerald-200',
    ambar: 'border-amber-500 bg-amber-50 text-amber-800 dark:border-amber-400 dark:bg-amber-500/20 dark:text-amber-200',
    neutro: 'border-neutral-500 bg-neutral-100 text-neutral-800 dark:border-white/30 dark:bg-white/15 dark:text-white',
  };
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'flex h-20 flex-col items-center justify-center gap-1 rounded-2xl border text-xs font-extrabold transition-colors',
        ativo ? cores[tom] : 'border-[#DFECFF] text-[#4A6282] dark:border-sky-400/20 dark:text-sky-200/75',
      )}
    >
      {children}
    </button>
  );
}

function BotaoFoto360({
  checklistId,
  itemId,
  descricao,
  fotoPath,
  previewUrl,
  onFoto,
}: {
  checklistId: string;
  itemId: string;
  descricao: string;
  fotoPath: string | null;
  previewUrl: string | null;
  onFoto: (path: string, localUrl: string) => void;
}) {
  const [subindo, setSubindo] = useState(false);

  async function onFile(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setSubindo(true);
    try {
      const localUrl = URL.createObjectURL(file);
      const path = await enviarFotoVistoria(file, checklistId, itemId);
      onFoto(path, localUrl);
      toast.success(`Foto de "${descricao}" salva!`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Não foi possível enviar a foto.');
    } finally {
      setSubindo(false);
    }
  }

  return (
    <div className="space-y-2.5">
      {previewUrl && (
        <div className="relative overflow-hidden rounded-2xl border border-emerald-400/50 bg-[#050E20]">
          <img src={previewUrl} alt={`Foto de ${descricao}`} className="h-44 w-full object-cover" />
          <span className="absolute left-2.5 top-2.5 inline-flex items-center gap-1 rounded-full bg-emerald-600/95 px-2.5 py-1 text-[11px] font-bold text-white shadow-sm">
            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden />
            Foto salva no prontuário
          </span>
        </div>
      )}

      {!previewUrl && fotoPath && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-300 bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-800 dark:border-emerald-400/35 dark:bg-emerald-500/15 dark:text-emerald-200">
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden />
          Foto já anexada neste item ✓
        </div>
      )}

      <div className="grid grid-cols-[1fr_auto] gap-2">
        <label
          className={cn(
            'inline-flex h-11 cursor-pointer items-center justify-center gap-2 rounded-xl border border-[#00D4FF]/50 bg-[#0B2246] px-3 text-xs font-extrabold text-white transition-colors hover:bg-[#11356B] dark:border-[#00D4FF]/45 dark:bg-[#00D4FF] dark:text-[#041226]',
            subindo && 'pointer-events-none opacity-60',
          )}
        >
          <Camera className="h-4 w-4 shrink-0" aria-hidden />
          {subindo ? 'Enviando foto…' : fotoPath ? 'Tirar nova foto' : 'Tirar foto com a câmera'}
          <input type="file" accept="image/*" capture="environment" onChange={onFile} disabled={subindo} className="hidden" />
        </label>

        <label
          className={cn(
            'inline-flex h-11 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[#CFE3FF] bg-[#F5F9FF] px-3 text-xs font-bold text-[#1E3354] hover:bg-[#EAF3FF] dark:border-sky-400/25 dark:bg-[#0A1933] dark:text-sky-100',
            subindo && 'pointer-events-none opacity-60',
          )}
        >
          <ImageIcon className="h-4 w-4 shrink-0" aria-hidden />
          Galeria
          <input type="file" accept="image/*" onChange={onFile} disabled={subindo} className="hidden" />
        </label>
      </div>
    </div>
  );
}
