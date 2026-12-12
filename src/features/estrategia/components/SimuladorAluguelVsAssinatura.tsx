import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Award,
  Calculator,
  Car,
  CheckCircle2,
  Landmark,
  RotateCcw,
  Scale,
  ShieldAlert,
  TrendingUp,
  UserCheck,
} from 'lucide-react';
import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Badge } from '@/shared/components/ui/badge';
import { Button } from '@/shared/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/components/ui/card';
import { Input } from '@/shared/components/ui/input';
import { Label } from '@/shared/components/ui/label';
import { Select } from '@/shared/components/ui/select';
import { formatMoeda } from '@/shared/lib/format';
import { digitosParaReais, formatarMoedaInput } from '@/shared/lib/moedaInput';
import type { SistemaAmortizacao } from '@/shared/lib/amortizacao';
import {
  calcularAluguelVsAssinatura,
  PREMISSAS_PADRAO_AION_HIBRIDO_36M,
  PRESETS_ALUGUEL_VS_ASSINATURA,
  type PrazoAssinaturaMeses,
  type PremissasAluguelVsAssinatura,
} from '../intelligence/aluguelVsAssinatura';

const STORAGE_KEY = 'rodavolt_simulador_aluguel_assinatura_v1';

function carregarPremissasSalvas(): PremissasAluguelVsAssinatura {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return PREMISSAS_PADRAO_AION_HIBRIDO_36M;
    const parsed = JSON.parse(raw) as Partial<PremissasAluguelVsAssinatura>;
    return { ...PREMISSAS_PADRAO_AION_HIBRIDO_36M, ...parsed };
  } catch {
    return PREMISSAS_PADRAO_AION_HIBRIDO_36M;
  }
}

function fmtPct(v: number | null, casas = 1): string {
  if (v === null || !Number.isFinite(v)) return '—';
  return `${v.toFixed(casas).replace('.', ',')}%`;
}

function CampoMoeda({
  id,
  label,
  valor,
  onChange,
}: {
  id: string;
  label: string;
  valor: number;
  onChange: (n: number) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-2">
      <Label htmlFor={id} className="text-xs font-medium text-[#4A6282]">
        {label}
      </Label>
      <div className="relative w-32 shrink-0">
        <span className="pointer-events-none absolute left-2 top-1/2 -translate-y-1/2 text-[11px] text-[#7A90AD]">R$</span>
        <Input
          id={id}
          type="text"
          inputMode="numeric"
          className="h-8 pl-7 pr-2 text-right text-xs tabular-nums"
          value={formatarMoedaInput(valor || 0)}
          onChange={(e) => onChange(digitosParaReais(e.target.value))}
        />
      </div>
    </div>
  );
}

