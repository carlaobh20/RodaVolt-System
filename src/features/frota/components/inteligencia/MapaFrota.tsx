import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { useTheme } from '@/shared/hooks/themeContext';
import type { EstadoFrescorLocalizacao } from '../../lib/localizacaoFrota';

// Coordenadas oficiais do centro de Maringá/PR — sede operacional da RodaVolt.
const MARINGA_CENTER: [number, number] = [-23.4209995, -51.9330558];
const MARINGA_ZOOM_INICIAL = 13;

const TILE_DARK = 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png';
const TILE_LIGHT = 'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png';

const COR_POR_ESTADO: Record<EstadoFrescorLocalizacao, string> = {
  LOCALIZACAO_ATUAL: '#10b981', // esmeralda ao vivo
  LOCALIZACAO_RECENTE: '#00d4ff', // ciano elétrico
  SEM_ATUALIZACAO: '#f59e0b', // âmbar
  SEM_LOCALIZACAO: '#64748b',
};

function iconeVeiculo(estado: EstadoFrescorLocalizacao, placaLabel: string, selecionado: boolean): L.DivIcon {
  const cor = COR_POR_ESTADO[estado];
  const pulsar =
    estado === 'LOCALIZACAO_ATUAL'
      ? `<span style="position:absolute;inset:-4px;border-radius:9999px;background:${cor};opacity:0.35;animation:ping 1.8s cubic-bezier(0,0,0.2,1) infinite;"></span>`
      : '';
  const borda = selecionado ? '2px solid #00D4FF' : '1.5px solid rgba(255,255,255,0.85)';
  const sombra = selecionado
    ? '0 0 18px rgba(0,212,255,0.75), 0 4px 12px rgba(0,0,0,0.45)'
    : '0 4px 12px rgba(0,0,0,0.38)';

  return L.divIcon({
    className: '',
    html: `<div style="display:inline-flex;align-items:center;gap:6px;padding:4px 9px 4px 7px;border-radius:9999px;background:#071329;color:#F3F8FF;border:${borda};box-shadow:${sombra};font-family:Plus Jakarta Sans,system-ui,sans-serif;font-size:11px;font-weight:700;white-space:nowrap;transform:translate(-50%,-50%);">
      <span style="position:relative;display:inline-flex;width:9px;height:9px;flex-shrink:0;">
        ${pulsar}
        <span style="position:relative;display:block;width:9px;height:9px;border-radius:9999px;background:${cor};"></span>
      </span>
      <span>${placaLabel}</span>
    </div>`,
    iconSize: [0, 0],
    iconAnchor: [0, 0],
  });
}

function iconeHubEletroposto(): L.DivIcon {
  return L.divIcon({
    className: '',
    html: `<div style="display:inline-flex;align-items:center;gap:5px;padding:4px 10px;border-radius:9999px;background:linear-gradient(90deg,#1D7BFF,#00C8FF);color:#031024;border:1.5px solid #E0F7FF;box-shadow:0 0 18px rgba(0,212,255,0.65);font-family:Plus Jakarta Sans,system-ui,sans-serif;font-size:10px;font-weight:800;white-space:nowrap;transform:translate(-50%,-50%);">
      <span>⚡ Eletroposto RodaVolt (Em construção)</span>
    </div>`,
    iconSize: [0, 0],
    iconAnchor: [0, 0],
  });
}

export type MarcadorFrota = {
  id: string; // veiculoId
  latitude: number;
  longitude: number;
  estado: EstadoFrescorLocalizacao;
  placaLabel: string;
  motoristaNome?: string | null;
};

export type PontoTrilha = {
  latitude: number;
  longitude: number;
};

