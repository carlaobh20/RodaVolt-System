import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Car, ChevronRight, FileSignature, ShieldCheck, Wallet } from 'lucide-react';
import { formatMoeda, formatDataSimples } from '@/shared/lib/format';
import { useTheme } from '@/shared/hooks/themeContext';
import {
  CONTRATO_STATUS_LABEL,
  CONTRATO_PERIODICIDADE_LABEL,
  type ContratoStatus,
} from '@/features/contracts/types';
import { Secao, Linha, Pill, SkeletonPortal, ErroPortal, VazioPortal } from '../components/ui';
import { ZeVoltPassoAPasso } from '../components/ZeVoltGuia';
import { MeuDocumentoContrato } from '../components/MeuDocumentoContrato';
import { useMeuContrato } from '../hooks/useMeuContrato';
import { listMinhasAssinaturas, listMinhasVersoesContrato } from '../api/meuContratoJuridico';
import { fotoOficialDoVeiculo } from '../lib/veiculoVisual';
import type { MeuContrato } from '../api/meuContrato';

const TONS_AMBAR: ContratoStatus[] = ['renovacao', 'em_analise', 'aprovado', 'assinado'];
function tomStatus(status: ContratoStatus): 'verde' | 'ambar' | 'neutro' {
  if (status === 'ativo') return 'verde';
  if (TONS_AMBAR.includes(status)) return 'ambar';
  return 'neutro';
}

function ItemHistorico({ contrato }: { contrato: MeuContrato }) {
  const fim = contrato.data_fim_real ?? contrato.data_fim_prevista;
  const periodo = `${formatDataSimples(contrato.data_inicio)} — ${fim ? formatDataSimples(fim) : 'em aberto'}`;
  return (
    <div className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0">
      <span className="text-xs font-semibold text-[#5B7290]">{periodo}</span>
      <Pill tom={tomStatus(contrato.status)}>{CONTRATO_STATUS_LABEL[contrato.status]}</Pill>
    </div>
  );
}

