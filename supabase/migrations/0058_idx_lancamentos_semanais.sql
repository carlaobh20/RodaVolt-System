-- Permite múltiplos lançamentos automáticos na mesma competência mensal (ex.: contratos semanais)
-- mantendo idempotência por (contrato_id, competencia, data_prevista).
drop index if exists public.idx_lancamentos_contrato_competencia_automacao;

create unique index idx_lancamentos_contrato_competencia_automacao
  on public.lancamentos (contrato_id, competencia, data_prevista)
  where criado_via = 'automacao' and contrato_id is not null;
