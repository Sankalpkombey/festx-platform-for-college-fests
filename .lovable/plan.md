## Gate "Get Started" to Approved Team Members Only

Currently `handleGetStarted` checks if the user is logged in and sends them to `/create-event`. We need to add a check for whether the user is an approved team member (creator).

### Changes to `src/pages/Discover.tsx`

Update `handleGetStarted`:

1. If **not logged in** → navigate to `/auth`
2. If **logged in**, query `team_members` table for the user with `status = 'approved'`
3. If **approved team member** → navigate to `/create-event`
4. If a user is signed in only show him the browse events button

```typescript
const handleGetStarted = async () => {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) { navigate('/auth'); return; }

  const { data } = await supabase
    .from('team_members')
    .select('id')
    .eq('user_id', user.id)
    .eq('status', 'approved')
    .limit(1);

  if (data && data.length > 0) {
    navigate('/create-event');
  } else {
    toast.error('You need to be an approved team member to create events. Join a team first!');
    navigate('/teams');
  }
};
```

### Files changed

- `src/pages/Discover.tsx` — update `handleGetStarted` function (~5 lines replaced)