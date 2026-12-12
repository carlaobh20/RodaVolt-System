import { useState } from 'react';
import { CheckCircle2, Clock, PenLine, Send, XCircle } from 'lucide-react';
import { Badge } from '@/shared/components/ui/badge';
import { Button } from '@/shared/components/ui/button';
import { ConfirmDialog } from '@/shared/components/ui/confirm-dialog';
import { toast, extrairMensagemDeErro } from '@/shared/components/ui/toast';
import { formatDataSimples } from '@/shared/lib/format';
import { useAssinaturas, useMudarStatusAssinatura, usePrepararAssinaturas } from '../hooks';
import { useParametrosJuridicos } from '../hooksFase3';
import {
  CONTRATO_ASSINATURA_STATUS_LABEL,
  CONTRATO_PARTE_LABEL,
  type ContratoAssinatura,
  type ContratoAssinaturaStatus,
} from '../types';

const VARIANTE_ASSINATURA: Record<
  ContratoAssinaturaStatus,
  'secondary' | 'info' | 'warning' | 'success' | 'destructive' | 'outline'
> = {
  nao_enviado: 'secondary',
  enviado: 'info',
  visualizado: 'info',
  aceito: 'success',
  assinado: 'success',
  recusado: 'destructive',
  expirado: 'destructive',
  cancelado: 'outline',
};

