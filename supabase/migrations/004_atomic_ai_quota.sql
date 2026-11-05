-- Atomically reserve one AI request for a configured provider.
-- The server calls this with the privileged Supabase client after checking
-- the administrator controls, preventing concurrent workers from exceeding
-- the configured daily limit.
CREATE OR REPLACE FUNCTION public.consume_ai_provider_request(requested_provider_key TEXT)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  consumed BOOLEAN;
BEGIN
  UPDATE ai_provider_configs
  SET used_requests_today = used_requests_today + 1,
      updated_at = NOW()
  WHERE provider_key = requested_provider_key
    AND enabled = TRUE
    AND used_requests_today < max_daily_requests
  RETURNING TRUE INTO consumed;

  RETURN COALESCE(consumed, FALSE);
END;
$$;

REVOKE ALL ON FUNCTION public.consume_ai_provider_request(TEXT) FROM PUBLIC;
