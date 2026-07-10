-- 010_mass_schedules_atendimento.sql
-- Torna "Atendimento" (código `office`) um tipo de primeira classe do cadastro
-- de Horários, para aparecer no seletor de Tipo e no bloco de Atendimento em
-- /horarios. Reafirma o CHECK de tipo de forma idempotente.
-- Pode ser executada mais de uma vez sem erro.
begin;

alter table public.mass_schedules
  drop constraint if exists mass_schedules_type_check;

alter table public.mass_schedules
  add constraint mass_schedules_type_check
  check (type in (
    'missa', 'celebracao', 'batizado', 'crisma', 'casamento',  -- eventos datados
    'office',                                                   -- Atendimento (recorrente)
    'sacrament'                                                 -- legado
  ));

commit;
