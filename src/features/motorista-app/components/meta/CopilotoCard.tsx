import { useEffect, useMemo, useState } from 'react';
import { ChevronDown, ChevronUp, Gauge, Settings2, Sparkles, Zap } from 'lucide-react';
import { Secao, Pill } from '../ui';
import {
  avaliarCorrida,
  CLASSIFICACAO_CORRIDA_LABEL,
  formatBRL,
  formatHoras,
  horasParaValor,
  type ClassificacaoCorrida,
  type ConfigCopiloto,
  type MetaHojeCockpit,
} from '../../lib/metas';
import type { CorridaRow } from '../../api/corridasPessoais';

// COPILOTO DO MOTORISTA (Fase 16, Fases A/B/D/N) — avaliação instantânea de corrida individual.
// avaliarCorrida() roda no cliente (é pura, zero rede) em tempo real enquanto o motorista digita;
// SALVAR continua sendo uma ação separada e explícita — nada é gravado só por ter sido avaliado.
// "O sistema informa. O motorista decide." — nunca um botão "Aceitar"/"Recusar".

const TOM_CLASSIFICACAO: Record<ClassificacaoCorrida, 'verde' | 'ambar' | 'vermelho'> = {
  BOM: 'verde',
  ATENCAO: 'ambar',
  RUIM: 'vermelho',
};
const EMOJI_CLASSIFICACAO: Record<ClassificacaoCorrida, string> = { BOM: '🟢', ATENCAO: '🟡', RUIM: '🔴' };

const BORDA_SEMAFORO: Record<ClassificacaoCorrida, string> = {
  BOM: 'border-emerald-300 bg-emerald-50/70',
  ATENCAO: 'border-amber-300 bg-amber-50/70',
  RUIM: 'border-red-300 bg-red-50/70',
};

