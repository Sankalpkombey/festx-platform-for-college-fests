

## Add "Get Started" Button & More to Homepage

The homepage (`/`) is `Discover.tsx`. The hero section already has a title and subtitle but no call-to-action button.

### Changes to `src/pages/Discover.tsx`

**1. Add "Get Started" button in hero section**
- Place below the subtitle paragraph
- On click: check if user is logged in
  - If yes → navigate to `/create-event`
  - If no → navigate to `/auth`
- Style: bordered button matching the existing design language (uppercase, tracking-wider, border-foreground), with hover invert effect

**2. Add secondary "Browse Events" button**
- Sits next to "Get Started", scrolls to the events section
- More subtle styling (outline/ghost)

**3. Implementation detail**
- Add `supabase.auth.getUser()` check on button click for the Get Started CTA
- Both buttons get fade-in animation consistent with existing delays (~1.0s)
- Responsive: stack vertically on mobile, inline on desktop

### File changes
- `src/pages/Discover.tsx` — add buttons below the hero subtitle

