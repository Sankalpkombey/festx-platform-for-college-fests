-- Create team-logos bucket
INSERT INTO storage.buckets (id, name, public)
VALUES ('team-logos', 'team-logos', true)
ON CONFLICT (id) DO NOTHING;

-- Allow authenticated users to upload to team-logos
CREATE POLICY "Authenticated users can upload team logos"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'team-logos');

-- Allow public read access
CREATE POLICY "Public read access for team logos"
ON storage.objects FOR SELECT
TO public
USING (bucket_id = 'team-logos');

-- Allow authenticated users to update their uploads
CREATE POLICY "Authenticated users can update team logos"
ON storage.objects FOR UPDATE
TO authenticated
USING (bucket_id = 'team-logos');

-- Allow authenticated users to delete their uploads
CREATE POLICY "Authenticated users can delete team logos"
ON storage.objects FOR DELETE
TO authenticated
USING (bucket_id = 'team-logos');