// Painel de assinaturas de UMA versão (staff): suporta envio para assinatura no App do Motorista,
// registro de assinatura presencial/externa (balcão ou Gov.br/Clicksign) e registro da assinatura
// da RodaVolt, mantendo trilha completa de datas e evidências no banco.
export function AssinaturasPanel({
  versaoId,
  empresaId,
  versaoAguardandoAssinatura,
}: {
  versaoId: string;
  empresaId: string | undefined;
  versaoAguardandoAssinatura: boolean;
}) {
  const { data: assinaturas, isLoading } = useAssinaturas(versaoId);
  const preparar = usePrepararAssinaturas();
  const mudar = useMudarStatusAssinatura();
  const { data: parametros } = useParametrosJuridicos();
  const prazoDias =
    Number(
      (parametros?.find((p) => p.chave === 'assinatura_prazo_dias')?.valor as { dias?: number } | undefined)?.dias ?? 0
    ) || null;
  const [confirmar, setConfirmar] = useState<{
    assinatura: ContratoAssinatura;
    alvo: ContratoAssinaturaStatus;
    canal?: string;
  } | null>(null);

  if (isLoading) return <p className="text-sm text-[#5B7290]">Carregando assinaturas…</p>;

  if (!assinaturas || assinaturas.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-[#CFE3FF] bg-[#F8FBFF] p-4 text-sm text-[#5B7290]">
        <p>Nenhuma linha de assinatura criada para esta versão ainda.</p>
        {versaoAguardandoAssinatura && empresaId ? (
          <Button
            size="sm"
            className="mt-3"
            disabled={preparar.isPending}
            onClick={() =>
              preparar.mutate(
                { empresaId, versaoId },
                {
                  onSuccess: () => toast.success('Assinaturas preparadas', 'Motorista e RodaVolt adicionados.'),
                  onError: (e) => toast.error('Não foi possível preparar', extrairMensagemDeErro(e)),
                }
              )
            }
          >
            <PenLine className="h-4 w-4" /> Preparar assinaturas (Motorista + RodaVolt)
          </Button>
        ) : (
          <p className="mt-1 text-xs text-[#647B99]">
            Envie a versão para assinatura (congela o documento) para liberar o controle de assinaturas.
          </p>
        )}
      </div>
    );
  }

  const assMotorista = assinaturas.find((a) => a.parte === 'motorista');
  const assEmpresa = assinaturas.find((a) => a.parte === 'primecharge');
  const motoristaOk = !!assMotorista && ['assinado', 'aceito'].includes(assMotorista.status);
  const empresaOk = !!assEmpresa && ['assinado', 'aceito'].includes(assEmpresa.status);
  const todasAssinadas = motoristaOk && empresaOk;

  const faltantes: string[] = [];
  if (!motoristaOk) faltantes.push('Motorista');
  if (!empresaOk) faltantes.push('RodaVolt');

  const executar = (assinatura: ContratoAssinatura, alvo: ContratoAssinaturaStatus, canal?: string) => {
    mudar.mutate(
      {
        id: assinatura.id,
        status: alvo,
        evidencia:
          alvo === 'assinado'
            ? {
                ...assinatura.evidencia,
                registrado_por: 'staff',
                ...(canal ? { canal } : {}),
                user_agent: navigator.userAgent,
              }
            : undefined,
        expira_em:
          alvo === 'enviado' && prazoDias ? new Date(Date.now() + prazoDias * 86400000).toISOString() : undefined,
      },
      {
        onSuccess: () => toast.success('Assinatura atualizada', CONTRATO_ASSINATURA_STATUS_LABEL[alvo]),
        onError: (e) => toast.error('Não foi possível atualizar', extrairMensagemDeErro(e)),
      }
    );
  };

  return (
    <div className="space-y-3">
      {/* Banner resumo de status de assinatura */}
      {todasAssinadas ? (
        <div className="flex items-center gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50/75 px-3.5 py-2.5 text-xs font-semibold text-emerald-800">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
          <span>Contrato 100% assinado (Motorista + RodaVolt) com datas registradas na auditoria.</span>
        </div>
      ) : (
        <div className="flex items-center gap-2.5 rounded-xl border border-amber-200 bg-amber-50/75 px-3.5 py-2.5 text-xs font-medium text-amber-900">
          <Clock className="h-4 w-4 shrink-0 text-amber-600" />
          <span>
            Aguardando assinatura de: <strong>{faltantes.join(' e ')}</strong>.
          </span>
        </div>
      )}

      {assinaturas.map((a) => {
        const assinado = ['assinado', 'aceito'].includes(a.status);
        return (
          <div
            key={a.id}
            className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E2EEFF] bg-[#F8FBFF] px-3.5 py-3"
          >
            <div className="min-w-0">
              <p className="text-sm font-bold text-[#0F1D33]">{CONTRATO_PARTE_LABEL[a.parte]}</p>
              <p className="text-xs text-[#5B7290]">
                {a.enviado_em && `Enviado ${formatDataSimples(a.enviado_em)}`}
                {a.expira_em && ` · Expira ${formatDataSimples(a.expira_em)}`}
                {a.visualizado_em && ` · Visualizado ${formatDataSimples(a.visualizado_em)}`}
                {a.assinado_em && ` · Assinado ${formatDataSimples(a.assinado_em)}`}
                {a.motivo_recusa && ` · Motivo: ${a.motivo_recusa}`}
                {!a.enviado_em && !a.assinado_em && !a.motivo_recusa && 'Ainda não enviado'}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant={VARIANTE_ASSINATURA[a.status]}>{CONTRATO_ASSINATURA_STATUS_LABEL[a.status]}</Badge>
              {a.parte === 'motorista' && a.status === 'nao_enviado' && (
                <Button size="sm" variant="outline" disabled={mudar.isPending} onClick={() => executar(a, 'enviado')}>
                  <Send className="h-3.5 w-3.5" /> Enviar p/ App do Motorista
                </Button>
              )}
              {a.parte === 'motorista' && !assinado && a.status !== 'cancelado' && (
                <Button
                  size="sm"
                  variant="outline"
                  disabled={mudar.isPending}
                  onClick={() => setConfirmar({ assinatura: a, alvo: 'assinado', canal: 'presencial_ou_externo' })}
                >
                  <PenLine className="h-3.5 w-3.5" /> Registrar assinatura presencial
                </Button>
              )}
              {a.parte === 'primecharge' && !assinado && a.status !== 'cancelado' && (
                <Button
                  size="sm"
                  variant="outline"
                  disabled={mudar.isPending}
                  onClick={() => setConfirmar({ assinatura: a, alvo: 'assinado', canal: 'painel_rodavolt' })}
                >
                  <PenLine className="h-3.5 w-3.5" /> Registrar assinatura RodaVolt
                </Button>
              )}
              {!assinado && !['cancelado', 'recusado'].includes(a.status) && (
                <Button
                  size="sm"
                  variant="ghost"
                  title="Cancelar linha de assinatura"
                  disabled={mudar.isPending}
                  onClick={() => setConfirmar({ assinatura: a, alvo: 'cancelado' })}
                >
                  <XCircle className="h-3.5 w-3.5" />
                </Button>
              )}
            </div>
          </div>
        );
      })}
      <p className="text-[11px] leading-snug text-[#647B99]">
        O controle acima registra todo o histórico operacional (envio ao App do Motorista, assinatura presencial/externa
        e assinatura RodaVolt com data e trilha de auditoria).
      </p>
      <ConfirmDialog
        open={confirmar !== null}
        onOpenChange={(v) => !v && setConfirmar(null)}
        title={
          confirmar?.alvo === 'assinado'
            ? confirmar.assinatura.parte === 'motorista'
              ? 'Registrar assinatura presencial/externa do motorista?'
              : 'Registrar assinatura da RodaVolt?'
            : 'Cancelar esta assinatura?'
        }
        description={
          confirmar?.alvo === 'assinado'
            ? confirmar.assinatura.parte === 'motorista'
              ? 'Confirma que o motorista assinou este documento presencialmente ou via plataforma externa (ex.: Gov.br)? A data e a evidência ficam salvas no histórico do contrato.'
              : 'Confirma que a RodaVolt assinou este documento? A data e o registro ficam na auditoria.'
            : 'A linha de assinatura será marcada como cancelada.'
        }
        confirmLabel={confirmar?.alvo === 'assinado' ? 'Confirmar assinatura' : 'Cancelar assinatura'}
        destructive={confirmar?.alvo === 'cancelado'}
        onConfirm={() => {
          if (confirmar) executar(confirmar.assinatura, confirmar.alvo, confirmar.canal);
          setConfirmar(null);
        }}
      />
    </div>
  );
}
