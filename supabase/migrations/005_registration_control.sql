-- Enforce the registration setting inside the Auth transaction.
-- LocalStorage remains a UI hint only and cannot bypass this check.
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  registration_allowed BOOLEAN;
BEGIN
  SELECT COALESCE(allow_registration, TRUE)
  INTO registration_allowed
  FROM public.site_settings
  WHERE id = 'global';

  IF registration_allowed IS FALSE THEN
    RAISE EXCEPTION 'Registration is currently disabled by an administrator.';
  END IF;

  INSERT INTO public.profiles (
    auth_user_id, email, full_name, target_level, current_level, goal
  )
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NULLIF(NEW.raw_user_meta_data->>'full_name', ''), 'FluentStep Learner'),
    COALESCE(NULLIF(NEW.raw_user_meta_data->>'target_level', ''), 'A1'),
    'Pre-A1',
    'daily_spoken'
  )
  ON CONFLICT (auth_user_id) DO NOTHING;
  RETURN NEW;
END;
$$;
