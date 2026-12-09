-- RodaVolt OS — 0055 — Hardening de segurança (Postgres 17 / Supabase) + Catálogo GAC AION UT
-- ============================================================================================
-- 1. Compatibilidade pgcrypto no Supabase hosted (schema `extensions`):
--    fn_snapshot_template_corpo() (0046) usava `set search_path = public` e chamava
--    `digest(old.corpo, 'sha256')`. No Supabase gerenciado, `pgcrypto` vive em `extensions`,
--    então editar um template jurídico falharia com `function digest(text, unknown) does not exist`.
-- 2. Fixação de `search_path = public` nas 6 funções apontadas pelo Supabase Security Advisor.
-- 3. RLS staff-only (public.eh_staff()) nas tabelas de triagem/RodaScore (0053/0054) — impede
--    que um motorista autenticado no portal leia/altere triagem ou scores de candidatos.
-- 4. Revogação de EXECUTE desnecessário para `anon`/`authenticated` em funções SECURITY DEFINER
--    internas (`fn_criar_notificacao`, `fn_calcular_rodascore`) e RPCs restritas a autenticados.
-- 5. Seed do catálogo global de veículos com a marca GAC e modelos AION UT Elite / Premium.
-- ============================================================================================

-- 1. Compatibilidade pgcrypto (public + extensions) no snapshot histórico de templates
create or replace function public.fn_snapshot_template_corpo() returns trigger
language plpgsql
security definer
set search_path = public, extensions
as $$
begin
  if new.corpo is distinct from old.corpo then
    insert into contrato_template_versoes (
      empresa_id, template_id, versao_template, corpo, hash_sha256,
      origem, responsavel_id, responsavel_nome, observacao
    )
    values (
      old.empresa_id, old.id, old.versao_template, old.corpo,
      encode(digest(old.corpo, 'sha256'), 'hex'),
      coalesce(nullif(current_setting('app.template_origem', true), ''), 'edicao'),
      auth.uid(),
      nullif(current_setting('app.template_responsavel', true), ''),
      nullif(current_setting('app.template_obs', true), '')
    );
  end if;
  return new;
end;
$$;

-- 2. Fixar search_path nas funções com search_path mutável
alter function public.fn_set_atualizado_em() set search_path = public;
alter function public.fn_plano_contas_atualizado_em() set search_path = public;
alter function public.fn_centros_resultado_atualizado_em() set search_path = public;
alter function public.fn_regras_classificacao_atualizado_em() set search_path = public;
alter function public.fn_gerar_cobrancas_recorrentes(uuid, date) set search_path = public;
alter function public.fn_atualizar_corpo_template(uuid, text, text, text, text) set search_path = public;

-- 3. RLS staff-only nas tabelas de triagem e RodaScore (0053/0054)
drop policy if exists "motoristas_triagem: select por empresa" on motoristas_triagem;
create policy "motoristas_triagem: select por empresa" on motoristas_triagem
  for select using (empresa_id = public.current_empresa_id() and public.eh_staff());

drop policy if exists "motoristas_triagem: update por empresa" on motoristas_triagem;
create policy "motoristas_triagem: update por empresa" on motoristas_triagem
  for update using (empresa_id = public.current_empresa_id() and public.eh_staff());

drop policy if exists "rodascore_config: select por empresa" on rodascore_config;
create policy "rodascore_config: select por empresa" on rodascore_config
  for select using (empresa_id = public.current_empresa_id() and public.eh_staff());

drop policy if exists "rodascore_resultado: select por empresa" on rodascore_resultado;
create policy "rodascore_resultado: select por empresa" on rodascore_resultado
  for select using (empresa_id = public.current_empresa_id() and public.eh_staff());

drop policy if exists "rodascore_flags: select por empresa" on rodascore_flags;
create policy "rodascore_flags: select por empresa" on rodascore_flags
  for select using (empresa_id = public.current_empresa_id() and public.eh_staff());

drop policy if exists "motorista_decisoes: select por empresa" on motorista_decisoes;
create policy "motorista_decisoes: select por empresa" on motorista_decisoes
  for select using (empresa_id = public.current_empresa_id() and public.eh_staff());

drop policy if exists "motorista_entrevista: select por empresa" on motorista_entrevista;
create policy "motorista_entrevista: select por empresa" on motorista_entrevista
  for select using (empresa_id = public.current_empresa_id() and public.eh_staff());

create or replace function public.recalcular_rodascore(p_motorista_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.eh_staff() or not exists (
    select 1 from motoristas m
    join usuarios u on u.id = auth.uid()
    where m.id = p_motorista_id
      and m.empresa_id = u.empresa_id
      and u.ativo = true
  ) then
    raise exception 'Sem permissão para recalcular o RodaScore deste candidato.';
  end if;
  perform public.fn_calcular_rodascore(p_motorista_id);
end;
$$;

-- 4. Restringir EXECUTE em funções SECURITY DEFINER internas / apenas autenticadas
do $$
begin
  -- Internas (chamadas exclusivamente por triggers ou outras funções SECURITY DEFINER)
  execute 'revoke all on function public.fn_criar_notificacao(uuid, uuid, notificacao_tipo, text, text, text) from public, anon, authenticated';
  execute 'revoke all on function public.fn_calcular_rodascore(uuid) from public, anon, authenticated';

  -- RPCs exclusivas de usuários autenticados (nunca anônimos)
  execute 'revoke all on function public.recalcular_rodascore(uuid) from public, anon';
  execute 'grant execute on function public.recalcular_rodascore(uuid) to authenticated';

  execute 'revoke all on function public.registrar_decisao_motorista(uuid, text, text) from public, anon';
  execute 'grant execute on function public.registrar_decisao_motorista(uuid, text, text) to authenticated';

  execute 'revoke all on function public.registrar_entrevista_rodascore(uuid, numeric, text) from public, anon';
  execute 'grant execute on function public.registrar_entrevista_rodascore(uuid, numeric, text) to authenticated';

  execute 'revoke all on function public.catalogo_lojinha() from public, anon';
  execute 'grant execute on function public.catalogo_lojinha() to authenticated';

  execute 'revoke all on function public.itens_dos_meus_pedidos() from public, anon';
  execute 'grant execute on function public.itens_dos_meus_pedidos() to authenticated';

  execute 'revoke all on function public.fn_pedido_total(uuid) from public, anon';
  execute 'grant execute on function public.fn_pedido_total(uuid) to authenticated';
exception
  when undefined_object then null;
end $$;

-- 5. Catálogo global de veículos: GAC + AION UT Elite / Premium
insert into marcas (nome) values ('GAC')
on conflict (nome) do nothing;

insert into modelos (marca_id, nome)
select m.id, v.nome
from (values
  ('GAC', 'AION UT Elite'),
  ('GAC', 'AION UT Premium'),
  ('GAC', 'AION Y Plus')
) as v(marca_nome, nome)
join marcas m on m.nome = v.marca_nome
on conflict (marca_id, nome) do nothing;
