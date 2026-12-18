import { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ClipboardPaste,
  Gauge,
  Settings2,
  Smartphone,
  Sparkles,
  XCircle,
  AlertTriangle,
  Zap,
} from 'lucide-react';
import { Secao, Pill } from '../ui';
import {
  avaliarCorrida,
  formatBRL,
  formatHoras,
  horasParaValor,
  type ClassificacaoCorrida,
  type ConfigCopiloto,
  type MetaHojeCockpit,
} from '../../lib/metas';
import type { CorridaRow } from '../../api/corridasPessoais';

// COPILOTO DO MOTORISTA — Semáforo instantâneo de corrida por R$/km e R$/h.
// avaliarCorrida() roda no cliente (zero latência) enquanto o motorista digita ou cola a oferta.
// Limiar mínimo de R$/km fica visível em 1 toque no topo; veredito deixa explícito se vale aceitar ou recusar.

const TOM_CLASSIFICACAO: Record<ClassificacaoCorrida, 'verde' | 'ambar' | 'vermelho'> = {
  BOM: 'verde',
  ATENCAO: 'ambar',
  RUIM: 'vermelho',
};
const EMOJI_CLASSIFICACAO: Record<ClassificacaoCorrida, string> = { BOM: '🟢', ATENCAO: '🟡', RUIM: '🔴' };

const VEREDITO_CORRIDA: Record<
  ClassificacaoCorrida,
  { titulo: string; subtitulo: string; cardClass: string; badgeClass: string }
> = {
  BOM: {
    titulo: 'COMPENSA — VALE ACEITAR',
    subtitulo: 'Acima do seu mínimo configurado.',
    cardClass: 'border-emerald-400/70 bg-emerald-50/85 dark:border-emerald-400/40 dark:bg-emerald-500/15',
    badgeClass: 'bg-emerald-600 text-white',
  },
  ATENCAO: {
    titulo: 'NO LIMITE — AVALIE A CORRIDA',
    subtitulo: 'Perto do seu piso — observe trânsito e destino.',
    cardClass: 'border-amber-400/70 bg-amber-50/85 dark:border-amber-400/40 dark:bg-amber-500/15',
    badgeClass: 'bg-amber-500 text-[#07152B]',
  },
  RUIM: {
    titulo: 'NÃO COMPENSA — MELHOR RECUSAR',
    subtitulo: 'Abaixo do valor mínimo que você aceita rodar.',
    cardClass: 'border-red-400/70 bg-red-50/85 dark:border-red-400/40 dark:bg-red-500/15',
    badgeClass: 'bg-red-600 text-white',
  },
};

const APPS_RAPIDOS = ['Uber', '99', 'inDrive', 'Particular'] as const;

const MINIMOS_RPKM_RAPIDOS = [1.5, 1.8, 2.0, 2.2, 2.5] as const;

const EXEMPLOS_OFERTA = [
  { id: 'boa', label: 'Boa · R$ 26 / 10km', valor: '26', km: '10', min: '18', app: 'Uber' },
  { id: 'limite', label: 'Limite · R$ 16 / 9km', valor: '16', km: '9', min: '28', app: '99' },
  { id: 'ruim', label: 'Fraca · R$ 11 / 10km', valor: '11', km: '10', min: '26', app: 'Uber' },
] as const;

// Custo energético de referência quando o motorista ainda não registrou recargas nem há ficha no veículo
// (Leapmotor B03X est. 15,5 kWh/100km × recarga mista R$ 1,30/kWh).
const ENERGIA_REFERENCIA_POR_KM = 0.2015;
const CONSUMO_REFERENCIA_KWH_100KM = 15.5;

type PresetCopiloto = {
  id: string;
  nome: string;
  subtitulo: string;
  limiar_rpkm_bom: number;
  limiar_rpkm_ruim: number;
  limiar_rph_bom: number;
  limiar_rph_ruim: number;
};

const PRESETS_SUGESTAO_INICIAL: PresetCopiloto[] = [
  {
    id: 'comfort',
    nome: 'Seletivo / Comfort',
    subtitulo: '≥ R$ 2,20/km · ≥ R$ 48/h',
    limiar_rpkm_bom: 2.2,
    limiar_rpkm_ruim: 1.5,
    limiar_rph_bom: 48,
    limiar_rph_ruim: 32,
  },
  {
    id: 'equilibrado',
    nome: 'Equilibrado',
    subtitulo: '≥ R$ 1,80/km · ≥ R$ 40/h',
    limiar_rpkm_bom: 1.8,
    limiar_rpkm_ruim: 1.25,
    limiar_rph_bom: 40,
    limiar_rph_ruim: 28,
  },
  {
    id: 'giro',
    nome: 'Giro Rápido',
    subtitulo: '≥ R$ 1,50/km · ≥ R$ 35/h',
    limiar_rpkm_bom: 1.5,
    limiar_rpkm_ruim: 1.1,
    limiar_rph_bom: 35,
    limiar_rph_ruim: 25,
  },
];

