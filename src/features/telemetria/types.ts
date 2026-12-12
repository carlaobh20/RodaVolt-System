export type OrigemTelemetria = 'PWA_GPS' | 'TELEMETRIA' | 'OBD' | 'OUTRA';

export type StatusConectorTelemetria = 'ativo' | 'pronto_para_conectar' | 'roadmap';

export type PontoTelemetriaNormalizado = {
  veiculoId: string;
  motoristaId?: string | null;
  contratoId?: string | null;
  latitude: number;
  longitude: number;
  accuracyM: number | null;
  velocidadeKmh?: number | null;
  bateriaSoCPct?: number | null;
  odometroKm?: number | null;
  origem: OrigemTelemetria;
  timestampMs: number;
};

export type ConectorTelemetria = {
  id: string;
  nome: string;
  origem: OrigemTelemetria;
  status: StatusConectorTelemetria;
  protocolo: string;
  descricao: string;
  dadosSuportados: string[];
  exemplosHardware: string;
};

export const CONECTORES_TELEMETRIA: ConectorTelemetria[] = [
  {
    id: 'rodavolt-app-gps',
    nome: 'App Motorista RodaVolt (GPS)',
    origem: 'PWA_GPS',
    status: 'ativo',
    protocolo: 'Geolocation API + Supabase Realtime',
    descricao:
      'Captura contínua no celular do motorista após consentimento explícito no app, gravando diretamente em motorista_localizacoes com atualização ao vivo no mapa.',
    dadosSuportados: ['Latitude/Longitude', 'Precisão (m)', 'Presença ao vivo', 'Trilha recente'],
    exemplosHardware: 'Smartphone Android / iOS (PWA instalado)',
  },
  {
    id: 'rastreador-4g-webhook',
    nome: 'Rastreador Veicular 4G (Webhook)',
    origem: 'TELEMETRIA',
    status: 'pronto_para_conectar',
    protocolo: 'HTTP Webhook JSON / Traccar / TCP Gateway',
    descricao:
      'Entrada padronizada para rastreadores físicos instalados no carro (com bloqueio remoto e ignição), gravando com origem = TELEMETRIA na mesma camada do mapa.',
    dadosSuportados: ['GPS 24h independente do celular', 'Ignição ON/OFF', 'Velocidade', 'Cerca elétrica'],
    exemplosHardware: 'Suntech ST310U / Queclink / Teltonika FMB / Traccar',
  },
  {
    id: 'obd2-ev-can',
    nome: 'Telemetria EV (OBD-II / CAN-Bus)',
    origem: 'OBD',
    status: 'pronto_para_conectar',
    protocolo: 'CAN-Bus EV + Edge Ingestion',
    descricao:
      'Leitura direta da bateria de alta tensão e hodômetro real do veículo elétrico, pronta para alimentar alertas de recarga, saúde da bateria (SoH) e revisão por km.',
    dadosSuportados: ['Nível de bateria (SoC %)', 'Saúde da bateria (SoH)', 'Hodômetro real', 'Alertas de falha'],
    exemplosHardware: 'Teltonika FMC003 EV / Dongle OBD-II 4G',
  },
  {
    id: 'plataformas-montadoras',
    nome: 'APIs de Montadoras & Frotistas',
    origem: 'OUTRA',
    status: 'roadmap',
    protocolo: 'REST API / OAuth2',
    descricao:
      'Conector preparado para telemetria nativa de montadoras (Leapmotor / GAC / Stellantis) e integradores corporativos conforme a frota escalar.',
    dadosSuportados: ['Telemetria OEM nativa', 'Status de recarga', 'Multas & manutenção integrada'],
    exemplosHardware: 'Leapmotor Connected / GAC / Ituran / Cobli / Sascar',
  },
];

/** Normaliza payload externo (Webhook/OBD/Tracker) para o formato interno da tabela `motorista_localizacoes`. */
export function normalizarPayloadTelemetria(raw: {
  veiculo_id: string;
  contrato_id?: string | null;
  lat: number;
  lng: number;
  accuracy_m?: number | null;
  speed_kmh?: number | null;
  battery_soc?: number | null;
  odometer_km?: number | null;
  source?: OrigemTelemetria;
  timestamp?: string | number;
}): PontoTelemetriaNormalizado | null {
  if (!raw.veiculo_id || !Number.isFinite(raw.lat) || !Number.isFinite(raw.lng)) return null;
  if (raw.lat < -90 || raw.lat > 90 || raw.lng < -180 || raw.lng > 180) return null;
  const ts = typeof raw.timestamp === 'number' ? raw.timestamp : raw.timestamp ? Date.parse(raw.timestamp) : Date.now();
  if (!Number.isFinite(ts)) return null;

  return {
    veiculoId: raw.veiculo_id,
    contratoId: raw.contrato_id ?? null,
    latitude: raw.lat,
    longitude: raw.lng,
    accuracyM: raw.accuracy_m != null && Number.isFinite(raw.accuracy_m) ? raw.accuracy_m : null,
    velocidadeKmh: raw.speed_kmh != null && Number.isFinite(raw.speed_kmh) ? raw.speed_kmh : null,
    bateriaSoCPct: raw.battery_soc != null && Number.isFinite(raw.battery_soc) ? raw.battery_soc : null,
    odometroKm: raw.odometer_km != null && Number.isFinite(raw.odometer_km) ? raw.odometer_km : null,
    origem: raw.source ?? 'TELEMETRIA',
    timestampMs: ts,
  };
}
