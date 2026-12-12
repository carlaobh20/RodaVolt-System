import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  BookOpenCheck,
  CheckCircle2,
  ClipboardCheck,
  Download,
  FileCheck2,
  Gavel,
  Layers,
  Save,
  Sparkles,
} from 'lucide-react';
import { Badge } from '@/shared/components/ui/badge';
import { Button, buttonVariants } from '@/shared/components/ui/button';
import { Card } from '@/shared/components/ui/card';
import { Input } from '@/shared/components/ui/input';
import { Label } from '@/shared/components/ui/label';
import { Select } from '@/shared/components/ui/select';
import { Textarea } from '@/shared/components/ui/textarea';
import { toast, extrairMensagemDeErro } from '@/shared/components/ui/toast';
import { formatDataSimples } from '@/shared/lib/format';
import { cn } from '@/shared/lib/utils';
import { useCurrentUsuario } from '@/shared/hooks/useCurrentUsuario';
import { ContratosNavBar } from '../../components/ContratosNavBar';
import { corpoMinutaMaster } from '../minutaMaster';
import { extrairPendenciasJuridicas, type PendenciaJuridicaMinuta } from '../pendenciasMinuta';
import { useTemplatesJuridico } from '../hooks';
import { useParametrosJuridicos, useSaveParametro } from '../hooksFase3';
import { instalarEPublicarContratoMaster } from '../apiBiblioteca';
import { BIBLIOTECA } from '../biblioteca';
import { auditoriaCruzada, calcularIndiceCompletude } from '../qa';
import {
  CONFLITOS_POTENCIAIS,
  MATRIZ_COBERTURA,
  PRIORIDADE_LABEL,
  prioridadePendencia,
  type PrioridadeOperacional,
} from '../qaBiblioteca';
import {
  CHAVE_PARAMETRO_PLAYBOOK,
  DECISAO_USO_LABEL,
  SITUACOES_PLAYBOOK,
  resolverPlaybook,
  type DecisaoUsoDocumento,
  type MapaDecisoesPlaybook,
} from '../playbookDocumentos';

type AbaSalaAdvogado = 'playbook' | 'clausulas';

type DecisaoPendencia = {
  status: 'pendente' | 'em_analise' | 'resolvida';
  decisao?: string;
  texto_aprovado?: string;
  observacao?: string;
  responsavel?: string;
  data?: string;
};

const STATUS_LABEL: Record<DecisaoPendencia['status'], string> = {
  pendente: 'Pendente',
  em_analise: 'Em análise',
  resolvida: 'Resolvida',
};