/** Extrai valor (R$), distância (km) e tempo (min) de um texto colado de chamada Uber/99/inDrive. */
function extrairOfertaDeTexto(texto: string): { valor?: string; km?: string; min?: string; app?: string } | null {
  const limpo = texto.trim();
  if (!limpo) return null;

  const valorMatch = limpo.match(/R\$\s*(\d+(?:[.,]\d{1,2})?)/i);
  const kmMatches = [...limpo.matchAll(/(\d+(?:[.,]\d{1,2})?)\s*km/gi)];
  const minMatches = [...limpo.matchAll(/(\d+)\s*(?:min|minutos|m\b)/gi)];

  const valorNum = valorMatch ? Number(valorMatch[1].replace(',', '.')) : null;
  // Se houver duas distâncias (ex: "2,1 km até embarque + 8,4 km viagem"), soma ambas para R$/km real!
  const kmTotal =
    kmMatches.length > 0
      ? Math.round(kmMatches.reduce((s, m) => s + Number(m[1].replace(',', '.')), 0) * 10) / 10
      : null;
  const minTotal =
    minMatches.length > 0
      ? minMatches.reduce((s, m) => s + Number(m[1]), 0)
      : null;

  let app: string | undefined;
  if (/uber/i.test(limpo)) app = 'Uber';
  else if (/\b99\b/i.test(limpo)) app = '99';
  else if (/indrive/i.test(limpo)) app = 'inDrive';

  if (valorNum == null && kmTotal == null && minTotal == null) return null;
  return {
    valor: valorNum != null ? String(valorNum).replace('.', ',') : undefined,
    km: kmTotal != null ? String(kmTotal).replace('.', ',') : undefined,
    min: minTotal != null ? String(minTotal) : undefined,
    app,
  };
}

