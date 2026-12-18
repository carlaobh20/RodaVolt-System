import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Camera, ChevronDown, ChevronRight, Paperclip, Send, Siren, Trash2 } from 'lucide-react';
import { formatDataSimples } from '@/shared/lib/format';
import { toast } from '@/shared/components/ui/toast';
import { Button } from '@/shared/components/ui/button';
import { Input } from '@/shared/components/ui/input';
import { Label } from '@/shared/components/ui/label';
import { cn } from '@/shared/lib/utils';
import { Secao, Pill, SkeletonPortal, ErroPortal, VazioPortal } from '../components/ui';
import { ZeVoltDica } from '../components/ZeVoltGuia';
import { useMeuContrato } from '../hooks/useMeuContrato';
import { useMeusChamados, useAbrirChamado, useCancelarChamado } from '../hooks/useMotoristaApp';
import { anexarAoChamado } from '../api/uploads';
import {
  CHAMADO_CATEGORIA_LABEL,
  CHAMADO_PRIORIDADE_LABEL,
  CHAMADO_STATUS_LABEL,
  type ChamadoCategoria,
  type ChamadoStatus,
  type MeuChamado,
} from '../api/chamados';

const CATEGORIAS_CHIPS: readonly ChamadoCategoria[] = [
  'veiculo',
  'manutencao',
  'pagamento',
  'vistoria',
  'documento',
  'ocorrencia',
  'outro',
];

function tomStatus(status: ChamadoStatus): 'azul' | 'ambar' | 'verde' | 'neutro' {
  if (status === 'aberto') return 'azul';
  if (status === 'em_analise' || status === 'aguardando_motorista') return 'ambar';
  if (status === 'resolvido') return 'verde';
  return 'neutro';
}

