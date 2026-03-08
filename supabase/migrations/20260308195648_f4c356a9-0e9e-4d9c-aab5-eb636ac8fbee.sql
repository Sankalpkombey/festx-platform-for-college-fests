
CREATE OR REPLACE FUNCTION public.get_event_registration_counts(event_ids uuid[])
RETURNS TABLE(event_id uuid, count bigint)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT er.event_id, COUNT(*)::bigint
  FROM public.event_registrations er
  WHERE er.event_id = ANY(event_ids)
  GROUP BY er.event_id
$$;