export function CopilotoCard({
  corridasHoje,
  qtdCorridasHoje,
  somaValorCorridasHoje,
  divergenciaCorridasValor,
  divergenciaCorridasQtd,
  configCopiloto,
  copilotoConfigurado,
  copilotoAtivo,
  hojeCockpit,
  mediaHistoricaRph,
  custoPorKmRegistrado = null,
  rsPorKwhRegistrado = null,
  consumoFichaKwh100km = null,
  onRegistrar,
  salvando,
  onSalvarConfig,
  salvandoConfig,
}: {
  corridasHoje: CorridaRow[];
  qtdCorridasHoje: number;
  somaValorCorridasHoje: number;
  divergenciaCorridasValor: { registradoNoDia: number; somaDasCorridas: number; diferenca: number } | null;
  divergenciaCorridasQtd: { registradoNoDia: number; qtdCorridasIndividuais: number } | null;
  configCopiloto: ConfigCopiloto;
  copilotoConfigurado: boolean;
  copilotoAtivo: boolean;
  hojeCockpit: MetaHojeCockpit;
  mediaHistoricaRph: number | null;
  custoPorKmRegistrado?: number | null;
  rsPorKwhRegistrado?: number | null;
  consumoFichaKwh100km?: number | null;
  onRegistrar: (c: { valor: number; km_estimado: number | null; duracao_estimada_min: number | null; app: string | null; classificacao: ClassificacaoCorrida | null }) => void;
  salvando: boolean;
  onSalvarConfig: (patch: {
    limiar_rpkm_bom: number | null;
    limiar_rpkm_ruim: number | null;
    limiar_rph_bom: number | null;
    limiar_rph_ruim: number | null;
    peso_rpkm: number;
    peso_rph: number;
    ativo: boolean;
  }) => void;
  salvandoConfig: boolean;
}) {
  const [f, setF] = useState({ valor: '', km: '', min: '', app: '' });
  const [mostrarConfig, setMostrarConfig] = useState(false);
  const [mostrarColar, setMostrarColar] = useState(false);
  const [textoColado, setTextoColado] = useState('');
  const [erroColar, setErroColar] = useState<string | null>(null);
  const [minimoCustom, setMinimoCustom] = useState(
    configCopiloto.limiarRpkmBom != null ? String(configCopiloto.limiarRpkmBom).replace('.', ',') : '',
  );
  const [ultimoImpacto, setUltimoImpacto] = useState<{ valor: number; restanteEstimado: number | null; horasEstimadas: number | null } | null>(null);
  const [cf, setCf] = useState({
    limiarRpkmBom: configCopiloto.limiarRpkmBom != null ? String(configCopiloto.limiarRpkmBom) : '',
    limiarRpkmRuim: configCopiloto.limiarRpkmRuim != null ? String(configCopiloto.limiarRpkmRuim) : '',
    limiarRphBom: configCopiloto.limiarRphBom != null ? String(configCopiloto.limiarRphBom) : '',
    limiarRphRuim: configCopiloto.limiarRphRuim != null ? String(configCopiloto.limiarRphRuim) : '',
    pesoRpkm: String(configCopiloto.pesoRpkm),
    pesoRph: String(configCopiloto.pesoRph),
  });

  useEffect(() => {
    setMinimoCustom(configCopiloto.limiarRpkmBom != null ? String(configCopiloto.limiarRpkmBom).replace('.', ',') : '');
    setCf({
      limiarRpkmBom: configCopiloto.limiarRpkmBom != null ? String(configCopiloto.limiarRpkmBom) : '',
      limiarRpkmRuim: configCopiloto.limiarRpkmRuim != null ? String(configCopiloto.limiarRpkmRuim) : '',
      limiarRphBom: configCopiloto.limiarRphBom != null ? String(configCopiloto.limiarRphBom) : '',
      limiarRphRuim: configCopiloto.limiarRphRuim != null ? String(configCopiloto.limiarRphRuim) : '',
      pesoRpkm: String(configCopiloto.pesoRpkm),
      pesoRph: String(configCopiloto.pesoRph),
    });
  }, [
    configCopiloto.limiarRpkmBom,
    configCopiloto.limiarRpkmRuim,
    configCopiloto.limiarRphBom,
    configCopiloto.limiarRphRuim,
    configCopiloto.pesoRpkm,
    configCopiloto.pesoRph,
  ]);

  const num = (s: string) => {
    const n = Number(s.replace(',', '.'));
    return Number.isFinite(n) && s.trim() !== '' ? n : null;
  };
  const valor = num(f.valor);
  const kmNum = num(f.km);
  const minNum = num(f.min);

  // Avaliação instantânea ao digitar (zero cliques extras na rua)
  const avaliacao = useMemo(() => {
    if (valor == null || valor <= 0) return null;
    if (kmNum == null && minNum == null) return null;
    return avaliarCorrida({ valor, kmEstimado: kmNum, duracaoEstimadaMin: minNum }, configCopiloto);
  }, [valor, kmNum, minNum, configCopiloto]);

  // Hierarquia transparente do custo/km de energia
  const energiaBase = useMemo(() => {
    if (custoPorKmRegistrado != null && custoPorKmRegistrado > 0) {
      return {
        porKm: custoPorKmRegistrado,
        origem: `sua média registrada 30d (${formatBRL(custoPorKmRegistrado)}/km)`,
      };
    }
    if (rsPorKwhRegistrado != null && rsPorKwhRegistrado > 0) {
      const kwh100 = consumoFichaKwh100km != null && consumoFichaKwh100km > 0 ? consumoFichaKwh100km : CONSUMO_REFERENCIA_KWH_100KM;
      const porKm = (kwh100 / 100) * rsPorKwhRegistrado;
      return {
        porKm,
        origem: `seu R$/kWh registrado (${formatBRL(rsPorKwhRegistrado)}/kWh × ${String(kwh100).replace('.', ',')} kWh/100km)`,
      };
    }
    return {
      porKm: ENERGIA_REFERENCIA_POR_KM,
      origem: 'referência inicial (15,5 kWh/100km · R$ 1,30/kWh — registre recargas para usar seu custo real)',
    };
  }, [custoPorKmRegistrado, rsPorKwhRegistrado, consumoFichaKwh100km]);

  const energiaEstimada = kmNum != null && kmNum > 0 ? kmNum * energiaBase.porKm : null;
  const liquidoEstimado = valor != null && energiaEstimada != null ? Math.max(0, valor - energiaEstimada) : null;
  const diffRpkm =
    avaliacao?.rpKm != null && configCopiloto.limiarRpkmBom != null
      ? Math.round((avaliacao.rpKm - configCopiloto.limiarRpkmBom) * 100) / 100
      : null;

  /** Define rapidamente o mínimo de R$/km aceito pelo motorista em 1 toque */
  const definirMinimoRpkm = (minimo: number) => {
    if (!Number.isFinite(minimo) || minimo <= 0) return;
    const bom = Math.round(minimo * 100) / 100;
    const ruim = Math.round(bom * 0.78 * 100) / 100;
    const rphBom = configCopiloto.limiarRphBom ?? Math.round(bom * 20);
    const rphRuim = configCopiloto.limiarRphRuim ?? Math.round(rphBom * 0.72);
    setMinimoCustom(String(bom).replace('.', ','));
    onSalvarConfig({
      limiar_rpkm_bom: bom,
      limiar_rpkm_ruim: ruim,
      limiar_rph_bom: rphBom,
      limiar_rph_ruim: rphRuim,
      peso_rpkm: 2,
      peso_rph: 1,
      ativo: true,
    });
  };

  const aplicarPreset = (p: PresetCopiloto) => {
    setCf({
      limiarRpkmBom: String(p.limiar_rpkm_bom),
      limiarRpkmRuim: String(p.limiar_rpkm_ruim),
      limiarRphBom: String(p.limiar_rph_bom),
      limiarRphRuim: String(p.limiar_rph_ruim),
      pesoRpkm: '1',
      pesoRph: '1',
    });
    onSalvarConfig({
      limiar_rpkm_bom: p.limiar_rpkm_bom,
      limiar_rpkm_ruim: p.limiar_rpkm_ruim,
      limiar_rph_bom: p.limiar_rph_bom,
      limiar_rph_ruim: p.limiar_rph_ruim,
      peso_rpkm: 1,
      peso_rph: 1,
      ativo: true,
    });
  };

  const aplicarTextoColado = (raw: string) => {
    setTextoColado(raw);
    setErroColar(null);
    const parsed = extrairOfertaDeTexto(raw);
    if (!parsed) {
      if (raw.trim().length > 4) {
        setErroColar('Não encontrei R$, km ou min nesse texto. Ex: "Uber R$ 24,50 11,2 km 20 min"');
      }
      return;
    }
    setF((prev) => ({
      valor: parsed.valor ?? prev.valor,
      km: parsed.km ?? prev.km,
      min: parsed.min ?? prev.min,
      app: parsed.app ?? prev.app,
    }));
  };

  const registrar = () => {
    if (valor == null || valor <= 0) return;
    onRegistrar({
      valor,
      km_estimado: kmNum,
      duracao_estimada_min: minNum,
      app: f.app.trim() || null,
      classificacao: avaliacao?.configurado ? avaliacao.classificacao : null,
    });
    const restanteAntes = hojeCockpit.faltanteHoje;
    const restanteEstimado = restanteAntes != null ? Math.max(0, restanteAntes - valor) : null;
    setUltimoImpacto({
      valor,
      restanteEstimado,
      horasEstimadas: restanteEstimado != null && restanteEstimado > 0 ? horasParaValor(restanteEstimado, mediaHistoricaRph) : null,
    });
    setF({ valor: '', km: '', min: '', app: f.app });
  };

  const salvarConfig = () => {
    onSalvarConfig({
      limiar_rpkm_bom: num(cf.limiarRpkmBom),
      limiar_rpkm_ruim: num(cf.limiarRpkmRuim),
      limiar_rph_bom: num(cf.limiarRphBom),
      limiar_rph_ruim: num(cf.limiarRphRuim),
      peso_rpkm: num(cf.pesoRpkm) != null && (num(cf.pesoRpkm) as number) > 0 ? (num(cf.pesoRpkm) as number) : 1,
      peso_rph: num(cf.pesoRph) != null && (num(cf.pesoRph) as number) > 0 ? (num(cf.pesoRph) as number) : 1,
      ativo: copilotoAtivo || true,
    });
  };

  return (
    <Secao
      titulo="Semáforo de corrida · Copiloto"
      acao={
        <Pill tom="azul">
          {configCopiloto.limiarRpkmBom != null
            ? `≥ ${formatBRL(configCopiloto.limiarRpkmBom)}/km`
            : 'Ao vivo'}
        </Pill>
      }
    >
      {/* BARRA RÁPIDA DE MÍNIMO R$/KM (SEMPRE VISÍVEL EM 1 TOQUE — PADRÃO CLARO/ESCURO) */}
      <div className="rounded-2xl border border-[#C5DFFF] bg-gradient-to-br from-white via-[#F4F9FF] to-[#E4F1FF] p-3 text-[#0F1D33] dark:border-sky-400/30 dark:from-[#061328] dark:via-[#0B2246] dark:to-[#12468E] dark:text-white">
        <div className="flex items-center justify-between gap-2">
          <p className="text-[11px] font-bold uppercase tracking-wide text-[#4A6282] dark:text-cyan-200">
            Aceito corrida a partir de:
          </p>
          <span className="rounded-full bg-[#EAF3FF] px-2.5 py-0.5 text-xs font-black tabular-nums text-brand-700 dark:bg-[#00D4FF]/20 dark:text-[#00E5FF]">
            {configCopiloto.limiarRpkmBom != null
              ? `${formatBRL(configCopiloto.limiarRpkmBom)}/km`
              : 'Defina abaixo'}
          </span>
        </div>

        <div className="mt-2 flex flex-wrap gap-1.5">
          {MINIMOS_RPKM_RAPIDOS.map((v) => {
            const ativo =
              configCopiloto.limiarRpkmBom != null &&
              Math.abs(configCopiloto.limiarRpkmBom - v) < 0.01;
            return (
              <button
                key={v}
                type="button"
                disabled={salvandoConfig}
                aria-pressed={ativo}
                onClick={() => definirMinimoRpkm(v)}
                className={`rounded-full px-2.5 py-1 text-[11px] font-extrabold tabular-nums transition-colors ${
                  ativo
                    ? 'bg-brand-600 text-white shadow-xs dark:bg-[#00D4FF] dark:text-[#041226]'
                    : 'border border-[#CFE3FF] bg-white/90 text-[#1E3354] hover:border-brand-400 dark:border-white/20 dark:bg-white/10 dark:text-sky-100 dark:hover:bg-white/20'
                }`}
              >
                R$ {v.toFixed(2).replace('.', ',')}
              </button>
            );
          })}
        </div>

        <div className="mt-2 flex items-center gap-1.5">
          <input
            className="h-8 w-28 rounded-lg border border-[#CFE3FF] bg-white px-2.5 text-xs font-bold text-[#0F1D33] placeholder:text-[#7A92B0] focus:border-brand-600 focus:outline-none dark:border-white/20 dark:bg-[#040C1C]/70 dark:text-white dark:placeholder:text-sky-200/50 dark:focus:border-[#00D4FF]"
            placeholder="Outro R$/km"
            inputMode="decimal"
            aria-label="Valor mínimo personalizado em reais por quilômetro"
            value={minimoCustom}
            onChange={(e) => setMinimoCustom(e.target.value)}
          />
          <button
            type="button"
            disabled={salvandoConfig}
            onClick={() => {
              const v = num(minimoCustom);
              if (v != null && v > 0) definirMinimoRpkm(v);
            }}
            className="h-8 rounded-lg bg-brand-600 px-3 text-[11px] font-extrabold text-white hover:bg-brand-700 disabled:opacity-50 dark:bg-[#00D4FF] dark:text-[#041226]"
          >
            Definir
          </button>
          <span className="ml-auto text-[10px] font-semibold text-[#5B7290] dark:text-sky-200/75">
            {configCopiloto.limiarRphBom != null ? `e ≥ R$ ${configCopiloto.limiarRphBom}/h` : ''}
          </span>
        </div>
      </div>

      {/* Módulo D — impacto matemático da última corrida registrada sobre a meta de hoje */}
      {ultimoImpacto && (
        <div className="mt-2.5 space-y-0.5 rounded-xl border border-brand-200 bg-brand-50/70 p-3 dark:border-sky-400/25 dark:bg-sky-500/10">
          <p className="text-[12px] font-medium text-neutral-800 dark:text-white">
            Esta corrida adicionou {formatBRL(ultimoImpacto.valor)} ao seu realizado registrado.
          </p>
          {ultimoImpacto.restanteEstimado != null && (
            <p className="text-[11px] text-neutral-600 dark:text-sky-100/80">
              {ultimoImpacto.restanteEstimado > 0
                ? `Após este registro, faltam ${formatBRL(ultimoImpacto.restanteEstimado)}.`
                : 'Após este registro, a meta de hoje está coberta pelo realizado registrado.'}
            </p>
          )}
          {ultimoImpacto.horasEstimadas != null && (
            <p className="text-[11px] text-neutral-500 dark:text-sky-200/75">
              Com sua média registrada de R$/h, isso representa aproximadamente {formatHoras(ultimoImpacto.horasEstimadas)}.
            </p>
          )}
        </div>
      )}

      {/* Presets 1-toque quando ainda não configurou limiares */}
      {!copilotoConfigurado && (
        <div className="mt-2.5 rounded-xl border border-brand-200 bg-brand-50/60 p-3 dark:border-sky-400/25 dark:bg-sky-500/10">
          <p className="flex items-center gap-1 text-[11px] font-semibold text-brand-800 dark:text-cyan-200">
            <Sparkles className="h-3.5 w-3.5 text-brand-600 dark:text-[#00D4FF]" aria-hidden />
            Ative o semáforo em 1 toque (ou escolha um valor acima):
          </p>
          <div className="mt-2 grid grid-cols-1 gap-1.5 sm:grid-cols-3">
            {PRESETS_SUGESTAO_INICIAL.map((p) => (
              <button
                key={p.id}
                type="button"
                disabled={salvandoConfig}
                onClick={() => aplicarPreset(p)}
                className="rounded-xl border border-brand-200 bg-white px-2.5 py-2 text-left transition-colors hover:border-brand-500 hover:bg-brand-50 disabled:opacity-50 dark:border-sky-400/25 dark:bg-[#081730]"
              >
                <p className="text-[12px] font-semibold text-neutral-900 dark:text-white">{p.nome}</p>
                <p className="text-[10px] text-neutral-500 dark:text-sky-200/75">{p.subtitulo}</p>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Inputs de entrada rápida */}
      <div className="mt-3 grid grid-cols-3 gap-2">
        <input
          className="h-11 rounded-xl border border-neutral-200 bg-white px-3 text-sm font-semibold focus:border-brand-600 focus:outline-none dark:border-sky-400/25 dark:bg-[#07152B] dark:text-white"
          placeholder="Valor (R$)"
          inputMode="decimal"
          value={f.valor}
          onChange={(e) => setF((v) => ({ ...v, valor: e.target.value }))}
        />
        <input
          className="h-11 rounded-xl border border-neutral-200 bg-white px-3 text-sm font-semibold focus:border-brand-600 focus:outline-none dark:border-sky-400/25 dark:bg-[#07152B] dark:text-white"
          placeholder="Km"
          inputMode="decimal"
          value={f.km}
          onChange={(e) => setF((v) => ({ ...v, km: e.target.value }))}
        />
        <input
          className="h-11 rounded-xl border border-neutral-200 bg-white px-3 text-sm font-semibold focus:border-brand-600 focus:outline-none dark:border-sky-400/25 dark:bg-[#07152B] dark:text-white"
          placeholder="Min"
          inputMode="numeric"
          value={f.min}
          onChange={(e) => setF((v) => ({ ...v, min: e.target.value }))}
        />
      </div>

      {/* Chips rápidos de app + botão colar oferta */}
      <div className="mt-2 flex flex-wrap items-center gap-1.5">
        {APPS_RAPIDOS.map((appNome) => {
          const ativo = f.app.toLowerCase() === appNome.toLowerCase();
          return (
            <button
              key={appNome}
              type="button"
              aria-pressed={ativo}
              onClick={() => setF((v) => ({ ...v, app: ativo ? '' : appNome }))}
              className={`rounded-full border px-3 py-1 text-[12px] font-medium transition-colors ${
                ativo
                  ? 'border-brand-600 bg-brand-600 text-white'
                  : 'border-neutral-200 bg-white text-neutral-600 hover:border-brand-300 dark:border-sky-400/25 dark:bg-[#081730] dark:text-sky-200'
              }`}
            >
              {appNome}
            </button>
          );
        })}
        <button
          type="button"
          onClick={() => setMostrarColar((v) => !v)}
          className="ml-auto inline-flex items-center gap-1 rounded-full border border-[#CFE3FF] bg-[#EAF3FF] px-2.5 py-1 text-[11px] font-bold text-brand-700 dark:border-sky-400/30 dark:bg-sky-500/15 dark:text-cyan-200"
        >
          <ClipboardPaste className="h-3 w-3" aria-hidden />
          Colar oferta
        </button>
      </div>

      {/* Campo de colar texto (motor regex de leitura de oferta) */}
      {mostrarColar && (
        <div className="mt-2 rounded-xl border border-[#CFE3FF] bg-[#F5F9FF] p-2.5 dark:border-sky-400/25 dark:bg-[#07152B]">
          <input
            className="h-9 w-full rounded-lg border border-neutral-200 bg-white px-2.5 text-xs focus:border-brand-600 focus:outline-none dark:border-sky-400/25 dark:bg-[#0B1C38] dark:text-white"
            placeholder='Cole ex: "UberX R$ 24,50 · 2,1 km + 8,4 km · 21 min"'
            value={textoColado}
            onChange={(e) => aplicarTextoColado(e.target.value)}
          />
          {erroColar && <p className="mt-1 text-[10px] text-amber-600 dark:text-amber-300">{erroColar}</p>}
        </div>
      )}

      {/* Simulação rápida em 1 toque para testar o semáforo */}
      <div className="mt-2.5">
        <p className="text-[10px] font-bold uppercase tracking-wide text-[#5B7290] dark:text-sky-200/70">
          Testar chamada agora (1 toque):
        </p>
        <div className="mt-1 flex flex-wrap gap-1.5">
          {EXEMPLOS_OFERTA.map((ex) => (
            <button
              key={ex.id}
              type="button"
              onClick={() => setF({ valor: ex.valor, km: ex.km, min: ex.min, app: ex.app })}
              className="rounded-lg border border-[#DFECFF] bg-[#F5F9FF] px-2 py-1 text-[11px] font-semibold text-[#23395B] transition-colors hover:border-brand-400 dark:border-sky-400/20 dark:bg-[#081730] dark:text-sky-100"
            >
              {ex.label}
            </button>
          ))}
        </div>
      </div>

      {/* Resultado ao vivo (semáforo instantâneo com veredito claro ACEITAR / RECUSAR) */}
      {avaliacao && (
        <div
          className={`mt-3 space-y-2.5 rounded-2xl border p-3.5 ${
            avaliacao.configurado
              ? VEREDITO_CORRIDA[avaliacao.classificacao].cardClass
              : 'border-brand-200 bg-brand-50/40 dark:border-sky-400/30 dark:bg-sky-500/10'
          }`}
        >
          {/* Faixa principal de veredito */}
          {avaliacao.configurado ? (
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-start gap-2">
                {avaliacao.classificacao === 'BOM' ? (
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-300" aria-hidden />
                ) : avaliacao.classificacao === 'RUIM' ? (
                  <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-600 dark:text-red-300" aria-hidden />
                ) : (
                  <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600 dark:text-amber-300" aria-hidden />
                )}
                <div>
                  <span
                    className={`inline-block rounded-lg px-2 py-0.5 text-[11px] font-black tracking-wide ${VEREDITO_CORRIDA[avaliacao.classificacao].badgeClass}`}
                  >
                    {VEREDITO_CORRIDA[avaliacao.classificacao].titulo}
                  </span>
                  <p className="mt-1 text-[11px] font-medium text-[#23395B] dark:text-sky-100">
                    {diffRpkm != null
                      ? diffRpkm >= 0
                        ? `+${formatBRL(diffRpkm)}/km acima do seu mínimo (${formatBRL(configCopiloto.limiarRpkmBom!)}/km)`
                        : `${formatBRL(diffRpkm)}/km abaixo do seu mínimo (${formatBRL(configCopiloto.limiarRpkmBom!)}/km)`
                      : VEREDITO_CORRIDA[avaliacao.classificacao].subtitulo}
                  </p>
                </div>
              </div>
              <Pill tom={TOM_CLASSIFICACAO[avaliacao.classificacao]}>
                {EMOJI_CLASSIFICACAO[avaliacao.classificacao]}
              </Pill>
            </div>
          ) : (
            <div className="flex items-center justify-between gap-2">
              <Pill tom="azul">⚡ Leitura rápida</Pill>
              <span className="text-[11px] text-[#5B7290] dark:text-sky-200/80">
                Defina um mínimo acima para ver Aceitar/Recusar
              </span>
            </div>
          )}

          <div className="grid grid-cols-3 gap-2">
            <div className="rounded-xl bg-white/90 p-2 text-center shadow-xs dark:bg-[#07152B]">
              <p className="text-[9px] font-bold uppercase tracking-wide text-neutral-400 dark:text-sky-200/70">R$/km</p>
              <p className="mt-0.5 text-base font-black tabular-nums text-neutral-900 dark:text-white">
                {avaliacao.rpKm != null ? formatBRL(avaliacao.rpKm) : '—'}
              </p>
            </div>
            <div className="rounded-xl bg-white/90 p-2 text-center shadow-xs dark:bg-[#07152B]">
              <p className="text-[9px] font-bold uppercase tracking-wide text-neutral-400 dark:text-sky-200/70">R$/hora</p>
              <p className="mt-0.5 text-base font-black tabular-nums text-neutral-900 dark:text-white">
                {avaliacao.rpHora != null ? formatBRL(avaliacao.rpHora) : '—'}
              </p>
            </div>
            <div className="rounded-xl bg-white/90 p-2 text-center shadow-xs dark:bg-[#07152B]">
              <p className="text-[9px] font-bold uppercase tracking-wide text-neutral-400 dark:text-sky-200/70">Líq. (EV)</p>
              <p className="mt-0.5 text-base font-black tabular-nums text-emerald-700 dark:text-emerald-300">
                {liquidoEstimado != null ? formatBRL(liquidoEstimado) : '—'}
              </p>
            </div>
          </div>

          <div className="space-y-0.5 border-t border-black/5 pt-2 dark:border-white/10">
            {avaliacao.criterios.map((c) => (
              <p key={c.rotulo} className="text-[11px] text-neutral-600 dark:text-sky-100/80">
                <span className="font-semibold text-neutral-800 dark:text-white">{c.rotulo}:</span> {c.detalhe}
              </p>
            ))}
            {energiaEstimada != null && (
              <p className="text-[10px] text-neutral-500 dark:text-sky-200/70">
                Energia estimada: {formatBRL(energiaEstimada)} — base: {energiaBase.origem}.
              </p>
            )}
          </div>
        </div>
      )}

      {/* Botão explícito de registro */}
      <button
        type="button"
        disabled={salvando || valor == null || valor <= 0}
        className="mt-3 w-full rounded-xl bg-brand-600 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-700 disabled:opacity-50"
        onClick={registrar}
      >
        {salvando ? 'Registrando…' : 'Registrar esta corrida no histórico'}
      </button>

      {/* Aviso transparente sobre leitura automática sobre Uber/99 */}
      <div className="mt-3 flex items-start gap-2 rounded-xl border border-[#DFECFF] bg-[#F5F9FF] p-2.5 dark:border-sky-400/20 dark:bg-[#07152B]">
        <Smartphone className="mt-0.5 h-4 w-4 shrink-0 text-brand-600 dark:text-[#00D4FF]" aria-hidden />
        <p className="text-[11px] leading-snug text-[#4A6282] dark:text-sky-100/80">
          <strong className="text-[#0F1D33] dark:text-white">Leitura automática na tela do Uber/99:</strong> no navegador o celular bloqueia ler outros apps. Para ler a corrida automaticamente com semáforo flutuante, o mesmo Copiloto usa o <strong>App Android RodaVolt (APK nativo)</strong>.
        </p>
      </div>

      {/* Configurações avançadas do Copiloto */}
      <button
        type="button"
        className="mt-2.5 flex w-full items-center justify-between rounded-xl border border-neutral-200 px-3 py-2 text-[12px] font-medium text-neutral-600 hover:border-brand-300 dark:border-sky-400/20 dark:text-sky-200"
        onClick={() => setMostrarConfig((v) => !v)}
      >
        <span className="flex items-center gap-1.5">
          <Settings2 className="h-3.5 w-3.5 text-brand-600 dark:text-[#00D4FF]" aria-hidden />
          Ajustes avançados e presets (R$/km e R$/h)
        </span>
        {mostrarConfig ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
      </button>
      {mostrarConfig && (
        <div className="mt-2 space-y-2.5 rounded-xl border border-neutral-200 bg-neutral-50/70 p-3 dark:border-sky-400/20 dark:bg-[#07152B]">
          <div>
            <p className="text-[11px] font-semibold text-neutral-700 dark:text-sky-100">Perfis prontos:</p>
            <div className="mt-1.5 grid grid-cols-1 gap-1.5 sm:grid-cols-3">
              {PRESETS_SUGESTAO_INICIAL.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  disabled={salvandoConfig}
                  onClick={() => aplicarPreset(p)}
                  className="rounded-lg border border-neutral-200 bg-white px-2.5 py-1.5 text-left transition-colors hover:border-brand-500 hover:bg-brand-50 disabled:opacity-50 dark:border-sky-400/25 dark:bg-[#0B1C38]"
                >
                  <p className="text-[11px] font-semibold text-neutral-900 dark:text-white">{p.nome}</p>
                  <p className="text-[10px] text-neutral-500 dark:text-sky-200/75">{p.subtitulo}</p>
                </button>
              ))}
            </div>
          </div>

          <p className="text-[11px] text-neutral-500 dark:text-sky-200/75">
            Ou ajuste cada limiar manualmente (vazio = critério desligado):
          </p>
          <div className="grid grid-cols-2 gap-2">
            <input
              className="h-10 rounded-lg border border-neutral-200 bg-white px-2.5 text-[13px] dark:border-sky-400/25 dark:bg-[#0B1C38] dark:text-white"
              placeholder="R$/km bom (≥)"
              inputMode="decimal"
              value={cf.limiarRpkmBom}
              onChange={(e) => setCf((v) => ({ ...v, limiarRpkmBom: e.target.value }))}
            />
            <input
              className="h-10 rounded-lg border border-neutral-200 bg-white px-2.5 text-[13px] dark:border-sky-400/25 dark:bg-[#0B1C38] dark:text-white"
              placeholder="R$/km ruim (≤)"
              inputMode="decimal"
              value={cf.limiarRpkmRuim}
              onChange={(e) => setCf((v) => ({ ...v, limiarRpkmRuim: e.target.value }))}
            />
            <input
              className="h-10 rounded-lg border border-neutral-200 bg-white px-2.5 text-[13px] dark:border-sky-400/25 dark:bg-[#0B1C38] dark:text-white"
              placeholder="R$/h bom (≥)"
              inputMode="decimal"
              value={cf.limiarRphBom}
              onChange={(e) => setCf((v) => ({ ...v, limiarRphBom: e.target.value }))}
            />
            <input
              className="h-10 rounded-lg border border-neutral-200 bg-white px-2.5 text-[13px] dark:border-sky-400/25 dark:bg-[#0B1C38] dark:text-white"
              placeholder="R$/h ruim (≤)"
              inputMode="decimal"
              value={cf.limiarRphRuim}
              onChange={(e) => setCf((v) => ({ ...v, limiarRphRuim: e.target.value }))}
            />
            <input
              className="h-10 rounded-lg border border-neutral-200 bg-white px-2.5 text-[13px] dark:border-sky-400/25 dark:bg-[#0B1C38] dark:text-white"
              placeholder="Peso R$/km"
              inputMode="decimal"
              value={cf.pesoRpkm}
              onChange={(e) => setCf((v) => ({ ...v, pesoRpkm: e.target.value }))}
            />
            <input
              className="h-10 rounded-lg border border-neutral-200 bg-white px-2.5 text-[13px] dark:border-sky-400/25 dark:bg-[#0B1C38] dark:text-white"
              placeholder="Peso R$/h"
              inputMode="decimal"
              value={cf.pesoRph}
              onChange={(e) => setCf((v) => ({ ...v, pesoRph: e.target.value }))}
            />
          </div>
          <button
            type="button"
            disabled={salvandoConfig}
            className="w-full rounded-xl bg-brand-600 py-2 text-[13px] font-semibold text-white hover:bg-brand-700 disabled:opacity-50"
            onClick={salvarConfig}
          >
            Salvar configurações
          </button>
        </div>
      )}

      {qtdCorridasHoje > 0 && (
        <div className="mt-3 border-t border-neutral-100 pt-2 dark:border-white/10">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-neutral-400 dark:text-sky-200/70">Hoje</p>
          <p className="mt-1 text-[12px] text-neutral-600 dark:text-sky-100">
            {qtdCorridasHoje} corrida{qtdCorridasHoje > 1 ? 's' : ''} registrada{qtdCorridasHoje > 1 ? 's' : ''} · soma {formatBRL(somaValorCorridasHoje)}
          </p>
          {divergenciaCorridasValor && (
            <p className="mt-1 flex items-center gap-1 text-[11px] text-amber-600 dark:text-amber-300">
              <Gauge className="h-3.5 w-3.5 shrink-0" aria-hidden />
              DADOS DIFERENTES: ganho do dia registrado é {formatBRL(divergenciaCorridasValor.registradoNoDia)}, mas a soma das corridas é {formatBRL(divergenciaCorridasValor.somaDasCorridas)}.
            </p>
          )}
          {divergenciaCorridasQtd && (
            <p className="mt-1 flex items-center gap-1 text-[11px] text-amber-600 dark:text-amber-300">
              <Zap className="h-3.5 w-3.5 shrink-0" aria-hidden />
              DADOS DIFERENTES: contagem do dia diz {divergenciaCorridasQtd.registradoNoDia} corridas; você registrou {divergenciaCorridasQtd.qtdCorridasIndividuais} individualmente.
            </p>
          )}
          <div className="mt-1 space-y-0.5">
            {corridasHoje.slice(0, 5).map((c) => (
              <p key={c.id} className="text-[11px] text-neutral-500 dark:text-sky-200/75">
                {c.hora ? `${c.hora} · ` : ''}{c.app ?? 'App não informado'} · {formatBRL(c.valor)}
                {c.classificacao ? ` · ${EMOJI_CLASSIFICACAO[c.classificacao]}` : ''}
              </p>
            ))}
          </div>
        </div>
      )}
    </Secao>
  );
}
