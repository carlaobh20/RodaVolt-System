import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, FileSignature, FileText, Lock, Printer } from 'lucide-react';
import { supabase } from '@/shared/lib/supabase';
import { DEV_DEMO_USUARIO, isDevDemoSessionActive } from '@/shared/lib/devDemoAuth';
import { toast } from '@/shared/components/ui/toast';
import { markdownParaHtml } from '@/features/contracts/juridico/markdown';
import { Secao, Pill } from './ui';
import {
  assinarMeuContrato,
  listMeusAditivos,
  listMinhasAssinaturas,
  listMinhasVersoesContrato,
  marcarVersaoVisualizada,
  recusarMeuContrato,
  type MinhaAssinatura,
  type MinhaVersaoContrato,
} from '../api/meuContratoJuridico';

const ADITIVO_LABEL: Record<string, string> = {
  valor: 'Alteração de valor',
  veiculo: 'Troca de veículo',
  prazo: 'Alteração de prazo',
  motorista: 'Alteração cadastral',
  renovacao: 'Renovação',
  rescisao: 'Rescisão',
  outro: 'Outros',
  beneficio: 'Benefício',
};

const STATUS_PILL: Record<string, { tom: 'verde' | 'ambar' | 'neutro'; label: string }> = {
  aguardando_assinatura: { tom: 'ambar', label: 'Aguardando assinatura' },
  assinada: { tom: 'verde', label: 'Assinado' },
  vigente: { tom: 'verde', label: 'Vigente' },
};

function imprimirDocumentoHtml(titulo: string, corpoHtml: string, hashSha256: string | null, assinadoEm: string | null) {
  const win = window.open('', '_blank', 'width=860,height=900');
  if (!win) {
    toast.error('Permita pop-ups para imprimir ou salvar o contrato em PDF.');
    return;
  }
  const selo = [
    assinadoEm ? `Assinado digitalmente em ${new Date(assinadoEm).toLocaleString('pt-BR')}` : 'Documento oficial RodaVolt',
    hashSha256 ? `Integridade SHA-256: ${hashSha256}` : null,
  ]
    .filter(Boolean)
    .join(' · ');

  win.document.write(`<!doctype html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8" />
  <title>${titulo} — RodaVolt</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; color: #0f172a; max-width: 760px; margin: 32px auto; padding: 0 24px; line-height: 1.6; font-size: 13px; }
    h1 { font-size: 19px; margin-bottom: 12px; color: #0b2246; border-bottom: 2px solid #2389ff; padding-bottom: 8px; }
    h2 { font-size: 15px; margin-top: 20px; color: #0b2246; }
    ul { padding-left: 20px; }
    .selo { margin-top: 28px; padding: 12px; border: 1px solid #cbd5e1; border-radius: 8px; font-size: 11px; color: #475569; word-break: break-all; background: #f8fafc; }
    @media print { body { margin: 12mm; } }
  </style>
</head>
<body>
  ${corpoHtml}
  <div class="selo">${selo}</div>
  <script>window.onload = function () { window.print(); };</script>
</body>
</html>`);
  win.document.close();
}

