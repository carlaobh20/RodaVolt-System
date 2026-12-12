import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { distanciaEntrePontos } from '@/features/frota/lib/geo';
import { useMeuContrato } from '../hooks/useMeuContrato';
import { useGeolocalizacaoMotorista } from '../hooks/useGeolocalizacaoMotorista';
import { gravarLocalizacaoOperacional, getMinhaLocalizacaoRecente, type ResultadoGravarLocalizacao } from '../api/localizacaoOperacional';
import type { EstadoConsentimentoLocalizacao } from '../hooks/useLocalizacaoOperacional';
import { LocalizacaoAppContext } from './localizacaoContext';

const CONSENT_KEY_PREFIX = 'rodavolt_gps_live_consent_';
const INTERVALO_CAPTURA_MS = 45_000; // 45s em primeiro plano para acompanhamento em tempo real suave
const DISTANCIA_MINIMA_PARA_GRAVAR_KM = 0.08; // 80 metros
const INTERVALO_MAXIMO_SEM_GRAVAR_MS = 2 * 60 * 1000; // 2 min heartbeat mesmo parado no semáforo/ponto

function lerConsentimentoSalvo(contratoId: string | null): boolean {
  if (!contratoId || typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(`${CONSENT_KEY_PREFIX}${contratoId}`) === '1';
  } catch {
    return false;
  }
}

function salvarConsentimento(contratoId: string | null, ativo: boolean) {
  if (!contratoId || typeof window === 'undefined') return;
  try {
    if (ativo) {
      window.localStorage.setItem(`${CONSENT_KEY_PREFIX}${contratoId}`, '1');
    } else {
      window.localStorage.removeItem(`${CONSENT_KEY_PREFIX}${contratoId}`);
    }
  } catch {
    // ignora ambiente sem localStorage
  }
}

/**
 * Provider global de localização em tempo real do App do Motorista.
 * Fica montado no shell (AppLayoutMotorista) para que o compartilhamento autorizado
 * continue ativo enquanto o motorista navega entre Início, Copiloto, Meta, Pagamentos e Vistoria,
 * alimentando o Mapa ao Vivo da RodaVolt em tempo real.
 */
