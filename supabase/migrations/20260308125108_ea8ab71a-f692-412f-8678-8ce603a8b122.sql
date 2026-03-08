
ALTER TABLE public.profiles
ADD COLUMN phone text,
ADD COLUMN bio text,
ADD COLUMN college_id uuid REFERENCES public.colleges(id);
