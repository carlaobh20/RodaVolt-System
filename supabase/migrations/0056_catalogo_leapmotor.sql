-- RodaVolt OS — 0056 — Catálogo global de veículos: marca Leapmotor (B03X, B10, C10, T03)
-- Adiciona a marca Leapmotor e o SUV elétrico B03X ao catálogo compartilhado de marcas/modelos.

insert into marcas (nome) values ('Leapmotor')
on conflict (nome) do nothing;

insert into modelos (marca_id, nome)
select m.id, v.nome
from (values
  ('Leapmotor', 'B03X'),
  ('Leapmotor', 'B10'),
  ('Leapmotor', 'C10'),
  ('Leapmotor', 'T03')
) as v(marca_nome, nome)
join marcas m on m.nome = v.marca_nome
on conflict (marca_id, nome) do nothing;
