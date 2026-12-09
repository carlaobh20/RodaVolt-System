import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Check, Copy, Info, MessageCircle } from 'lucide-react';
import { empresa, linkWhatsApp } from '@/config/empresa';
import { formatMoeda, formatDataSimples } from '@/shared/lib/format';
import { Secao, Linha, Pill, SkeletonPortal, ErroPortal, VazioPortal } from '@/features/motorista-app/components/ui';
import { useMinhasCobrancas, useMeusPagamentos } from '@/features/motorista-app/hooks/useMotoristaApp';
import {
  statusDaCobranca,
  STATUS_COBRANCA_LABEL,
  type StatusCobranca,
} from '@/features/motorista-app/lib/statusCobranca';
import type { FormaPagamento } from '@/features/motorista-app/api/pagamentos';

// Épico 11 — App do Motorista. Detalhe de uma cobrança: termos + pagamento (se houver).
// Sem gateway: o backend não tem pagamento online, então nunca simulamos "Pagar agora".

// Tom da pill por status derivado.
const TOM_STATUS: Record<StatusCobranca, 'verde' | 'azul' | 'vermelho' | 'neutro'> = {
  pago: 'verde',
  em_aberto: 'azul',
  vencido: 'vermelho',
  cancelado: 'neutro',
};

// Rótulo pt-BR da forma de pagamento.
const FORMA_LABEL: Record<FormaPagamento, string> = {
  pix: 'PIX',
  boleto: 'Boleto',
  cartao: 'Cartão',
  dinheiro: 'Dinheiro',
  transferencia: 'Transferência',
};

export function CobrancaDetalhePage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const cobrancas = useMinhasCobrancas();
  const pagamentos = useMeusPagamentos();
  const [copiado, setCopiado] = useState(false);

  // Cabeçalho com botão voltar reutilizado nos vários estados.
  const Voltar = (
    <button
      onClick={() => navigate(-1)}
      className="inline-flex items-center gap-1 text-sm font-medium text-neutral-500 hover:text-neutral-900 dark:hover:text-neutral-100"
    >
      <ArrowLeft className="h-4 w-4" /> Voltar
    </button>
  );

  if (cobrancas.isLoading || pagamentos.isLoading) return <SkeletonPortal />;
  if (cobrancas.isError) return <ErroPortal onRetry={() => cobrancas.refetch()} />;

  const cobranca = (cobrancas.data ?? []).find((l) => l.id === id);

  if (!cobranca) {
    return (
      <div className="space-y-4">
        {Voltar}
        <VazioPortal>Cobrança não encontrada.</VazioPortal>
      </div>
    );
  }

  const status = statusDaCobranca(cobranca);
  const pagamento = (pagamentos.data ?? []).find((p) => p.lancamento_id === cobranca.id);

  return (
    <div className="space-y-4">
      {Voltar}

      <Secao titulo="Cobrança" acao={<Pill tom={TOM_STATUS[status]}>{STATUS_COBRANCA_LABEL[status]}</Pill>}>
        <p className="mb-2 text-base font-semibold text-neutral-900 dark:text-neutral-100">{cobranca.descricao}</p>
        <Linha label="Valor" value={formatMoeda(cobranca.valor)} />
        <Linha label="Vencimento" value={formatDataSimples(cobranca.data_prevista)} />
        <Linha label="Categoria" value={cobranca.categoria ?? '—'} />
      </Secao>

      {pagamento && (
        <Secao titulo="Pagamento">
          <Linha label="Data do pagamento" value={pagamento.data_pagamento ? formatDataSimples(pagamento.data_pagamento) : '—'} />
          <Linha label="Valor pago" value={formatMoeda(pagamento.valor)} />
          <Linha
            label="Forma de pagamento"
            value={pagamento.forma_pagamento ? FORMA_LABEL[pagamento.forma_pagamento] : '—'}
          />
        </Secao>
      )}

      {/* Sem pagamento online: quando a chave Pix oficial está configurada, mostra botão
          copiar; senão orienta o motorista a falar com a locadora (nunca simula cobrança). */}
      {status !== 'pago' && status !== 'cancelado' && (
        empresa.pixChave ? (
          <Secao titulo="Pagamento via Pix">
            <p className="text-xs text-neutral-500">
              Transfira o valor de <strong className="text-neutral-900">{formatMoeda(cobranca.valor)}</strong> e envie
              o comprovante para a locadora confirmar a baixa.
            </p>
            <div className="mt-2.5 flex items-center justify-between gap-2 rounded-xl border border-neutral-200 bg-neutral-50 px-3 py-2.5">
              <div className="min-w-0">
                <p className="text-[10px] font-semibold uppercase tracking-wide text-neutral-400">Chave Pix</p>
                <p className="truncate font-mono text-sm font-semibold text-neutral-900">{empresa.pixChave}</p>
                {empresa.pixFavorecido && <p className="truncate text-[11px] text-neutral-500">{empresa.pixFavorecido}</p>}
              </div>
              <button
                type="button"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(empresa.pixChave);
                    setCopiado(true);
                    window.setTimeout(() => setCopiado(false), 2500);
                  } catch {
                    setCopiado(false);
                  }
                }}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-brand-600 px-3 py-2 text-xs font-semibold text-white hover:bg-brand-700"
              >
                {copiado ? <Check className="h-3.5 w-3.5" aria-hidden /> : <Copy className="h-3.5 w-3.5" aria-hidden />}
                {copiado ? 'Copiado' : 'Copiar'}
              </button>
            </div>
            {linkWhatsApp(`Olá! Segue comprovante do pagamento "${cobranca.descricao}" (${formatMoeda(cobranca.valor)}).`) && (
              <a
                href={linkWhatsApp(`Olá! Segue comprovante do pagamento "${cobranca.descricao}" (${formatMoeda(cobranca.valor)}).`)!}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-2.5 inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-neutral-200 bg-white py-2 text-xs font-semibold text-neutral-700 hover:bg-neutral-50"
              >
                <MessageCircle className="h-3.5 w-3.5 text-emerald-600" aria-hidden />
                Enviar comprovante pelo WhatsApp
              </a>
            )}
          </Secao>
        ) : (
          <div className="flex items-start gap-2 rounded-2xl border border-dashed border-neutral-200 p-4 text-sm text-neutral-500 dark:border-white/10">
            <Info className="mt-0.5 h-4 w-4 shrink-0" />
            <p>Para pagar, fale com a locadora.</p>
          </div>
        )
      )}

      <Link to="/motorista/pagamentos" className="block text-center text-sm font-semibold text-brand-600 hover:underline">
        Ver todas as cobranças
      </Link>
    </div>
  );
}
