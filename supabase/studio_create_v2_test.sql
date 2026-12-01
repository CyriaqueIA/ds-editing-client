-- Test de studio_create v2 — à lancer en répétition annulée :
--   python3 features/plateforme/scripts/supabase_sql.py --repetition supabase/studio_create_v2.sql supabase/studio_create_v2_test.sql
-- Finit TOUJOURS par une exception : rien n'est appliqué en base.
do $$
declare r jsonb; s studios; e text; v_acl text; v_log text := '';
begin
  -- 1) Rania (qc, can_price = true) crée un client avec ville, pays et période
  perform set_config('request.jwt.claims', '{"sub":"2ad57ed7-7895-4393-87c7-0d99ecf126fc"}', true);
  r := studio_create('Studio Test V2 Éèà', null, 'en', 'USD', 'facture@test.invalid', 'Jane Doe', ' Austin ', 'us', 'manual');
  select * into s from studios where id = (r->>'id')::uuid;
  if s.slug <> 'studio-test-v2-eea' then raise exception 'KO slug : %', s.slug; end if;
  if s.city <> 'Austin' then raise exception 'KO ville : %', coalesce(s.city, 'null'); end if;
  if s.country <> 'US' then raise exception 'KO pays : %', coalesce(s.country, 'null'); end if;
  if s.invoice_period <> 'manual' then raise exception 'KO période : %', s.invoice_period; end if;
  if s.currency <> 'USD' or s.lang <> 'en' then raise exception 'KO devise/langue'; end if;
  if coalesce(length(s.access_token), 0) < 16 then raise exception 'KO code d''accès'; end if;
  if (r->>'grid_rows')::int < 1 then raise exception 'KO grille standard : 0 prix posé'; end if;
  v_log := format('Rania : %s créé, slug %s, %s prix posés, code d''accès de %s caractères', s.name, s.slug, r->>'grid_rows', length(s.access_token));

  -- 2) Valeurs par défaut : pas de ville, pas de pays, pas de période
  r := studio_create('Studio Test Defaut');
  select * into s from studios where id = (r->>'id')::uuid;
  if s.country <> 'FR' then raise exception 'KO pays par défaut : %', coalesce(s.country, 'null'); end if;
  if s.invoice_period <> 'weekly' then raise exception 'KO période par défaut : %', s.invoice_period; end if;
  if s.city is not null then raise exception 'KO ville vide devrait être null'; end if;
  v_log := v_log || format(' | défauts : pays %s, période %s, ville null', s.country, s.invoice_period);

  -- 3) Pays invalide refusé
  begin r := studio_create('Studio Test Pays', null, 'fr', 'EUR', null, null, null, 'France');
    raise exception 'KO : pays « France » accepté';
  exception when others then e := sqlerrm; if e not like 'PAYS_INCONNU%' then raise; end if; end;

  -- 4) Période invalide refusée
  begin r := studio_create('Studio Test Periode', null, 'fr', 'EUR', null, null, null, null, 'monthly');
    raise exception 'KO : période « monthly » acceptée';
  exception when others then e := sqlerrm; if e not like 'PERIODE_INCONNUE%' then raise; end if; end;

  -- 5) Putu (dispatcher, can_price = false) refusé
  perform set_config('request.jwt.claims', '{"sub":"d869e2d5-40a7-4a6f-9d95-db69bd7ea8e7"}', true);
  begin r := studio_create('Studio Test Putu');
    raise exception 'KO : Putu a pu créer un client';
  exception when others then e := sqlerrm; if e <> 'REFUSE' then raise; end if; end;

  -- 5 bis) Compte partagé « Équipe » (admin en base, ouvert à tous sans mot de passe) refusé
  perform set_config('request.jwt.claims', (select json_build_object('sub', u.id)::text from auth.users u where lower(u.email) = 'acces.libre@ds-editing.com'), true);
  begin r := studio_create('Studio Test Acces Libre');
    raise exception 'KO : le compte partagé « Équipe » a pu créer un client';
  exception when others then e := sqlerrm; if e <> 'REFUSE' then raise; end if; end;

  -- 6) Visiteur sans session refusé
  perform set_config('request.jwt.claims', '', true);
  begin r := studio_create('Studio Test Anonyme');
    raise exception 'KO : un visiteur sans session a pu créer un client';
  exception when others then e := sqlerrm; if e <> 'REFUSE' then raise; end if; end;

  -- 7) Droits d'exécution : authenticated + service_role, jamais public ni anon
  select coalesce(p.proacl::text, 'null') into v_acl from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.proname = 'studio_create';
  if v_acl like '%=X/%' and v_acl like '%{=X%' then raise exception 'KO : PUBLIC peut exécuter studio_create (%)', v_acl; end if;
  if v_acl like '%anon=X%' then raise exception 'KO : anon peut exécuter studio_create (%)', v_acl; end if;
  if v_acl not like '%authenticated=X%' or v_acl not like '%service_role=X%' then raise exception 'KO droits : %', v_acl; end if;
  if (select count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname = 'studio_create') <> 1
    then raise exception 'KO : plusieurs fonctions studio_create (surcharge)'; end if;

  raise exception 'TEST OK (rien appliqué) — % | droits %', v_log, v_acl;
end $$;
