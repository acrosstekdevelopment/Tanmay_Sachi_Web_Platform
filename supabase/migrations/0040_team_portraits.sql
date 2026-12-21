-- 0040 A published team member's portrait is the slot "team.photo:<id>", under the same
-- published and consent rules as every picture (see 0036). Changes no row.

create or replace view public.media_slots_public with (security_invoker = false) as
  (select distinct on (s.slot)
          s.slot, m.variants, m.width, m.height, m.alt_text, m.published_locales, m.id as media_id
     from public.media m
    cross join lateral jsonb_object_keys(
            case when jsonb_typeof(m.art_direction) = 'object' then m.art_direction end) as s (slot)
    where m.is_published and m.consent_status = 'held'
    order by s.slot, m.published_at desc nulls last)
  union all
  select 'pillar.image:' || p.slug, m.variants, m.width, m.height, m.alt_text, m.published_locales, m.id
    from public.pillars p
    join public.media m on m.id = p.hero_media_id and m.is_published and m.consent_status = 'held'
   where p.is_published
  union all
  select 'team.photo:' || t.id, m.variants, m.width, m.height, m.alt_text, m.published_locales, m.id
    from public.team_members t
    join public.media m on m.id = t.photo_media_id and m.is_published and m.consent_status = 'held'
   where t.is_published;

-- As in 0036; portraits are listed as team_member below, so not as a slot too.
create or replace view public.media_usages with (security_invoker = true) as
  select s.media_id, 'slot'::text as entity_type, null::uuid as entity_id, s.slot
    from public.media_slots_public s where s.slot not like 'pillar.image:%' and s.slot not like 'team.photo:%'
  union all select g.id, 'gallery', null, '' from public.media_gallery_public g
  union all select p.hero_media_id, 'pillar', p.id, p.slug from public.pillars p where p.hero_media_id is not null
  union all select p.hero_media_id, 'project', p.id, p.slug from public.projects p where p.hero_media_id is not null
  union all select a.hero_media_id, 'article', a.id, a.slug from public.articles a where a.hero_media_id is not null
  union all select t.photo_media_id, 'team_member', t.id, t.name from public.team_members t where t.photo_media_id is not null
  union all select d.media_id, 'document', d.id, d.title ->> 'en' from public.documents d where d.media_id is not null
  union all select c.certificate_media_id, 'credential', null, c.key::text from public.credentials c where c.certificate_media_id is not null
  union all select f.og_media_id, 'share_image', f.id, '/' || f.locale || f.path from public.seo_fields f where f.og_media_id is not null
  union all select o.signature_media_id, 'receipt_signature', null, '' from public.organisation_record o where o.signature_media_id is not null;