const APPS_RAPIDOS = ['Uber', '99', 'inDrive', 'Particular'] as const;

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

  // Hierarquia transparente do custo/km de energia:
  // 1) custo/km real dos últimos 30d (recargas ÷ km registrados),
  // 2) R$/kWh das recargas registradas × consumo do carro (ficha ou ref. 16,5 kWh/100km),
  // 3) referência explícita (16,5 kWh/100km × R$ 1,30/kWh) até o motorista registrar recargas.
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
      origem: 'referência inicial (16,5 kWh/100km · R$ 1,30/kWh — registre recargas para usar seu custo real)',
    };
  }, [custoPorKmRegistrado, rsPorKwhRegistrado, consumoFichaKwh100km]);

  const energiaEstimada = kmNum != null && kmNum > 0 ? kmNum * energiaBase.porKm : null;
  const liquidoEstimado = valor != null && energiaEstimada != null ? Math.max(0, valor - energiaEstimada) : null;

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
    <Secao titulo="Semáforo de corrida · Copiloto" acao={<Pill tom="azul">Ao vivo</Pill>}>
      <p className="text-[11px] text-neutral-500">
        Digite valor e km ou minutos para ver R$/km e R$/h na hora. O sistema informa — a decisão é sempre sua.
      </p>

      {/* Módulo D — impacto matemático da última corrida registrada sobre a meta de hoje */}
      {ultimoImpacto && (
        <div className="mt-2 space-y-0.5 rounded-xl border border-brand-200 bg-brand-50/70 p-3">
          <p className="text-[12px] font-medium text-neutral-800">
            Esta corrida adicionou {formatBRL(ultimoImpacto.valor)} ao seu realizado registrado.
          </p>
          {ultimoImpacto.restanteEstimado != null && (
            <p className="text-[11px] text-neutral-600">
              {ultimoImpacto.restanteEstimado > 0
                ? `Após este registro, faltam ${formatBRL(ultimoImpacto.restanteEstimado)}.`
                : 'Após este registro, a meta de hoje está coberta pelo realizado registrado.'}
            </p>
          )}
          {ultimoImpacto.horasEstimadas != null && (
            <p className="text-[11px] text-neutral-500">
              Com sua média registrada de R$/h, isso representa aproximadamente {formatHoras(ultimoImpacto.horasEstimadas)}.
            </p>
          )}
        </div>
      )}

      {/* Presets 1-toque quando ainda não configurou limiares */}
      {!copilotoConfigurado && (
        <div className="mt-2.5 rounded-xl border border-brand-200 bg-brand-50/60 p-3">
          <p className="flex items-center gap-1 text-[11px] font-semibold text-brand-800">
            <Sparkles className="h-3.5 w-3.5 text-brand-600" aria-hidden />
            Ative o semáforo em 1 toque (sugestão inicial — ajuste depois):
          </p>
          <div className="mt-2 grid grid-cols-1 gap-1.5 sm:grid-cols-3">
            {PRESETS_SUGESTAO_INICIAL.map((p) => (
              <button
                key={p.id}
                type="button"
                disabled={salvandoConfig}
                onClick={() => aplicarPreset(p)}
                className="rounded-xl border border-brand-200 bg-white px-2.5 py-2 text-left transition-colors hover:border-brand-500 hover:bg-brand-50 disabled:opacity-50"
              >
                <p className="text-[12px] font-semibold text-neutral-900">{p.nome}</p>
                <p className="text-[10px] text-neutral-500">{p.subtitulo}</p>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Inputs de entrada rápida */}
      <div className="mt-3 grid grid-cols-3 gap-2">
        <input
          className="h-11 rounded-xl border border-neutral-200 bg-white px-3 text-sm font-medium focus:border-brand-600 focus:outline-none"
          placeholder="Valor (R$)"
          inputMode="decimal"
          value={f.valor}
          onChange={(e) => setF((v) => ({ ...v, valor: e.target.value }))}
        />
        <input
          className="h-11 rounded-xl border border-neutral-200 bg-white px-3 text-sm font-medium focus:border-brand-600 focus:outline-none"
          placeholder="Km"
          inputMode="decimal"
          value={f.km}
          onChange={(e) => setF((v) => ({ ...v, km: e.target.value }))}
        />
        <input
          className="h-11 rounded-xl border border-neutral-200 bg-white px-3 text-sm font-medium focus:border-brand-600 focus:outline-none"
          placeholder="Min"
          inputMode="numeric"
          value={f.min}
          onChange={(e) => setF((v) => ({ ...v, min: e.target.value }))}
        />
      </div>

      {/* Chips rápidos de app */}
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
                  : 'border-neutral-200 bg-white text-neutral-600 hover:border-brand-300'
              }`}
            >
              {appNome}
            </button>
          );
        })}
        <input
          className="h-7 min-w-[96px] flex-1 rounded-full border border-neutral-200 bg-white px-2.5 text-[12px] placeholder:text-neutral-400 focus:border-brand-600 focus:outline-none"
          placeholder="Outro app..."
          value={APPS_RAPIDOS.some((a) => a.toLowerCase() === f.app.toLowerCase()) ? '' : f.app}
          onChange={(e) => setF((v) => ({ ...v, app: e.target.value }))}
        />
      </div>

      {/* Resultado ao vivo (semáforo instantâneo) */}
      {avaliacao && (
        <div
          className={`mt-3 space-y-2.5 rounded-2xl border p-3.5 ${
            avaliacao.configurado ? BORDA_SEMAFORO[avaliacao.classificacao] : 'border-brand-200 bg-brand-50/40'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="text-lg" aria-hidden>
                {avaliacao.configurado ? EMOJI_CLASSIFICACAO[avaliacao.classificacao] : '⚡'}
              </span>
              {avaliacao.configurado ? (
                <Pill tom={TOM_CLASSIFICACAO[avaliacao.classificacao]}>
                  {CLASSIFICACAO_CORRIDA_LABEL[avaliacao.classificacao]}
                </Pill>
              ) : (
                <Pill tom="azul">Leitura rápida</Pill>
              )}
            </div>
            {energiaEstimada != null && (
              <span className="text-[11px] font-medium text-neutral-600">
                Energia ≈ {formatBRL(energiaEstimada)}
              </span>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div className="rounded-xl bg-white/90 p-2.5 text-center shadow-xs">
              <p className="text-[10px] font-semibold uppercase tracking-wide text-neutral-400">Ganho por km</p>
              <p className="mt-0.5 text-xl font-extrabold tabular-nums text-neutral-900">
                {avaliacao.rpKm != null ? `${formatBRL(avaliacao.rpKm)}/km` : '—'}
              </p>
            </div>
            <div className="rounded-xl bg-white/90 p-2.5 text-center shadow-xs">
              <p className="text-[10px] font-semibold uppercase tracking-wide text-neutral-400">Ganho por hora</p>
              <p className="mt-0.5 text-xl font-extrabold tabular-nums text-neutral-900">
                {avaliacao.rpHora != null ? `${formatBRL(avaliacao.rpHora)}/h` : '—'}
              </p>
            </div>
          </div>

          <p className="text-[12px] text-neutral-700">{avaliacao.observacao}</p>
          <div className="space-y-0.5 border-t border-black/5 pt-2">
            {avaliacao.criterios.map((c) => (
              <p key={c.rotulo} className="text-[11px] text-neutral-600">
                <span className="font-semibold text-neutral-800">{c.rotulo}:</span> {c.detalhe}
              </p>
            ))}
            {energiaEstimada != null && (
              <p className="text-[10px] text-neutral-500">
                Energia estimada: {formatBRL(energiaEstimada)}
                {liquidoEstimado != null ? ` · líq. aprox. ${formatBRL(liquidoEstimado)}` : ''} — base:{' '}
                {energiaBase.origem}.
              </p>
            )}
          </div>
        </div>
      )}

      {/* Botão explícito de registro (funciona sempre que houver valor > 0) */}
      <button
        type="button"
        disabled={salvando || valor == null || valor <= 0}
        className="mt-3 w-full rounded-xl bg-brand-600 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-700 disabled:opacity-50"
        onClick={registrar}
      >
        {salvando ? 'Registrando…' : 'Registrar esta corrida'}
      </button>
      <p className="mt-1 text-[9px] text-neutral-400">
        Registrar guarda a corrida no seu histórico — não é uma resposta ao aplicativo.
      </p>

      {/* Módulo H — Configurações do Copiloto (presets + ajuste manual) */}
      <button
        type="button"
        className="mt-3 flex w-full items-center justify-between rounded-xl border border-neutral-200 px-3 py-2 text-[12px] font-medium text-neutral-600 hover:border-brand-300"
        onClick={() => setMostrarConfig((v) => !v)}
      >
        <span className="flex items-center gap-1.5">
          <Settings2 className="h-3.5 w-3.5 text-brand-600" aria-hidden />
          Configurações e presets do Copiloto
        </span>
        {mostrarConfig ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
      </button>
      {mostrarConfig && (
        <div className="mt-2 space-y-2.5 rounded-xl border border-neutral-200 bg-neutral-50/70 p-3">
          <div>
            <p className="text-[11px] font-semibold text-neutral-700">Sugestões iniciais (você pode editar abaixo):</p>
            <div className="mt-1.5 grid grid-cols-1 gap-1.5 sm:grid-cols-3">
              {PRESETS_SUGESTAO_INICIAL.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  disabled={salvandoConfig}
                  onClick={() => aplicarPreset(p)}
                  className="rounded-lg border border-neutral-200 bg-white px-2.5 py-1.5 text-left transition-colors hover:border-brand-500 hover:bg-brand-50 disabled:opacity-50"
                >
                  <p className="text-[11px] font-semibold text-neutral-900">{p.nome}</p>
                  <p className="text-[10px] text-neutral-500">{p.subtitulo}</p>
                </button>
              ))}
            </div>
          </div>

          <p className="text-[11px] text-neutral-500">
            Ou ajuste seus próprios limiares (vazio = critério desligado):
          </p>
          <div className="grid grid-cols-2 gap-2">
            <input
              className="h-10 rounded-lg border border-neutral-200 bg-white px-2.5 text-[13px]"
              placeholder="R$/km bom (≥)"
              inputMode="decimal"
              value={cf.limiarRpkmBom}
              onChange={(e) => setCf((v) => ({ ...v, limiarRpkmBom: e.target.value }))}
            />
            <input
              className="h-10 rounded-lg border border-neutral-200 bg-white px-2.5 text-[13px]"
              placeholder="R$/km ruim (≤)"
              inputMode="decimal"
              value={cf.limiarRpkmRuim}
              onChange={(e) => setCf((v) => ({ ...v, limiarRpkmRuim: e.target.value }))}
            />
            <input
              className="h-10 rounded-lg border border-neutral-200 bg-white px-2.5 text-[13px]"
              placeholder="R$/h bom (≥)"
              inputMode="decimal"
              value={cf.limiarRphBom}
              onChange={(e) => setCf((v) => ({ ...v, limiarRphBom: e.target.value }))}
            />
            <input
              className="h-10 rounded-lg border border-neutral-200 bg-white px-2.5 text-[13px]"
              placeholder="R$/h ruim (≤)"
              inputMode="decimal"
              value={cf.limiarRphRuim}
              onChange={(e) => setCf((v) => ({ ...v, limiarRphRuim: e.target.value }))}
            />
            <input
              className="h-10 rounded-lg border border-neutral-200 bg-white px-2.5 text-[13px]"
              placeholder="Peso R$/km"
              inputMode="decimal"
              value={cf.pesoRpkm}
              onChange={(e) => setCf((v) => ({ ...v, pesoRpkm: e.target.value }))}
            />
            <input
              className="h-10 rounded-lg border border-neutral-200 bg-white px-2.5 text-[13px]"
              placeholder="Peso R$/h"
              inputMode="decimal"
              value={cf.pesoRph}
              onChange={(e) => setCf((v) => ({ ...v, pesoRph: e.target.value }))}
            />
          </div>
          <button
            type="button"
            disabled={salvandoConfig}
            className="w-full rounded-xl bg-neutral-900 py-2 text-[13px] font-semibold text-white disabled:opacity-50"
            onClick={salvarConfig}
          >
            Salvar configurações
          </button>
        </div>
      )}

      {qtdCorridasHoje > 0 && (
        <div className="mt-3 border-t border-neutral-100 pt-2">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-neutral-400">Hoje</p>
          <p className="mt-1 text-[12px] text-neutral-600">
            {qtdCorridasHoje} corrida{qtdCorridasHoje > 1 ? 's' : ''} registrada{qtdCorridasHoje > 1 ? 's' : ''} · soma {formatBRL(somaValorCorridasHoje)}
          </p>
          {divergenciaCorridasValor && (
            <p className="mt-1 flex items-center gap-1 text-[11px] text-amber-600">
              <Gauge className="h-3.5 w-3.5 shrink-0" aria-hidden />
              DADOS DIFERENTES: seu ganho do dia registrado é {formatBRL(divergenciaCorridasValor.registradoNoDia)}, mas a soma das corridas é {formatBRL(divergenciaCorridasValor.somaDasCorridas)}. Nenhum dos dois foi alterado automaticamente.
            </p>
          )}
          {divergenciaCorridasQtd && (
            <p className="mt-1 flex items-center gap-1 text-[11px] text-amber-600">
              <Zap className="h-3.5 w-3.5 shrink-0" aria-hidden />
              DADOS DIFERENTES: contagem manual do dia diz {divergenciaCorridasQtd.registradoNoDia} corridas; você registrou {divergenciaCorridasQtd.qtdCorridasIndividuais} individualmente.
            </p>
          )}
          <div className="mt-1 space-y-0.5">
            {corridasHoje.slice(0, 5).map((c) => (
              <p key={c.id} className="text-[11px] text-neutral-500">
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
