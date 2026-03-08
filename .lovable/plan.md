

## Stats Section Enhancements

### Changes to `src/components/StatsCounter.tsx`

**1. Add 4th stat — "Teams"**
- Query `student_teams` with `.eq('status', 'approved')` count
- Add to the stats array alongside Events, Colleges, Registrations

**2. Icons above each number**
- Import `Calendar`, `GraduationCap`, `Users`, `Ticket` from lucide-react
- Map each stat label to its icon, render above the count number in muted color

**3. Clickable cards with navigation**
- Wrap each `StatCard` in a `Link` (from react-router-dom) pointing to the relevant page:
  - Events → `/discover`
  - Colleges → `/colleges`
  - Teams → `/teams`
  - Registrations → `/discover` (no dedicated page)
- Add hover glow/scale effect and cursor-pointer

**4. Hover tooltips**
- Use the existing `Tooltip` component from `src/components/ui/tooltip.tsx`
- Each card gets a tooltip like "Browse all events", "Explore colleges", "View teams", "See registrations"

**5. CTA tagline below the stats grid**
- Add a line like "Join the movement. Create, discover, and participate." with fade-in animation
- Include a small "Explore Events" button linking to `/discover`

### No database changes needed
All queries use existing tables.

