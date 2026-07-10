-- 009_mass_schedules_import.sql
-- Adequa a tabela mass_schedules para a importação de CSV:
--   * novo campo "celebrant" (aparece em /horarios)
--   * novos códigos de tipo (missa/celebracao/batizado/crisma/casamento)
-- Idempotente: pode ser executada mais de uma vez sem erro.
begin;

-- 1. Novo campo: celebrante
alter table public.mass_schedules
  add column if not exists celebrant text;

-- 2. Migra o código de tipo antigo 'mass' -> 'missa'
update public.mass_schedules
   set type = 'missa'
 where type = 'mass';

-- 3. Atualiza o CHECK de tipo: novos valores + legados (office/sacrament)
alter table public.mass_schedules
  drop constraint if exists mass_schedules_type_check;

alter table public.mass_schedules
  add constraint mass_schedules_type_check
  check (type in (
    'missa', 'celebracao', 'batizado', 'crisma', 'casamento',  -- tipos do cadastro
    'office', 'sacrament'                                       -- legados (Atendimento/Sacramento)
  ));

-- 4. Novo valor padrão do tipo
alter table public.mass_schedules
  alter column type set default 'missa';

commit;
