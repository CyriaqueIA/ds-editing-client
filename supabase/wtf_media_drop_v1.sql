-- Dépôt de brief WTF Media sans code d'accès (30/12/2026, demande de Sajid). Page : client/wtf-login/.
-- Ne permet QU'UNE chose : créer une commande podcast standard ou reels standard pour wtf-media-studios. Ne lit rien, ne rend jamais la clé.
create or replace function public.wtf_media_drop(p_order jsonb)
returns jsonb language plpgsql security definer set search_path to 'public' as $f$
declare c_slug constant text := 'wtf-media-studios'; s studios%rowtype; o jsonb := p_order; d jsonb; r jsonb;
begin
  if not rate_hit('wtf_media_drop', 10, 60) then raise exception 'too_many'; end if;
  if jsonb_typeof(o) is distinct from 'object' or length(o::text) > 60000 or jsonb_typeof(o->'details') is distinct from 'object' then raise exception 'bad_order'; end if;
  select coalesce(jsonb_object_agg(key, value), '{}'::jsonb) into d from jsonb_each(o->'details')
   where key in ('podcast','vsl','formule','reels','client_lang','logos','palette','font','cta','cta_reseaux','autres','brief','brief_mode','brief_files','brief_links','brand_files','reels_only');
  if coalesce(d->>'podcast','') not in ('','1') or coalesce(d->>'reels','') not in ('','1','3','5','10') or coalesce(d->>'formule','') not in ('','Standard')
     or coalesce(d->>'vsl','') <> '' or (coalesce(d->>'podcast','') = '') = (coalesce(d->>'reels','') = '') then raise exception 'bad_order'; end if;
  -- seuls les fichiers déposés dans le dossier de WTF Media
  if exists (select 1 from jsonb_array_elements(coalesce(d->'brief_files','[]'::jsonb) || coalesce(d->'brand_files','[]'::jsonb)) x
              where coalesce(x->>'path','') !~ '^wtf-media-studios/[0-9a-f]{24}/[^/]+$') then raise exception 'bad_order'; end if;
  d := d || jsonb_build_object('items', '{}'::jsonb, 'page', 'wtf-login');
  if coalesce((o->>'terms_accepted')::boolean, false) is not true then raise exception 'terms'; end if;
  select * into s from studios where slug = c_slug;
  if s.id is null then raise exception 'bad_order'; end if;
  if _terms_required() and not _terms_ok(s.id) then perform accept_terms(c_slug, s.access_token, _terms_current_version()); end if;
  r := create_order(c_slug, s.access_token, o || jsonb_build_object('details', d));
  return jsonb_build_object('token', r->>'token');
end $f$;
revoke all on function public.wtf_media_drop(jsonb) from public;
grant execute on function public.wtf_media_drop(jsonb) to anon, authenticated, service_role;