function ItemChamado({
  chamado,
  onCancelar,
  cancelando,
}: {
  chamado: MeuChamado;
  onCancelar: (id: string) => void;
  cancelando: boolean;
}) {
  const [expandido, setExpandido] = useState(false);
  const encerrado = chamado.status === 'resolvido' || chamado.status === 'cancelado';
  const ehSos = chamado.prioridade === 'critica' || chamado.assunto.startsWith('[SOS]');

  return (
    <div className="py-3 first:pt-0 last:pb-0">
      <button
        type="button"
        onClick={() => setExpandido((v) => !v)}
        className="flex w-full items-start justify-between gap-2 text-left"
      >
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            {ehSos && (
              <span className="inline-flex items-center gap-1 rounded-full bg-red-600 px-2 py-0.5 text-[10px] font-extrabold uppercase text-white">
                <Siren className="h-3 w-3" aria-hidden />
                {CHAMADO_PRIORIDADE_LABEL.critica}
              </span>
            )}
            <span className="text-sm font-bold text-[#0F1D33] dark:text-white">{chamado.assunto}</span>
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[#5B7290]">
            <span>{CHAMADO_CATEGORIA_LABEL[chamado.categoria]}</span>
            <span>· {formatDataSimples(chamado.criado_em)}</span>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          <Pill tom={tomStatus(chamado.status)}>{CHAMADO_STATUS_LABEL[chamado.status]}</Pill>
          <ChevronDown
            className={cn('h-4 w-4 text-[#7A92B0] transition-transform duration-150', expandido && 'rotate-180')}
          />
        </div>
      </button>

      {expandido && (
        <p className="mt-2 whitespace-pre-wrap rounded-xl bg-[#F5F9FF] p-3 text-xs leading-relaxed text-[#1E3354] dark:bg-white/5 dark:text-sky-100">
          {chamado.descricao}
        </p>
      )}

      {!encerrado && (
        <div className="mt-2.5 flex flex-wrap items-center gap-2.5">
          <Link
            to={`/motorista/suporte/${chamado.id}/anexar`}
            className="inline-flex items-center gap-1.5 rounded-lg border border-brand-200 bg-[#EAF3FF] px-2.5 py-1.5 text-xs font-bold text-brand-700 transition-colors hover:bg-[#DCEBFF] dark:border-sky-400/30 dark:bg-sky-500/15 dark:text-cyan-200"
          >
            <Paperclip className="h-3.5 w-3.5" aria-hidden />
            Anexar foto/PDF
          </Link>
          <Button
            variant="ghost"
            size="sm"
            className="h-8 px-1.5 text-xs text-red-600 hover:text-red-700"
            disabled={cancelando}
            onClick={() => onCancelar(chamado.id)}
          >
            Cancelar
          </Button>
        </div>
      )}
    </div>
  );
}

export function SuportePage() {
  const contratoResult = useMeuContrato();
  const contratoAtivo = !contratoResult.isLoading && !contratoResult.isError ? contratoResult.contratoAtivo : null;

  const chamados = useMeusChamados();
  const abrir = useAbrirChamado();
  const cancelar = useCancelarChamado();

  const [categoria, setCategoria] = useState<ChamadoCategoria>('veiculo');
  const [assunto, setAssunto] = useState('');
  const [descricao, setDescricao] = useState('');
  const [anexo, setAnexo] = useState<{ file: File; previewUrl: string | null } | null>(null);
  const [enviando, setEnviando] = useState(false);

  const previewRef = useRef<string | null>(null);
  useEffect(() => {
    return () => {
      if (previewRef.current) URL.revokeObjectURL(previewRef.current);
    };
  }, []);

  function onSelecionarAnexo(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (previewRef.current) URL.revokeObjectURL(previewRef.current);
    const previewUrl = file.type.startsWith('image/') ? URL.createObjectURL(file) : null;
    previewRef.current = previewUrl;
    setAnexo({ file, previewUrl });
  }

  function limparAnexo() {
    if (previewRef.current) {
      URL.revokeObjectURL(previewRef.current);
      previewRef.current = null;
    }
    setAnexo(null);
  }

  async function enviar(e: FormEvent) {
    e.preventDefault();
    if (!assunto.trim() || !descricao.trim()) {
      toast.error('Preencha assunto e descrição.');
      return;
    }
    const veiculoId =
      categoria === 'veiculo' || categoria === 'manutencao' || categoria === 'ocorrencia'
        ? contratoAtivo?.veiculo.id ?? null
        : null;

    setEnviando(true);
    try {
      const chamadoId = await abrir.mutateAsync({
        categoria,
        assunto: assunto.trim(),
        descricao: descricao.trim(),
        contratoId: contratoAtivo?.id ?? null,
        veiculoId,
      });

      if (anexo) {
        try {
          await anexarAoChamado(anexo.file, chamadoId);
        } catch {
          toast.success('Chamado aberto! Não foi possível subir o anexo — tente novamente pelo botão Anexar.');
        }
      }

      toast.success('Chamado enviado direto para a Central RodaVolt!');
      setCategoria('veiculo');
      setAssunto('');
      setDescricao('');
      limparAnexo();
    } catch {
      toast.error('Não foi possível abrir o chamado.');
    } finally {
      setEnviando(false);
    }
  }

  async function onCancelar(id: string) {
    try {
      await cancelar.mutateAsync(id);
      toast.success('Chamado cancelado.');
    } catch {
      toast.error('Não foi possível cancelar.');
    }
  }

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-extrabold text-[#0F1D33] dark:text-white">Ajuda e suporte</h1>

      {/* Banner de direcionamento para emergências reais */}
      <Link
        to="/motorista/emergencia"
        className="flex items-center gap-3 rounded-2xl border border-red-300 bg-gradient-to-r from-[#5C0D1A] to-[#8C1425] p-3.5 text-white shadow-sm transition-opacity hover:opacity-95"
      >
        <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/15 text-white">
          <Siren className="h-5 w-5" aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-xs font-extrabold uppercase tracking-wide text-red-100">Emergência na rua agora?</p>
          <p className="mt-0.5 text-xs leading-snug text-white/90">
            Acidente, guincho, bateria zerada ou risco: acione o SOS 24h com GPS imediato.
          </p>
        </div>
        <ChevronRight className="h-4.5 w-4.5 shrink-0 text-white/80" aria-hidden />
      </Link>

      <ZeVoltDica
        titulo="Zé Volt · Canal direto com a equipe"
        mensagem="Tudo que você abrir aqui cai na hora no painel administrativo da RodaVolt. Assim que a equipe analisar ou responder, você recebe um aviso no sininho."
      />

      {/* Abrir chamado com chips + anexo inline */}
      <Secao titulo="Abrir novo chamado">
        <form className="space-y-3.5" onSubmit={enviar}>
          <div>
            <Label className="mb-1.5 block">Assunto sobre</Label>
            <div className="flex flex-wrap gap-1.5">
              {CATEGORIAS_CHIPS.map((cat) => {
                const ativo = categoria === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategoria(cat)}
                    className={cn(
                      'rounded-full border px-3 py-1 text-xs font-bold transition-colors',
                      ativo
                        ? 'border-brand-600 bg-brand-600 text-white dark:border-[#00D4FF] dark:bg-[#00D4FF] dark:text-[#041226]'
                        : 'border-[#CFE3FF] bg-[#F5F9FF] text-[#4A6282] hover:border-brand-400 dark:border-sky-400/25 dark:bg-[#0A1933] dark:text-sky-200',
                    )}
                  >
                    {CHAMADO_CATEGORIA_LABEL[cat]}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <Label htmlFor="assunto">Título resumido *</Label>
            <Input
              id="assunto"
              value={assunto}
              onChange={(e) => setAssunto(e.target.value)}
              placeholder="Ex.: Agendar revisão de 10.000 km"
              className="mt-1 h-10"
            />
          </div>

          <div>
            <Label htmlFor="descricao">Detalhes *</Label>
            <textarea
              id="descricao"
              value={descricao}
              onChange={(e) => setDescricao(e.target.value)}
              rows={3}
              placeholder="Explique o que precisa — se for manutenção ou dúvida de cobrança, informe datas/valores."
              className="mt-1 flex w-full rounded-xl border border-[#CFE3FF] bg-white px-3 py-2 text-sm text-[#0F1D33] placeholder:text-[#7A92B0] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 dark:border-sky-400/25 dark:bg-[#061022] dark:text-white"
            />
          </div>

          {/* Anexo inline opcional */}
          <div className="space-y-2">
            {anexo ? (
              <div className="flex items-center gap-2.5 rounded-xl border border-emerald-300 bg-emerald-50 p-2.5 dark:border-emerald-400/35 dark:bg-emerald-500/15">
                {anexo.previewUrl ? (
                  <img src={anexo.previewUrl} alt="Prévia do anexo" className="h-11 w-11 rounded-lg object-cover" />
                ) : (
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-600/20 text-emerald-700 dark:text-emerald-200">
                    <Paperclip className="h-4 w-4" />
                  </span>
                )}
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-bold text-emerald-900 dark:text-emerald-100">{anexo.file.name}</p>
                  <p className="text-[10px] text-emerald-700 dark:text-emerald-300">Será enviado junto com o chamado</p>
                </div>
                <button
                  type="button"
                  onClick={limparAnexo}
                  aria-label="Remover anexo"
                  className="rounded-lg p-1.5 text-red-600 hover:bg-red-50"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <label className="inline-flex h-10 w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-[#B6D4FF] bg-[#F7FAFF] text-xs font-bold text-brand-700 hover:bg-[#EAF3FF] dark:border-sky-400/30 dark:bg-[#081730] dark:text-cyan-200">
                <Camera className="h-4 w-4" aria-hidden />
                Anexar foto ou PDF (opcional)
                <input
                  type="file"
                  accept="image/*,application/pdf"
                  capture="environment"
                  onChange={onSelecionarAnexo}
                  className="hidden"
                />
              </label>
            )}
          </div>

          <Button
            type="submit"
            disabled={enviando || abrir.isPending}
            className="h-11 w-full rounded-xl bg-brand-600 text-sm font-extrabold text-white hover:bg-brand-700"
          >
            <Send className="mr-1.5 h-4 w-4" aria-hidden />
            {enviando || abrir.isPending ? 'Enviando para a central…' : 'Enviar chamado'}
          </Button>
        </form>
      </Secao>

      {/* Meus chamados */}
      {chamados.isLoading ? (
        <SkeletonPortal />
      ) : chamados.isError ? (
        <ErroPortal onRetry={() => chamados.refetch()} />
      ) : !chamados.data || chamados.data.length === 0 ? (
        <VazioPortal>Você ainda não abriu chamados.</VazioPortal>
      ) : (
        <Secao titulo="Meus chamados" acao={<Pill tom="neutro">{chamados.data.length}</Pill>}>
          <div className="divide-y divide-[#EDF4FF]">
            {chamados.data.map((c) => (
              <ItemChamado key={c.id} chamado={c} onCancelar={onCancelar} cancelando={cancelar.isPending} />
            ))}
          </div>
        </Secao>
      )}
    </div>
  );
}
