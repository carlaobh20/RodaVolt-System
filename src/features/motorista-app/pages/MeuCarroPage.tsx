import { Link } from 'react-router-dom';
import {
  BatteryCharging,
  Camera,
  Car,
  ExternalLink,
  FileSignature,
  LifeBuoy,
  MapPin,
  PlugZap,
  Wrench,
  Zap,
} from 'lucide-react';
import { formatKm } from '@/shared/lib/format';
import { VEICULO_STATUS_LABEL, VEICULO_CATEGORIA_LABEL } from '@/features/frota/types';
import eletropostoImg from '@/features/landing/assets/eletroposto-rodavolt.jpg';
import { Secao, Linha, Pill, SkeletonPortal, ErroPortal } from '../components/ui';
import { ZeVoltDica } from '../components/ZeVoltGuia';
import { useMeuContrato } from '../hooks/useMeuContrato';
import { useLocalizacaoApp } from '../lib/localizacaoContext';
import {
  calcularRevisaoPreventiva,
  fotoOficialDoVeiculo,
  urlEletropostosProximos,
} from '../lib/veiculoVisual';

export function MeuCarroPage() {
  const resultado = useMeuContrato();
  const loc = useLocalizacaoApp();

  if (resultado.isLoading) return <SkeletonPortal />;
  if (resultado.isError) return <ErroPortal onRetry={() => window.location.reload()} />;

  const contrato = resultado.contratoAtivo;
  if (!contrato) {
    return (
      <div className="space-y-4">
        <h1 className="text-xl font-extrabold text-[#0F1D33] dark:text-white">Meu carro</h1>
        <ZeVoltDica
          titulo="Zé Volt · Meu carro"
          mensagem="Ainda não há um veículo elétrico vinculado ao seu contrato ativo. Assim que a RodaVolt liberar seu carro, placa, km, vistorias e revisão aparecem aqui."
          acaoLabel="Falar com suporte"
          acaoTo="/motorista/suporte"
        />
      </div>
    );
  }

  const veiculo = contrato.veiculo;
  const nomeVeiculo = `${veiculo.marca?.nome ?? ''} ${veiculo.modelo?.nome ?? ''}`.trim() || 'Veículo Elétrico';
  const tomVeiculo = veiculo.status === 'alugado' || veiculo.status === 'disponivel' ? 'verde' : 'neutro';
  const fotoCarro = fotoOficialDoVeiculo(veiculo.marca?.nome, veiculo.modelo?.nome);
  const rev = calcularRevisaoPreventiva(veiculo.quilometragem ?? 0);

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-extrabold text-[#0F1D33] dark:text-white">Meu carro</h1>

      {/* Hero do Veículo Elétrico com foto oficial */}
      <section className="overflow-hidden rounded-3xl border border-sky-400/35 bg-gradient-to-br from-[#050E20] via-[#0B2246] to-[#1352A8] text-white shadow-[0_14px_34px_rgba(6,24,58,0.45)]">
        {fotoCarro && (
          <div className="relative h-40 w-full overflow-hidden bg-[#040B18]">
            <img src={fotoCarro} alt={nomeVeiculo} className="h-full w-full object-cover object-center" />
            <div className="absolute inset-0 bg-gradient-to-t from-[#050E20] via-[#050E20]/25 to-transparent" />
            <div className="absolute left-3.5 top-3 flex items-center gap-1.5">
              <span className="inline-flex items-center gap-1 rounded-full border border-emerald-300/40 bg-emerald-500/25 px-2.5 py-0.5 text-[10px] font-extrabold text-emerald-100 backdrop-blur-sm">
                <Car className="h-3 w-3" aria-hidden />
                {VEICULO_STATUS_LABEL[veiculo.status]}
              </span>
              <span className="rounded-full border border-white/25 bg-[#050E20]/80 px-2.5 py-0.5 text-[10px] font-black tracking-wider text-cyan-200 backdrop-blur-sm">
                {veiculo.placa}
              </span>
            </div>
          </div>
        )}

        <div className="p-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              {!fotoCarro && (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan-300/35 bg-white/10 px-2.5 py-0.5 text-[11px] font-bold text-cyan-200">
                  <Car className="h-3 w-3 text-[#00D4FF]" aria-hidden />
                  {VEICULO_STATUS_LABEL[veiculo.status]}
                </span>
              )}
              <h2 className="text-lg font-extrabold leading-tight text-white">{nomeVeiculo}</h2>
              <p className="mt-0.5 text-xs text-sky-100/90">
                Placa <strong className="font-extrabold text-white">{veiculo.placa}</strong> · {formatKm(rev.kmAtual)}
                {veiculo.autonomia_km ? ` · ${formatKm(veiculo.autonomia_km)} WLTP` : ''}
              </p>
            </div>
            {veiculo.capacidade_bateria_kwh != null && (
              <span className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-cyan-300/30 bg-white/10 px-2.5 py-1.5 text-xs font-extrabold tabular-nums text-[#00E5FF]">
                <BatteryCharging className="h-3.5 w-3.5" aria-hidden />
                {veiculo.capacidade_bateria_kwh} kWh
              </span>
            )}
          </div>

          {/* Barra de revisão preventiva */}
          <div className="mt-3.5 rounded-2xl border border-white/15 bg-[#040D1E]/55 p-3">
            <div className="flex items-center justify-between gap-2 text-[11px]">
              <span className="inline-flex items-center gap-1 font-semibold text-sky-100">
                <Wrench className="h-3.5 w-3.5 text-[#00D4FF]" aria-hidden />
                Próxima revisão ({formatKm(rev.proximaRevisaoKm)})
              </span>
              <strong className="tabular-nums text-[#00E5FF]">Faltam {formatKm(rev.faltaRevisaoKm)}</strong>
            </div>
            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/15">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#2389FF] to-[#00E5FF]"
                style={{ width: `${rev.pctRevisao}%` }}
              />
            </div>
          </div>

          {/* 4 ações rápidas do carro */}
          <div className="mt-3 grid grid-cols-2 gap-2">
            <Link
              to="/motorista/vistorias/nova"
              className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-[#00D4FF] px-3 text-xs font-extrabold text-[#041226] transition-colors hover:bg-[#3CE1FF] dark:bg-[#00D4FF] dark:text-[#041226]"
            >
              <Camera className="h-4 w-4 shrink-0" aria-hidden />
              Vistoria 360º
            </Link>
            <Link
              to="/motorista/suporte"
              className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border border-cyan-300/35 bg-white/10 px-3 text-xs font-extrabold text-white transition-colors hover:bg-white/20 dark:bg-white/10 dark:text-white"
            >
              <LifeBuoy className="h-4 w-4 shrink-0 text-[#00E5FF]" aria-hidden />
              Suporte 24h
            </Link>
            <Link
              to="/motorista/contrato"
              className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl border border-cyan-300/35 bg-white/10 px-2 text-xs font-bold text-white transition-colors hover:bg-white/20 dark:bg-white/10 dark:text-white"
            >
              <FileSignature className="h-3.5 w-3.5 shrink-0 text-[#00E5FF]" aria-hidden />
              Meu contrato
            </Link>
            <a
              href={urlEletropostosProximos(loc.latitude, loc.longitude)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl border border-cyan-300/35 bg-white/10 px-2 text-xs font-bold text-white transition-colors hover:bg-white/20 dark:bg-white/10 dark:text-white"
            >
              <PlugZap className="h-3.5 w-3.5 shrink-0 text-[#00E5FF]" aria-hidden />
              Eletropostos
            </a>
          </div>
        </div>
      </section>

      {rev.urgente && (
        <ZeVoltDica
          titulo="Zé Volt · Revisão preventiva"
          mensagem={`Seu elétrico está a ${formatKm(rev.faltaRevisaoKm)} da revisão de ${formatKm(rev.proximaRevisaoKm)}. Agende pelo suporte — a revisão preventiva é inclusa no seu plano!`}
          acaoLabel="Agendar revisão agora"
          acaoTo="/motorista/suporte"
          tom="ambar"
        />
      )}

      {/* Card Recarga & Eletropostos */}
      <Secao titulo="Recarga & Eletropostos">
        <div className="overflow-hidden rounded-2xl border border-[#DCEBFF] bg-[#061228] text-white">
          <div className="relative h-28 w-full overflow-hidden">
            <img
              src={eletropostoImg}
              alt="Hub Eletroposto RodaVolt Maringá"
              className="h-full w-full object-cover object-center"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#061228] via-[#061228]/35 to-transparent" />
            <span className="absolute left-3 top-2.5 inline-flex items-center gap-1 rounded-full border border-amber-300/40 bg-amber-400/20 px-2.5 py-0.5 text-[10px] font-extrabold text-amber-200 backdrop-blur-sm">
              <Zap className="h-3 w-3" aria-hidden />
              Hub RodaVolt · Maringá/PR (Em construção)
            </span>
          </div>
          <div className="p-3.5">
            <p className="text-xs leading-relaxed text-sky-100/90">
              Encontre carregadores rápidos DC e AC próximos da sua rota atual e lance cada recarga na sua Meta para acompanhar seu custo por km.
            </p>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <a
                href={urlEletropostosProximos(loc.latitude, loc.longitude)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-9 items-center justify-center gap-1 rounded-xl bg-[#00D4FF] px-2 text-xs font-extrabold text-[#041226]"
              >
                <MapPin className="h-3.5 w-3.5" aria-hidden />
                Ver no Mapa
                <ExternalLink className="h-3 w-3" aria-hidden />
              </a>
              <Link
                to="/motorista/meta?aba=hoje"
                className="inline-flex h-9 items-center justify-center gap-1 rounded-xl border border-cyan-300/35 bg-white/10 px-2 text-xs font-bold text-white"
              >
                <PlugZap className="h-3.5 w-3.5 text-[#00E5FF]" aria-hidden />
                Lançar recarga
              </Link>
            </div>
          </div>
        </div>
      </Secao>

      <ZeVoltDica
        titulo="Zé Volt · Cuidado com a bateria EV"
        mensagem="No dia a dia, manter a carga entre 20% e 80% acelera muito a recarga rápida DC e preserva a saúde da bateria do seu elétrico."
      />

      <Secao titulo="Ficha do veículo">
        <div className="divide-y divide-[#EDF4FF]">
          <Linha label="Modelo" value={nomeVeiculo} />
          <Linha label="Placa" value={veiculo.placa} />
          <Linha label="Cor" value={veiculo.cor ?? '—'} />
          <Linha label="Categoria" value={VEICULO_CATEGORIA_LABEL[veiculo.categoria]} />
          <Linha
            label="Ano"
            value={
              veiculo.ano_fabricacao === veiculo.ano_modelo
                ? String(veiculo.ano_fabricacao)
                : `${veiculo.ano_fabricacao}/${veiculo.ano_modelo}`
            }
          />
          <Linha label="Status" value={<Pill tom={tomVeiculo}>{VEICULO_STATUS_LABEL[veiculo.status]}</Pill>} />
        </div>
      </Secao>

      <Secao titulo="Uso e especificações">
        <div className="divide-y divide-[#EDF4FF]">
          <Linha label="Quilometragem" value={formatKm(veiculo.quilometragem)} />
          <Linha
            label="Autonomia"
            value={veiculo.autonomia_km != null ? formatKm(veiculo.autonomia_km) : 'Não informado'}
          />
          <Linha
            label="Bateria"
            value={veiculo.capacidade_bateria_kwh != null ? `${veiculo.capacidade_bateria_kwh} kWh` : 'Não informado'}
          />
          <Linha
            label="KM inicial do contrato"
            value={contrato.km_inicial != null ? formatKm(contrato.km_inicial) : 'Não informado'}
          />
        </div>
      </Secao>
    </div>
  );
}
