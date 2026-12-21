-- 0040: a team portrait is public only for a published person and a published picture with consent.
begin;

insert into public.media (id, storage_path, mime_type, variants, alt_text) values
  ('00000000-0000-4000-8000-0000000029e1', 'p/29.webp', 'image/webp', '{"480": "a"}', '{"en": "Portrait"}');
insert into public.media_consents (media_id, who, how, consented_on, scope, reference)
  values ('00000000-0000-4000-8000-0000000029e1', 'P', 'form', current_date, 'site', 'C-29');
insert into public.team_members (id, name, role, is_published, photo_media_id) values
  ('00000000-0000-4000-8000-0000000029b1', 'Shown', '{"en": "Role"}', true, '00000000-0000-4000-8000-0000000029e1'),
  ('00000000-0000-4000-8000-0000000029b2', 'Hidden', '{"en": "Role"}', false, '00000000-0000-4000-8000-0000000029e1');

create function pg_temp.portraits() returns text language sql as
  $$ select coalesce(string_agg(slot, ' '), 'none') from public.media_slots_public where slot like 'team.photo:%' $$;

set local role anon;
do $$ begin
  if pg_temp.portraits() <> 'none' then raise exception 'portrait test failed: an unpublished picture is public'; end if;
end $$;
reset role;

update public.media set consent_status = 'held', public_path = 'media/29', is_published = true, published_locales = '{en}', published_at = now()
 where id = '00000000-0000-4000-8000-0000000029e1';

set local role anon;
do $$ begin
  if pg_temp.portraits() <> 'team.photo:00000000-0000-4000-8000-0000000029b1' then
    raise exception 'portrait test failed: public portraits are %', pg_temp.portraits();
  end if;
end $$;
reset role;

-- Named once per person, not again as a slot.
do $$ begin
  if (select string_agg(entity_type || ':' || slot, ' ' order by entity_type, slot) from public.media_usages
       where media_id = '00000000-0000-4000-8000-0000000029e1' and entity_type <> 'gallery')
     is distinct from 'team_member:Hidden team_member:Shown' then
    raise exception 'portrait test failed: uses are listed wrongly';
  end if;
end $$;

select 'team portraits: pass' as result;

rollback;
