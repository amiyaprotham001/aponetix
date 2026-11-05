-- Persist global administrator settings outside the browser cache.
CREATE TABLE IF NOT EXISTS site_settings (
  id TEXT PRIMARY KEY,
  site_title TEXT NOT NULL,
  tagline_bn TEXT NOT NULL,
  maintenance_mode BOOLEAN NOT NULL DEFAULT FALSE,
  ai_generation_paused BOOLEAN NOT NULL DEFAULT FALSE,
  default_interface_lang TEXT NOT NULL DEFAULT 'bn' CHECK (default_interface_lang IN ('bn', 'en')),
  allow_registration BOOLEAN NOT NULL DEFAULT TRUE,
  active_ai_provider TEXT NOT NULL DEFAULT 'mock'
    CHECK (active_ai_provider IN ('gemini', 'groq', 'openrouter', 'mock')),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE site_settings ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS site_settings_admin_manage ON site_settings;
CREATE POLICY site_settings_admin_manage ON site_settings
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP TRIGGER IF EXISTS site_settings_set_updated_at ON site_settings;
CREATE TRIGGER site_settings_set_updated_at
  BEFORE UPDATE ON site_settings
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
