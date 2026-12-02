BEGIN;

-- Preserve the exact old publication before sanitizing it. No anonymous grants;
-- managers can recover their own originals. Authoring sections remain untouched.
CREATE TABLE public.publication_private_archives (
 property_id uuid PRIMARY KEY REFERENCES public.properties(id) ON DELETE CASCADE,
 organization_id uuid NOT NULL REFERENCES public.organizations(id),
 guide jsonb NOT NULL,
 archived_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.publication_private_archives ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.publication_private_archives FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.publication_private_archives TO authenticated;
GRANT ALL ON public.publication_private_archives TO service_role;
CREATE POLICY "admins recover own private publication" ON public.publication_private_archives
 FOR SELECT TO authenticated USING (public.is_org_admin(organization_id));
INSERT INTO public.publication_private_archives(property_id,organization_id,guide)
 SELECT property_id,organization_id,guide FROM public.property_publications;

-- Conservative legacy classification. An arbitrary confidential instruction must
-- carry visibility=private; Wi-Fi and access/key sections are private by default.
CREATE FUNCTION public.guide_confidential_text(_text text) RETURNS boolean
LANGUAGE sql IMMUTABLE SET search_path='' AS $$
 SELECT coalesce(_text ~* '(password|passwort|mot[[:space:]_-]*de[[:space:]_-]*passe|contrase[ñn]a|senha|codice|c[oó]digo|access[_ -]?code|wifi[_ -]?password|keybox|lockbox|schl[üu]sselbox|confidentiel|confidential|confidenziale|confidencial|secret|(^|[^[:alnum:]])(code|pin|digicode)([^[:alnum:]]|$))',false);
$$;

CREATE FUNCTION public.redact_public_guide_json(_value jsonb) RETURNS jsonb
LANGUAGE plpgsql IMMUTABLE SET search_path='' AS $$
DECLARE result jsonb; child jsonb; pair record;
BEGIN
 IF _value IS NULL THEN RETURN NULL; END IF;
 CASE jsonb_typeof(_value)
 WHEN 'string' THEN
  IF public.guide_confidential_text(_value #>> '{}') THEN RETURN NULL; END IF;
  RETURN _value;
 WHEN 'array' THEN
  result := '[]'::jsonb;
  FOR child IN SELECT value FROM jsonb_array_elements(_value) LOOP
   child := public.redact_public_guide_json(child);
   IF child IS NOT NULL THEN result := result || jsonb_build_array(child); END IF;
  END LOOP;
  RETURN result;
 WHEN 'object' THEN
  IF coalesce(_value->>'visibility','')='private' OR coalesce(_value->>'private','false')='true'
    OR public.guide_confidential_text(coalesce(_value->>'label',''))
    OR coalesce(_value->>'key','') ~* '^(wifi|access|keys|keybox|lockbox)(-|$)'
    OR public.guide_confidential_text(coalesce(_value->>'title',''))
    OR public.guide_confidential_text(coalesce(_value->>'fieldKey','')) THEN RETURN NULL; END IF;
  result := '{}'::jsonb;
  FOR pair IN SELECT * FROM jsonb_each(_value) LOOP
   IF public.guide_confidential_text(pair.key) THEN CONTINUE; END IF;
   child := public.redact_public_guide_json(pair.value);
   IF child IS NOT NULL THEN result := result || jsonb_build_object(pair.key,child); END IF;
  END LOOP;
  -- A translation or photo of a partly confidential section is not public.
  IF _value ? 'content' AND result->'content' IS DISTINCT FROM _value->'content' THEN
   result := result - 'translations' - 'media';
   IF jsonb_typeof(result->'content')='object' THEN result := jsonb_set(result,'{content}',(result->'content') - 'propertyMedia' - 'mediaMetadata'); END IF;
  END IF;
  RETURN result;
 ELSE RETURN _value;
 END CASE;
END;
$$;
REVOKE ALL ON FUNCTION public.guide_confidential_text(text) FROM PUBLIC,anon,authenticated;
REVOKE ALL ON FUNCTION public.redact_public_guide_json(jsonb) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.guide_confidential_text(text), public.redact_public_guide_json(jsonb) TO service_role;

-- Keep the established builders and live service/price rules, wrapping their
-- results instead of replacing their billing or publication implementation.
ALTER FUNCTION public.build_public_guide_live(text) RENAME TO build_public_guide_authoring;
REVOKE ALL ON FUNCTION public.build_public_guide_authoring(text) FROM PUBLIC,anon,authenticated,service_role;
CREATE FUNCTION public.build_public_guide_live(_slug text) RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT public.redact_public_guide_json(public.build_public_guide_authoring(_slug));
$$;
REVOKE ALL ON FUNCTION public.build_public_guide_live(text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.build_public_guide_live(text) TO service_role;

-- Rename preserves dependencies by OID. Rebind the existing publish function
-- body to the new safe builder, without changing its authorization/billing.
DO $$ DECLARE definition text; BEGIN
 SELECT pg_get_functiondef('public.publish_property(uuid)'::regprocedure) INTO definition;
 EXECUTE definition;
END $$;

ALTER FUNCTION public.get_public_guide(text) RENAME TO get_public_guide_snapshot_internal;
REVOKE ALL ON FUNCTION public.get_public_guide_snapshot_internal(text) FROM PUBLIC,anon,authenticated,service_role;
CREATE FUNCTION public.get_public_guide(_slug text) RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT public.redact_public_guide_json(public.get_public_guide_snapshot_internal(_slug));
$$;
REVOKE ALL ON FUNCTION public.get_public_guide(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_public_guide(text) TO anon,authenticated,service_role;

-- Defense for direct writes and existing published snapshots; no private
-- authoring/translation rows are erased, and the original snapshot is archived.
CREATE FUNCTION public.sanitize_publication_write() RETURNS trigger
LANGUAGE plpgsql SET search_path='' AS $$ BEGIN
 NEW.guide := public.redact_public_guide_json(NEW.guide);
 RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.sanitize_publication_write() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER publication_public_projection BEFORE INSERT OR UPDATE OF guide
 ON public.property_publications FOR EACH ROW EXECUTE FUNCTION public.sanitize_publication_write();
UPDATE public.property_publications SET guide=public.redact_public_guide_json(guide);

-- Reuse the stay issuer: only an administrator of this property can retrieve
-- the originals to prepare a bounded stay. No new public credential endpoint.
CREATE FUNCTION public.get_guest_stay_defaults(_property uuid) RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path='' AS $$
DECLARE instructions text;
BEGIN
 IF NOT EXISTS (SELECT 1 FROM public.properties p WHERE p.id=_property AND public.is_org_admin(p.organization_id))
 THEN RAISE EXCEPTION 'not allowed' USING ERRCODE='42501'; END IF;
 SELECT string_agg(s.title || E'\n' || coalesce((SELECT string_agg(coalesce(i->>'label','') || ' : ' || coalesce(i->>'text',''), E'\n')
  FROM jsonb_array_elements(CASE WHEN jsonb_typeof(s.content->'items')='array' THEN s.content->'items' ELSE '[]'::jsonb END) i),s.content::text),E'\n\n' ORDER BY s.sort_order)
 INTO instructions FROM public.guide_sections s WHERE s.property_id=_property
 AND (s.section_key ~* '^(wifi|access|keys)(-|$)' OR public.redact_public_guide_json(s.content) IS DISTINCT FROM s.content);
 RETURN jsonb_build_object('entryInstructions',coalesce(instructions,''));
END;
$$;
REVOKE ALL ON FUNCTION public.get_guest_stay_defaults(uuid) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.get_guest_stay_defaults(uuid) TO authenticated;
COMMIT;
