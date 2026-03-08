DROP POLICY IF EXISTS "Team creators can view team member applications" ON public.team_members;
CREATE POLICY "Team creators can view team member applications"
ON public.team_members
FOR SELECT
USING (
  EXISTS (
    SELECT 1
    FROM public.student_teams st
    WHERE st.id = team_members.team_id
      AND st.created_by = auth.uid()
  )
);

DROP POLICY IF EXISTS "Team creators can update team member applications" ON public.team_members;
CREATE POLICY "Team creators can update team member applications"
ON public.team_members
FOR UPDATE
USING (
  EXISTS (
    SELECT 1
    FROM public.student_teams st
    WHERE st.id = team_members.team_id
      AND st.created_by = auth.uid()
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1
    FROM public.student_teams st
    WHERE st.id = team_members.team_id
      AND st.created_by = auth.uid()
  )
);