export function MapaFrota({
  marcadores,
  selecionadoId,
  onSelecionar,
  trilha = [],
  mostrarHubEletroposto = true,
}: {
  marcadores: MarcadorFrota[];
  selecionadoId: string | null;
  onSelecionar: (id: string) => void;
  trilha?: PontoTrilha[];
  mostrarHubEletroposto?: boolean;
}) {
  const { isDark } = useTheme();
  const containerRef = useRef<HTMLDivElement>(null);
  const mapaRef = useRef<L.Map | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  const marcadoresRef = useRef<Map<string, L.Marker>>(new Map());
  const hubMarkerRef = useRef<L.Marker | null>(null);
  const trilhaRef = useRef<L.Polyline | null>(null);
  const ajustouBoundsRef = useRef(false);

  // Inicializa o mapa centralizado em Maringá/PR
  useEffect(() => {
    if (!containerRef.current || mapaRef.current) return;
    const mapa = L.map(containerRef.current, { zoomControl: true }).setView(MARINGA_CENTER, MARINGA_ZOOM_INICIAL);
    const layer = L.tileLayer(isDark ? TILE_DARK : TILE_LIGHT, {
      attribution: '&copy; OpenStreetMap &copy; CARTO',
      maxZoom: 19,
    }).addTo(mapa);
    tileLayerRef.current = layer;
    mapaRef.current = mapa;
    return () => {
      mapa.remove();
      mapaRef.current = null;
      tileLayerRef.current = null;
      hubMarkerRef.current = null;
      trilhaRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- troca de tema tratada no efeito dedicado abaixo
  }, []);

  // Alterna tiles Claro / Escuro dinamicamente ao clicar no toggle de tema
  useEffect(() => {
    const mapa = mapaRef.current;
    if (!mapa) return;
    if (tileLayerRef.current) {
      tileLayerRef.current.remove();
    }
    tileLayerRef.current = L.tileLayer(isDark ? TILE_DARK : TILE_LIGHT, {
      attribution: '&copy; OpenStreetMap &copy; CARTO',
      maxZoom: 19,
    }).addTo(mapa);
  }, [isDark]);

  // Pino de referência do futuro Eletroposto RodaVolt no centro de Maringá/PR
  useEffect(() => {
    const mapa = mapaRef.current;
    if (!mapa) return;
    if (mostrarHubEletroposto) {
      if (!hubMarkerRef.current) {
        hubMarkerRef.current = L.marker(MARINGA_CENTER, {
          icon: iconeHubEletroposto(),
          zIndexOffset: -100,
        })
          .bindTooltip('Hub RodaVolt · Maringá/PR (Eletroposto em construção)', { direction: 'top' })
          .addTo(mapa);
      }
    } else if (hubMarkerRef.current) {
      hubMarkerRef.current.remove();
      hubMarkerRef.current = null;
    }
  }, [mostrarHubEletroposto]);

  // Sincroniza marcadores dos veículos em tempo real
  useEffect(() => {
    const mapa = mapaRef.current;
    if (!mapa) return;
    const existentes = marcadoresRef.current;

    for (const [id, marker] of existentes) {
      if (!marcadores.some((m) => m.id === id)) {
        marker.remove();
        existentes.delete(id);
      }
    }

    for (const m of marcadores) {
      const selecionado = m.id === selecionadoId;
      let marker = existentes.get(m.id);
      if (!marker) {
        marker = L.marker([m.latitude, m.longitude], {
          icon: iconeVeiculo(m.estado, m.placaLabel, selecionado),
          zIndexOffset: selecionado ? 500 : 100,
        });
        marker.on('click', () => onSelecionar(m.id));
        marker.addTo(mapa);
        existentes.set(m.id, marker);
      } else {
        marker.setLatLng([m.latitude, m.longitude]);
        marker.setIcon(iconeVeiculo(m.estado, m.placaLabel, selecionado));
        marker.setZIndexOffset(selecionado ? 500 : 100);
      }
      if (m.motoristaNome) {
        marker.bindTooltip(`${m.placaLabel} · ${m.motoristaNome}`, { direction: 'top', offset: [0, -14] });
      }
    }

    if (marcadores.length > 0 && !ajustouBoundsRef.current) {
      const bounds = L.latLngBounds(marcadores.map((m) => [m.latitude, m.longitude] as [number, number]));
      mapa.fitBounds(bounds, { padding: [48, 48], maxZoom: 15 });
      ajustouBoundsRef.current = true;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- só recalcula bounds na primeira carga de veículos
  }, [marcadores]);

  // Atualiza destaque e centraliza suavemente no veículo selecionado
  useEffect(() => {
    const mapa = mapaRef.current;
    for (const [id, marker] of marcadoresRef.current) {
      const m = marcadores.find((mm) => mm.id === id);
      if (m) {
        const sel = id === selecionadoId;
        marker.setIcon(iconeVeiculo(m.estado, m.placaLabel, sel));
        marker.setZIndexOffset(sel ? 500 : 100);
        if (sel && mapa) {
          mapa.flyTo([m.latitude, m.longitude], Math.max(mapa.getZoom(), 14), { duration: 0.6 });
        }
      }
    }
  }, [selecionadoId, marcadores]);

  // Desenha trilha recente em ciano elétrico quando o staff carrega histórico de um veículo
  useEffect(() => {
    const mapa = mapaRef.current;
    if (!mapa) return;
    if (trilhaRef.current) {
      trilhaRef.current.remove();
      trilhaRef.current = null;
    }
    if (trilha.length >= 2) {
      const latlngs = trilha.map((p) => [p.latitude, p.longitude] as [number, number]);
      trilhaRef.current = L.polyline(latlngs, {
        color: '#00D4FF',
        weight: 3.5,
        opacity: 0.85,
        dashArray: '6, 6',
      }).addTo(mapa);
      mapa.fitBounds(trilhaRef.current.getBounds(), { padding: [44, 44], maxZoom: 15 });
    }
  }, [trilha]);

  return <div ref={containerRef} className="h-full w-full rounded-xl" />;
}

export default MapaFrota;