function CampoNumero({
  id,
  label,
  valor,
  sufixo,
  step = '0.1',
  min = 0,
  max,
  onChange,
}: {
  id: string;
  label: string;
  valor: number;
  sufixo?: string;
  step?: string;
  min?: number;
  max?: number;
  onChange: (n: number) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-2">
      <Label htmlFor={id} className="text-xs font-medium text-[#4A6282]">
        {label}
      </Label>
      <div className="relative flex w-32 shrink-0 items-center">
        <Input
          id={id}
          type="number"
          step={step}
          min={min}
          max={max}
          className={`h-8 text-right text-xs tabular-nums ${sufixo ? 'pr-7' : 'pr-2'}`}
          value={Number.isFinite(valor) ? valor : 0}
          onChange={(e) => {
            const parsed = Number(e.target.value);
            onChange(Number.isFinite(parsed) ? parsed : 0);
          }}
        />
        {sufixo && (
          <span className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-[11px] text-[#7A90AD]">
            {sufixo}
          </span>
        )}
      </div>
    </div>
  );
}

export function SimuladorAluguelVsAssinatura() {
  const [premissas, setPremissas] = useState<PremissasAluguelVsAssinatura>(() => carregarPremissasSalvas());
  const [presetAtivo, setPresetAtivo] = useState<string | null>('aion-36m-hibrido');

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(premissas));
    } catch {
      // ignora erro de storage em navegação privada
    }
  }, [premissas]);

  const resultado = useMemo(() => calcularAluguelVsAssinatura(premissas), [premissas]);

  function atualizar(patch: Partial<PremissasAluguelVsAssinatura>) {
    setPresetAtivo(null);
    setPremissas((prev) => ({ ...prev, ...patch }));
  }

  function alternarFormaAquisicao(forma: 'avista' | 'financiado') {
    setPresetAtivo(null);
    setPremissas((prev) => {
      if (forma === 'avista') {
        return { ...prev, formaAquisicao: 'avista', valorEntrada: prev.precoVeiculo };
      }
      const entradaSugerida =
        prev.valorEntrada >= prev.precoVeiculo || prev.valorEntrada <= 0
          ? Math.round(prev.precoVeiculo * 0.3)
          : prev.valorEntrada;
      return { ...prev, formaAquisicao: 'financiado', valorEntrada: entradaSugerida };
    });
  }

  function aplicarPreset(id: string) {
    const found = PRESETS_ALUGUEL_VS_ASSINATURA.find((x) => x.id === id);
    if (!found) return;
    setPresetAtivo(found.id);
    setPremissas({ ...found.premissas });
  }

  const estiloVeredito =
    resultado.veredito.vencedor === 'assinatura'
      ? 'border-emerald-200 bg-emerald-50/75 text-emerald-950'
      : resultado.veredito.vencedor === 'tradicional'
        ? 'border-[#BBD8FF] bg-[#EDF5FF] text-[#0F1D33]'
        : 'border-amber-200 bg-amber-50/80 text-amber-950';

  const iconeVeredito =
    resultado.veredito.vencedor === 'cdi' ? (
      <AlertTriangle className="h-5 w-5 shrink-0 text-amber-600" />
    ) : (
      <Award className={`h-5 w-5 shrink-0 ${resultado.veredito.vencedor === 'assinatura' ? 'text-emerald-600' : 'text-brand-600'}`} />
    );

  return (
    <div className="space-y-6">
      {/* Cabeçalho + Presets de 1 Clique */}
      <Card className="border-[#DCEBFF] bg-white">
        <CardContent className="space-y-4 pt-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#EAF3FF] text-brand-600">
                  <Scale className="h-4 w-4" />
                </span>
                <h2 className="text-base font-bold text-[#0F1D33]">
                  Simulador: Aluguel Tradicional (com venda) vs. Plano Assinatura ("Fica com o Carro")
                </h2>
              </div>
              <p className="mt-1 text-xs text-[#5B7290]">
                Compare lado a lado quanto entra líquido no seu bolso, a rentabilidade real (TIR a.a. vs. CDI) e se a conta fecha também para o motorista em Maringá/PR.
              </p>
            </div>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => aplicarPreset('aion-36m-hibrido')}
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Restaurar padrão
            </Button>
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
            {PRESETS_ALUGUEL_VS_ASSINATURA.map((preset) => {
              const ativo = presetAtivo === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => aplicarPreset(preset.id)}
                  className={`rounded-xl border px-3 py-2.5 text-left transition ${
                    ativo
                      ? 'border-brand-500 bg-[#EAF3FF] shadow-sm'
                      : 'border-[#E1EEFF] bg-[#F8FBFF] hover:border-brand-300 hover:bg-[#F0F7FF]'
                  }`}
                >
                  <p className={`text-xs font-bold ${ativo ? 'text-brand-700' : 'text-[#0F1D33]'}`}>{preset.nome}</p>
                  <p className="mt-0.5 text-[11px] leading-snug text-[#5B7290]">{preset.subtitulo}</p>
                </button>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Banner de Veredito Objetivo + Alertas */}
      <div className={`rounded-2xl border p-4 sm:p-5 ${estiloVeredito}`}>
        <div className="flex items-start gap-3">
          {iconeVeredito}
          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-sm font-bold">{resultado.veredito.titulo}</p>
              <Badge variant={resultado.veredito.vencedor === 'cdi' ? 'warning' : 'success'}>
                Horizonte: {premissas.horizonteMeses} meses
              </Badge>
            </div>
            <p className="text-xs opacity-90">{resultado.veredito.resumo}</p>

            {resultado.veredito.alertas.length > 0 && (
              <ul className="mt-3 space-y-1.5 border-t border-black/10 pt-2.5">
                {resultado.veredito.alertas.map((alerta) => (
                  <li key={alerta} className="flex items-start gap-2 text-xs font-medium">
                    <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" />
                    <span>{alerta}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>

      {/* Placar Principal — 3 Cartões Comparativos */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {/* Card 1: Aluguel Tradicional */}
        <Card className={resultado.veredito.vencedor === 'tradicional' ? 'border-brand-400 ring-1 ring-brand-200' : ''}>
          <CardHeader className="border-b border-[#EDF4FF] pb-3">
            <div className="flex items-center justify-between gap-2">
              <CardTitle className="flex items-center gap-2 text-sm">
                <Car className="h-4 w-4 text-brand-600" />
                Aluguel Tradicional (carro fica seu)
              </CardTitle>
              {resultado.veredito.vencedor === 'tradicional' && <Badge variant="success">Melhor retorno</Badge>}
            </div>
            <p className="text-xs text-[#5B7290]">
              R$ {premissas.aluguelSemanalTradicional.toLocaleString('pt-BR')}/sem · {premissas.ocupacaoTradicionalPct}% ocup. · revenda de {premissas.valorResidualVendaPct}% no mês {premissas.horizonteMeses}
            </p>
          </CardHeader>
          <CardContent className="space-y-3 pt-4">
            <div className="grid grid-cols-2 gap-3 rounded-xl bg-[#F8FBFF] p-3">
              <div>
                <p className="text-[11px] text-[#5B7290]">Caixa livre / mês</p>
                <p className={`mt-0.5 tabular-nums text-lg font-bold ${resultado.tradicional.caixaMensalMedio >= 0 ? 'text-emerald-700' : 'text-red-600'}`}>
                  {formatMoeda(resultado.tradicional.caixaMensalMedio)}
                </p>
              </div>
              <div>
                <p className="text-[11px] text-[#5B7290]">TIR anualizada</p>
                <p className="mt-0.5 tabular-nums text-lg font-bold text-brand-700">
                  {fmtPct(resultado.tradicional.tirAnualPct)} a.a.
                </p>
              </div>
            </div>

            <dl className="space-y-1.5 text-xs">
              <div className="flex justify-between gap-2">
                <dt className="text-[#526680]">Capital empatado (bolso)</dt>
                <dd className="tabular-nums font-medium text-[#0F1D33]">{formatMoeda(resultado.tradicional.capitalDoBolso)}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-[#526680]">Receita efetiva mensal</dt>
                <dd className="tabular-nums font-medium text-[#0F1D33]">{formatMoeda(resultado.tradicional.receitaEfetivaMensal)}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-[#526680]">Custos carro + contador + imposto</dt>
                <dd className="tabular-nums font-medium text-[#0F1D33]">
                  -{formatMoeda(resultado.tradicional.custoCarroDonoMensal + premissas.contadorMensalRateado + resultado.tradicional.impostoMensal)}
                </dd>
              </div>
              {resultado.valorFinanciado > 0 && (
                <div className="flex justify-between gap-2">
                  <dt className="text-[#526680]">Parcela financiamento (média)</dt>
                  <dd className="tabular-nums font-medium text-[#0F1D33]">-{formatMoeda(resultado.tradicional.parcelaMediaMensal)}</dd>
                </div>
              )}
              <div className="flex justify-between gap-2 border-t border-[#EDF4FF] pt-1.5">
                <dt className="text-[#526680]">Caixa acumulado ({premissas.horizonteMeses}m)</dt>
                <dd className="tabular-nums font-semibold text-[#0F1D33]">{formatMoeda(resultado.tradicional.caixaAcumuladoOperacional)}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-[#526680]">Venda líquida do carro (mês {premissas.horizonteMeses})</dt>
                <dd className="tabular-nums font-semibold text-[#0F1D33]">{formatMoeda(resultado.tradicional.valorFinalLiquidoAtivo)}</dd>
              </div>
              <div className="flex justify-between gap-2 border-t border-[#DCEBFF] pt-1.5 text-sm">
                <dt className="font-semibold text-[#0F1D33]">Lucro líquido total</dt>
                <dd className={`tabular-nums font-bold ${resultado.tradicional.lucroLiquidoTotal >= 0 ? 'text-emerald-700' : 'text-red-600'}`}>
                  {formatMoeda(resultado.tradicional.lucroLiquidoTotal)}
                </dd>
              </div>
              <div className="flex justify-between gap-2 text-[11px] text-[#5B7290]">
                <dt>Ocupação mínima (break-even)</dt>
                <dd className="tabular-nums font-semibold">{fmtPct(resultado.tradicional.breakEvenOcupacaoPct)}</dd>
              </div>
              <div className="flex justify-between gap-2 text-[11px] text-[#5B7290]">
                <dt>Sobra p/ motorista (pós-energia)</dt>
                <dd className="tabular-nums font-semibold text-[#0F1D33]">{formatMoeda(resultado.tradicional.sobraMensalMotorista)}/mês</dd>
              </div>
            </dl>
          </CardContent>
        </Card>

        {/* Card 2: Plano Assinatura (Fica com o Carro) */}
        <Card className={resultado.veredito.vencedor === 'assinatura' ? 'border-emerald-400 ring-1 ring-emerald-200' : ''}>
          <CardHeader className="border-b border-[#EDF4FF] pb-3">
            <div className="flex items-center justify-between gap-2">
              <CardTitle className="flex items-center gap-2 text-sm">
                <UserCheck className="h-4 w-4 text-emerald-600" />
                Assinatura ("Fica com o Carro")
              </CardTitle>
              {resultado.veredito.vencedor === 'assinatura' && <Badge variant="success">Melhor retorno</Badge>}
            </div>
            <p className="text-xs text-[#5B7290]">
              R$ {premissas.aluguelSemanalAssinatura.toLocaleString('pt-BR')}/sem · racha {premissas.rachaDespesasMotoristaPct}% mot. · transfere no mês {premissas.horizonteMeses}
            </p>
          </CardHeader>
          <CardContent className="space-y-3 pt-4">
            <div className="grid grid-cols-2 gap-3 rounded-xl bg-emerald-50/60 p-3">
              <div>
                <p className="text-[11px] text-[#4A6282]">Caixa livre / mês</p>
                <p className={`mt-0.5 tabular-nums text-lg font-bold ${resultado.assinatura.caixaMensalMedio >= 0 ? 'text-emerald-700' : 'text-red-600'}`}>
                  {formatMoeda(resultado.assinatura.caixaMensalMedio)}
                </p>
              </div>
              <div>
                <p className="text-[11px] text-[#4A6282]">TIR anualizada</p>
                <p className={`mt-0.5 tabular-nums text-lg font-bold ${(resultado.assinatura.tirAnualPct ?? -1) >= premissas.cdiLiquidoAaPct ? 'text-emerald-700' : 'text-amber-700'}`}>
                  {fmtPct(resultado.assinatura.tirAnualPct)} a.a.
                </p>
              </div>
            </div>

            <dl className="space-y-1.5 text-xs">
              <div className="flex justify-between gap-2">
                <dt className="text-[#526680]">Capital líquido do seu bolso</dt>
                <dd className="tabular-nums font-medium text-[#0F1D33]">
                  {formatMoeda(resultado.assinatura.capitalDoBolso)}
                  {premissas.taxaAdesaoEntradaMotorista > 0 && (
                    <span className="ml-1 text-[10px] text-emerald-700">(-adesão)</span>
                  )}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-[#526680]">Receita efetiva ({premissas.efetividadeAssinaturaPct}%)</dt>
                <dd className="tabular-nums font-medium text-[#0F1D33]">{formatMoeda(resultado.assinatura.receitaEfetivaMensal)}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-[#526680]">Sua parte do racha ({100 - premissas.rachaDespesasMotoristaPct}%)</dt>
                <dd className="tabular-nums font-medium text-[#0F1D33]">-{formatMoeda(resultado.assinatura.custoCarroDonoMensal)}/mês</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-[#526680]">Contador + imposto{resultado.valorFinanciado > 0 ? ' + parcela' : ''}</dt>
                <dd className="tabular-nums font-medium text-[#0F1D33]">
                  -{formatMoeda(premissas.contadorMensalRateado + resultado.assinatura.impostoMensal + resultado.assinatura.parcelaMediaMensal)}/mês
                </dd>
              </div>
              <div className="flex justify-between gap-2 border-t border-[#EDF4FF] pt-1.5">
                <dt className="text-[#526680]">Caixa acumulado ({premissas.horizonteMeses}m)</dt>
                <dd className="tabular-nums font-semibold text-[#0F1D33]">{formatMoeda(resultado.assinatura.caixaAcumuladoOperacional)}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-[#526680]">Opção compra − saldo banco (mês {premissas.horizonteMeses})</dt>
                <dd className={`tabular-nums font-semibold ${resultado.assinatura.valorFinalLiquidoAtivo >= 0 ? 'text-[#0F1D33]' : 'text-red-600'}`}>
                  {formatMoeda(resultado.assinatura.valorFinalLiquidoAtivo)}
                </dd>
              </div>
              <div className="flex justify-between gap-2 border-t border-[#DCEBFF] pt-1.5 text-sm">
                <dt className="font-semibold text-[#0F1D33]">Lucro líquido total</dt>
                <dd className={`tabular-nums font-bold ${resultado.assinatura.lucroLiquidoTotal >= 0 ? 'text-emerald-700' : 'text-red-600'}`}>
                  {formatMoeda(resultado.assinatura.lucroLiquidoTotal)}
                </dd>
              </div>
              <div className="flex justify-between gap-2 text-[11px] text-[#5B7290]">
                <dt>Custo p/ motorista (sem. + racha)</dt>
                <dd className="tabular-nums font-semibold text-[#0F1D33]">
                  {formatMoeda(resultado.assinatura.custoTotalMotoristaSemanalSemEnergia)}/sem
                </dd>
              </div>
              <div className="flex justify-between gap-2 text-[11px]">
                <dt className="text-[#5B7290]">Sobra p/ motorista (pós-energia)</dt>
                <dd className={`tabular-nums font-bold ${resultado.assinatura.sobraMensalMotorista >= 2500 ? 'text-emerald-700' : 'text-amber-700'}`}>
                  {formatMoeda(resultado.assinatura.sobraMensalMotorista)}/mês
                </dd>
              </div>
            </dl>
          </CardContent>
        </Card>

        {/* Card 3: Benchmark CDI + Patrimônio Reaplicado */}
        <Card className={resultado.veredito.vencedor === 'cdi' ? 'border-amber-300 ring-1 ring-amber-200' : ''}>
          <CardHeader className="border-b border-[#EDF4FF] pb-3">
            <div className="flex items-center justify-between gap-2">
              <CardTitle className="flex items-center gap-2 text-sm">
                <Landmark className="h-4 w-4 text-brand-600" />
                Comparativo vs. CDI ({premissas.cdiLiquidoAaPct}% a.a.)
              </CardTitle>
              <Badge variant="default">Risco zero</Badge>
            </div>
            <p className="text-xs text-[#5B7290]">
              Patrimônio final em {premissas.horizonteMeses}m reaplicando o caixa mensal no CDI líquido.
            </p>
          </CardHeader>
          <CardContent className="space-y-3 pt-4">
            <div className="rounded-xl bg-[#F8FBFF] p-3">
              <p className="text-[11px] text-[#5B7290]">Deixando {formatMoeda(resultado.cdi.capitalReferenciaTradicional)} parado no CDI</p>
              <p className="mt-0.5 tabular-nums text-lg font-bold text-[#0F1D33]">
                {formatMoeda(resultado.cdi.patrimonioFinalTradicional)}
              </p>
              <p className="text-[11px] text-[#5B7290]">
                Ganho líquido sem risco: <strong className="text-[#0F1D33]">+{formatMoeda(resultado.cdi.lucroTradicional)}</strong>
              </p>
            </div>

            <div className="space-y-2 text-xs">
              <div className="rounded-xl border border-[#E1EEFF] p-2.5">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-[#1E3354]">Aluguel Tradicional + CDI</span>
                  <span className="tabular-nums font-bold text-brand-700">
                    {formatMoeda(resultado.tradicional.patrimonioFinalComCdi)}
                  </span>
                </div>
                <p className="mt-0.5 text-[11px] text-[#5B7290]">
                  Diferença vs. CDI:{' '}
                  <strong
                    className={
                      resultado.tradicional.patrimonioFinalComCdi >= resultado.cdi.patrimonioFinalTradicional
                        ? 'text-emerald-700'
                        : 'text-red-600'
                    }
                  >
                    {resultado.tradicional.patrimonioFinalComCdi >= resultado.cdi.patrimonioFinalTradicional ? '+' : ''}
                    {formatMoeda(resultado.tradicional.patrimonioFinalComCdi - resultado.cdi.patrimonioFinalTradicional)}
                  </strong>
                </p>
              </div>

              <div className="rounded-xl border border-[#E1EEFF] p-2.5">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-[#1E3354]">Assinatura 36/48m + CDI</span>
                  <span className="tabular-nums font-bold text-emerald-700">
                    {formatMoeda(resultado.assinatura.patrimonioFinalComCdi)}
                  </span>
                </div>
                <p className="mt-0.5 text-[11px] text-[#5B7290]">
                  Diferença vs. CDI (sobre {formatMoeda(resultado.cdi.capitalReferenciaAssinatura)}):{' '}
                  <strong
                    className={
                      resultado.assinatura.patrimonioFinalComCdi >= resultado.cdi.patrimonioFinalAssinatura
                        ? 'text-emerald-700'
                        : 'text-red-600'
                    }
                  >
                    {resultado.assinatura.patrimonioFinalComCdi >= resultado.cdi.patrimonioFinalAssinatura ? '+' : ''}
                    {formatMoeda(resultado.assinatura.patrimonioFinalComCdi - resultado.cdi.patrimonioFinalAssinatura)}
                  </strong>
                </p>
              </div>
            </div>

            <p className="text-[11px] leading-relaxed text-[#647B99]">
              Dica: como o aluguel/assinatura gera caixa todo mês, reaplicar essa sobra no CDI (ou comprar o próximo carro) faz a bola de neve crescer mais rápido que a TIR simples.
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Painel de Premissas Editáveis em Tempo Real */}
      <Card>
        <CardHeader className="border-b border-[#EDF4FF]">
          <CardTitle className="flex items-center gap-2 text-sm">
            <Calculator className="h-4 w-4 text-brand-600" />
            Premissas da Simulação (edite qualquer campo para recalcular na hora)
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-5">
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-4">
            {/* Bloco 1: Veículo e Aquisição */}
            <div className="space-y-3 rounded-2xl border border-[#E1EEFF] bg-[#F8FBFF] p-4">
              <p className="text-xs font-bold text-brand-800">1. Veículo e Aquisição</p>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => alternarFormaAquisicao('avista')}
                  className={`rounded-lg border px-2 py-1.5 text-xs font-semibold transition ${
                    premissas.formaAquisicao === 'avista'
                      ? 'border-brand-500 bg-brand-600 text-white'
                      : 'border-[#D5E6FF] bg-white text-[#4A6282] hover:bg-[#F0F7FF]'
                  }`}
                >
                  À vista / Quitado
                </button>
                <button
                  type="button"
                  onClick={() => alternarFormaAquisicao('financiado')}
                  className={`rounded-lg border px-2 py-1.5 text-xs font-semibold transition ${
                    premissas.formaAquisicao === 'financiado'
                      ? 'border-brand-500 bg-brand-600 text-white'
                      : 'border-[#D5E6FF] bg-white text-[#4A6282] hover:bg-[#F0F7FF]'
                  }`}
                >
                  Financiado
                </button>
              </div>

              <CampoMoeda
                id="av-preco"
                label="Preço do carro"
                valor={premissas.precoVeiculo}
                onChange={(v) =>
                  atualizar(
                    premissas.formaAquisicao === 'avista'
                      ? { precoVeiculo: v, valorEntrada: v }
                      : { precoVeiculo: v }
                  )
                }
              />
              <CampoMoeda
                id="av-ativacao"
                label="Ativação inicial"
                valor={premissas.custoAtivacao}
                onChange={(v) => atualizar({ custoAtivacao: v })}
              />

              {premissas.formaAquisicao === 'financiado' && (
                <>
                  <CampoMoeda
                    id="av-entrada"
                    label="Sua entrada"
                    valor={premissas.valorEntrada}
                    onChange={(v) => atualizar({ valorEntrada: v })}
                  />
                  <CampoNumero
                    id="av-taxa"
                    label="Juros banco (a.m.)"
                    valor={premissas.taxaJurosAmPct}
                    sufixo="%"
                    step="0.05"
                    onChange={(v) => atualizar({ taxaJurosAmPct: v })}
                  />
                  <CampoNumero
                    id="av-prazo-fin"
                    label="Prazo financ."
                    valor={premissas.prazoFinanciamentoMeses}
                    sufixo="m"
                    step="1"
                    min={1}
                    max={72}
                    onChange={(v) => atualizar({ prazoFinanciamentoMeses: Math.max(1, Math.round(v)) })}
                  />
                  <div className="flex items-center justify-between gap-2">
                    <Label htmlFor="av-sist" className="text-xs font-medium text-[#4A6282]">
                      Amortização
                    </Label>
                    <Select
                      id="av-sist"
                      className="h-8 w-32 text-xs"
                      value={premissas.sistemaAmortizacao}
                      onChange={(e) => atualizar({ sistemaAmortizacao: e.target.value as SistemaAmortizacao })}
                    >
                      <option value="price">Price (fixa)</option>
                      <option value="sac">SAC (decresc.)</option>
                    </Select>
                  </div>
                  <p className="rounded-lg bg-white px-2.5 py-1.5 text-[11px] text-[#5B7290]">
                    Financiado: <strong className="tabular-nums text-[#0F1D33]">{formatMoeda(resultado.valorFinanciado)}</strong> · 1ª parc.:{' '}
                    <strong className="tabular-nums text-[#0F1D33]">{formatMoeda(resultado.tradicional.parcelaMes1)}</strong>
                  </p>
                </>
              )}

              <div className="border-t border-[#DCEBFF] pt-2">
                <CampoNumero
                  id="av-cdi"
                  label="CDI líquido ref."
                  valor={premissas.cdiLiquidoAaPct}
                  sufixo="% a.a."
                  step="0.5"
                  onChange={(v) => atualizar({ cdiLiquidoAaPct: v })}
                />
              </div>
            </div>

            {/* Bloco 2: Custos do Carro e Impostos */}
            <div className="space-y-3 rounded-2xl border border-[#E1EEFF] bg-[#F8FBFF] p-4">
              <p className="text-xs font-bold text-brand-800">2. Custos do Carro & Impostos (PR)</p>
              <CampoMoeda id="av-seguro" label="Seguro APP (mês)" valor={premissas.seguroMensal} onChange={(v) => atualizar({ seguroMensal: v })} />
              <CampoMoeda id="av-ipva" label="IPVA PJ (anual)" valor={premissas.ipvaAnual} onChange={(v) => atualizar({ ipvaAnual: v })} />
              <CampoMoeda id="av-lic" label="Licenc. (anual)" valor={premissas.licenciamentoAnual} onChange={(v) => atualizar({ licenciamentoAnual: v })} />
              <CampoMoeda id="av-rast" label="Rastreador (mês)" valor={premissas.rastreadorMensal} onChange={(v) => atualizar({ rastreadorMensal: v })} />
              <CampoMoeda id="av-manut" label="Manut. + Pneus" valor={premissas.manutencaoMensal} onChange={(v) => atualizar({ manutencaoMensal: v })} />
              <CampoMoeda id="av-lav" label="Lavagem / cuid." valor={premissas.lavagemMensal} onChange={(v) => atualizar({ lavagemMensal: v })} />
              <CampoMoeda id="av-cont" label="Contador (rateado)" valor={premissas.contadorMensalRateado} onChange={(v) => atualizar({ contadorMensalRateado: v })} />
              <CampoNumero
                id="av-imp"
                label="Imposto s/ rec."
                valor={premissas.aliquotaImpostoPct}
                sufixo="%"
                step="0.5"
                max={30}
                onChange={(v) => atualizar({ aliquotaImpostoPct: v })}
              />
              <p className="rounded-lg bg-white px-2.5 py-1.5 text-[11px] text-[#5B7290]">
                Custos diretos carro: <strong className="tabular-nums text-[#0F1D33]">{formatMoeda(resultado.custoDiretoTotalCarroMensal)}/mês</strong>
              </p>
            </div>

            {/* Bloco 3: Aluguel Tradicional */}
            <div className="space-y-3 rounded-2xl border border-[#E1EEFF] bg-[#F8FBFF] p-4">
              <p className="text-xs font-bold text-brand-800">3. Aluguel Tradicional (c/ Venda)</p>
              <CampoMoeda
                id="av-sem-trad"
                label="Semanal cobrada"
                valor={premissas.aluguelSemanalTradicional}
                onChange={(v) => atualizar({ aluguelSemanalTradicional: v })}
              />
              <CampoNumero
                id="av-ocup"
                label="Ocupação média"
                valor={premissas.ocupacaoTradicionalPct}
                sufixo="%"
                step="1"
                max={100}
                onChange={(v) => atualizar({ ocupacaoTradicionalPct: v })}
              />
              <CampoNumero
                id="av-inad"
                label="Inadimplência"
                valor={premissas.inadimplenciaTradicionalPct}
                sufixo="%"
                step="0.5"
                max={50}
                onChange={(v) => atualizar({ inadimplenciaTradicionalPct: v })}
              />
              <CampoNumero
                id="av-resid"
                label="Revenda no fim"
                valor={premissas.valorResidualVendaPct}
                sufixo="%"
                step="1"
                max={100}
                onChange={(v) => atualizar({ valorResidualVendaPct: v })}
              />
              <CampoNumero
                id="av-cvenda"
                label="Custo de venda"
                valor={premissas.custoVendaPct}
                sufixo="%"
                step="0.5"
                max={20}
                onChange={(v) => atualizar({ custoVendaPct: v })}
              />
              <p className="rounded-lg bg-white px-2.5 py-1.5 text-[11px] leading-relaxed text-[#5B7290]">
                Revenda estimada no mês {premissas.horizonteMeses}:{' '}
                <strong className="tabular-nums text-[#0F1D33]">
                  {formatMoeda(premissas.precoVeiculo * (premissas.valorResidualVendaPct / 100))}
                </strong>{' '}
                (bruto)
              </p>
            </div>

            {/* Bloco 4: Plano Assinatura (Fica com o Carro) */}
            <div className="space-y-3 rounded-2xl border border-emerald-200 bg-emerald-50/40 p-4">
              <p className="text-xs font-bold text-emerald-900">4. Assinatura ("Fica com o Carro")</p>
              <div className="flex items-center justify-between gap-2">
                <Label htmlFor="av-horiz" className="text-xs font-medium text-[#4A6282]">
                  Prazo p/ transferir
                </Label>
                <Select
                  id="av-horiz"
                  className="h-8 w-32 text-xs font-semibold"
                  value={premissas.horizonteMeses}
                  onChange={(e) => atualizar({ horizonteMeses: Number(e.target.value) as PrazoAssinaturaMeses })}
                >
                  <option value={24}>24 meses</option>
                  <option value={36}>36 meses</option>
                  <option value={42}>42 meses</option>
                  <option value={48}>48 meses</option>
                </Select>
              </div>
              <CampoMoeda
                id="av-sem-ass"
                label="Semanal cobrada"
                valor={premissas.aluguelSemanalAssinatura}
                onChange={(v) => atualizar({ aluguelSemanalAssinatura: v })}
              />
              <CampoNumero
                id="av-racha"
                label="Racha motorista"
                valor={premissas.rachaDespesasMotoristaPct}
                sufixo="%"
                step="5"
                max={100}
                onChange={(v) => atualizar({ rachaDespesasMotoristaPct: v })}
              />
              <CampoMoeda
                id="av-adesao"
                label="Adesão / entrada"
                valor={premissas.taxaAdesaoEntradaMotorista}
                onChange={(v) => atualizar({ taxaAdesaoEntradaMotorista: v })}
              />
              <CampoMoeda
                id="av-opcao"
                label="Opção compra fim"
                valor={premissas.valorOpcaoCompraFinal}
                onChange={(v) => atualizar({ valorOpcaoCompraFinal: v })}
              />
              <CampoNumero
                id="av-efet"
                label="Efetividade pgto."
                valor={premissas.efetividadeAssinaturaPct}
                sufixo="%"
                step="1"
                max={100}
                onChange={(v) => atualizar({ efetividadeAssinaturaPct: v })}
              />
              <div className="space-y-2 border-t border-emerald-200/70 pt-2">
                <CampoMoeda
                  id="av-fat-mot"
                  label="Fat. bruto motorista"
                  valor={premissas.faturamentoBrutoMotoristaMes}
                  onChange={(v) => atualizar({ faturamentoBrutoMotoristaMes: v })}
                />
                <CampoMoeda
                  id="av-ener-mot"
                  label="Energia EV (mot.)"
                  valor={premissas.custoEnergiaMotoristaMes}
                  onChange={(v) => atualizar({ custoEnergiaMotoristaMes: v })}
                />
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Preço Mínimo Necessário na Assinatura para Fechar a Conta */}
      <Card>
        <CardHeader className="border-b border-[#EDF4FF]">
          <CardTitle className="flex items-center gap-2 text-sm">
            <TrendingUp className="h-4 w-4 text-brand-600" />
            Quanto cobrar na Assinatura ({premissas.horizonteMeses}m · racha {premissas.rachaDespesasMotoristaPct}%) para a conta fechar?
          </CardTitle>
          <p className="text-xs text-[#5B7290]">
            Clique em qualquer meta abaixo para aplicar esse valor semanal diretamente na simulação.
          </p>
        </CardHeader>
        <CardContent className="pt-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {resultado.metasPrecoAssinatura.map((meta) => (
              <button
                key={meta.rotulo}
                type="button"
                onClick={() => atualizar({ aluguelSemanalAssinatura: Math.ceil(meta.semanalMinima / 10) * 10 })}
                className="rounded-2xl border border-[#DCEBFF] bg-[#F8FBFF] p-4 text-left transition hover:border-brand-400 hover:bg-[#EDF5FF]"
              >
                <p className="text-[11px] font-semibold uppercase tracking-wide text-[#5B7290]">{meta.rotulo}</p>
                <p className="mt-1 tabular-nums text-xl font-bold text-[#0F1D33]">
                  {formatMoeda(meta.semanalMinima)}
                  <span className="text-xs font-medium text-[#647B99]">/sem</span>
                </p>
                <p className="mt-1.5 text-[11px] text-[#4A6282]">
                  Com racha: <strong className="tabular-nums">{formatMoeda(meta.semanalTotalMotoristaComRacha)}/sem</strong> p/ mot.
                </p>
                <p className="mt-0.5 text-[11px] text-[#5B7290]">
                  Seu caixa/mês: <strong className="tabular-nums text-[#0F1D33]">{formatMoeda(meta.caixaMensalDono)}</strong>
                </p>
                <p className={`mt-0.5 text-[11px] font-medium ${meta.sobraMotorista >= 2500 ? 'text-emerald-700' : 'text-amber-700'}`}>
                  Sobra mot.: {formatMoeda(meta.sobraMotorista)}/mês
                </p>
              </button>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Gráfico de Evolução Patrimonial + Tabela de Sensibilidade */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <Card className="xl:col-span-6">
          <CardHeader className="border-b border-[#EDF4FF]">
            <CardTitle className="text-sm">Evolução do Patrimônio (caixa reaplicado no CDI + ativo)</CardTitle>
            <p className="text-xs text-[#5B7290]">
              Mostra o patrimônio líquido acumulado mês a mês até a entrega/venda no mês {premissas.horizonteMeses}.
            </p>
          </CardHeader>
          <CardContent className="pt-4">
            <ResponsiveContainer width="100%" height={290}>
              <LineChart data={resultado.serieMensal} margin={{ top: 8, right: 16, left: 8, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="mes" tickFormatter={(v) => `M${v}`} fontSize={11} />
                <YAxis tickFormatter={(v) => `R$ ${Math.round(Number(v) / 1000)}k`} fontSize={11} width={64} />
                <Tooltip
                  formatter={(value) => formatMoeda(Number(value))}
                  labelFormatter={(label) => `Mês ${label}`}
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Line
                  type="monotone"
                  dataKey="patrimonioTradicional"
                  name="Aluguel Tradicional"
                  stroke="#2389FF"
                  strokeWidth={2.5}
                  dot={false}
                />
                <Line
                  type="monotone"
                  dataKey="patrimonioAssinatura"
                  name="Plano Assinatura"
                  stroke="#059669"
                  strokeWidth={2.5}
                  dot={false}
                />
                <Line
                  type="monotone"
                  dataKey="patrimonioCdi"
                  name={`CDI (${premissas.cdiLiquidoAaPct}% a.a.)`}
                  stroke="#94A3B8"
                  strokeWidth={2}
                  strokeDasharray="5 5"
                  dot={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card className="xl:col-span-6">
          <CardHeader className="border-b border-[#EDF4FF]">
            <CardTitle className="text-sm">Tabela de Sensibilidade por Valor Semanal ({premissas.horizonteMeses}m)</CardTitle>
            <p className="text-xs text-[#5B7290]">
              Compare rapidamente cada faixa semanal (clique em uma linha para aplicar nos dois modelos).
            </p>
          </CardHeader>
          <CardContent className="overflow-x-auto pt-3">
            <table className="w-full min-w-[540px] text-left text-xs">
              <thead>
                <tr className="border-b border-[#E1EEFF] text-[11px] uppercase tracking-wide text-[#5B7290]">
                  <th className="py-2 pr-2">Semanal</th>
                  <th className="px-2 py-2 text-right">Aluguel TIR</th>
                  <th className="px-2 py-2 text-right">Aluguel Lucro</th>
                  <th className="px-2 py-2 text-right">Assin. TIR</th>
                  <th className="px-2 py-2 text-right">Assin. Lucro</th>
                  <th className="py-2 pl-2 text-right">Sobra Mot.</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EDF4FF]">
                {resultado.sensibilidade.map((row) => {
                  const selecionada = row.semanal === premissas.aluguelSemanalAssinatura;
                  return (
                    <tr
                      key={row.semanal}
                      onClick={() =>
                        atualizar({
                          aluguelSemanalTradicional: row.semanal,
                          aluguelSemanalAssinatura: row.semanal,
                        })
                      }
                      className={`cursor-pointer transition hover:bg-[#F0F7FF] ${selecionada ? 'bg-[#EAF3FF]/80 font-semibold' : ''}`}
                    >
                      <td className="py-2.5 pr-2 tabular-nums font-semibold text-[#0F1D33]">
                        R$ {row.semanal.toLocaleString('pt-BR')}
                      </td>
                      <td className="px-2 py-2.5 text-right tabular-nums text-brand-700">
                        {fmtPct(row.tradTirAaPct)}
                      </td>
                      <td className={`px-2 py-2.5 text-right tabular-nums ${row.tradLucroTotal >= 0 ? 'text-[#0F1D33]' : 'text-red-600'}`}>
                        {formatMoeda(row.tradLucroTotal)}
                      </td>
                      <td className={`px-2 py-2.5 text-right tabular-nums font-semibold ${(row.assTirAaPct ?? -1) >= premissas.cdiLiquidoAaPct ? 'text-emerald-700' : 'text-amber-700'}`}>
                        {fmtPct(row.assTirAaPct)}
                      </td>
                      <td className={`px-2 py-2.5 text-right tabular-nums ${row.assLucroTotal >= 0 ? 'text-emerald-800' : 'text-red-600'}`}>
                        {formatMoeda(row.assLucroTotal)}
                      </td>
                      <td className={`py-2.5 pl-2 text-right tabular-nums ${row.assSobraMotorista >= 2500 ? 'text-[#0F1D33]' : 'text-amber-700'}`}>
                        {formatMoeda(row.assSobraMotorista)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </CardContent>
        </Card>
      </div>

      {/* Checklist Jurídico e Tributário do Modelo Assinatura */}
      <Card className="border-[#DCEBFF] bg-[#F8FBFF]">
        <CardContent className="pt-4">
          <p className="flex items-center gap-2 text-xs font-bold text-[#0F1D33]">
            <CheckCircle2 className="h-4 w-4 text-brand-600" />
            4 Regras Obrigatórias se decidir lançar o Plano Assinatura ("Fica com o Carro")
          </p>
          <div className="mt-2.5 grid grid-cols-1 gap-3 text-xs text-[#4A6282] md:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl border border-[#E1EEFF] bg-white p-3">
              <p className="font-semibold text-[#0F1D33]">1. Locação + Opção de Compra</p>
              <p className="mt-1 leading-relaxed">
                Nunca chame de financiamento ou leasing. Estruture como contrato de locação com <strong>opção de compra por fidelidade</strong> e valor residual definido no fim.
              </p>
            </div>
            <div className="rounded-xl border border-[#E1EEFF] bg-white p-3">
              <p className="font-semibold text-[#0F1D33]">2. Racha sob gestão RodaVolt</p>
              <p className="mt-1 leading-relaxed">
                A RodaVolt contrata seguro APP, paga IPVA e faz manutenção homologada — o motorista reembolsa a cota fixa (ex.: 50%) para evitar gambiarra em oficina.
              </p>
            </div>
            <div className="rounded-xl border border-[#E1EEFF] bg-white p-3">
              <p className="font-semibold text-[#0F1D33]">3. Energia 100% do motorista</p>
              <p className="mt-1 leading-relaxed">
                Deixe explícito em contrato que recarga elétrica não entra no racha de despesas, exatamente como o combustível no carro a gasolina.
              </p>
            </div>
            <div className="rounded-xl border border-[#E1EEFF] bg-white p-3">
              <p className="font-semibold text-[#0F1D33]">4. Alinhar banco e contador</p>
              <p className="mt-1 leading-relaxed">
                Se o carro for financiado, alinhe o prazo da assinatura ao do banco (ex.: 48m) e valide a nota fiscal da venda residual com seu contador PJ.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
