

## Problem

The TeamMembers page currently only displays existing member applications. There is no UI for the team creator to search for users and directly add them as core members.

## Plan

### 1. Add user search and direct-add UI to TeamMembers page

In `src/pages/TeamMembers.tsx`:

- Add a search input at the top where the creator can type a user's name
- Query the `profiles` table by `display_name` (case-insensitive `ilike`) as the creator types (debounced)
- Show matching users in a dropdown/list with their name, bio, and college
- Exclude users who are already team members
- When the creator clicks "Add" on a user, insert a row into `team_members` with `status: 'approved'`, a placeholder `linkedin_url` and `college_id_number` (since these are NOT NULL columns)
- Refresh the members list after adding

### 2. Handle NOT NULL constraints

The `team_members` table requires `linkedin_url` and `college_id_number`. Two options:
- Insert with placeholder values (e.g., empty string `''`) since creator-added members bypass the application flow
- Or show a small form asking for these when adding -- but this adds friction

I'll use placeholder values (`'N/A'`) for creator-added members to keep the flow simple.

### 3. RLS consideration

The existing INSERT policy on `team_members` is: `auth.uid() = user_id`. This means the creator cannot insert a row for another user. 

**Database migration needed**: Add an INSERT policy allowing team creators to add members to their own teams.

```sql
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
```

### 4. Files to change

- **`src/pages/TeamMembers.tsx`**: Add search input, search results list, and "Add" button functionality
- **Database migration**: New INSERT policy for team creators

### Technical details

- Search uses `supabase.from('profiles').select('user_id, display_name, bio').ilike('display_name', '%query%').limit(10)`
- Filter out user IDs already in the members list
- Enforce the 2 approved members limit before adding
- The add function inserts into `team_members` with `status: 'approved'`, `linkedin_url: 'N/A'`, `college_id_number: 'N/A'`

