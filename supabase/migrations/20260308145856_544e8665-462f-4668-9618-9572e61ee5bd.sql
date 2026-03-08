
INSERT INTO storage.buckets (id, name, public) VALUES ('college-logos', 'college-logos', true);

CREATE POLICY "Authenticated users can upload college logos"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (bucket_id = 'college-logos');

CREATE POLICY "Anyone can view college logos"
ON storage.objects FOR SELECT TO public
USING (bucket_id = 'college-logos');
