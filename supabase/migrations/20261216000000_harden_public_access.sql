-- Tighten what the public (anon) key can do.
--
-- notes: RLS does not apply to TRUNCATE, so the anon grant let any visitor wipe
-- the table. Visitors only need select and insert (plus the session RPCs).
revoke truncate, references, trigger on table public.notes from anon, authenticated;

-- photos: uploads go through /api/photos/upload with the service-role key, so
-- visitors never need to insert rows, call insert_photo or upload files.
drop policy if exists "allow_insert_photos" on public.photos;
revoke insert on table public.photos from anon, authenticated;
revoke execute on function public.insert_photo(text, text, timestamp with time zone, text[])
  from public, anon, authenticated;
grant execute on function public.insert_photo(text, text, timestamp with time zone, text[])
  to service_role;

drop policy if exists "Allow uploads to photos bucket" on storage.objects;