export function JuridicoSalaAdvogadoPage() {
  const { data: usuario } = useCurrentUsuario();
  const empresaId = usuario?.empresa_id ?? undefined;
  const qc = useQueryClient();
  const { data: parametros } = useParametrosJuridicos();
  const { data: templatesDb } = useTemplatesJuridico();
  const salvar = useSaveParametro();

  const [aba, setAba] = useState<AbaSalaAdvogado>('playbook');
  const [filtroPrioridade, setFiltroPrioridade] = useState<PrioridadeOperacional | 'todas'>('todas');
  const [termoAberto, setTermoAberto] = useState<string | null>(null);
  const [aberta, setAberta] = useState<number | null>(null);
  const [form, setForm] = useState<{
    status: DecisaoPendencia['status'];
    decisao: string;
    texto: string;
    obs: string;
    resp: string;
  }>({
    status: 'em_analise',
    decisao: '',
    texto: '',
    obs: '',
    resp: '',
  });

  // ===== Playbook Oficial por Situação (persistido em juridico_parametros) =====
  const decisoesPlaybook = useMemo<MapaDecisoesPlaybook>(() => {
    const param = parametros?.find((p) => p.chave === CHAVE_PARAMETRO_PLAYBOOK);
    if (!param?.valor || typeof param.valor !== 'object') return {};
    return param.valor as MapaDecisoesPlaybook;
  }, [parametros]);

  const playbook = useMemo(() => resolverPlaybook(decisoesPlaybook), [decisoesPlaybook]);

  const templatesPorNome = useMemo(() => {
    const map = new Map<string, { id: string; status: string; versao: number }>();
    for (const t of templatesDb ?? []) {
      map.set(t.nome, { id: t.id, status: t.status, versao: t.versao_template });
    }
    return map;
  }, [templatesDb]);

  const resumoPlaybook = useMemo(() => {
    const obrigatorios = playbook.filter((d) => d.decisaoAtual === 'obrigatorio').length;
    const sobDemanda = playbook.filter((d) => d.decisaoAtual === 'quando_ocorrer').length;
    const naoUsar = playbook.filter((d) => d.decisaoAtual === 'nao_usar').length;
    const instalados = playbook.filter((d) => templatesPorNome.has(d.entrada.nome)).length;
    return { obrigatorios, sobDemanda, naoUsar, instalados, total: playbook.length };
  }, [playbook, templatesPorNome]);

  const instalarBibliotecaOficial = useMutation({
    mutationFn: () => instalarEPublicarContratoMaster(empresaId!),
    onSuccess: () => {
      toast.success(
        'Biblioteca Oficial RodaVolt instalada',
        'Todos os modelos foram carregados e o Contrato Master está publicado.'
      );
      qc.invalidateQueries({ queryKey: ['juridico'] });
    },
    onError: (e) => toast.error('Erro ao instalar biblioteca', extrairMensagemDeErro(e)),
  });

  function alterarDecisaoDocumento(slug: string, novaDecisao: DecisaoUsoDocumento) {
    if (!empresaId) return;
    const proximoMapa: MapaDecisoesPlaybook = {
      ...decisoesPlaybook,
      [slug]: novaDecisao,
    };
    salvar.mutate(
      {
        empresaId,
        chave: CHAVE_PARAMETRO_PLAYBOOK,
        valor: proximoMapa,
        usuarioId: usuario?.id,
      },
      {
        onSuccess: () => {
          const item = playbook.find((d) => d.slug === slug);
          toast.success(
            'Playbook atualizado',
            `${item?.entrada.nome ?? 'Documento'} definido como "${DECISAO_USO_LABEL[novaDecisao]}".`
          );
        },
        onError: (e) => toast.error('Não foi possível salvar a decisão', extrairMensagemDeErro(e)),
      }
    );
  }

  // ===== Revisão de Cláusulas & Auditoria (aba 2) =====
  const pendencias = extrairPendenciasJuridicas(corpoMinutaMaster());
  const prioridadeDe = (p: PendenciaJuridicaMinuta) => prioridadePendencia(`${p.secao} ${p.trecho}`);
  const pendenciasFiltradas = pendencias.filter(
    (p) => filtroPrioridade === 'todas' || prioridadeDe(p) === filtroPrioridade
  );

  const termosBiblioteca = BIBLIOTECA.filter((e) => e.categoria !== 'contrato');
  const pendenciasPorTermo = termosBiblioteca.map((e) => ({
    entrada: e,
    pendencias: extrairPendenciasJuridicas(e.corpo),
  }));
  const totalPendencias = pendencias.length + pendenciasPorTermo.reduce((acc, t) => acc + t.pendencias.length, 0);
  const conflitosAbertos = CONFLITOS_POTENCIAIS.filter((c) => c.status === 'aberto');
  const masterDb = (templatesDb ?? []).find((t) => t.tipo === 'contrato');
  const termosDb = (templatesDb ?? []).filter((t) => t.tipo !== 'contrato' && t.status !== 'arquivado');
  const alertasCruzados = masterDb
    ? auditoriaCruzada(
        masterDb.corpo,
        termosDb.map((t) => ({ nome: t.nome, corpo: t.corpo }))
      )
    : auditoriaCruzada(
        BIBLIOTECA[0].corpo,
        termosBiblioteca.map((e) => ({ nome: e.nome, corpo: e.corpo }))
      );
  const indice = calcularIndiceCompletude({
    temas: MATRIZ_COBERTURA,
    conflitosAbertos: conflitosAbertos.length,
    pendenciasJuridicas: totalPendencias,
    documentos: BIBLIOTECA.map((e) => ({ nome: e.nome, corpo: e.corpo })),
  });

  const decisaoDe = (ordem: number): DecisaoPendencia => {
    const p = parametros?.find((x) => x.chave === `minuta_pendencia_${ordem}`);
    return (p?.valor as DecisaoPendencia) ?? { status: 'pendente' };
  };

  const abrir = (p: PendenciaJuridicaMinuta) => {
    const d = decisaoDe(p.ordem);
    setForm({
      status: d.status === 'pendente' ? 'em_analise' : d.status,
      decisao: d.decisao ?? '',
      texto: d.texto_aprovado ?? '',
      obs: d.observacao ?? '',
      resp: d.responsavel ?? '',
    });
    setAberta(p.ordem);
  };

  const gravar = (ordem: number) => {
    if (!empresaId) return;
    salvar.mutate(
      {
        empresaId,
        chave: `minuta_pendencia_${ordem}`,
        valor: {
          status: form.status,
          decisao: form.decisao || undefined,
          texto_aprovado: form.texto || undefined,
          observacao: form.obs || undefined,
          responsavel: form.resp || undefined,
          data: new Date().toISOString(),
        },
        usuarioId: usuario?.id,
      },
      {
        onSuccess: () => {
          toast.success('Decisão registrada', `Pendência ${ordem}: ${STATUS_LABEL[form.status]}`);
          setAberta(null);
        },
        onError: (e) => toast.error('Não foi possível registrar', extrairMensagemDeErro(e)),
      }
    );
  };

  const resolvidas = pendencias.filter((p) => decisaoDe(p.ordem).status === 'resolvida').length;

  return (
    <div className="mx-auto max-w-7xl space-y-6 p-4 sm:p-6 lg:p-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold tracking-tight text-[#0F1D33]">
            <Gavel className="h-6 w-6 text-brand-600" aria-hidden /> Sala do Advogado
          </h1>
          <p className="mt-1 max-w-3xl text-sm text-[#5B7290]">
            Defina exatamente quais documentos a RodaVolt utiliza em cada situação da operação e registre as decisões
            jurídicas das cláusulas com seu advogado.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {resumoPlaybook.instalados < resumoPlaybook.total && empresaId && (
            <Button
              size="sm"
              disabled={instalarBibliotecaOficial.isPending}
              onClick={() => instalarBibliotecaOficial.mutate()}
            >
              <Sparkles className="h-3.5 w-3.5" />
              {instalarBibliotecaOficial.isPending ? 'Instalando…' : 'Instalar Biblioteca Oficial'}
            </Button>
          )}
          <Link to="/juridico/pacote-advogado" className={buttonVariants({ variant: 'outline', size: 'sm' })}>
            <Download className="h-3.5 w-3.5" /> Pacote p/ Advogado
          </Link>
          <Link to="/juridico/templates" className={buttonVariants({ variant: 'outline', size: 'sm' })}>
            <Layers className="h-3.5 w-3.5" /> Editar Templates
          </Link>
        </div>
      </div>

      <ContratosNavBar />

      {/* Seletor de Abas da Sala do Advogado */}
      <div
        role="tablist"
        aria-label="Seções da Sala do Advogado"
        className="inline-flex rounded-xl border border-[#D4E6FF] bg-white p-1 shadow-xs"
      >
        <button
          type="button"
          role="tab"
          aria-selected={aba === 'playbook'}
          onClick={() => setAba('playbook')}
          className={cn(
            'inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors',
            aba === 'playbook'
              ? 'bg-brand-600 text-white shadow-xs'
              : 'text-[#526987] hover:bg-[#F3F8FF] hover:text-[#0F1D33]'
          )}
        >
          <BookOpenCheck className="h-3.5 w-3.5" />
          Matriz de Documentos por Situação ({resumoPlaybook.obrigatorios} obrigatórios)
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={aba === 'clausulas'}
          onClick={() => setAba('clausulas')}
          className={cn(
            'inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors',
            aba === 'clausulas'
              ? 'bg-brand-600 text-white shadow-xs'
              : 'text-[#526987] hover:bg-[#F3F8FF] hover:text-[#0F1D33]'
          )}
        >
          <ClipboardCheck className="h-3.5 w-3.5" />
          Revisão de Cláusulas & Auditoria ({resolvidas}/{pendencias.length})
        </button>
      </div>

      {aba === 'playbook' ? (
        <div className="space-y-6">
          {/* Resumo executivo da conclusão documental */}
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Card className="p-4">
              <p className="text-xs font-medium text-[#5B7290]">Documentos obrigatórios (kit padrão)</p>
              <p className="mt-1.5 text-2xl font-bold text-emerald-600 tabular-nums">
                {resumoPlaybook.obrigatorios}
              </p>
              <p className="mt-0.5 text-[11px] text-[#647B99]">Usados em toda locação/entrega/devolução</p>
            </Card>
            <Card className="p-4">
              <p className="text-xs font-medium text-[#5B7290]">Documentos sob demanda</p>
              <p className="mt-1.5 text-2xl font-bold text-brand-600 tabular-nums">{resumoPlaybook.sobDemanda}</p>
              <p className="mt-0.5 text-[11px] text-[#647B99]">Emitidos só quando ocorrer o evento</p>
            </Card>
            <Card className="p-4">
              <p className="text-xs font-medium text-[#5B7290]">Templates prontos no sistema</p>
              <p className="mt-1.5 text-2xl font-bold text-[#0F1D33] tabular-nums">
                {resumoPlaybook.instalados}/{resumoPlaybook.total}
              </p>
              <p className="mt-0.5 text-[11px] text-[#647B99]">Instalados para preenchimento automático</p>
            </Card>
            <Card className="p-4">
              <p className="text-xs font-medium text-[#5B7290]">Descartados / Não adotados</p>
              <p className="mt-1.5 text-2xl font-bold text-[#5B7290] tabular-nums">{resumoPlaybook.naoUsar}</p>
              <p className="mt-0.5 text-[11px] text-[#647B99]">Mantidos fora do fluxo operacional</p>
            </Card>
          </div>

          {/* Lista agrupada por situação real da operação */}
          <div className="space-y-5">
            {SITUACOES_PLAYBOOK.map((sit) => {
              const docsDaSituacao = playbook.filter((d) => d.situacao === sit.id);
              const qtdObrig = docsDaSituacao.filter((d) => d.decisaoAtual === 'obrigatorio').length;
              return (
                <Card key={sit.id} className="overflow-hidden">
                  <div className="border-b border-[#E4EEFF] bg-[#F6FAFF] px-5 py-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-brand-600 text-xs font-bold text-white">
                          {sit.ordem}
                        </span>
                        <div>
                          <h2 className="text-base font-bold text-[#0F1D33]">{sit.titulo}</h2>
                          <p className="text-xs text-[#5B7290]">{sit.subtitulo}</p>
                        </div>
                      </div>
                      <Badge variant={qtdObrig > 0 ? 'success' : 'secondary'}>
                        {qtdObrig} obrigatório(s) · {docsDaSituacao.length} modelo(s)
                      </Badge>
                    </div>
                    <p className="mt-2.5 rounded-lg border border-[#DCEBFF] bg-white px-3 py-2 text-xs text-[#4B617E]">
                      <strong className="text-[#0F1D33]">Conclusão prática:</strong> {sit.dicaPratica}
                    </p>
                  </div>

                  <div className="divide-y divide-[#EEF4FF]">
                    {docsDaSituacao.map((doc) => {
                      const infoDb = templatesPorNome.get(doc.entrada.nome);
                      return (
                        <div
                          key={doc.slug}
                          className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
                        >
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <FileCheck2 className="h-4 w-4 shrink-0 text-brand-600" />
                              <span className="text-sm font-bold text-[#0F1D33]">{doc.entrada.nome}</span>
                              {doc.geraAutomaticoNaContratacao && (
                                <Badge variant="info">Preenchimento automático</Badge>
                              )}
                              {infoDb ? (
                                <Badge variant={infoDb.status === 'publicado' ? 'success' : 'secondary'}>
                                  {infoDb.status === 'publicado'
                                    ? `Publicado v${infoDb.versao}`
                                    : `Instalado (rascunho v${infoDb.versao})`}
                                </Badge>
                              ) : (
                                <Badge variant="warning">Não instalado ainda</Badge>
                              )}
                            </div>
                            <p className="mt-1 text-xs leading-relaxed text-[#5B7290]">{doc.quandoUsar}</p>
                          </div>

                          <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                            {(['obrigatorio', 'quando_ocorrer', 'nao_usar'] as DecisaoUsoDocumento[]).map((opcao) => {
                              const ativa = doc.decisaoAtual === opcao;
                              return (
                                <button
                                  key={opcao}
                                  type="button"
                                  disabled={salvar.isPending || !empresaId}
                                  onClick={() => alterarDecisaoDocumento(doc.slug, opcao)}
                                  className={cn(
                                    'rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors',
                                    ativa
                                      ? opcao === 'obrigatorio'
                                        ? 'border-emerald-500 bg-emerald-600 text-white'
                                        : opcao === 'quando_ocorrer'
                                          ? 'border-brand-500 bg-brand-600 text-white'
                                          : 'border-slate-500 bg-slate-600 text-white'
                                      : 'border-[#DCEBFF] bg-[#F8FBFF] text-[#526987] hover:border-brand-400 hover:text-[#0F1D33]'
                                  )}
                                >
                                  {DECISAO_USO_LABEL[opcao]}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </Card>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Índice de completude documental */}
          <Card className="p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-[#647B99]">
                  Índice de completude documental
                </p>
                <p className="mt-0.5 text-xs text-[#5B7290]">
                  Organização do material para revisão jurídica (variáveis, cobertura e pendências da minuta master).
                </p>
              </div>
              <Badge variant={resolvidas === pendencias.length ? 'success' : 'warning'}>
                {resolvidas}/{pendencias.length} cláusulas decididas
              </Badge>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-6">
              {(
                [
                  ['Cobertura', `${indice.coberturaPct}%`],
                  ['Variáveis', `${indice.variaveisPct}%`],
                  ['Referências', `${indice.referenciasPct}%`],
                  ['Consistência', `${indice.consistenciaPct}%`],
                  ['Pendências', String(indice.pendenciasJuridicas)],
                  ['Conflitos abertos', String(indice.conflitosAbertos)],
                ] as const
              ).map(([rotulo, valor]) => (
                <div key={rotulo} className="rounded-xl border border-[#E4EEFF] bg-[#F8FBFF] p-3">
                  <p className="text-lg font-bold text-[#0F1D33] tabular-nums">{valor}</p>
                  <p className="text-[11px] text-[#647B99]">{rotulo}</p>
                </div>
              ))}
            </div>
          </Card>

          {/* Filtro por prioridade operacional */}
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="mr-1 text-xs font-medium text-[#5B7290]">Prioridade de revisão:</span>
            {(['todas', 'critico', 'alto', 'medio', 'baixo'] as const).map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setFiltroPrioridade(f)}
                className={cn(
                  'rounded-full border px-3 py-1 text-xs font-semibold transition-colors',
                  filtroPrioridade === f
                    ? 'border-brand-500 bg-brand-600 text-white'
                    : 'border-[#DCEBFF] bg-white text-[#526987] hover:border-brand-400'
                )}
              >
                {f === 'todas'
                  ? `Todas (${pendencias.length})`
                  : `${PRIORIDADE_LABEL[f]} (${pendencias.filter((p) => prioridadeDe(p) === f).length})`}
              </button>
            ))}
          </div>

          {/* Lista de pendências da Minuta Master */}
          <div className="space-y-3">
            {pendenciasFiltradas.length === 0 && (
              <p className="text-sm text-[#5B7290]">Nenhuma pendência nesta prioridade.</p>
            )}
            {pendenciasFiltradas.map((p) => {
              const d = decisaoDe(p.ordem);
              const abertaEsta = aberta === p.ordem;
              return (
                <Card key={p.ordem} className="overflow-hidden">
                  <button
                    type="button"
                    className="flex w-full items-start justify-between gap-3 px-4 py-3.5 text-left"
                    onClick={() => (abertaEsta ? setAberta(null) : abrir(p))}
                    aria-expanded={abertaEsta}
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#0F1D33]">
                        {p.ordem}. {p.secao}
                      </p>
                      <p className="mt-0.5 text-xs text-[#5B7290]">{p.trecho}</p>
                      {d.decisao && (
                        <p className="mt-1.5 flex items-center gap-1 text-xs font-medium text-emerald-700">
                          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden /> Decisão: {d.decisao}
                          {d.responsavel && ` (${d.responsavel}${d.data ? `, ${formatDataSimples(d.data)}` : ''})`}
                        </p>
                      )}
                    </div>
                    <span className="flex shrink-0 items-center gap-1.5">
                      <Badge
                        variant={
                          prioridadeDe(p) === 'critico'
                            ? 'destructive'
                            : prioridadeDe(p) === 'alto'
                              ? 'warning'
                              : 'outline'
                        }
                      >
                        {PRIORIDADE_LABEL[prioridadeDe(p)]}
                      </Badge>
                      <Badge
                        variant={d.status === 'resolvida' ? 'success' : d.status === 'em_analise' ? 'info' : 'warning'}
                      >
                        {STATUS_LABEL[d.status]}
                      </Badge>
                    </span>
                  </button>

                  {abertaEsta && (
                    <div className="space-y-3 border-t border-[#E4EEFF] bg-[#F8FBFF] px-4 py-4">
                      <div className="grid gap-3 md:grid-cols-2">
                        <div>
                          <Label>Status</Label>
                          <Select
                            className="mt-1"
                            value={form.status}
                            onChange={(e) =>
                              setForm((f) => ({ ...f, status: e.target.value as DecisaoPendencia['status'] }))
                            }
                          >
                            <option value="em_analise">Em análise</option>
                            <option value="resolvida">Resolvida</option>
                            <option value="pendente">Pendente</option>
                          </Select>
                        </div>
                        <div>
                          <Label>Responsável (advogado)</Label>
                          <Input
                            className="mt-1"
                            value={form.resp}
                            onChange={(e) => setForm((f) => ({ ...f, resp: e.target.value }))}
                            placeholder="Nome de quem decidiu"
                          />
                        </div>
                      </div>
                      <div>
                        <Label>Decisão</Label>
                        <Textarea
                          className="mt-1"
                          value={form.decisao}
                          onChange={(e) => setForm((f) => ({ ...f, decisao: e.target.value }))}
                          placeholder="Ex.: multa de mora 2% + juros 1% a.m., conforme art. …"
                        />
                      </div>
                      <div>
                        <Label>Texto aprovado para a cláusula (opcional)</Label>
                        <Textarea
                          className="mt-1 font-mono text-xs"
                          value={form.texto}
                          onChange={(e) => setForm((f) => ({ ...f, texto: e.target.value }))}
                          placeholder="Redação final aprovada para atualizar o template…"
                        />
                      </div>
                      <div>
                        <Label>Observações</Label>
                        <Textarea
                          className="mt-1"
                          value={form.obs}
                          onChange={(e) => setForm((f) => ({ ...f, obs: e.target.value }))}
                        />
                      </div>
                      <div className="flex justify-end">
                        <Button size="sm" disabled={salvar.isPending || !empresaId} onClick={() => gravar(p.ordem)}>
                          <Save className="h-3.5 w-3.5" aria-hidden />{' '}
                          {salvar.isPending ? 'Registrando…' : 'Registrar decisão'}
                        </Button>
                      </div>
                    </div>
                  )}
                </Card>
              );
            })}
          </div>

          {/* Conflitos potenciais */}
          <Card className="p-5">
            <h2 className="text-sm font-bold text-[#0F1D33]">
              Conflitos potenciais entre documentos ({conflitosAbertos.length} abertos)
            </h2>
            <p className="mt-1 text-xs text-[#5B7290]">
              Pontos de alinhamento detectados entre o Contrato Master e os termos complementares para validar com o
              advogado.
            </p>
            <div className="mt-3 space-y-2.5">
              {CONFLITOS_POTENCIAIS.map((c) => (
                <div key={c.id} className="rounded-xl border border-[#E4EEFF] bg-[#F8FBFF] px-4 py-3">
                  <p className="flex flex-wrap items-center gap-2 text-sm font-semibold text-[#0F1D33]">
                    {c.id} — {c.tema}
                    <Badge
                      variant={c.prioridade === 'critico' ? 'destructive' : c.prioridade === 'alto' ? 'warning' : 'outline'}
                    >
                      {PRIORIDADE_LABEL[c.prioridade]}
                    </Badge>
                    <Badge variant={c.status === 'aberto' ? 'warning' : 'success'}>
                      {c.status === 'aberto' ? 'Aberto' : 'Tratado'}
                    </Badge>
                  </p>
                  <p className="mt-1 text-xs text-[#647B99]">
                    <strong>A:</strong> {c.documentoA} · <strong>B:</strong> {c.documentoB}
                  </p>
                  <p className="mt-1 text-xs text-[#4B617E]">{c.diferenca}</p>
                  <p className="mt-1 text-xs font-medium text-emerald-700">Pergunta ao advogado: {c.perguntaAdvogado}</p>
                  {c.tratamento && <p className="mt-1 text-[11px] text-[#647B99]">Tratamento: {c.tratamento}</p>}
                </div>
              ))}
            </div>
          </Card>

          {/* Auditoria cruzada + Pendências dos termos */}
          <div className="grid gap-4 lg:grid-cols-2">
            <Card className="p-5">
              <h2 className="text-sm font-bold text-[#0F1D33]">
                Auditoria cruzada Master × Termos ({alertasCruzados.length} alerta(s))
              </h2>
              <div className="mt-3 space-y-2">
                {alertasCruzados.length === 0 ? (
                  <p className="text-xs text-[#5B7290]">Nenhuma divergência de conceito ou peça citada sem template.</p>
                ) : (
                  alertasCruzados.map((a, i) => (
                    <p
                      key={i}
                      className="rounded-xl border border-amber-200 bg-amber-50/70 px-3 py-2 text-xs text-amber-800"
                    >
                      {a.detalhe}
                    </p>
                  ))
                )}
              </div>
            </Card>

            <Card className="p-5">
              <h2 className="text-sm font-bold text-[#0F1D33]">
                Pendências dos termos complementares ({pendenciasPorTermo.reduce((a, t) => a + t.pendencias.length, 0)})
              </h2>
              <div className="mt-3 space-y-1.5">
                {pendenciasPorTermo.map(({ entrada, pendencias: pend }) => (
                  <div key={entrada.slug} className="rounded-xl border border-[#E4EEFF] bg-[#F8FBFF]">
                    <button
                      type="button"
                      className="flex w-full items-center justify-between gap-2 px-3.5 py-2.5 text-left text-xs font-semibold text-[#0F1D33]"
                      onClick={() => setTermoAberto(termoAberto === entrada.slug ? null : entrada.slug)}
                      aria-expanded={termoAberto === entrada.slug}
                    >
                      <span className="truncate">{entrada.nome}</span>
                      <Badge variant={pend.length > 0 ? 'warning' : 'success'}>{pend.length}</Badge>
                    </button>
                    {termoAberto === entrada.slug && pend.length > 0 && (
                      <ul className="space-y-1 border-t border-[#E4EEFF] px-3.5 py-2.5">
                        {pend.map((p) => (
                          <li key={p.ordem} className="text-[11px] text-[#5B7290]">
                            {p.ordem}. <strong className="text-[#0F1D33]">{p.secao}</strong> — {p.trecho}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                ))}
              </div>
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}