export function MeuContratoPage() {
  const { isDark } = useTheme();
  const resultado = useMeuContrato();
  const versoesQuery = useQuery({
    queryKey: ['motorista-app', 'contrato-versoes'],
    queryFn: listMinhasVersoesContrato,
  });
  const assinaturasQuery = useQuery({
    queryKey: ['motorista-app', 'contrato-assinaturas'],
    queryFn: listMinhasAssinaturas,
  });

  if (resultado.isLoading) return <SkeletonPortal />;
  if (resultado.isError) return <ErroPortal onRetry={() => window.location.reload()} />;

  const contrato = resultado.contratoAtivo;
  if (!contrato) {
    return (
      <div className="space-y-4">
        <h1 className="text-xl font-extrabold text-[#0F1D33] dark:text-white">Meu contrato</h1>
        <VazioPortal>Nenhum contrato encontrado. Fale com a central RodaVolt em Suporte.</VazioPortal>
      </div>
    );
  }

  const veiculo = contrato.veiculo;
  const nomeVeiculo = `${veiculo.marca?.nome ?? ''} ${veiculo.modelo?.nome ?? ''}`.trim() || 'Veículo Elétrico';
  const fotoCarro = fotoOficialDoVeiculo(veiculo.marca?.nome, veiculo.modelo?.nome, isDark);

  const versaoAtual = versoesQuery.data?.[0];
  const assinaturaAtual = assinaturasQuery.data?.find((a) => a.contrato_versao_id === versaoAtual?.id);
  const pendenteAssinatura = Boolean(
    versaoAtual?.status === 'aguardando_assinatura' &&
      assinaturaAtual &&
      ['enviado', 'visualizado'].includes(assinaturaAtual.status),
  );

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-extrabold text-[#0F1D33] dark:text-white">Meu contrato</h1>

      {/* Hero Executivo do Contrato (padrão claro/escuro do sistema) */}
      <section className="overflow-hidden rounded-3xl border border-[#C5DFFF] bg-gradient-to-br from-white via-[#F4F9FF] to-[#E3F0FF] p-4 text-[#0F1D33] shadow-[0_8px_24px_rgba(27,111,219,0.09)] dark:border-sky-400/35 dark:from-[#050E20] dark:via-[#0B2246] dark:to-[#124998] dark:text-white dark:shadow-[0_12px_30px_rgba(6,24,58,0.4)]">
        <div className="flex items-start justify-between gap-2">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#CFE3FF] bg-[#EAF3FF] px-2.5 py-0.5 text-[11px] font-bold text-brand-700 dark:border-cyan-300/35 dark:bg-white/10 dark:text-cyan-200">
              <FileSignature className="h-3 w-3 text-brand-600 dark:text-[#00D4FF]" aria-hidden />
              {CONTRATO_STATUS_LABEL[contrato.status]}
            </span>
            <p className="mt-2.5 text-2xl font-black tabular-nums text-[#0F1D33] dark:text-white">
              {formatMoeda(contrato.valor_periodico)}
              <span className="text-sm font-semibold text-[#5B7290] dark:text-sky-200">
                /{CONTRATO_PERIODICIDADE_LABEL[contrato.periodicidade].toLowerCase()}
              </span>
            </p>
            <p className="mt-0.5 text-xs text-[#4A6282] dark:text-sky-100/85">
              {contrato.dia_vencimento != null ? `Vencimento todo dia ${contrato.dia_vencimento}` : 'Vencimento conforme plano'}
              {' · '}Início {formatDataSimples(contrato.data_inicio)}
            </p>
          </div>
          <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-[#CFE3FF] bg-white/90 text-brand-600 dark:border-cyan-300/30 dark:bg-white/10 dark:text-[#00E5FF]">
            <ShieldCheck className="h-5 w-5" aria-hidden />
          </span>
        </div>

        <div className="mt-3 grid grid-cols-2 gap-2">
          <Link
            to="/motorista/pagamentos"
            className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl bg-brand-600 text-xs font-extrabold text-white transition-colors hover:bg-brand-700 dark:bg-[#00D4FF] dark:text-[#041226] dark:hover:bg-[#3CE1FF]"
          >
            <Wallet className="h-3.5 w-3.5" aria-hidden />
            Ver pagamentos
          </Link>
          <Link
            to="/motorista/carro"
            className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl border border-[#CFE3FF] bg-white/90 text-xs font-bold text-[#0F1D33] transition-colors hover:bg-[#EAF3FF] dark:border-cyan-300/35 dark:bg-white/10 dark:text-white dark:hover:bg-white/20"
          >
            <Car className="h-3.5 w-3.5 text-brand-600 dark:text-[#00E5FF]" aria-hidden />
            Meu carro
          </Link>
        </div>
      </section>

      {/* Guia passo a passo do Zé Volt */}
      {pendenteAssinatura ? (
        <ZeVoltPassoAPasso
          tom="ambar"
          badge="Zé Volt · Ação necessária"
          titulo="Seu contrato está pronto para assinatura digital!"
          instrucao="Assinar pelo app leva menos de 1 minuto e já libera seu status direto no painel jurídico da RodaVolt."
          passos={[
            'Toque em “Ler o documento” abaixo para conferir todas as cláusulas.',
            'Confira a placa do veículo, o valor semanal e as condições do plano.',
            'Toque em “Li e aceito — assinar” para registrar com selo de integridade SHA-256.',
          ]}
        />
      ) : (
        <ZeVoltPassoAPasso
          tom="verde"
          badge="Zé Volt · Contrato seguro"
          titulo="Tudo transparente e arquivado no seu celular"
          instrucao="Você pode abrir o texto completo, conferir aditivos ou salvar/imprimir o PDF oficial com código de autenticidade sempre que precisar."
        />
      )}

      {/* Documento Jurídico (leitura, PDF/impressão, assinatura digital e aditivos) */}
      <MeuDocumentoContrato />

      <Secao titulo="Condições do plano" acao={<Pill tom={tomStatus(contrato.status)}>{CONTRATO_STATUS_LABEL[contrato.status]}</Pill>}>
        <div className="divide-y divide-[#EDF4FF]">
          <Linha
            label="Valor"
            value={`${formatMoeda(contrato.valor_periodico)}/${CONTRATO_PERIODICIDADE_LABEL[contrato.periodicidade].toLowerCase()}`}
          />
          <Linha
            label="Dia de vencimento"
            value={contrato.dia_vencimento != null ? `Todo dia ${contrato.dia_vencimento}` : 'Não definido'}
          />
          <Linha label="Início" value={formatDataSimples(contrato.data_inicio)} />
          <Linha
            label="Término previsto"
            value={contrato.data_fim_prevista ? formatDataSimples(contrato.data_fim_prevista) : 'Indeterminado'}
          />
        </div>
      </Secao>

      <Secao titulo="Veículo vinculado">
        <div className="flex items-center gap-3">
          {fotoCarro && (
            <img
              src={fotoCarro}
              alt={nomeVeiculo}
              className="h-14 w-20 shrink-0 rounded-xl border border-[#CFE3FF] object-cover"
            />
          )}
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-extrabold text-[#0F1D33] dark:text-white">{nomeVeiculo}</p>
            <p className="text-xs font-semibold text-[#5B7290]">Placa {veiculo.placa}</p>
            <Link
              to="/motorista/carro"
              className="mt-1 inline-flex items-center gap-0.5 text-xs font-bold text-brand-600 hover:underline dark:text-cyan-300"
            >
              Ver detalhes do carro <ChevronRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </Secao>

      {resultado.historico.length > 0 && (
        <Secao titulo="Contratos anteriores">
          <div className="divide-y divide-[#EDF4FF]">
            {resultado.historico.map((c) => (
              <ItemHistorico key={c.id} contrato={c} />
            ))}
          </div>
        </Secao>
      )}
    </div>
  );
}
