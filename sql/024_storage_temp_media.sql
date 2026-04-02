-- Temporary media storage bucket for Post Pro video uploads
-- Videos are uploaded here temporarily, used for IG publishing, then auto-deleted

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'post-pro-temp',
  'post-pro-temp',
  true,
  104857600, -- 100MB max
  ARRAY['video/mp4', 'video/quicktime', 'video/x-msvideo', 'image/jpeg', 'image/png', 'image/webp']
) ON CONFLICT (id) DO NOTHING;

-- Allow public read access
CREATE POLICY "Public read post-pro-temp" ON storage.objects
  FOR SELECT USING (bucket_id = 'post-pro-temp');

-- Allow authenticated uploads
CREATE POLICY "Auth upload post-pro-temp" ON storage.objects
  FOR INSERT WITH CHECK (bucket_id = 'post-pro-temp');

-- Allow service role deletes (for auto-cleanup)
CREATE POLICY "Service delete post-pro-temp" ON storage.objects
  FOR DELETE USING (bucket_id = 'post-pro-temp');
