-- Apply after admin-only.sql. Publishes existing records by default.
begin;
alter table public.cv_items drop constraint if exists cv_items_section_check;
alter table public.cv_items add constraint cv_items_section_check check
(section in ('research','teaching','awards','supervision','conferences','service','skills','projects','certifications','memberships','news'));
do $$
declare t record;
begin
  for t in select * from (values ('profile','profile'),('employment','employment'),('education','education'),('publications','publications'),('cv_items','CV items')) as p(tbl,label)
  loop
    execute format('grant select on public.%I to anon, authenticated', t.tbl);
    execute format('grant insert, update, delete on public.%I to authenticated', t.tbl);
    execute format('alter table public.%I add column if not exists is_published boolean not null default true',t.tbl);
    execute format('alter policy %I on public.%I using (is_published)', 'Public can read ' || t.label,t.tbl);
  end loop;
end;
$$;
commit;
