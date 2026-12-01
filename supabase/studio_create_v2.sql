-- studio_create v2 — 01/12/2026
-- Source UNIQUE de la fonction studio_create (règle du projet : une seule source par fonction SQL).
-- v1 (20/10) : nom, adresse courte, langue, devise, e-mail de facturation, contact.
-- v2 ajoute au formulaire « Nouveau client » du dashboard équipe : ville, pays, période de facture.
--   Pays : 2 lettres majuscules (FR par défaut, comme la colonne).
--   Période de facture : 'weekly' (défaut) ou 'manual' — seules valeurs lues par space_open,
--   portal_subscription_get et _portal_sub_bill_one. Aucune autre valeur n'est reconnue ailleurs.
-- Pas de code PIN ici : la colonne studios.access_pin n'est lue par AUCUNE page ni fonction
--   (vérifié le 01/12/2026, toutes les lignes sont à null). Un champ PIN dans le formulaire
--   ne protégerait rien. À reprendre le jour où l'espace client demande vraiment un PIN.
-- Droits inchangés : admin ou can_price (my_can_price), donc Cyriaque, Sajid et Rania.
-- Le drop est nécessaire : la signature change (3 paramètres en plus), un create or replace
--   créerait une seconde fonction surchargée et un appel nommé partiel deviendrait ambigu.

drop function if exists public.studio_create(text, text, text, text, text, text);

create or replace function public.studio_create(
  p_name text,
  p_slug text default null::text,
  p_lang text default 'fr'::text,
  p_currency text default 'EUR'::text,
  p_billing_email text default null::text,
  p_contact_name text default null::text,
  p_city text default null::text,
  p_country text default null::text,
  p_invoice_period text default 'weekly'::text)
returns jsonb
language plpgsql
security definer
set search_path to 'public', 'extensions'
as $function$
declare v_slug text; v_base text; v_n int := 1; s studios; v_rows int := 0; v_country text; v_period text; v_uid uuid;
begin
  v_uid := auth.uid();
  if v_uid is null or not my_can_price() then raise exception 'REFUSE'; end if;
  -- Le compte partagé « Équipe » (acces.libre@, ouvert à tout visiteur de l'URL nue, sans mot de passe)
  -- est admin en base : my_can_price() le laisserait créer des clients. Même règle que canGrille côté page :
  -- la création de clients est NOMINATIVE (Cyriaque, Sajid, Rania, Ghali).
  if exists (select 1 from auth.users u where u.id = v_uid and lower(u.email) = 'acces.libre@ds-editing.com') then raise exception 'REFUSE'; end if;
  if btrim(coalesce(p_name, '')) = '' then raise exception 'NOM_REQUIS'; end if;
  if p_currency not in ('EUR', 'USD') then raise exception 'DEVISE_INCONNUE (EUR | USD)'; end if;
  if p_lang not in ('fr', 'en') then raise exception 'LANGUE_INCONNUE (fr | en)'; end if;

  v_country := upper(nullif(btrim(coalesce(p_country, '')), ''));
  if v_country is not null and v_country !~ '^[A-Z]{2}$' then raise exception 'PAYS_INCONNU (2 lettres, ex. FR)'; end if;

  v_period := coalesce(nullif(btrim(coalesce(p_invoice_period, '')), ''), 'weekly');
  if v_period not in ('weekly', 'manual') then raise exception 'PERIODE_INCONNUE (weekly | manual)'; end if;

  v_base := lower(regexp_replace(translate(btrim(coalesce(nullif(btrim(p_slug), ''), p_name)), 'àâäáãåçéèêëíìîïñóòôöõúùûüýÿÀÂÄÁÃÅÇÉÈÊËÍÌÎÏÑÓÒÔÖÕÚÙÛÜÝ', 'aaaaaaceeeeiiiinooooouuuuyyAAAAAACEEEEIIIINOOOOOUUUUY'), '[^A-Za-z0-9]+', '-', 'g'));
  v_base := btrim(v_base, '-');
  if v_base = '' then raise exception 'SLUG_VIDE'; end if;
  v_slug := v_base;
  while exists (select 1 from studios where slug = v_slug) loop v_n := v_n + 1; v_slug := v_base || '-' || v_n; end loop;

  insert into studios (slug, name, lang, currency, billing_email, contact_name, city, country, invoice_period)
    values (v_slug, btrim(p_name), p_lang, p_currency,
            nullif(btrim(coalesce(p_billing_email, '')), ''), nullif(btrim(coalesce(p_contact_name, '')), ''),
            nullif(btrim(coalesce(p_city, '')), ''), coalesce(v_country, 'FR'), v_period)
    returning * into s;

  insert into price_grids (studio_id, item_key, unit_price)
    select s.id, m.item_key, m.unit_price from (
      select g.item_key, g.unit_price, row_number() over (partition by g.item_key order by count(*) desc, g.unit_price desc) rn
      from price_grids g join studios st on st.id = g.studio_id join offers o on o.item_key = g.item_key and o.active and o.family <> 'pack_client'
      where st.currency = p_currency and g.unit_price is not null and st.id <> s.id
      group by g.item_key, g.unit_price) m
    where m.rn = 1
  on conflict (studio_id, item_key) do nothing;
  get diagnostics v_rows = row_count;

  return jsonb_build_object('id', s.id, 'slug', s.slug, 'name', s.name, 'access_token', s.access_token,
    'currency', s.currency, 'lang', s.lang, 'city', s.city, 'country', s.country,
    'invoice_period', s.invoice_period, 'grid_rows', v_rows);
end $function$;

-- Droits : un drop efface l'ACL, et une fonction neuve est exécutable par PUBLIC par défaut.
-- On remet exactement l'ACL de la v1 : authenticated + service_role, jamais public ni anon.
revoke all on function public.studio_create(text, text, text, text, text, text, text, text, text) from public;
grant execute on function public.studio_create(text, text, text, text, text, text, text, text, text) to authenticated, service_role;

commit;
