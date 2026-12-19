DROP POLICY IF EXISTS "Public read content_edits" ON public.content_edits;
CREATE POLICY "Public read content_edits"
  ON public.content_edits
  FOR SELECT
  TO anon, authenticated
  USING (
    content_type IN ('place', 'story', 'placename', 'heritage', 'person', 'pastpresent', 'nature')
    AND COALESCE(grade, 'all') IN ('3', '4', 'all')
  );

DROP POLICY IF EXISTS "Public read custom_content" ON public.custom_content;
CREATE POLICY "Public read custom_content"
  ON public.custom_content
  FOR SELECT
  TO anon, authenticated
  USING (
    content_type IN ('place', 'story', 'placename', 'heritage', 'person', 'pastpresent', 'nature')
    AND COALESCE(grade, 'all') IN ('3', '4', 'all')
    AND char_length(content_id) BETWEEN 1 AND 200
    AND char_length(name) BETWEEN 1 AND 200
    AND lat BETWEEN -90 AND 90
    AND lng BETWEEN -180 AND 180
  );

DROP POLICY IF EXISTS "Public read site_settings" ON public.site_settings;
CREATE POLICY "Public read site_settings"
  ON public.site_settings
  FOR SELECT
  TO anon, authenticated
  USING (
    key IN (
      'notice',
      'site_info',
      'deleted_place_ids',
      'visitor_count',
      'visitor_today',
      'visitor_hourly',
      'visitor_daily',
      'today_visitor_count',
      'hourly_visitor_stats',
      'daily_visitor_stats'
    )
  );

DROP POLICY IF EXISTS "Public read school_edits" ON public.school_edits;
CREATE POLICY "Public read school_edits"
  ON public.school_edits
  FOR SELECT
  TO anon, authenticated
  USING (school_index BETWEEN 0 AND 10000);

REVOKE SELECT ON public.school_edits FROM anon, authenticated;
GRANT SELECT (school_index, name, address, lat, lng, district, website, created_at, updated_at)
  ON public.school_edits TO anon, authenticated;