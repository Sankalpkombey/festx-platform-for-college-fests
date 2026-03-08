

## Plan: College & Club Creation with Approval Flow

### 1. Database Migration

**Add `status` column to `student_teams`:**
```sql
CREATE TYPE public.team_status AS ENUM ('pending', 'approved', 'rejected');
ALTER TABLE public.student_teams ADD COLUMN status team_status NOT NULL DEFAULT 'pending';
-- Mark all existing teams as approved
UPDATE public.student_teams SET status = 'approved';
```

**Update RLS policies on `student_teams`:**
- Update the public SELECT policy to only show approved teams: `status = 'approved'`
- Add a SELECT policy for creators to see their own pending teams
- Add an INSERT policy allowing any authenticated user to create a team (with `created_by = auth.uid()`)
- Add an UPDATE policy for approved core members to manage their team
- Keep admin ALL policy as-is

**New security definer function** for checking if a user is an approved member of a specific team:
```sql
CREATE FUNCTION public.is_team_member(_user_id uuid, _team_id uuid)
```

### 2. New Page: Create Team (`src/pages/CreateTeam.tsx`)

- Route: `/create-team`
- Form fields: Team Name, College (dropdown from `colleges` table), Short Description, Logo URL, Instagram URL, Website URL
- On submit: inserts into `student_teams` with `status: 'pending'`
- Shows success message: "Your club has been submitted for approval"
- Requires authentication (redirect to `/auth` if not logged in)

### 3. Update Admin Page (`src/pages/Admin.tsx`)

- Add a "Pending Clubs" section (similar to `AdminMemberApprovals`)
- New component `AdminTeamApprovals.tsx`:
  - Fetches `student_teams` where `status = 'pending'`
  - Shows team name, college, creator name, description
  - Approve/Reject buttons that update the `status` column

### 4. Filter Public Listings

- **`src/pages/Teams.tsx`**: Add `.eq('status', 'approved')` to the query
- **`src/pages/CollegeDetail.tsx`**: Add `.eq('status', 'approved')` to the teams query
- **`src/pages/TeamDetail.tsx`**: Show "Pending approval" banner if team status is pending (visible only to creator/admin)

### 5. Update `EditTeam.tsx`

- Allow approved core members (not just creator/admin) to access the edit page
- Check via `is_team_member` function or query `team_members`

### 6. Update Routing (`src/App.tsx`)

- Add route: `/create-team` → `CreateTeam`

### 7. Navigation

- Add a "Create Club" button/link accessible from the Teams page or Navbar for logged-in users

### Files to create/modify

| File | Action |
|------|--------|
| Database migration | Add `team_status` enum, `status` column, update RLS, add function |
| `src/pages/CreateTeam.tsx` | **Create** - club submission form |
| `src/components/AdminTeamApprovals.tsx` | **Create** - pending clubs approval UI |
| `src/pages/Admin.tsx` | **Modify** - add `AdminTeamApprovals` component |
| `src/pages/Teams.tsx` | **Modify** - filter by approved, add "Create Club" link |
| `src/pages/CollegeDetail.tsx` | **Modify** - filter teams by approved |
| `src/pages/TeamDetail.tsx` | **Modify** - show pending badge, allow core member access |
| `src/pages/EditTeam.tsx` | **Modify** - allow core members to edit |
| `src/App.tsx` | **Modify** - add `/create-team` route |

