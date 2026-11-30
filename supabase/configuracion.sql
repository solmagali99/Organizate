-- =====================================================
-- ORGANIZATE: configuración de la base de datos en Supabase
-- Copiá TODO este archivo en Supabase → SQL Editor → New query → Run
-- =====================================================


-- 1. TABLA: un registro por cada usuario con todas sus materias
-- (las materias, exámenes, temas y notas se guardan en formato JSON)
create table public.datos_usuario (
  user_id uuid primary key references auth.users (id) on delete cascade,
  materias jsonb not null default '[]'::jsonb,
  actualizado timestamptz not null default now()
);

-- Permiso para que la app (usuarios con sesión iniciada) pueda usar la tabla.
-- Las reglas RLS de abajo limitan QUÉ filas puede ver cada uno.
grant select, insert, update, delete on public.datos_usuario to authenticated;

-- 2. SEGURIDAD (RLS): cada usuario solo puede ver y cambiar SU registro
alter table public.datos_usuario enable row level security;

create policy "Ver mis datos"
  on public.datos_usuario for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "Crear mis datos"
  on public.datos_usuario for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy "Modificar mis datos"
  on public.datos_usuario for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "Borrar mis datos"
  on public.datos_usuario for delete
  to authenticated
  using ((select auth.uid()) = user_id);


-- 3. ARCHIVOS: un "bucket" privado llamado "archivos".
-- Cada usuario guarda sus archivos en una carpeta con su id: <id-del-usuario>/<id-del-archivo>
insert into storage.buckets (id, name, public)
values ('archivos', 'archivos', false);

create policy "Ver mis archivos"
  on storage.objects for select
  to authenticated
  using (bucket_id = 'archivos' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "Subir mis archivos"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'archivos' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "Reemplazar mis archivos"
  on storage.objects for update
  to authenticated
  using (bucket_id = 'archivos' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "Borrar mis archivos"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'archivos' and (storage.foldername(name))[1] = (select auth.uid())::text);


-- 4. BORRAR CUENTA: función que borra la cuenta del usuario que la llama.
-- Al borrar el usuario, su registro de datos_usuario se borra solo (on delete cascade).
-- Los archivos los borra la app antes de llamar a esta función.
create or replace function public.borrar_mi_cuenta()
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'No hay sesión iniciada';
  end if;
  delete from auth.users where id = auth.uid();
end;
$$;

revoke execute on function public.borrar_mi_cuenta() from public, anon;
grant execute on function public.borrar_mi_cuenta() to authenticated;
