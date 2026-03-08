
-- Create event categories enum
CREATE TYPE public.event_category AS ENUM (
  'hackathon', 'cultural', 'sports', 'workshop', 'seminar', 'fest', 'competition', 'other'
);

-- Colleges table
CREATE TABLE public.colleges (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  short_name TEXT,
  city TEXT,
  state TEXT,
  logo_url TEXT,
  website_url TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.colleges ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Colleges are viewable by everyone" ON public.colleges
  FOR SELECT USING (true);

CREATE POLICY "Admins can manage colleges" ON public.colleges
  FOR ALL USING (public.has_role(auth.uid(), 'admin'));

-- Student teams / organizing committees
CREATE TABLE public.student_teams (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT,
  college_id UUID REFERENCES public.colleges(id) ON DELETE SET NULL,
  logo_url TEXT,
  instagram_url TEXT,
  website_url TEXT,
  created_by UUID NOT NULL DEFAULT auth.uid(),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.student_teams ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Teams are viewable by everyone" ON public.student_teams
  FOR SELECT USING (true);

CREATE POLICY "Team creators can manage their teams" ON public.student_teams
  FOR ALL USING (auth.uid() = created_by);

CREATE POLICY "Admins can manage all teams" ON public.student_teams
  FOR ALL USING (public.has_role(auth.uid(), 'admin'));

-- Add new columns to events table
ALTER TABLE public.events
  ADD COLUMN college_id UUID REFERENCES public.colleges(id) ON DELETE SET NULL,
  ADD COLUMN category public.event_category DEFAULT 'other',
  ADD COLUMN team_id UUID REFERENCES public.student_teams(id) ON DELETE SET NULL;
