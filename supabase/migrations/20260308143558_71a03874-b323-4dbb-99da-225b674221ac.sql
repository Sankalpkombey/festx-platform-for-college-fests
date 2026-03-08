
-- Add team_status enum
CREATE TYPE public.team_status AS ENUM ('pending', 'approved', 'rejected');

-- Add status column to student_teams
ALTER TABLE public.student_teams ADD COLUMN status public.team_status NOT NULL DEFAULT 'pending';

-- Mark all existing teams as approved
UPDATE public.student_teams SET status = 'approved';

-- Create function to check if user is approved member of a specific team
CREATE OR REPLACE FUNCTION public.is_team_member_of(_user_id uuid, _team_id uuid)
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
      AND team_id = _team_id
      AND status = 'approved'
  )
$$;

-- Drop existing SELECT policy that shows all teams
DROP POLICY IF EXISTS "Teams are viewable by everyone" ON public.student_teams;

-- Public can only see approved teams
CREATE POLICY "Approved teams are viewable by everyone"
ON public.student_teams
FOR SELECT
TO public
USING (status = 'approved');

-- Creators can see their own teams regardless of status
CREATE POLICY "Creators can view own teams"
ON public.student_teams
FOR SELECT
TO authenticated
USING (auth.uid() = created_by);

-- Any authenticated user can create a team
DROP POLICY IF EXISTS "Team creators can manage their teams" ON public.student_teams;

CREATE POLICY "Authenticated users can insert teams"
ON public.student_teams
FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = created_by);

-- Creators can update their own teams
CREATE POLICY "Team creators can update their teams"
ON public.student_teams
FOR UPDATE
TO authenticated
USING (auth.uid() = created_by)
WITH CHECK (auth.uid() = created_by);

-- Creators can delete their own teams
CREATE POLICY "Team creators can delete their teams"
ON public.student_teams
FOR DELETE
TO authenticated
USING (auth.uid() = created_by);

-- Approved core members can update the team
CREATE POLICY "Approved members can update their team"
ON public.student_teams
FOR UPDATE
TO authenticated
USING (is_team_member_of(auth.uid(), id))
WITH CHECK (is_team_member_of(auth.uid(), id));
