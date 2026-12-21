-- Mi Guía de Preparación: EXTRA para la demostración (el desafío pide trabajar sin servidor).
-- Una sola tabla donde las dos vistas (paciente y enfermería) comparten lo que marcan,
-- para que, por ejemplo, el pedido de ayuda hecho en un celular aparezca en el computador de la enfermera.
-- SOLO DATOS FICTICIOS: la clave publicable va dentro de la página y cualquiera que la vea puede leer y escribir esta tabla.
-- Pegar todo en Supabase: SQL Editor → New query → Run.
-- Versión 2 (decisión 122, revisión de seguridad): se puede correr ENCIMA de la tabla que ya existe. No borra filas.
--   - Ya no se puede BORRAR desde la página (antes cualquiera podía borrar toda la tabla). Para "quitar" un dato, la app guarda un valor vacío (null).
--   - Solo acepta claves con el formato de la app (por ejemplo ayuda-PAC-061) y valores de hasta 8 KB.
--   - La hora de cada cambio la pone el servidor, no el aparato.
--   - "Volver a los datos de ejemplo" (función reiniciar_demo) reemplaza al antiguo "borrar todo": deja la tabla como al comienzo.

create table if not exists public.demo_estado (
  clave text primary key check (char_length(clave) <= 120),
  valor jsonb,
  actualizado timestamptz not null default now()
);

-- Seguridad a nivel de fila (RLS) encendida, como pide Supabase para toda tabla expuesta
alter table public.demo_estado enable row level security;

-- Permisos de la página (rol "anon", el de la clave publicable): leer, crear y cambiar filas de ESTA tabla. Borrar, no.
revoke all on table public.demo_estado from anon, authenticated;
grant select, insert, update on table public.demo_estado to anon;

drop policy if exists "demo leer" on public.demo_estado;
drop policy if exists "demo crear" on public.demo_estado;
drop policy if exists "demo cambiar" on public.demo_estado;
drop policy if exists "demo borrar" on public.demo_estado;
create policy "demo leer"    on public.demo_estado for select to anon using (true);
create policy "demo crear"   on public.demo_estado for insert to anon with check (true);
create policy "demo cambiar" on public.demo_estado for update to anon using (true) with check (true);

-- Solo claves con el formato de la app y valores pequeños ("not valid": no revisa las filas que ya están, solo las nuevas)
alter table public.demo_estado drop constraint if exists demo_clave_formato;
alter table public.demo_estado add constraint demo_clave_formato
  check (clave ~ '^[a-z]+(-[a-z]+)*-PAC-[0-9]{3,6}(-[A-Z0-9]{1,4})?$') not valid;
alter table public.demo_estado drop constraint if exists demo_valor_tamano;
alter table public.demo_estado add constraint demo_valor_tamano
  check (valor is null or pg_column_size(valor) <= 8000) not valid;

-- La hora de cada cambio la pone el servidor (así la app puede pedir "solo lo que cambió desde la última vez")
create or replace function public.demo_hora_servidor() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.actualizado := now();
  return new;
end;
$$;
drop trigger if exists demo_hora on public.demo_estado;
create trigger demo_hora before insert or update on public.demo_estado
  for each row execute function public.demo_hora_servidor();
create index if not exists demo_estado_actualizado on public.demo_estado (actualizado);

