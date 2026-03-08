

## Plan: Enhance Events Carousel Section

### What we're adding
Three enhancements to the Events Carousel section:

1. **Registration count badges** on each card showing how many people registered (e.g., "12 registered")
2. **"View All Events" CTA button** below the carousel
3. **Pause-on-hover + touch swipe** interaction for mobile

### Technical approach

**1. Engagement indicators (EventsCarousel.tsx)**
- Fetch registration counts alongside events using a separate query to `event_registrations` grouped by `event_id`, or fetch all registrations and count client-side
- Display a small badge (e.g., `🔥 12 joined`) at the bottom-right of each card overlay
- Since RLS on `event_registrations` restricts SELECT to own registrations or event creators, we'll instead use an RPC or count from the `events` query. Actually, the registrations table doesn't allow public reads. We'll create a database function `get_event_registration_counts` (security definer) that returns event_id + count pairs for public use.

**2. CTA button (EventsCarousel.tsx)**
- Add a "View All Events →" button below the carousel, centered, using the existing border/uppercase style
- Links to `/discover#events-section`

**3. Interactive controls (EventsCarousel.tsx + tailwind.config.ts)**
- **Pause on hover**: Add `hover:animation-play-state: paused` via a custom utility or inline style on the scrolling container
- **Touch swipe on mobile**: Use `overflow-x-auto` with `snap-x snap-mandatory` on mobile instead of the CSS animation. We'll detect touch devices and conditionally apply manual scroll vs auto-scroll, or simply pause animation on touch and allow native scroll.
- Simpler approach: Keep the CSS animation but pause it on hover/touch. Add `[&:hover]:*` or use a state to toggle `animationPlayState`. On mobile, wrap in a touch-friendly scrollable container that pauses animation on `touchstart` and resumes on `touchend`.

### Database change
- Create a `get_event_registration_counts` function (security definer) that returns registration counts per event — avoids RLS issues.

### Files to modify
- **`src/components/EventsCarousel.tsx`** — Add registration counts, CTA, pause-on-hover/touch logic
- **`tailwind.config.ts`** — No changes needed (we'll use inline styles for `animationPlayState`)
- **Database migration** — Add `get_event_registration_counts` function

