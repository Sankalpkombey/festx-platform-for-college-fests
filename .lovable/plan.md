

## Home Page Enhancements Plan

Four new interactive elements to add to the Discover page:

### 1. Mouse-Follow Cursor Glow (Hero Section)
Add a radial gradient glow that tracks the mouse position on the hero section. Uses `onMouseMove` to update CSS custom properties (`--mouse-x`, `--mouse-y`), rendering a soft pink/purple radial gradient circle (~300px) at the cursor position with low opacity. Pure CSS + state, no libraries needed.

### 2. Marquee Text Banner (New Section Between Hero and Carousel)
A full-width horizontal scrolling text strip with repeating text like "FESTS -- HACKATHONS -- SEMINARS -- SPORTS -- WORKSHOPS --" in uppercase, separated by decorative dots or dashes. Uses the existing `scroll-left` keyframe animation. White text on black background (or inverted) for contrast. Renders as a new snap section or a thin non-snapping strip between hero and carousel.

### 3. Animated Stats Counter (New Section)
A new full-screen snap section between the carousel and the events grid showing 3-4 stats:
- Total events count (from DB)
- Total colleges count (from DB)  
- Total registered users or registrations

Each number animates from 0 to the target value using `requestAnimationFrame` when the section enters the viewport (Intersection Observer). Large typography with the existing bordered box styling.

### 4. Featured Event Spotlight (New Section)
A full-screen snap section showcasing the nearest upcoming event with:
- Large background image with gradient overlay
- Event title, date, location
- Countdown timer (reusing existing countdown logic)
- "View Event" CTA button
- Placed before the main events grid section

### Technical Details

**Files to create:**
- `src/components/MarqueeStrip.tsx` -- scrolling text banner component
- `src/components/StatsCounter.tsx` -- animated counting stats section
- `src/components/FeaturedEvent.tsx` -- spotlight section for next upcoming event

**Files to modify:**
- `src/pages/Discover.tsx` -- add mouse-follow glow to hero, insert new sections in page flow
- `tailwind.config.ts` -- add a `scroll-right` or adjust marquee keyframe if needed

**Section order on the page:**
1. Hero (with cursor glow)
2. Marquee strip (thin, non-snapping)
3. Events carousel
4. Stats counter
5. Featured event spotlight
6. Events grid (browse)
7. Footer

