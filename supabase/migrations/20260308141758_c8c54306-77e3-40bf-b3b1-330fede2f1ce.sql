CREATE POLICY "Team creators can delete members"
ON public.team_members
FOR DELETE
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.student_teams st
    WHERE st.id = team_members.team_id
      AND st.created_by = auth.uid()
  )
);