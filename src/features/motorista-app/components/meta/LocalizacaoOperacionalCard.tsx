import { Radio, RefreshCw } from 'lucide-react';
import { Secao, Linha, Pill } from '../ui';
import { useLocalizacaoApp } from '../../lib/localizacaoContext';

function idadeLegivel(ms: number): string {
  const segundos = Math.max(0, Math.round((Date.now() - ms) / 1000));
  if (segundos < 60) return `${segundos}s atrás`;
  const minutos = Math.round(segundos / 60);
  if (minutos < 60) return `${minutos} min atrás`;
  const horas = Math.round(minutos / 60);
  return `${horas}h atrás`;
}

export function LocalizacaoOperacionalCard({ contratoId }: { contratoId: string | null }) {
  const loc = useLocalizacaoApp();
  const idEfetivo = contratoId ?? loc.contratoId;

  return (
    <Secao
      titulo="Localização operacional (GPS ao vivo)"
      acao={
        loc.estadoConsentimento === 'COMPARTILHADA' ? (
          <Pill tom="verde">● Ao vivo</Pill>
        ) : loc.estadoConsentimento === 'PERMISSAO_NEGADA' ? (
          <Pill tom="vermelho">● Bloqueado</Pill>
        ) : (
          <Pill tom="neutro">● Pausado</Pill>
        )
      }
    >
      {!idEfetivo ? (
        <p className="text-[13px] text-[#5B7290]">
          Sem contrato ativo — o compartilhamento GPS será liberado assim que seu veículo for vinculado.
        </p>
      ) : (
        <>
          {loc.ultimaGravacaoMs != null && (
            <div className="divide-y divide-[#EDF4FF]">
              <Linha label="Último envio ao painel" value={idadeLegivel(loc.ultimaGravacaoMs)} />
              <Linha label="Precisão do GPS" value={loc.accuracy != null ? `≈ ${Math.round(loc.accuracy)} m` : 'Aguardando leitura'} />
            </div>
          )}

          {loc.estadoConsentimento !== 'COMPARTILHADA' ? (
            <div className="mt-2.5">
              <button
                type="button"
                onClick={loc.ativar}
                disabled={!loc.suportado || loc.carregando}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand-600 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-brand-700 disabled:opacity-50"
              >
                <Radio className="h-4 w-4" />
                {loc.carregando ? 'Conectando GPS…' : 'Ativar localização em tempo real'}
              </button>
              {!loc.suportado && (
                <p className="mt-1 text-[11px] text-[#647B99]">Este navegador não suporta geolocalização.</p>
              )}
            </div>
          ) : (
            <div className="mt-3 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={loc.atualizarAgora}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#D3E4FF] bg-[#F6FAFF] px-3 py-1.5 text-xs font-semibold text-brand-700 hover:bg-[#EAF3FF]"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${loc.carregando ? 'animate-spin' : ''}`} />
                Enviar posição agora
              </button>
              <button
                type="button"
                onClick={loc.desativar}
                className="text-xs font-medium text-[#647B99] underline hover:text-red-500"
              >
                Pausar GPS
              </button>
            </div>
          )}

          <p className="mt-2.5 text-[11px] leading-relaxed text-[#647B99]">
            Visível apenas para você e para a equipe operacional da RodaVolt durante a vigência do contrato ativo (segurança, suporte 24h e mapa da frota). Você pode pausar a qualquer momento.
          </p>
        </>
      )}
    </Secao>
  );
}
