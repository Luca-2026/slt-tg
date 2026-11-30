DROP POLICY IF EXISTS "Allow public job applications" ON public.job_applications;
CREATE POLICY "Allow validated public job applications" ON public.job_applications
  FOR INSERT TO anon, authenticated
  WITH CHECK (
    status = 'new'
    AND length(btrim(position)) BETWEEN 1 AND 200
    AND length(btrim(first_name)) BETWEEN 1 AND 100
    AND length(btrim(last_name)) BETWEEN 1 AND 100
    AND length(email) <= 255
    AND email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'
    AND (phone IS NULL OR length(phone) <= 50)
    AND (message IS NULL OR length(message) <= 5000)
    AND (start_date IS NULL OR length(start_date) <= 100)
    AND (education_completed IS NULL OR length(education_completed) <= 200)
    AND (has_drivers_license IS NULL OR length(has_drivers_license) <= 50)
    AND (salary_expectation IS NULL OR length(salary_expectation) <= 100)
    AND (cv_file_path IS NULL OR cv_file_path ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(pdf|doc|docx)$')
  );

DROP POLICY IF EXISTS "Allow anonymous CV uploads" ON storage.objects;
CREATE POLICY "Allow anonymous CV uploads with random keys" ON storage.objects
  FOR INSERT TO anon, authenticated
  WITH CHECK (
    bucket_id = 'cv-uploads'
    AND name ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(pdf|doc|docx)$'
  );