export function MeuDocumentoContrato() {
  const qc = useQueryClient();
  const [aberto, setAberto] = useState(false);
  const [recusando, setRecusando] = useState(false);
  const [motivo, setMotivo] = useState('');

  const versoesQuery = useQuery({ queryKey: ['motorista-app', 'contrato-versoes'], queryFn: listMinhasVersoesContrato });
  const assinaturasQuery = useQuery({ queryKey: ['motorista-app', 'contrato-assinaturas'], queryFn: listMinhasAssinaturas });
  const aditivosQuery = useQuery({ queryKey: ['motorista-app', 'contrato-aditivos'], queryFn: listMeusAditivos });

  const versao: MinhaVersaoContrato | undefined = versoesQuery.data?.[0];
  const assinatura: MinhaAssinatura | undefined = useMemo(
    () => assinaturasQuery.data?.find((a) => a.contrato_versao_id === versao?.id),
    [assinaturasQuery.data, versao],
  );

  const invalidar = () => {
    qc.invalidateQueries({ queryKey: ['motorista-app', 'contrato-versoes'] });
    qc.invalidateQueries({ queryKey: ['motorista-app', 'contrato-assinaturas'] });
  };

  const visualizar = useMutation({ mutationFn: marcarVersaoVisualizada, onSuccess: invalidar });
  const assinar = useMutation({
    mutationFn: async () => {
      if (import.meta.env.DEV && isDevDemoSessionActive()) {
        return assinarMeuContrato(assinatura!.id, DEV_DEMO_USUARIO.email ?? undefined);
      }
      const { data } = await supabase.auth.getUser();
      return assinarMeuContrato(assinatura!.id, data.user?.email ?? undefined);
    },
    onSuccess: () => {
      invalidar();
      toast.success('Contrato assinado digitalmente com sucesso!');
    },
  });
  const recusar = useMutation({
    mutationFn: () => recusarMeuContrato(assinatura!.id, motivo.trim()),
    onSuccess: () => {
      setRecusando(false);
      setMotivo('');
      invalidar();
      toast.success('Recusa registrada. A equipe RodaVolt foi notificada.');
    },
  });

  const html = useMemo(() => (versao?.corpo ? markdownParaHtml(versao.corpo) : ''), [versao?.corpo]);

  if (versoesQuery.isLoading || !versao) return null;

  const pill = STATUS_PILL[versao.status] ?? { tom: 'neutro' as const, label: versao.status };
  const podeAssinar =
    versao.status === 'aguardando_assinatura' && assinatura && ['enviado', 'visualizado'].includes(assinatura.status);
  const jaAssinou = assinatura && ['assinado', 'aceito'].includes(assinatura.status);
  const recusou = assinatura?.status === 'recusado';

  const abrirDocumento = () => {
    const proximo = !aberto;
    setAberto(proximo);
    if (proximo && assinatura?.status === 'enviado') visualizar.mutate(assinatura.id);
  };

  return (
    <Secao titulo="Documento oficial" acao={<Pill tom={pill.tom}>{pill.label}</Pill>}>
      {versao.status === 'aguardando_assinatura' && !jaAssinou && !recusou && (
        <div className="mb-3 flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2.5 text-xs font-medium text-amber-900 dark:border-amber-400/35 dark:bg-amber-500/15 dark:text-amber-200">
          <FileSignature className="mt-0.5 h-4 w-4 shrink-0" />
          <p>Contrato aguardando sua assinatura digital. Leia o documento completo abaixo antes de confirmar.</p>
        </div>
      )}
      {jaAssinou && (
        <div className="mb-3 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800 dark:border-emerald-400/35 dark:bg-emerald-500/15 dark:text-emerald-200">
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden />
          <span>
            Assinado digitalmente em{' '}
            {assinatura?.assinado_em ? new Date(assinatura.assinado_em).toLocaleDateString('pt-BR') : '—'}.
          </span>
        </div>
      )}
      {recusou && (
        <p className="mb-3 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700 dark:border-red-400/35 dark:bg-red-500/15 dark:text-red-200">
          Você recusou esta versão{assinatura?.motivo_recusa ? ` — motivo: ${assinatura.motivo_recusa}` : ''}. A locadora foi notificada para emitir uma nova versão.
        </p>
      )}

      <div className="flex gap-2">
        <button
          type="button"
          onClick={abrirDocumento}
          className="inline-flex h-11 min-w-0 flex-1 items-center justify-center gap-2 rounded-xl border border-[#CFE3FF] bg-[#F5F9FF] px-3 text-xs font-extrabold text-brand-700 transition-colors hover:bg-[#EAF3FF] dark:border-sky-400/30 dark:bg-[#0A1E3E] dark:text-cyan-200"
        >
          <FileText className="h-4 w-4 shrink-0" aria-hidden />
          <span className="truncate">
            {aberto ? 'Ocultar documento' : `Ler contrato (${versao.rotulo ?? `v${versao.numero}`})`}
          </span>
        </button>

        <button
          type="button"
          onClick={() =>
            imprimirDocumentoHtml(
              versao.rotulo ?? `Contrato v${versao.numero}`,
              html,
              versao.hash_sha256,
              assinatura?.assinado_em ?? null,
            )
          }
          title="Imprimir ou salvar em PDF"
          className="inline-flex h-11 items-center justify-center gap-1.5 rounded-xl border border-[#CFE3FF] bg-white px-3 text-xs font-bold text-[#1E3354] hover:bg-[#F5F9FF] dark:border-sky-400/25 dark:bg-[#08152B] dark:text-sky-100"
        >
          <Printer className="h-4 w-4" aria-hidden />
          PDF
        </button>
      </div>

      {aberto && (
        <div className="mt-3">
          {versao.congelada_em && (
            <p className="mb-2 flex items-center gap-1.5 text-[11px] font-medium text-[#5B7290]">
              <Lock className="h-3 w-3 shrink-0" /> Documento congelado — o texto é imutável após o envio.
            </p>
          )}
          <div
            className="max-h-[60vh] overflow-y-auto rounded-xl border border-[#DCEBFF] bg-white px-4 py-3.5 text-[13px] leading-relaxed text-[#0F1D33] dark:border-sky-400/20 dark:bg-[#050E20] dark:text-sky-50 [&_h1]:mb-2 [&_h1]:mt-3 [&_h1]:text-base [&_h1]:font-extrabold [&_h2]:mb-2 [&_h2]:mt-4 [&_h2]:text-sm [&_h2]:font-bold [&_h3]:mb-1.5 [&_h3]:mt-3 [&_h3]:text-xs [&_h3]:font-bold [&_h3]:uppercase [&_hr]:my-3 [&_li]:ml-4 [&_li]:list-disc [&_p]:mb-2 [&_ul]:mb-2"
            dangerouslySetInnerHTML={{ __html: html }}
          />
          {versao.hash_sha256 && (
            <p className="mt-2 break-all rounded-lg bg-[#F5F9FF] px-2.5 py-1.5 font-mono text-[10px] text-[#5B7290] dark:bg-white/5 dark:text-sky-200/70">
              SHA-256: {versao.hash_sha256}
            </p>
          )}
        </div>
      )}

      {podeAssinar && !recusando && (
        <div className="mt-3 flex gap-2">
          <button
            type="button"
            disabled={assinar.isPending}
            onClick={() => assinar.mutate()}
            className="flex-1 rounded-xl bg-brand-600 px-3 py-2.5 text-sm font-extrabold text-white transition-colors hover:bg-brand-700 disabled:opacity-50 dark:bg-[#00D4FF] dark:text-[#041226]"
          >
            {assinar.isPending ? 'Registrando assinatura…' : 'Li e aceito — Assinar'}
          </button>
          <button
            type="button"
            onClick={() => setRecusando(true)}
            className="rounded-xl border border-neutral-300 px-3 py-2.5 text-xs font-bold text-neutral-600 dark:border-white/15 dark:text-neutral-300"
          >
            Recusar
          </button>
        </div>
      )}
      {assinar.isError && (
        <p className="mt-2 text-xs text-red-600">Não foi possível registrar a assinatura. Tente novamente.</p>
      )}

      {(aditivosQuery.data ?? []).length > 0 && (
        <div className="mt-4 border-t border-[#EDF4FF] pt-3 dark:border-white/10">
          <p className="mb-1.5 text-xs font-bold text-[#5B7290]">Aditivos vigentes</p>
          {(aditivosQuery.data ?? []).map((a) => (
            <p key={a.id} className="py-0.5 text-xs text-[#1E3354] dark:text-sky-100">
              <strong>{ADITIVO_LABEL[a.tipo] ?? a.tipo}</strong> · {new Date(a.criado_em).toLocaleDateString('pt-BR')}
              {a.descricao ? ` — ${a.descricao}` : ''}
            </p>
          ))}
        </div>
      )}

      {(versoesQuery.data ?? []).length > 1 && (
        <div className="mt-3 border-t border-[#EDF4FF] pt-3 dark:border-white/10">
          <p className="mb-1.5 text-xs font-bold text-[#5B7290]">Histórico de versões</p>
          {(versoesQuery.data ?? []).map((v) => (
            <p key={v.id} className="py-0.5 text-xs text-[#5B7290]">
              {v.rotulo ?? `v${v.numero}`} · {STATUS_PILL[v.status]?.label ?? v.status} ·{' '}
              {new Date(v.criado_em).toLocaleDateString('pt-BR')}
            </p>
          ))}
        </div>
      )}

      {recusando && (
        <div className="mt-3 space-y-2">
          <textarea
            value={motivo}
            onChange={(e) => setMotivo(e.target.value)}
            placeholder="Explique o motivo da recusa (obrigatório, mínimo 5 caracteres)…"
            className="min-h-[80px] w-full rounded-xl border border-neutral-300 bg-transparent px-3 py-2 text-sm dark:border-white/15"
          />
          <div className="flex gap-2">
            <button
              type="button"
              disabled={motivo.trim().length < 5 || recusar.isPending}
              onClick={() => recusar.mutate()}
              className="flex-1 rounded-xl bg-red-600 px-3 py-2.5 text-xs font-extrabold text-white disabled:opacity-50"
            >
              {recusar.isPending ? 'Enviando…' : 'Confirmar recusa'}
            </button>
            <button
              type="button"
              onClick={() => setRecusando(false)}
              className="rounded-xl border border-neutral-300 px-3 py-2.5 text-xs font-bold text-neutral-600 dark:border-white/15 dark:text-neutral-300"
            >
              Voltar
            </button>
          </div>
        </div>
      )}
    </Secao>
  );
}