export function LocalizacaoMotoristaProvider({ children }: { children: ReactNode }) {
  const contratoResult = useMeuContrato();
  const contratoAtivo = !contratoResult.isLoading && !contratoResult.isError ? contratoResult.contratoAtivo : null;
  const contratoId = contratoAtivo?.id ?? null;
  const geo = useGeolocalizacaoMotorista();

  const [ativado, setAtivado] = useState(false);
  const [ultimaGravacaoMs, setUltimaGravacaoMs] = useState<number | null>(null);
  const [ultimoResultado, setUltimoResultado] = useState<ResultadoGravarLocalizacao | null>(null);
  const ultimaPosicaoGravadaRef = useRef<{ latitude: number; longitude: number; ms: number } | null>(null);

  // Restaura consentimento explícito prévio para o contrato ativo + carrega última posição já salva no banco
  useEffect(() => {
    if (!contratoId) {
      setAtivado(false);
      return;
    }
    const jaAutorizou = lerConsentimentoSalvo(contratoId);
    setAtivado(jaAutorizou);

    let cancelado = false;
    getMinhaLocalizacaoRecente()
      .then((rec) => {
        if (cancelado || !rec) return;
        const ms = new Date(rec.timestamp_localizacao).getTime();
        if (Number.isFinite(ms)) {
          setUltimaGravacaoMs((prev) => (prev == null || ms > prev ? ms : prev));
        }
      })
      .catch(() => {
        // tolerante se ainda sem captura
      });
    return () => {
      cancelado = true;
    };
  }, [contratoId]);

  const podeCompartilhar = ativado && contratoId != null;

  // Quando ativo, combina watchPosition + reforço periódico só em primeiro plano
  useEffect(() => {
    if (!podeCompartilhar || typeof document === 'undefined') {
      geo.pararAcompanhamento();
      return;
    }

    const acionarSeVisivel = () => {
      if (document.visibilityState === 'visible') {
        geo.iniciarAcompanhamento();
        geo.solicitar();
      } else {
        geo.pararAcompanhamento();
      }
    };

    acionarSeVisivel();
    document.addEventListener('visibilitychange', acionarSeVisivel);
    const intervalo = window.setInterval(() => {
      if (document.visibilityState === 'visible') geo.solicitar();
    }, INTERVALO_CAPTURA_MS);

    return () => {
      document.removeEventListener('visibilitychange', acionarSeVisivel);
      window.clearInterval(intervalo);
      geo.pararAcompanhamento();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- controla ciclo por podeCompartilhar
  }, [podeCompartilhar]);

  // Grava na tabela real `motorista_localizacoes` (alimenta Realtime + Mapa Admin)
  useEffect(() => {
    if (!podeCompartilhar || !contratoId) return;
    if (geo.estado !== 'LOCALIZACAO_DISPONIVEL' || !geo.posicao) return;

    const anterior = ultimaPosicaoGravadaRef.current;
    const agora = geo.posicao.timestamp;
    const distanciaKm = anterior ? distanciaEntrePontos(anterior, geo.posicao) : null;
    const moveuOSuficiente = distanciaKm != null && distanciaKm >= DISTANCIA_MINIMA_PARA_GRAVAR_KM;
    const tempoDemaisSemGravar = anterior == null || agora - anterior.ms >= INTERVALO_MAXIMO_SEM_GRAVAR_MS;

    if (!moveuOSuficiente && !tempoDemaisSemGravar) return;

    let cancelado = false;
    gravarLocalizacaoOperacional({
      contratoId,
      latitude: geo.posicao.latitude,
      longitude: geo.posicao.longitude,
      accuracyM: geo.posicao.accuracy,
      timestampLocalizacaoMs: geo.posicao.timestamp,
    }).then((res) => {
      if (cancelado) return;
      setUltimoResultado(res);
      if (res.ok) {
        ultimaPosicaoGravadaRef.current = {
          latitude: geo.posicao!.latitude,
          longitude: geo.posicao!.longitude,
          ms: geo.posicao!.timestamp,
        };
        setUltimaGravacaoMs(geo.posicao!.timestamp);
      }
    });
    return () => {
      cancelado = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- dispara só quando chega nova coordenada
  }, [geo.estado, geo.posicao?.timestamp, podeCompartilhar, contratoId]);

  const ativar = useCallback(() => {
    setAtivado(true);
    salvarConsentimento(contratoId, true);
    geo.solicitar();
  }, [contratoId, geo]);

  const desativar = useCallback(() => {
    setAtivado(false);
    salvarConsentimento(contratoId, false);
    geo.pararAcompanhamento();
  }, [contratoId, geo]);

  const atualizarAgora = useCallback(() => {
    if (!podeCompartilhar) return;
    ultimaPosicaoGravadaRef.current = null; // força gravação da próxima posição válida
    geo.solicitar();
  }, [podeCompartilhar, geo]);

  const estadoConsentimento: EstadoConsentimentoLocalizacao = (() => {
    if (!ativado || !contratoId) return 'NAO_COMPARTILHADA';
    if (geo.estado === 'PERMISSAO_NEGADA') return 'PERMISSAO_NEGADA';
    if (geo.estado === 'LOCALIZACAO_INDISPONIVEL') return 'INDISPONIVEL';
    if (geo.estado === 'SEM_DADO') return ultimaGravacaoMs ? 'COMPARTILHADA' : 'INDISPONIVEL';
    return 'COMPARTILHADA';
  })();

  return (
    <LocalizacaoAppContext.Provider
      value={{
        contratoId,
        estadoConsentimento,
        ativado,
        ativar,
        desativar,
        atualizarAgora,
        carregando: geo.carregando,
        suportado: geo.suportado,
        ultimaGravacaoMs,
        ultimoResultado,
        accuracy: geo.posicao?.accuracy ?? null,
        latitude: geo.posicao?.latitude ?? null,
        longitude: geo.posicao?.longitude ?? null,
      }}
    >
      {children}
    </LocalizacaoAppContext.Provider>
  );
}
