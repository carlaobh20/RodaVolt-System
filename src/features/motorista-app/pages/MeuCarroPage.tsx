import { Link } from 'react-router-dom';
import { Car, ClipboardCheck, FileSignature, LifeBuoy, Wrench } from 'lucide-react';
import { formatKm } from '@/shared/lib/format';
import { VEICULO_STATUS_LABEL, VEICULO_CATEGORIA_LABEL } from '@/features/frota/types';
import { Secao, Linha, Pill, SkeletonPortal, ErroPortal } from '../components/ui';
import { ZeVoltDica } from '../components/ZeVoltGuia';
import { useMeuContrato } from '../hooks/useMeuContrato';

export function MeuCarroPage() {
  const resultado = useMeuContrato();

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

  // Progresso até a próxima revisão preventiva a cada 10.000 km
  const kmAtual = veiculo.quilometragem ?? 0;
  const proximaRevisaoKm = Math.ceil((kmAtual + 1) / 10000) * 10000;
  const faltaRevisaoKm = Math.max(0, proximaRevisaoKm - kmAtual);
  const kmNoCiclo = kmAtual % 10000;
  const pctRevisao = Math.min(100, Math.round((kmNoCiclo / 10000) * 100));

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-extrabold text-[#0F1D33] dark:text-white">Meu carro</h1>

      {/* Hero do Veículo Elétrico */}
      <section className="relative overflow-hidden rounded-3xl border border-sky-400/35 bg-gradient-to-br from-[#050E20] via-[#0B2246] to-[#1352A8] p-4 text-white shadow-[0_12px_30px_rgba(6,24,58,0.4)]">
        <div
          aria-hidden
          className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full bg-[#00D4FF]/20 blur-2xl"
        />
        <div className="relative flex items-start justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan-300/35 bg-white/10 px-2.5 py-0.5 text-[11px] font-bold text-cyan-200">
              <Car className="h-3 w-3 text-[#00D4FF]" aria-hidden />
              {VEICULO_STATUS_LABEL[veiculo.status]}
            </span>
            <h2 className="mt-2 text-lg font-extrabold leading-tight text-white">{nomeVeiculo}</h2>
            <p className="mt-0.5 text-xs text-sky-100/90">
              Placa <strong className="font-extrabold text-white">{veiculo.placa}</strong> · {formatKm(kmAtual)}
            </p>
          </div>
          <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-cyan-300/30 bg-white/10 text-[#00D4FF]">
            <Car className="h-5 w-5" aria-hidden />
          </span>
        </div>

        {/* Barra de revisão preventiva */}
        <div className="relative mt-4 rounded-2xl border border-white/15 bg-[#040D1E]/55 p-3">
          <div className="flex items-center justify-between gap-2 text-[11px]">
            <span className="inline-flex items-center gap-1 font-semibold text-sky-100">
              <Wrench className="h-3.5 w-3.5 text-[#00D4FF]" aria-hidden />
              Próxima revisão ({formatKm(proximaRevisaoKm)})
            </span>
            <strong className="tabular-nums text-[#00E5FF]">Faltam {formatKm(faltaRevisaoKm)}</strong>
          </div>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/15">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#2389FF] to-[#00E5FF]"
              style={{ width: `${pctRevisao}%` }}
            />
          </div>
        </div>

        {/* 3 ações rápidas do carro */}
        <div className="relative mt-3 grid grid-cols-3 gap-2">
          <Link
            to="/motorista/vistorias/nova"
            className="inline-flex h-9 items-center justify-center gap-1 rounded-xl bg-[#00D4FF] px-2 text-[11px] font-extrabold text-[#041226] transition hover:bg-[#3CE1FF] dark:bg-[#00D4FF] dark:text-[#041226]"
          >
            <ClipboardCheck className="h-3.5 w-3.5 shrink-0" aria-hidden />
            Vistoria
          </Link>
          <Link
            to="/motorista/contrato"
            className="inline-flex h-9 items-center justify-center gap-1 rounded-xl border border-cyan-300/35 bg-white/10 px-2 text-[11px] font-bold text-white transition hover:bg-white/20 dark:bg-white/10 dark:text-white"
          >
            <FileSignature className="h-3.5 w-3.5 shrink-0 text-[#00E5FF]" aria-hidden />
            Contrato
          </Link>
          <Link
            to="/motorista/suporte"
            className="inline-flex h-9 items-center justify-center gap-1 rounded-xl border border-cyan-300/35 bg-white/10 px-2 text-[11px] font-bold text-white transition hover:bg-white/20 dark:bg-white/10 dark:text-white"
          >
            <LifeBuoy className="h-3.5 w-3.5 shrink-0 text-[#00E5FF]" aria-hidden />
            Suporte
          </Link>
        </div>
      </section>

      {faltaRevisaoKm <= 1200 && kmAtual > 0 && (
        <ZeVoltDica
          titulo="Zé Volt · Revisão preventiva"
          mensagem={`Seu elétrico está a ${formatKm(faltaRevisaoKm)} da revisão de ${formatKm(proximaRevisaoKm)}. Agende pelo suporte — a revisão preventiva é inclusa no seu plano!`}
          acaoLabel="Agendar revisão"
          acaoTo="/motorista/suporte"
          tom="ambar"
        />
      )}

      <Secao titulo="Veículo">
        <div className="divide-y divide-neutral-100 dark:divide-white/5">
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
        <div className="divide-y divide-neutral-100 dark:divide-white/5">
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
