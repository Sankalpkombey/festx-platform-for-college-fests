
-- Create member status enum
CREATE TYPE public.team_member_status AS ENUM ('pending', 'approved', 'rejected');

-- Create team_members table
CREATE TABLE public.team_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  team_id uuid NOT NULL REFERENCES public.student_teams(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  linkedin_url text NOT NULL,
  college_id_number text NOT NULL,
  status team_member_status NOT NULL DEFAULT 'pending',
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  UNIQUE(team_id, user_id)
);

-- Enable RLS
ALTER TABLE public.team_members ENABLE ROW LEVEL SECURITY;

-- Everyone can view approved members
CREATE POLICY "Approved members are viewable by everyone"
ON public.team_members FOR SELECT
USING (status = 'approved');

-- Users can view their own applications
CREATE POLICY "Users can view own applications"
ON public.team_members FOR SELECT
USING (auth.uid() = user_id);

-- Authenticated users can apply (insert)
CREATE POLICY "Users can apply to teams"
ON public.team_members FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);

-- Admins can view all members
CREATE POLICY "Admins can view all members"
ON public.team_members FOR SELECT
USING (public.has_role(auth.uid(), 'admin'));

-- Admins can update members (approve/reject)
CREATE POLICY "Admins can update members"
ON public.team_members FOR UPDATE
USING (public.has_role(auth.uid(), 'admin'));

-- Create a security definer function to check if user is an approved team member
CREATE OR REPLACE FUNCTION public.is_approved_team_member(_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.team_members
    WHERE user_id = _user_id
      AND status = 'approved'
  )
$$;

-- Update the events insert policy to only allow approved team members
DROP POLICY IF EXISTS "Authenticated users can insert events" ON public.events;
CREATE POLICY "Approved team members can insert events"
ON public.events FOR INSERT
TO authenticated
WITH CHECK (
  auth.uid() = created_by
  AND public.is_approved_team_member(auth.uid())
);

-- Add trigger for updated_at
CREATE TRIGGER update_team_members_updated_at
  BEFORE UPDATE ON public.team_members
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