-- Volver a los datos de ejemplo: borra la tabla y la llena con los datos ficticios de la demostración.
-- Es lo único que puede "borrar", y siempre deja la demo lista (no la deja vacía).
create or replace function public.reiniciar_demo() returns void
language plpgsql security definer set search_path = '' as $$
begin
  delete from public.demo_estado where true;
  insert into public.demo_estado (clave, valor) values
    ('telefono-PAC-061', '"+56 9 0000 0061 (ficticio)"'::jsonb),
    ('telefono-PAC-062', '"+56 9 0000 0062 (ficticio)"'::jsonb),
    ('telefono-PAC-063', '"+56 9 0000 0063 (ficticio)"'::jsonb),
    ('telefono-PAC-064', '"+56 9 0000 0064 (ficticio)"'::jsonb),
    ('telefono-PAC-065', '"+56 9 0000 0065 (ficticio)"'::jsonb),
    ('telefono-PAC-066', '"+56 9 0000 0066 (ficticio)"'::jsonb),
    ('telefono-PAC-067', '"+56 9 0000 0067 (ficticio)"'::jsonb),
    ('telefono-PAC-068', '"+56 9 0000 0068 (ficticio)"'::jsonb),
    ('telefono-PAC-069', '"+56 9 0000 0069 (ficticio)"'::jsonb),
    ('telefono-PAC-070', '"+56 9 0000 0070 (ficticio)"'::jsonb),
    ('telefono-PAC-071', '"+56 9 0000 0071 (ficticio)"'::jsonb),
    ('acompanante-PAC-061', '{"nombre": "Rosa (acompañante ficticia)", "parentesco": "hija", "telefono": "+56 9 0000 1061 (ficticio)"}'::jsonb),
    ('acompanante-PAC-062', '{"nombre": "Luis (acompañante ficticio)", "parentesco": "esposo", "telefono": "+56 9 0000 1062 (ficticio)"}'::jsonb),
    ('acompanante-PAC-064', '{"nombre": "Marta (acompañante ficticia)", "parentesco": "hermana", "telefono": "+56 9 0000 1064 (ficticio)"}'::jsonb),
    ('acompanante-PAC-063', '{"nombre": "Carmen (acompañante ficticia)", "parentesco": "hija", "telefono": "+56 9 0000 1063 (ficticio)"}'::jsonb),
    ('acompanante-PAC-065', '{"nombre": "Jorge (acompañante ficticio)", "parentesco": "hijo", "telefono": "+56 9 0000 1065 (ficticio)"}'::jsonb),
    ('acompanante-PAC-066', '{"nombre": "Elena (acompañante ficticia)", "parentesco": "esposa", "telefono": "+56 9 0000 1066 (ficticio)"}'::jsonb),
    ('acompanante-PAC-067', '{"nombre": "Pedro (acompañante ficticio)", "parentesco": "sobrino", "telefono": "+56 9 0000 1067 (ficticio)"}'::jsonb),
    ('acompanante-PAC-068', '{"nombre": "Ana (acompañante ficticia)", "parentesco": "nieta", "telefono": "+56 9 0000 1068 (ficticio)"}'::jsonb),
    ('acompanante-PAC-069', '{"nombre": "Tomás (acompañante ficticio)", "parentesco": "vecino", "telefono": "+56 9 0000 1069 (ficticio)"}'::jsonb),
    ('acompanante-PAC-070', '{"nombre": "Sofía (acompañante ficticia)", "parentesco": "hija", "telefono": "+56 9 0000 1070 (ficticio)"}'::jsonb),
    ('acompanante-PAC-071', '{"nombre": "Raúl (acompañante ficticio)", "parentesco": "hermano", "telefono": "+56 9 0000 1071 (ficticio)"}'::jsonb),
    ('ayuda-PAC-068', '{"hora": "2027-01-10T21:00:00.000Z", "quien": "paciente", "duda": "No entiendo desde qué día tengo que dejar el medicamento. (ejemplo ficticio)"}'::jsonb),
    ('ayuda-PAC-071', '{"hora": "2027-01-11T11:15:00.000Z", "quien": "acompanante", "duda": "Mi mamá no entiende a qué hora debe dejar de comer. (ejemplo ficticio)"}'::jsonb),
    ('ayuda-PAC-062', '{"hora": "2027-01-11T11:40:00.000Z", "quien": "paciente", "duda": "¿Dónde me tengo que presentar el día de la intervención? (ejemplo ficticio)"}'::jsonb),
    ('atraso-PAC-067', '{"min": 15, "hora": "2027-01-11T11:50:00.000Z"}'::jsonb),
    ('atraso-PAC-069', '{"min": 30, "hora": "2027-01-11T11:55:00.000Z"}'::jsonb),
    ('cambio-PAC-064', '{"paciente_id": "PAC-064", "nuevo_inicio": "2027-01-15T09:30", "motivo": "Cambio de pabellón (ejemplo ficticio)"}'::jsonb)
  on conflict (clave) do update set valor = excluded.valor;
end;
$$;
revoke all on function public.reiniciar_demo() from public;
grant execute on function public.reiniciar_demo() to anon;
