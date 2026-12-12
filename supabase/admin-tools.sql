-- Extend the existing CV records table. Its owner-only write policies apply
-- to section definitions, their records, and the Scholar snapshot.
begin;
alter table public.cv_items add column if not exists metrics jsonb;
alter table public.cv_items drop constraint if exists cv_items_section_check;
alter table public.cv_items add constraint cv_items_section_check check (
  section in ('research','teaching','awards','supervision','conferences','service','skills',
    'projects','certifications','memberships','news','section_definition','scholar_metrics')
  or section ~ '^custom_[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$'
);
create unique index if not exists cv_custom_section_names on public.cv_items(lower(trim(title))) where section='section_definition';
create unique index if not exists cv_one_scholar_snapshot on public.cv_items(section) where section='scholar_metrics';
insert into public.cv_items (id,section,title,item_date,metrics,is_published)
values ('f10cba9c-7454-4e11-8db3-0af7bf2236a8','scholar_metrics','Google Scholar','2026-12-12',
  '{"citations":3247,"h":29,"i10":63}',true) on conflict (id) do nothing;
create extension if not exists http with schema extensions;
create or replace function public.refresh_cv_scholar()
returns jsonb language plpgsql security invoker set search_path = pg_catalog as $$
declare
  page text;
  code integer;
  cells integer[];
  snapshot jsonb;
  stamp text := to_char(current_timestamp at time zone 'Asia/Dubai','YYYY-MM-DD');
begin
  -- This write must pass the same RLS check as any edit in the admin page.
  update public.cv_items set title=title
  where id='f10cba9c-7454-4e11-8db3-0af7bf2236a8' and section='scholar_metrics';
  if not found then raise exception 'CV administrator access required'; end if;
  select h.status,h.content into code,page from extensions.http_get(
    'https://scholar.google.com/citations?user=PB7c9SwAAAAJ&hl=en'
  ) h;
  if code<>200 or position('Osama Sohaib' in page)=0 then
    raise exception 'Scholar did not return the public profile. Use manual entry.';
  end if;
  select array_agg(replace(parts[1],',','')::integer order by ord) into cells
  from regexp_matches(page,'class="gsc_rsb_std">([0-9,]+)<','g') with ordinality as m(parts,ord);
  if coalesce(cardinality(cells),0)<>6 then
    raise exception 'Scholar metrics were unavailable. Use manual entry.';
  end if;
  snapshot=jsonb_build_object('citations',cells[1],'h',cells[3],'i10',cells[5]);
  update public.cv_items set metrics=snapshot,item_date=stamp
  where id='f10cba9c-7454-4e11-8db3-0af7bf2236a8';
  return snapshot || jsonb_build_object('day',stamp);
end;
$$;
revoke all on function public.refresh_cv_scholar() from public, anon;
grant execute on function public.refresh_cv_scholar() to authenticated;
notify pgrst,'reload schema';
commit;
