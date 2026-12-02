BEGIN;
-- Access items also live inside arrival. Keep 0029 immutable.
CREATE OR REPLACE FUNCTION public.redact_public_guide_json(_value jsonb) RETURNS jsonb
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
  IF coalesce(_value->'content'->>'visibility','')='private' OR coalesce(_value->'content'->>'private','false')='true'
    OR coalesce(_value->>'fieldKey','') ~* '^(wifi|access|keys)$'
    OR coalesce(_value->>'label','') ~* '(cl[eé]s?.*acc[eè]s|key collection|entry instructions|schl[üu]ssel.*zugang|entrega.*llaves|ritiro.*chiavi|entrega.*chaves)'
    OR coalesce(_value->>'visibility','')='private' OR coalesce(_value->>'private','false')='true'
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
UPDATE public.property_publications SET guide=public.redact_public_guide_json(guide);
COMMIT;
