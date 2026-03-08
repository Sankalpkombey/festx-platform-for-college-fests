CREATE POLICY "Team creators can add members"
ON public.team_members
FOR INSERT
TO authenticated
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.student_teams st
    WHERE st.id = team_members.team_id
      AND st.created_by = auth.uid()
  )
);