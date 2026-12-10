-- RodaVolt OS — 0057 — Cobranças recorrentes semanais + mensais
-- ============================================================================================
-- Antes desta migration, fn_gerar_cobrancas_recorrentes gerava lançamentos apenas para
-- contratos com periodicidade = 'mensal' e dia_vencimento preenchido. Como a RodaVolt opera
-- principalmente com locação semanal (R$ 1.300–1.700/semana), o botão "Gerar cobranças do mês"
-- retornava vazio para contratos semanais.
-- Agora suporta contratos ativos 'semanal' (cada vencimento semanal dentro do mês da
-- competência, ancorado em data_inicio, idempotente por contrato_id + data_prevista) e mantém
-- 100% de compatibilidade com contratos 'mensal'.
-- ============================================================================================

create or replace function public.fn_gerar_cobrancas_recorrentes(
  p_empresa_id uuid,
  p_competencia date default null
)
returns table(
  contrato_id uuid,
  lancamento_id uuid,
  gerado boolean,
  motivo text
)
language plpgsql
set search_path = public
as $$
declare
  v_competencia date := coalesce(date_trunc('month', p_competencia)::date, date_trunc('month', current_date)::date);
  v_fim_mes date := (v_competencia + interval '1 month' - interval '1 day')::date;
  v_contrato record;
  v_dia integer;
  v_vencimento date;
  v_novo_id uuid;
  v_ultimo_dia integer;
  v_offset integer;
  v_label_veiculo text;
begin
  v_ultimo_dia := extract(day from v_fim_mes)::integer;

  for v_contrato in
    select
      c.id,
      c.veiculo_id,
      c.motorista_id,
      c.data_inicio,
      c.data_fim_prevista,
      c.dia_vencimento,
      c.valor_periodico,
      c.periodicidade,
      v.placa
    from contratos c
    left join veiculos v on v.id = c.veiculo_id
    where c.empresa_id = p_empresa_id
      and c.status = 'ativo'
      and c.valor_periodico is not null
      and c.valor_periodico > 0
      and c.periodicidade in ('mensal', 'semanal')
  loop
    v_label_veiculo := coalesce(nullif(v_contrato.placa, ''), left(v_contrato.id::text, 8));

    if v_contrato.periodicidade = 'mensal' then
      v_dia := least(
        coalesce(v_contrato.dia_vencimento, extract(day from v_contrato.data_inicio)::integer),
        v_ultimo_dia
      );
      v_vencimento := v_competencia + (v_dia - 1) * interval '1 day';

      if exists (
        select 1 from lancamentos l
        where l.contrato_id = v_contrato.id
          and l.competencia = v_competencia
          and l.criado_via = 'automacao'
      ) then
        contrato_id := v_contrato.id;
        lancamento_id := null;
        gerado := false;
        motivo := 'ja_existe_para_esta_competencia';
        return next;
        continue;
      end if;

      insert into lancamentos (
        empresa_id, tipo, descricao, valor, contrato_id, veiculo_id, motorista_id,
        data_prevista, competencia, criado_via
      )
      values (
        p_empresa_id,
        'receita',
        'Aluguel mensal — ' || v_label_veiculo,
        v_contrato.valor_periodico,
        v_contrato.id,
        v_contrato.veiculo_id,
        v_contrato.motorista_id,
        v_vencimento,
        v_competencia,
        'automacao'
      )
      returning id into v_novo_id;

      contrato_id := v_contrato.id;
      lancamento_id := v_novo_id;
      gerado := true;
      motivo := 'gerado';
      return next;

    elsif v_contrato.periodicidade = 'semanal' then
      -- Ancora no dia da semana da data_inicio do contrato, avançando de 7 em 7 dias
      if v_contrato.data_inicio > v_fim_mes then
        continue;
      end if;

      if v_contrato.data_inicio >= v_competencia then
        v_vencimento := v_contrato.data_inicio;
      else
        v_offset := ((v_competencia - v_contrato.data_inicio) % 7);
        if v_offset = 0 then
          v_vencimento := v_competencia;
        else
          v_vencimento := v_competencia + (7 - v_offset);
        end if;
      end if;

      while v_vencimento <= v_fim_mes loop
        if v_contrato.data_fim_prevista is not null and v_vencimento > v_contrato.data_fim_prevista then
          exit;
        end if;

        if exists (
          select 1 from lancamentos l
          where l.contrato_id = v_contrato.id
            and l.data_prevista = v_vencimento
            and l.criado_via = 'automacao'
        ) then
          contrato_id := v_contrato.id;
          lancamento_id := null;
          gerado := false;
          motivo := 'ja_existe_para_esta_competencia';
          return next;
        else
          insert into lancamentos (
            empresa_id, tipo, descricao, valor, contrato_id, veiculo_id, motorista_id,
            data_prevista, competencia, criado_via
          )
          values (
            p_empresa_id,
            'receita',
            'Aluguel semanal — ' || v_label_veiculo || ' (' || to_char(v_vencimento, 'DD/MM') || ')',
            v_contrato.valor_periodico,
            v_contrato.id,
            v_contrato.veiculo_id,
            v_contrato.motorista_id,
            v_vencimento,
            v_competencia,
            'automacao'
          )
          returning id into v_novo_id;

          contrato_id := v_contrato.id;
          lancamento_id := v_novo_id;
          gerado := true;
          motivo := 'gerado';
          return next;
        end if;

        v_vencimento := v_vencimento + 7;
      end loop;
    end if;
  end loop;

  return;
end;
$$;
